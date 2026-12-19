# Models

Every model the project uses, with its version and licence (AGENTS.md section 3).

| Model | Version (`modelVersion`) | Source | Licence | Used by |
|---|---|---|---|---|
| YOLOv11-L C&D waste detector | `zenodo-17447590-yolov11l` | [Zenodo record 17447590](https://zenodo.org/records/17447590), file `weights/YOLOv11l.pt` | CC BY 4.0 | `infer.py`, `app/main.py` (`POST /v1/classify`) |
| Ultralytics (runtime, not a model) | 8.4.249 | [ultralytics/ultralytics](https://github.com/ultralytics/ultralytics) | AGPL-3.0: keep the project's source open | `infer.py`, `app/main.py` |

## Waste detector

- Classes: Brick, Concrete, PlasticBottle, Reinforcement, Timber, mapped to `brickCeramic`, `concreteRubble`, `plastic`, `metal` and `wood`. It cannot detect e-waste.
- Image size: the checkpoint was trained at 960 px. We run it at 640 px (`IMGSZ` in `infer.py`): on `brick_converted.jpg`, 640 px found three bricks at up to 82%, and 960 px found two "Concrete" boxes at 54%. That is one photo, not an evaluation. Pick the size with the evaluation set.
- Detections below 25% confidence (`CONF`) are dropped. A photo-level suggestion below `CONFIDENCE_THRESHOLD` (default 0.5) goes to manual review.

## Running the AI service

```
cd model
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # on macOS or Linux: .venv/bin/python
.venv/Scripts/python -m uvicorn app.main:app --port 8000
```

Then set `AI_SERVICE_URL=http://localhost:8000` in `backend/.env` and restart the backend.
