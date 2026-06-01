"""
Vision inference for pothole detection via OpenRouter (paid models) or OpenAI.
Detection uses multimodal chat completions; annotations drawn locally with Pillow.
"""
import base64
import io
import json
import os
import re
import shutil
import time
import uuid
from typing import List, Dict, Tuple, Optional
from PIL import Image, ImageDraw, ImageFont

from openai import OpenAI

from ..config import settings

PROMPT_PATH = os.path.join(
    os.path.dirname(__file__), "..", "prompts", "pothole_detection_system.txt"
)
ANNOTATION_PROMPT_PATH = os.path.join(
    os.path.dirname(__file__), "..", "prompts", "annotation_image.txt"
)

VALID_DAMAGE_TYPES = {"Pothole", "Crack"}

SEVERITY_COLORS = {
    "Low": "green",
    "Medium": "orange",
    "High": "red",
}

# Paid vision models on OpenRouter (uses account credits — no :free rate limits)
MODEL_REGISTRY = {
    "gpt-5-nano": "openai/gpt-5.4-nano",
    "gpt-4o-mini": "openai/gpt-4o-mini",
    "gemini-flash": "google/gemini-2.5-flash",
}

MODEL_FALLBACKS = [
    "openai/gpt-5.4-nano",
    "openai/gpt-4o-mini",
    "google/gemini-2.5-flash",
]

COMPARISON_MODELS = ["gpt-5-nano", "gpt-4o-mini"]

_client: Optional[OpenAI] = None


class InferenceRateLimitError(Exception):
    """OpenRouter / API rate limit hit."""


class InferenceError(Exception):
    """Vision model inference failed."""


def _is_rate_limit_error(exc: Exception) -> bool:
    text = str(exc).lower()
    return "429" in text or "rate limit" in text


def _using_openrouter() -> bool:
    return "openrouter.ai" in settings.OPENAI_BASE_URL


def _get_client() -> OpenAI:
    global _client
    if _client is None:
        if not settings.OPENAI_API_KEY:
            raise ValueError(
                "OPENAI_API_KEY is not configured. "
                "Set your OpenRouter key (sk-or-v1-...) in .env"
            )
        kwargs = {
            "api_key": settings.OPENAI_API_KEY,
            "base_url": settings.OPENAI_BASE_URL,
        }
        if _using_openrouter():
            kwargs["default_headers"] = {
                "HTTP-Referer": settings.OPENROUTER_HTTP_REFERER,
                "X-Title": settings.OPENROUTER_APP_TITLE,
            }
        _client = OpenAI(**kwargs)
    return _client


def _load_system_prompt() -> str:
    with open(PROMPT_PATH, "r") as f:
        return f.read()


MAX_VISION_SIZE = 1024


def _prepare_image_for_vision(image_path: str) -> Tuple[Image.Image, int, int, int, int]:
    """
    Load image and downscale for vision API if needed.
    Returns (api_image, orig_w, orig_h, api_w, api_h).
    """
    original = Image.open(image_path).convert("RGB")
    orig_w, orig_h = original.size
    if max(orig_w, orig_h) <= MAX_VISION_SIZE:
        return original, orig_w, orig_h, orig_w, orig_h

    scale = MAX_VISION_SIZE / max(orig_w, orig_h)
    api_w = int(orig_w * scale)
    api_h = int(orig_h * scale)
    api_image = original.resize((api_w, api_h), Image.LANCZOS)
    return api_image, orig_w, orig_h, api_w, api_h


def _encode_pil_image(img: Image.Image, fmt: str = "JPEG") -> Tuple[str, str]:
    buffer = io.BytesIO()
    img.save(buffer, format=fmt, quality=90)
    mime = "jpeg" if fmt.upper() == "JPEG" else fmt.lower()
    return base64.b64encode(buffer.getvalue()).decode("utf-8"), mime


def _map_bbox_to_original(
    x: float, y: float, w: float, h: float,
    api_w: int, api_h: int, orig_w: int, orig_h: int,
) -> Tuple[float, float, float, float]:
    if api_w == orig_w and api_h == orig_h:
        return x, y, w, h
    sx = orig_w / api_w
    sy = orig_h / api_h
    return x * sx, y * sy, w * sx, h * sy


def _image_mime(image_path: str) -> str:
    ext = os.path.splitext(image_path)[1].lower().lstrip(".")
    if ext in ("jpg", "jpeg"):
        return "jpeg"
    if ext in ("png", "gif", "webp"):
        return ext
    return "jpeg"


