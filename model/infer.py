"""Run the Zenodo C&D waste YOLOv11-L detector on images or a live source.

Weights: https://zenodo.org/records/17447590 (CC BY 4.0), loaded with Ultralytics.

    python infer.py image photo.jpg more/*.jpg      # JSON, plus output/<image>/<category>/ crops
    python infer.py live                            # webcam 0, ByteTrack tracking
    python infer.py live --source clip.mp4          # video file, RTSP or HTTP stream URL
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2
from ultralytics import YOLO

HERE = Path(__file__).resolve().parent
DEFAULT_WEIGHTS = HERE / "weights" / "YOLOv11l.pt"
MODEL_VERSION = "zenodo-17447590-yolov11l"
# The checkpoint was trained at 960 px, but 640 classified our brick sample correctly where 960 said concrete.
# Settle this with the evaluation set (AGENTS.md section 8); the web service and the CLI share it.
IMGSZ = 640
CONF = 0.25

# Model class name -> WasteCategory from AGENTS.md section 5.
CATEGORY = {
    "brick": "brickCeramic",
    "concrete": "concreteRubble",
    "plasticbottle": "plastic",
    "reinforcement": "metal",
    "timber": "wood",
}


def to_category(name: str) -> str:
    return CATEGORY.get(name.strip().lower(), "unknown")


def suggest(dets: list[dict]) -> tuple[str, float]:
    """Photo-level category from detections (AGENTS.md section 8).

    None -> unknown. One category -> it, at its top confidence.
    Two or more -> mixedCd, at the lowest of their top confidences.
    """
    top: dict[str, float] = {}
    for d in dets:
        if d["category"] != "unknown":
            top[d["category"]] = max(top.get(d["category"], 0.0), d["confidence"])
    if not top:
        return "unknown", 0.0
    if len(top) == 1:
        return next(iter(top.items()))
    return "mixedCd", min(top.values())


def detections(result) -> list[dict]:
    out = []
    for box in result.boxes:
        name = result.names[int(box.cls)]
        det = {
            "label": name,
            "category": to_category(name),
            "confidence": round(float(box.conf), 4),
            "box": [round(v, 1) for v in box.xyxy[0].tolist()],
        }
        if box.id is not None:
            det["trackId"] = int(box.id)
        out.append(det)
    return out


def save_outputs(result, dets: list[dict], summary: dict, out_root: Path) -> Path:
    """Write output/<image>/annotated.jpg, result.json and <category>/<n>_<conf>.jpg crops."""
    out = out_root / Path(result.path).stem
    out.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out / "annotated.jpg"), result.plot())
    img = result.orig_img
    h, w = img.shape[:2]
    for i, d in enumerate(dets, 1):
        x1, y1, x2, y2 = (int(v) for v in d["box"])
        crop = img[max(y1, 0) : min(y2, h), max(x1, 0) : min(x2, w)]
        if crop.size == 0:
            continue
        cat_dir = out / d["category"]
        cat_dir.mkdir(exist_ok=True)
        name = f"{i:02d}_{d['confidence']:.2f}.jpg"
        cv2.imwrite(str(cat_dir / name), crop)
        d["crop"] = str((cat_dir / name).relative_to(out))
    (out / "result.json").write_text(json.dumps(summary, indent=2))
    return out


def run_image(model: YOLO, args) -> None:
    out_root = Path(args.out)
    for result in model.predict(
        args.paths,
        conf=args.conf,
        imgsz=args.imgsz,
        device=args.device,
        verbose=False,
        stream=True,
    ):
        dets = detections(result)
        category, confidence = suggest(dets)
        summary = {
            "path": result.path,
            # Image-level suggestion in the /v1/classify shape.
            "category": category,
            "confidence": confidence,
            "modelVersion": MODEL_VERSION,
            "detections": dets,
        }
        if not args.no_save:
            summary["outputDir"] = str(save_outputs(result, dets, summary, out_root))
        print(json.dumps(summary))


def run_live(model: YOLO, args) -> None:
    source = int(args.source) if args.source.isdigit() else args.source
    kwargs = {
        "source": source,
        "conf": args.conf,
        "imgsz": args.imgsz,
        "device": args.device,
        "show": True,
        "stream": True,
        "verbose": False,
        "save": args.save,
        "project": str(HERE / "runs"),
        "name": "live",
        "exist_ok": True,
    }
    stream = (
        model.track(tracker="bytetrack.yaml", persist=True, **kwargs)
        if not args.no_track
        else model.predict(**kwargs)
    )
    try:
        for result in stream:  # window closes on 'q' or end of source
            if args.json:
                print(json.dumps(detections(result)), flush=True)
    except KeyboardInterrupt:
        pass


def main() -> None:
    p = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    p.add_argument("--weights", default=str(DEFAULT_WEIGHTS))
    p.add_argument(
        "--conf", type=float, default=CONF, help="minimum confidence (0 to 1)"
    )
    p.add_argument("--imgsz", type=int, default=IMGSZ)
    p.add_argument(
        "--device", default=None, help="cpu, 0 (first GPU) ... default: auto"
    )
    sub = p.add_subparsers(dest="mode", required=True)

    img = sub.add_parser("image", help="detect on image files, folders or globs")
    img.add_argument("paths", nargs="+")
    img.add_argument(
        "--out", default=str(HERE / "output"), help="output folder (default: output/)"
    )
    img.add_argument(
        "--no-save", action="store_true", help="print JSON only, write no files"
    )

    live = sub.add_parser(
        "live", help="detect and track on webcam, video file or stream"
    )
    live.add_argument(
        "--source", default="0", help="webcam index, video path, or rtsp/http URL"
    )
    live.add_argument(
        "--no-track", action="store_true", help="detect only, no ByteTrack ids"
    )
    live.add_argument(
        "--save", action="store_true", help="write annotated video to runs/live"
    )
    live.add_argument(
        "--json", action="store_true", help="print per-frame detections as JSON lines"
    )

    args = p.parse_args()
    if not Path(args.weights).is_file():
        sys.exit(f"weights not found: {args.weights}")
    model = YOLO(args.weights)
    (run_image if args.mode == "image" else run_live)(model, args)


if __name__ == "__main__":
    main()
