"""
YOLO Inference Service — supports multiple model variants for comparison.
Uses ultralytics YOLOv8. Falls back to simulated detections if model unavailable.
"""
import os
import time
import uuid
from typing import List, Dict, Tuple
from PIL import Image, ImageDraw, ImageFont
from ..config import settings

# Try to import ultralytics; fallback to simulation if unavailable
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False

# Pothole detection class mapping (for pretrained COCO or fine-tuned models)
POTHOLE_CLASSES = {0: "Pothole", 1: "Crack"}
COCO_ROAD_DAMAGE_CLASSES = {
    0: "Pothole",  # person -> pothole mapping for demo
    1: "Crack",
}

# Model registry
MODEL_REGISTRY = {
    "YOLOv8n": "yolov8n.pt",
    "YOLOv8s": "yolov8s.pt",
    "YOLOv5s": "yolov5su.pt",
}

_loaded_models: Dict[str, object] = {}


def _get_model(model_name: str = "YOLOv8n"):
    """Load and cache a YOLO model."""
    if model_name in _loaded_models:
        return _loaded_models[model_name]

    if not YOLO_AVAILABLE:
        return None

    weight_file = MODEL_REGISTRY.get(model_name, "yolov8n.pt")

    # Check for custom trained weights first
    custom_weights = os.path.join(
        os.path.dirname(__file__), "..", "ml", "weights", f"{model_name}_pothole_best.pt"
    )
    if os.path.exists(custom_weights):
        weight_file = custom_weights

    try:
        model = YOLO(weight_file)
        _loaded_models[model_name] = model
        return model
    except Exception:
        return None


def _simulate_detections(image_path: str) -> List[Dict]:
    """Fallback simulated detections when YOLO is not available."""
    import random
    img = Image.open(image_path)
    w, h = img.size
    num_detections = random.randint(1, 4)
    detections = []
    for _ in range(num_detections):
        bw = random.randint(int(w * 0.05), int(w * 0.25))
        bh = random.randint(int(h * 0.05), int(h * 0.25))
        bx = random.randint(0, max(1, w - bw))
        by = random.randint(0, max(1, h - bh))
        detections.append({
            "damage_type": random.choice(["Pothole", "Crack"]),
            "confidence": round(random.uniform(0.45, 0.95), 3),
            "bbox_x": bx, "bbox_y": by,
            "bbox_width": bw, "bbox_height": bh,
            "area_pixels": bw * bh,
        })
    return detections


def run_inference(
    image_path: str,
    model_name: str = "YOLOv8n",
    conf_threshold: float = None,
) -> Tuple[List[Dict], float]:
    """
    Run YOLO inference on an image.
    Returns (detections_list, inference_time_ms).
    """
    if conf_threshold is None:
        conf_threshold = settings.CONFIDENCE_THRESHOLD

    model = _get_model(model_name)

    if model is None:
        start = time.time()
        detections = _simulate_detections(image_path)
        elapsed = (time.time() - start) * 1000
        return detections, elapsed

    start = time.time()
    results = model(image_path, conf=conf_threshold, iou=settings.IOU_THRESHOLD, verbose=False)
    elapsed = (time.time() - start) * 1000

    detections = []
    for result in results:
        boxes = result.boxes
        if boxes is None:
            continue
        for i in range(len(boxes)):
            xyxy = boxes.xyxy[i].cpu().numpy()
            x1, y1, x2, y2 = xyxy
            bw = x2 - x1
            bh = y2 - y1
            conf = float(boxes.conf[i].cpu().numpy())
            cls_id = int(boxes.cls[i].cpu().numpy())

            # Map class to pothole/crack using trained model classes
            damage_type = POTHOLE_CLASSES.get(cls_id, "Pothole")

            detections.append({
                "damage_type": damage_type,
                "confidence": round(conf, 3),
                "bbox_x": float(x1),
                "bbox_y": float(y1),
                "bbox_width": float(bw),
                "bbox_height": float(bh),
                "area_pixels": float(bw * bh),
            })

    return detections, elapsed


def draw_annotations(image_path: str, detections: List[Dict], output_dir: str = None) -> str:
    """Draw bounding boxes on the image and save annotated version."""
    if output_dir is None:
        output_dir = settings.ANNOTATED_DIR

    img = Image.open(image_path).convert("RGB")
    draw = ImageDraw.Draw(img)

    severity_colors = {
        "Low": "#22c55e",
        "Medium": "#f59e0b",
        "High": "#ef4444",
    }

    for det in detections:
        x, y = det["bbox_x"], det["bbox_y"]
        w, h = det["bbox_width"], det["bbox_height"]
        severity = det.get("severity", "Medium")
        color = severity_colors.get(severity, "#f59e0b")
        label = f'{det["damage_type"]} {det["confidence"]:.0%} [{severity}]'

        # Draw bounding box
        draw.rectangle([x, y, x + w, y + h], outline=color, width=3)

        # Draw label background
        try:
            font = ImageFont.truetype("arial.ttf", 14)
        except (IOError, OSError):
            font = ImageFont.load_default()
        text_bbox = draw.textbbox((x, y - 20), label, font=font)
        draw.rectangle(text_bbox, fill=color)
        draw.text((x, y - 20), label, fill="white", font=font)

    filename = f"annotated_{uuid.uuid4().hex[:8]}.jpg"
    output_path = os.path.join(output_dir, filename)
    img.save(output_path, quality=95)
    return filename


def run_all_models(image_path: str) -> List[Dict]:
    """Run all registered models on an image for comparison."""
    results = []
    for model_name in MODEL_REGISTRY:
        detections, inference_time = run_inference(image_path, model_name)
        # Add severity to each detection
        from .severity import compute_severity_for_detections
        img = Image.open(image_path)
        detections = compute_severity_for_detections(detections, img.size)

        annotated_file = draw_annotations(image_path, detections)

        results.append({
            "model_name": model_name,
            "detections": detections,
            "inference_time_ms": round(inference_time, 2),
            "annotated_image": annotated_file,
            "total_detections": len(detections),
        })
    return results