def _parse_model_json(content: str) -> dict:
    content = content.strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        match = re.search(r"```(?:json)?\s*([\s\S]*?)```", content)
        if match:
            return json.loads(match.group(1).strip())
        match = re.search(r"\{[\s\S]*\}", content)
        if match:
            return json.loads(match.group(0))
        raise


def _extract_bbox_fields(item: dict) -> dict:
    bbox = item.get("bbox", item.get("box", {}))
    if isinstance(bbox, list) and len(bbox) >= 4:
        x1, y1, x2, y2 = bbox[:4]
        if x2 > x1 and y2 > y1:
            return {"x": x1, "y": y1, "width": x2 - x1, "height": y2 - y1}
        return {"x": x1, "y": y1, "width": bbox[2], "height": bbox[3]}
    if isinstance(bbox, dict) and bbox:
        if "x1" in bbox or "x2" in bbox:
            return {
                "x": bbox.get("x1", 0),
                "y": bbox.get("y1", 0),
                "width": bbox.get("x2", 0) - bbox.get("x1", 0),
                "height": bbox.get("y2", 0) - bbox.get("y1", 0),
            }
        return bbox
    if any(k in item for k in ("x1", "x2")):
        return {
            "x": item.get("x1", 0),
            "y": item.get("y1", 0),
            "width": item.get("x2", 0) - item.get("x1", 0),
            "height": item.get("y2", 0) - item.get("y1", 0),
        }
    return {
        "x": item.get("x", item.get("bbox_x", 0)),
        "y": item.get("y", item.get("bbox_y", 0)),
        "width": item.get("width", item.get("bbox_width", 0)),
        "height": item.get("height", item.get("bbox_height", 0)),
    }


def _scale_bbox_to_pixels(
    x: float, y: float, w: float, h: float, img_width: int, img_height: int
) -> Tuple[float, float, float, float]:
    """Convert normalized bbox coords (0-1 or 0-1000) to absolute pixels."""
    if max(x, y, w, h) <= 1.0:
        return x * img_width, y * img_height, w * img_width, h * img_height

    out_of_bounds = (
        x > img_width
        or y > img_height
        or x + w > img_width * 1.01
        or y + h > img_height * 1.01
    )
    components_in_1000 = max(x, y, w, h) <= 1000
    large_image = img_width > 1000 or img_height > 1000

    # OpenRouter VL models often return 0-1000 coords even on large images
    if components_in_1000 and (out_of_bounds or large_image):
        return (
            x / 1000 * img_width,
            y / 1000 * img_height,
            w / 1000 * img_width,
            h / 1000 * img_height,
        )

    if out_of_bounds and max(x, y, w, h) <= 100:
        return (
            x / 100 * img_width,
            y / 100 * img_height,
            w / 100 * img_width,
            h / 100 * img_height,
        )

    return x, y, w, h


def _is_valid_detection(
    x: float, y: float, w: float, h: float, img_width: int, img_height: int
) -> bool:
    if w <= 0 or h <= 0:
        return False
    area_ratio = (w * h) / (img_width * img_height)
    if area_ratio > 0.55:
        return False
    if w > img_width * 0.85 and h > img_height * 0.25:
        return False
    if h < img_height * 0.015 and w > img_width * 0.7:
        return False
    return True


def _parse_detections(
    raw: dict,
    api_width: int,
    api_height: int,
    orig_width: int,
    orig_height: int,
    conf_threshold: float,
) -> List[Dict]:
    detections = []
    items = raw.get("detections", raw.get("results", []))
    if not isinstance(items, list):
        return []

    for item in items:
        damage_type = item.get("damage_type", item.get("type", item.get("label", "Pothole")))
        if isinstance(damage_type, str):
            damage_type = damage_type.strip().title()
            if damage_type not in VALID_DAMAGE_TYPES:
                if "crack" in damage_type.lower():
                    damage_type = "Crack"
                else:
                    damage_type = "Pothole"

        confidence = float(item.get("confidence", item.get("score", 0.5)))
        if confidence < conf_threshold:
            continue

        bbox = _extract_bbox_fields(item)
        x = float(bbox.get("x", bbox.get("bbox_x", 0)))
        y = float(bbox.get("y", bbox.get("bbox_y", 0)))
        w = float(bbox.get("width", bbox.get("bbox_width", 0)))
        h = float(bbox.get("height", bbox.get("bbox_height", 0)))

        x, y, w, h = _scale_bbox_to_pixels(x, y, w, h, api_width, api_height)
        x, y, w, h = _map_bbox_to_original(x, y, w, h, api_width, api_height, orig_width, orig_height)

        x = max(0, min(x, orig_width))
        y = max(0, min(y, orig_height))
        w = max(0, min(w, orig_width - x))
        h = max(0, min(h, orig_height - y))

        if w <= 0 or h <= 0:
            continue
        if not _is_valid_detection(x, y, w, h, orig_width, orig_height):
            continue

        detections.append({
            "damage_type": damage_type,
            "confidence": round(confidence, 3),
            "bbox_x": x,
            "bbox_y": y,
            "bbox_width": w,
            "bbox_height": h,
            "area_pixels": w * h,
        })

    return detections


