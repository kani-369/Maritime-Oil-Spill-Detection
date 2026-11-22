"""Centralized Class Configuration and Palette for MambaMPD.

Established Semantic Classes (5 classes):
0: Sea Surface
1: Oil Spill
2: Look-alike
3: Ship
4: Land

Display Hex & RGB Palette:
- Sea Surface: #64748B -> RGB(100, 116, 139)
- Oil Spill:   #FF3B30 -> RGB(255, 59, 48)
- Look-alike:  #F5A623 -> RGB(245, 166, 35)
- Ship:        #00B8D9 -> RGB(0, 184, 217)
- Land:        #A66A3F -> RGB(166, 106, 63)
"""

from typing import Dict, Tuple, List
import numpy as np

CLASS_DEFINITIONS = [
    {
        "id": 0,
        "name": "Sea Surface",
        "key": "sea_surface",
        "hex": "#64748B",
        "rgb": (100, 116, 139),
        "rgba": (100, 116, 139, 160),
    },
    {
        "id": 1,
        "name": "Oil Spill",
        "key": "oil_spill",
        "hex": "#FF3B30",
        "rgb": (255, 59, 48),
        "rgba": (255, 59, 48, 230),
    },
    {
        "id": 2,
        "name": "Look-alike",
        "key": "look_alike",
        "hex": "#F5A623",
        "rgb": (245, 166, 35),
        "rgba": (245, 166, 35, 190),
    },
    {
        "id": 3,
        "name": "Ship",
        "key": "ship",
        "hex": "#00B8D9",
        "rgb": (0, 184, 217),
        "rgba": (0, 184, 217, 230),
    },
    {
        "id": 4,
        "name": "Land",
        "key": "land",
        "hex": "#A66A3F",
        "rgb": (166, 106, 63),
        "rgba": (166, 106, 63, 200),
    },
]

CLASS_NAMES: List[str] = [c["name"] for c in CLASS_DEFINITIONS]
CLASS_KEYS: List[str] = [c["key"] for c in CLASS_DEFINITIONS]

# RGB mapping array (5, 3) uint8
CLASS_RGB_MAP: Dict[int, Tuple[int, int, int]] = {c["id"]: c["rgb"] for c in CLASS_DEFINITIONS}
CLASS_RGBA_MAP: Dict[int, Tuple[int, int, int, int]] = {c["id"]: c["rgba"] for c in CLASS_DEFINITIONS}
CLASS_HEX_MAP: Dict[int, str] = {c["id"]: c["hex"] for c in CLASS_DEFINITIONS}


def colorize_indexed_mask(mask_2d: np.ndarray, alpha: int = 255) -> np.ndarray:
    """Convert (H, W) uint8 indexed class mask (values 0-4) into (H, W, 4) RGBA image."""
    h, w = mask_2d.shape
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    for class_id, (r, g, b) in CLASS_RGB_MAP.items():
        match = (mask_2d == class_id)
        rgba[match] = [r, g, b, alpha]
    return rgba


def colorize_indexed_mask_rgb(mask_2d: np.ndarray) -> np.ndarray:
    """Convert (H, W) uint8 indexed class mask (values 0-4) into (H, W, 3) RGB image."""
    h, w = mask_2d.shape
    rgb = np.zeros((h, w, 3), dtype=np.uint8)
    for class_id, color in CLASS_RGB_MAP.items():
        match = (mask_2d == class_id)
        rgb[match] = color
    return rgb
