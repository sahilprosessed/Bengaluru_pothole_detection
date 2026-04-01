"""
Data augmentation utilities for pothole/crack images.
Used for expanding training data to handle lighting, texture, and weather variations.
"""
import random
from PIL import Image, ImageEnhance, ImageFilter
from typing import List, Tuple


def augment_image(image: Image.Image) -> List[Tuple[Image.Image, str]]:
    """Apply a set of augmentations and return augmented images with labels."""
    augmented = []

    # 1. Brightness variation (simulate lighting differences)
    for factor in [0.5, 0.7, 1.3, 1.5]:
        enhancer = ImageEnhance.Brightness(image)
        aug = enhancer.enhance(factor)
        augmented.append((aug, f"brightness_{factor}"))

    # 2. Contrast variation
    for factor in [0.6, 1.4]:
        enhancer = ImageEnhance.Contrast(image)
        aug = enhancer.enhance(factor)
        augmented.append((aug, f"contrast_{factor}"))

    # 3. Rotation (small angles for road perspective variation)
    for angle in [-10, -5, 5, 10]:
        aug = image.rotate(angle, expand=False, fillcolor=(128, 128, 128))
        augmented.append((aug, f"rotate_{angle}"))

    # 4. Horizontal flip
    aug = image.transpose(Image.FLIP_LEFT_RIGHT)
    augmented.append((aug, "flip_horizontal"))

    # 5. Gaussian blur (simulate motion blur / poor camera)
    aug = image.filter(ImageFilter.GaussianBlur(radius=2))
    augmented.append((aug, "gaussian_blur"))

    # 6. Add simulated rain/noise effect
    aug = _add_noise(image)
    augmented.append((aug, "noise"))

    return augmented


def _add_noise(image: Image.Image) -> Image.Image:
    """Add random noise to simulate weather degradation."""
    import numpy as np
    arr = np.array(image).astype(float)
    noise = np.random.normal(0, 15, arr.shape)
    arr = np.clip(arr + noise, 0, 255).astype("uint8")
    return Image.fromarray(arr)


def random_augment(image: Image.Image) -> Image.Image:
    """Apply a single random augmentation."""
    ops = [
        lambda img: ImageEnhance.Brightness(img).enhance(random.uniform(0.5, 1.5)),
        lambda img: ImageEnhance.Contrast(img).enhance(random.uniform(0.6, 1.4)),
        lambda img: img.rotate(random.randint(-15, 15), fillcolor=(128, 128, 128)),
        lambda img: img.transpose(Image.FLIP_LEFT_RIGHT),
        lambda img: img.filter(ImageFilter.GaussianBlur(radius=random.uniform(0.5, 2.5))),
    ]
    return random.choice(ops)(image)