def _build_chat_request(model: str, system_prompt: str, user_text: str, image_b64: str, mime: str, structured: bool) -> dict:
    request_kwargs = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": user_text},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/{mime};base64,{image_b64}",
                            "detail": "high",
                        },
                    },
                ],
            },
        ],
        "temperature": 0.1,
        "max_tokens": 2000,
    }
    if structured:
        request_kwargs["response_format"] = {"type": "json_object"}
    if model.startswith("gpt-5") and settings.OPENAI_REASONING_EFFORT:
        request_kwargs["reasoning_effort"] = settings.OPENAI_REASONING_EFFORT
    return request_kwargs


def _call_vision_model(
    client: OpenAI,
    model: str,
    system_prompt: str,
    user_text: str,
    image_b64: str,
    mime: str,
    max_retries: int = 3,
) -> str:
    last_exc = None
    for attempt in range(max_retries):
        try:
            try:
                response = client.chat.completions.create(
                    **_build_chat_request(model, system_prompt, user_text, image_b64, mime, structured=True)
                )
            except Exception as inner:
                if _is_rate_limit_error(inner):
                    raise
                response = client.chat.completions.create(
                    **_build_chat_request(model, system_prompt, user_text, image_b64, mime, structured=False)
                )
            return response.choices[0].message.content
        except Exception as exc:
            last_exc = exc
            if _is_rate_limit_error(exc) and attempt < max_retries - 1:
                time.sleep(4 * (attempt + 1))
                continue
            raise
    raise last_exc  # pragma: no cover


def run_inference(
    image_path: str,
    model_name: str = None,
    conf_threshold: float = None,
) -> Tuple[List[Dict], float]:
    """
    Run vision inference on an image.
    Returns (detections_list, inference_time_ms).
    """
    if model_name is None:
        model_name = settings.OPENAI_MODEL
    if conf_threshold is None:
        conf_threshold = settings.CONFIDENCE_THRESHOLD

    model = MODEL_REGISTRY.get(model_name, model_name)

    api_image, orig_w, orig_h, api_w, api_h = _prepare_image_for_vision(image_path)

    client = _get_client()
    system_prompt = _load_system_prompt()
    image_b64, mime = _encode_pil_image(api_image)

    user_text = (
        f"Analyze this road surface image ({api_w} x {api_h} pixels). "
        "Detect all visible potholes and cracks. "
        "Return bounding boxes as absolute pixel coordinates (NOT normalized 0-1000). "
        "Use the JSON schema from your instructions."
    )

    models_to_try = [model]
    for fallback in MODEL_FALLBACKS:
        if fallback not in models_to_try:
            models_to_try.append(fallback)

    start = time.time()
    detections = []
    last_error = None
    rate_limited = False

    for round_idx in range(2):  # retry whole model list once after rate-limit wait
        if round_idx == 1 and rate_limited:
            time.sleep(8)

        for attempt_model in models_to_try:
            try:
                content = _call_vision_model(
                    client, attempt_model, system_prompt, user_text, image_b64, mime
                )
                raw = _parse_model_json(content)
                detections = _parse_detections(
                    raw, api_w, api_h, orig_w, orig_h, conf_threshold
                )
                if detections:
                    break
            except Exception as exc:
                last_error = exc
                if _is_rate_limit_error(exc):
                    rate_limited = True
                continue

        if detections:
            break

    elapsed = (time.time() - start) * 1000

    if last_error and not detections:
        if rate_limited:
            raise InferenceRateLimitError(
                "OpenRouter free-tier rate limit reached. Wait ~1 minute and try again."
            )
        raise InferenceError(f"Model detection failed: {last_error}")

    return detections, elapsed


