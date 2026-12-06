"""
WCAG 2.2 Color Contrast Calculator & Closest Accessible Shade Solver.

Parses foreground/background colors from axe-core failure summaries (hex or rgb)
and computes the nearest hue-preserving accessible hex values passing 4.5:1 (AA),
3.0:1 (AA Large), and 7.0:1 (AAA).
"""

import re
import colorsys
from typing import Any, Dict, Optional, Tuple


HEX_RE = re.compile(r"#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")
RGB_RE = re.compile(r"rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})")


def _srgb_channel(c_255: int) -> float:
    c = max(0, min(255, c_255)) / 255.0
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def relative_luminance(rgb: Tuple[int, int, int]) -> float:
    r, g, b = rgb
    return 0.2126 * _srgb_channel(r) + 0.7152 * _srgb_channel(g) + 0.0722 * _srgb_channel(b)


def contrast_ratio(fg: Tuple[int, int, int], bg: Tuple[int, int, int]) -> float:
    l1 = relative_luminance(fg)
    l2 = relative_luminance(bg)
    lighter, darker = (l1, l2) if l1 >= l2 else (l2, l1)
    return round((lighter + 0.05) / (darker + 0.05), 2)


def rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    return "#{:02x}{:02x}{:02x}".format(*[max(0, min(255, v)) for v in rgb])


def hex_to_rgb(hex_str: str) -> Optional[Tuple[int, int, int]]:
    s = hex_str.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(ch * 2 for ch in s)
    if len(s) != 6:
        return None
    try:
        return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)
    except ValueError:
        return None


def find_accessible_foreground(
    fg: Tuple[int, int, int],
    bg: Tuple[int, int, int],
    target_ratio: float = 4.5,
) -> Optional[str]:
    """
    Adjusts lightness in HLS space while keeping hue/saturation close to original
    to find the nearest accessible foreground color meeting target_ratio against bg.
    """
    if contrast_ratio(fg, bg) >= target_ratio:
        return rgb_to_hex(fg)

    r, g, b = [c / 255.0 for c in fg]
    h, l_orig, s = colorsys.rgb_to_hls(r, g, b)
    bg_lum = relative_luminance(bg)

    # Search both darker and lighter directions; pick closest lightness to original
    candidates = []
    for step in range(0, 101):
        test_l = step / 100.0
        nr, ng, nb = colorsys.hls_to_rgb(h, test_l, s)
        test_rgb = (round(nr * 255), round(ng * 255), round(nb * 255))
        if contrast_ratio(test_rgb, bg) >= target_ratio:
            candidates.append((abs(test_l - l_orig), test_rgb))

    # Fallback to grayscale along neutral axis if saturated hue cannot reach AAA
    if not candidates:
        direction_rgb = (0, 0, 0) if bg_lum > 0.179 else (255, 255, 255)
        if contrast_ratio(direction_rgb, bg) >= target_ratio:
            return rgb_to_hex(direction_rgb)
        return None

    candidates.sort(key=lambda item: item[0])
    return rgb_to_hex(candidates[0][1])


def analyze_contrast_from_failure_summary(failure_summary: str) -> Optional[Dict[str, Any]]:
    """
    Extracts foreground and background colors from axe-core's failureSummary text
    and returns computed contrast ratio + AA (4.5:1) / AAA (7.0:1) shade suggestions.
    """
    if not failure_summary:
        return None

    colors_found = []
    for m in HEX_RE.finditer(failure_summary):
        rgb = hex_to_rgb(m.group(0))
        if rgb:
            colors_found.append(rgb)

    if len(colors_found) < 2:
        for m in RGB_RE.finditer(failure_summary):
            colors_found.append((int(m.group(1)), int(m.group(2)), int(m.group(3))))

    if len(colors_found) < 2:
        return None

    fg, bg = colors_found[0], colors_found[1]
    ratio = contrast_ratio(fg, bg)
    aa_fg = find_accessible_foreground(fg, bg, target_ratio=4.5)
    aa_large_fg = find_accessible_foreground(fg, bg, target_ratio=3.0)
    aaa_fg = find_accessible_foreground(fg, bg, target_ratio=7.0)

    return {
        "foreground": rgb_to_hex(fg),
        "background": rgb_to_hex(bg),
        "current_ratio": ratio,
        "passes_aa": ratio >= 4.5,
        "passes_aa_large": ratio >= 3.0,
        "passes_aaa": ratio >= 7.0,
        "suggested_aa_foreground": aa_fg,
        "suggested_aa_large_foreground": aa_large_fg,
        "suggested_aaa_foreground": aaa_fg,
    }
