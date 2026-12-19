"""Run the Zenodo C&D waste YOLOv11-L detector on images or a live source.

Weights: https://zenodo.org/records/17447590 (CC BY 4.0), loaded with Ultralytics.

    python infer.py image photo.jpg more/*.jpg      # JSON detections, annotated copies in runs/
    python infer.py live                            # webcam 0, ByteTrack tracking
    python infer.py live --source clip.mp4          # video file, RTSP or HTTP stream URL
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from ultralytics import YOLO

HERE = Path(__file__).resolve().parent
DEFAULT_WEIGHTS = HERE / "weights" / "YOLOv11l.pt"
MODEL_VERSION = "zenodo-17447590-yolov11l"

# Model class name -> WasteCategory from AGENTS.md section 5.
CATEGORY = {
    "brick": "brickCeramic",
    "concrete": "concreteRubble",
    "plastic": "plastic",
    "reinforcement": "metal",
    "timber": "wood",
}


def to_category(name: str) -> str:
    return CATEGORY.get(name.strip().lower(), "unknown")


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


def run_image(model: YOLO, args) -> None:
    for result in model.predict(
        args.paths, conf=args.conf, imgsz=args.imgsz, device=args.device,
        save=not args.no_save, project=str(HERE / "runs"), name="image",
        exist_ok=True, verbose=False, stream=True,
    ):
        dets = detections(result)
        top = max(dets, key=lambda d: d["confidence"], default=None)
        print(json.dumps({
            "path": result.path,
            # Image-level suggestion in the /v1/classify shape.
            "category": top["category"] if top else "unknown",
            "confidence": top["confidence"] if top else 0.0,
            "modelVersion": MODEL_VERSION,
            "detections": dets,
        }))


def run_live(model: YOLO, args) -> None:
    source = int(args.source) if args.source.isdigit() else args.source
    kwargs = dict(
        source=source, conf=args.conf, imgsz=args.imgsz, device=args.device,
        show=True, stream=True, verbose=False,
        save=args.save, project=str(HERE / "runs"), name="live", exist_ok=True,
    )
    stream = (model.track(tracker="bytetrack.yaml", persist=True, **kwargs)
              if not args.no_track else model.predict(**kwargs))
    try:
        for result in stream:  # window closes on 'q' or end of source
            if args.json:
                print(json.dumps(detections(result)), flush=True)
    except KeyboardInterrupt:
        pass


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--weights", default=str(DEFAULT_WEIGHTS))
    p.add_argument("--conf", type=float, default=0.25, help="minimum confidence (0 to 1)")
    p.add_argument("--imgsz", type=int, default=640)
    p.add_argument("--device", default=None, help="cpu, 0 (first GPU) ... default: auto")
    sub = p.add_subparsers(dest="mode", required=True)

    img = sub.add_parser("image", help="detect on image files, folders or globs")
    img.add_argument("paths", nargs="+")
    img.add_argument("--no-save", action="store_true", help="skip annotated output images")

    live = sub.add_parser("live", help="detect and track on webcam, video file or stream")
    live.add_argument("--source", default="0", help="webcam index, video path, or rtsp/http URL")
    live.add_argument("--no-track", action="store_true", help="detect only, no ByteTrack ids")
    live.add_argument("--save", action="store_true", help="write annotated video to runs/live")
    live.add_argument("--json", action="store_true", help="print per-frame detections as JSON lines")

    args = p.parse_args()
    if not Path(args.weights).is_file():
        sys.exit(f"weights not found: {args.weights}")
    model = YOLO(args.weights)
    (run_image if args.mode == "image" else run_live)(model, args)


if __name__ == "__main__":
    main()