def _draw_annotations_pillow(
    image_path: str, detections: List[Dict], output_dir: str
) -> str:
    """Draw bounding boxes locally with Pillow."""
    img = Image.open(image_path).convert("RGB")
    draw = ImageDraw.Draw(img)
    min_dim = min(img.size)

    stroke = max(4, int(min_dim * 0.004))
    font_size = max(16, int(min_dim * 0.018))
    label_pad = max(4, int(min_dim * 0.003))

    hex_colors = {
        "Low": "#22c55e",
        "Medium": "#f59e0b",
        "High": "#ef4444",
    }

    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except (IOError, OSError):
        font = ImageFont.load_default()

    for det in detections:
        x, y = det["bbox_x"], det["bbox_y"]
        w, h = det["bbox_width"], det["bbox_height"]
        severity = det.get("severity", "Medium")
        color = hex_colors.get(severity, "#f59e0b")
        label = f'{det["damage_type"]} {det["confidence"]:.0%} [{severity}]'

        draw.rectangle([x, y, x + w, y + h], outline=color, width=stroke)

        text_bbox = draw.textbbox((x, y - font_size - label_pad), label, font=font)
        label_top = max(0, y - font_size - label_pad * 2)
        text_bbox = draw.textbbox((x, label_top), label, font=font)
        draw.rectangle(text_bbox, fill=color)
        draw.text((x, label_top), label, fill="white", font=font)

    filename = f"annotated_{uuid.uuid4().hex[:8]}.jpg"
    output_path = os.path.join(output_dir, filename)
    img.save(output_path, quality=95)
    return filename


def _generate_annotated_image_openai(
    image_path: str, detections: List[Dict], output_dir: str
) -> str:
    """Use gpt-image-2 to edit the source photo (direct OpenAI only)."""
    img = Image.open(image_path)
    img_width, img_height = img.size

    with open(ANNOTATION_PROMPT_PATH, "r") as f:
        system_prompt = f.read()

    lines = [
        f"Image size: {img_width} x {img_height} pixels.",
        f"Draw {len(detections)} detection overlay(s):",
    ]
    for i, det in enumerate(detections, 1):
        x, y = int(det["bbox_x"]), int(det["bbox_y"])
        w, h = int(det["bbox_width"]), int(det["bbox_height"])
        severity = det.get("severity", "Medium")
        color = SEVERITY_COLORS.get(severity, "orange")
        label = f'{det["damage_type"]} {det["confidence"]:.0%} [{severity}]'
        lines.append(
            f"{i}. {color} box at x={x}, y={y}, width={w}, height={h}. "
            f'Label: "{label}"'
        )
    full_prompt = f"{system_prompt}\n\n" + "\n".join(lines)

    client = _get_client()
    with open(image_path, "rb") as image_file:
        result = client.images.edit(
            model=settings.OPENAI_IMAGE_MODEL,
            image=image_file,
            prompt=full_prompt,
            quality="high",
        )

    image_b64 = result.data[0].b64_json
    image_bytes = base64.b64decode(image_b64)

    filename = f"annotated_{uuid.uuid4().hex[:8]}.png"
    output_path = os.path.join(output_dir, filename)
    with open(output_path, "wb") as f:
        f.write(image_bytes)
    return filename


def draw_annotations(image_path: str, detections: List[Dict], output_dir: str = None) -> str:
    """Generate an annotated image with bounding boxes around detections."""
    if output_dir is None:
        output_dir = settings.ANNOTATED_DIR

    if not detections:
        filename = f"annotated_{uuid.uuid4().hex[:8]}.jpg"
        shutil.copy(image_path, os.path.join(output_dir, filename))
        return filename

    use_openai = (
        settings.ANNOTATION_BACKEND == "openai"
        and not _using_openrouter()
    )
    if use_openai:
        try:
            return _generate_annotated_image_openai(image_path, detections, output_dir)
        except Exception:
            pass

    return _draw_annotations_pillow(image_path, detections, output_dir)


def run_all_models(image_path: str) -> List[Dict]:
    """Run comparison vision models on an image."""
    results = []
    for model_name in COMPARISON_MODELS:
        detections, inference_time = run_inference(image_path, model_name)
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
