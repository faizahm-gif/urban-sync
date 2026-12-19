"""AI service: the C&D waste detector over HTTP. Reachable only from the backend.

    cd model && .venv/Scripts/python -m uvicorn app.main:app --port 8000

POST /v1/classify takes the image bytes as the request body (Content-Type image/jpeg, png or webp).
"""

from __future__ import annotations

import hmac
import os
import threading
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, Header, HTTPException, Request
from ultralytics import YOLO

from infer import CONF, DEFAULT_WEIGHTS, IMGSZ, MODEL_VERSION, detections, suggest

MAX_BYTES = 10 * 1024 * 1024
REVIEW_THRESHOLD = float(os.environ.get("CONFIDENCE_THRESHOLD", "0.5"))
TOKEN = os.environ.get("AI_SERVICE_TOKEN", "")

weights = Path(os.environ.get("DETECTOR_WEIGHTS", DEFAULT_WEIGHTS))
if not weights.is_file():
    raise SystemExit(f"weights not found: {weights}")
model = YOLO(str(weights))
model_lock = (
    threading.Lock()
)  # one YOLO instance is not safe to call from several threads

app = FastAPI(title="Urban Sync AI service")


def check_token(authorization: str | None) -> None:
    if TOKEN and not hmac.compare_digest(authorization or "", f"Bearer {TOKEN}"):
        raise HTTPException(401, "Missing or wrong service token.")


@app.get("/v1/health")
def health() -> dict:
    return {"status": "ok", "modelVersion": MODEL_VERSION}


@app.post("/v1/classify")
async def classify(
    request: Request, authorization: str | None = Header(default=None)
) -> dict:
    check_token(authorization)
    body = await request.body()
    if not body or len(body) > MAX_BYTES:
        raise HTTPException(413 if body else 400, "Send one image of at most 10 MB.")
    image = cv2.imdecode(np.frombuffer(body, np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(415, "The body is not a readable image.")

    with model_lock:
        result = model.predict(image, conf=CONF, imgsz=IMGSZ, verbose=False)[0]
    dets = detections(result)
    category, confidence = suggest(dets)
    return {
        "category": category,
        "confidence": confidence,
        "modelVersion": MODEL_VERSION,
        "needsReview": confidence < REVIEW_THRESHOLD,
        "detections": dets,
    }
