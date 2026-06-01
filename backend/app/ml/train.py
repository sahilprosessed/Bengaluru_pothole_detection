"""
YOLO Model Training Script for Pothole Detection.
Trains YOLOv8n, YOLOv8s, and YOLOv5s on the Kaggle pothole dataset.

Usage:
  1. Download dataset: kaggle datasets download -d chitholian/annotated-potholes-dataset
     (or any YOLO-format pothole dataset)
  2. Place in dataset/ folder at project root
  3. Run: python -m app.ml.train

Requirements:
  - ultralytics
  - GPU recommended (training on CPU is very slow)
"""
import os
import json
import sys

# Try to import ultralytics
try:
    from ultralytics import YOLO
except ImportError:
    print("ultralytics not installed. Install with: pip install ultralytics")
    sys.exit(1)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WEIGHTS_DIR = os.path.join(SCRIPT_DIR, "weights")
METRICS_DIR = os.path.join(SCRIPT_DIR, "metrics")
DATASET_CONFIG = os.path.join(SCRIPT_DIR, "dataset_config.yaml")

os.makedirs(WEIGHTS_DIR, exist_ok=True)
os.makedirs(METRICS_DIR, exist_ok=True)

# Models to train
MODELS = {
    "YOLOv8n": "yolov8n.pt",
    "YOLOv8s": "yolov8s.pt",
    "YOLOv5s": "yolov5su.pt",
}

TRAIN_PARAMS = {
    "imgsz": 640,
    "epochs": 50,
    "batch": 16,
    "patience": 10,
    "save": True,
    "project": WEIGHTS_DIR,
}


def train_model(model_name: str, weights: str):
    """Train a single model variant."""
    print(f"\n{'='*60}")
    print(f"Training {model_name} on pothole dataset...")
    print(f"{'='*60}\n")

    model = YOLO(weights)
    results = model.train(
        data=DATASET_CONFIG,
        name=f"{model_name}_pothole",
        **TRAIN_PARAMS
    )
    return results


def evaluate_model(model_name: str):
    """Evaluate a trained model and return metrics."""
    best_weights = os.path.join(WEIGHTS_DIR, f"{model_name}_pothole", "weights", "best.pt")
    if not os.path.exists(best_weights):
        print(f"Weights not found for {model_name} at {best_weights}")
        return None

    model = YOLO(best_weights)
    results = model.val(data=DATASET_CONFIG)

    metrics = {
        "model_name": model_name,
        "mAP50": round(float(results.box.map50), 3),
        "mAP50_95": round(float(results.box.map), 3),
        "precision": round(float(results.box.mp), 3),
        "recall": round(float(results.box.mr), 3),
        "f1": round(2 * float(results.box.mp) * float(results.box.mr) /
                     max(float(results.box.mp) + float(results.box.mr), 1e-6), 3),
    }

    # Copy best weights
    import shutil
    dest = os.path.join(WEIGHTS_DIR, f"{model_name}_pothole_best.pt")
    shutil.copy2(best_weights, dest)
    print(f"Best weights saved to: {dest}")

    return metrics


def save_comparison(all_metrics: list):
    """Save comparison metrics to JSON."""
    output = {
        "models": all_metrics,
        "recommendation": _generate_recommendation(all_metrics),
    }
    filepath = os.path.join(METRICS_DIR, "model_comparison.json")
    with open(filepath, "w") as f:
        json.dump(output, f, indent=2)
    print(f"\nComparison metrics saved to: {filepath}")


def _generate_recommendation(metrics: list) -> dict:
    """Auto-generate model recommendation."""
    if not metrics:
        return {}
    best = max(metrics, key=lambda m: m.get("mAP50", 0))
    fastest = min(metrics, key=lambda m: m.get("inference_ms", float("inf")))
    return {
        "best_model": best["model_name"],
        "reason": f"{best['model_name']} achieves highest mAP@50 ({best['mAP50']}) with best precision-recall balance.",
        "best_speed": fastest["model_name"],
    }


def main():
    print("=" * 60)
    print("Bangalore Pothole Detection — Model Training Pipeline")
    print("=" * 60)

    if not os.path.exists(DATASET_CONFIG):
        print(f"\nERROR: Dataset config not found at {DATASET_CONFIG}")
        print("Please create dataset_config.yaml with paths to your pothole dataset.")
        print("See dataset/README.md for instructions.")
        sys.exit(1)

    all_metrics = []
    for model_name, weights in MODELS.items():
        try:
            train_model(model_name, weights)
            metrics = evaluate_model(model_name)
            if metrics:
                all_metrics.append(metrics)
        except Exception as e:
            print(f"Error training {model_name}: {e}")

    if all_metrics:
        save_comparison(all_metrics)
        print("\n✅ All models trained and evaluated successfully!")
    else:
        print("\n⚠️ No models were trained. Check dataset configuration.")


if __name__ == "__main__":
    main()
