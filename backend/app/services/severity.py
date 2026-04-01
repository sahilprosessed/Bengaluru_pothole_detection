"""
Severity computation and priority ranking engine.
"""
from typing import List, Dict, Tuple


def compute_severity(
    bbox_width: float,
    bbox_height: float,
    image_width: float,
    image_height: float,
    confidence: float,
) -> Tuple[str, float]:
    """
    Compute severity level based on damage area ratio and confidence.

    Severity Logic:
    - area_ratio = (bbox_area / image_area)
    - If area_ratio > 0.08 and confidence > 0.6  →  HIGH
    - If area_ratio > 0.03 and confidence > 0.4  →  MEDIUM
    - Otherwise → LOW

    Priority Score = severity_weight × confidence × (1 + area_ratio × 10)
    """
    bbox_area = bbox_width * bbox_height
    image_area = image_width * image_height
    area_ratio = bbox_area / max(image_area, 1)

    if area_ratio > 0.08 and confidence > 0.6:
        severity = "High"
        severity_weight = 3.0
    elif area_ratio > 0.03 and confidence > 0.4:
        severity = "Medium"
        severity_weight = 2.0
    else:
        severity = "Low"
        severity_weight = 1.0

    priority_score = round(severity_weight * confidence * (1 + area_ratio * 10), 3)

    return severity, priority_score


def compute_severity_for_detections(
    detections: List[Dict],
    image_size: Tuple[int, int],
) -> List[Dict]:
    """Enrich a list of detections with severity and priority_score."""
    img_w, img_h = image_size
    for det in detections:
        severity, priority = compute_severity(
            det["bbox_width"], det["bbox_height"],
            img_w, img_h, det["confidence"]
        )
        det["severity"] = severity
        det["priority_score"] = priority
    return detections


def compute_repair_priority(
    severity: str,
    traffic_level: int = 5,
    confidence: float = 0.5,
    area_ratio: float = 0.05,
) -> float:
    """
    Compute overall repair priority for a damage report.
    High severity + high traffic → highest priority.
    """
    severity_map = {"High": 3.0, "Medium": 2.0, "Low": 1.0}
    severity_weight = severity_map.get(severity, 1.0)
    traffic_factor = traffic_level / 10.0
    return round(severity_weight * (1 + traffic_factor) * confidence * (1 + area_ratio * 5), 3)
