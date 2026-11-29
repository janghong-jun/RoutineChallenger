#!/usr/bin/env python3
"""Windows Segoe UI → Android VectorDrawable (스플래시 워드마크)."""
from __future__ import annotations

import sys
from pathlib import Path

from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


def path_from_recording(recording: list, offset_x: float, offset_y: float, scale: float) -> str:
    parts: list[str] = []
    for op, args in recording:
        if op == "moveTo":
            x, y = args[0]
            parts.append(f"M{x * scale + offset_x:.2f},{offset_y - y * scale:.2f}")
        elif op == "lineTo":
            x, y = args[0]
            parts.append(f"L{x * scale + offset_x:.2f},{offset_y - y * scale:.2f}")
        elif op == "qCurveTo":
            (x1, y1), (x2, y2) = args[0], args[1]
            parts.append(
                f"Q{x1 * scale + offset_x:.2f},{offset_y - y1 * scale:.2f} "
                f"{x2 * scale + offset_x:.2f},{offset_y - y2 * scale:.2f}"
            )
        elif op == "curveTo":
            (x1, y1), (x2, y2), (x3, y3) = args[0], args[1], args[2]
            parts.append(
                f"C{x1 * scale + offset_x:.2f},{offset_y - y1 * scale:.2f} "
                f"{x2 * scale + offset_x:.2f},{offset_y - y2 * scale:.2f} "
                f"{x3 * scale + offset_x:.2f},{offset_y - y3 * scale:.2f}"
            )
        elif op == "closePath":
            parts.append("Z")
    return " ".join(parts)


def measure_text(font: TTFont, text: str, scale: float, tracking: float) -> float:
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    width = 0.0
    for ch in text:
        name = cmap.get(ord(ch))
        if not name:
            width += tracking
            continue
        width += glyph_set[name].width * scale + tracking
    if text:
        width -= tracking
    return width


def text_to_path(
    font: TTFont,
    text: str,
    *,
    scale: float,
    center_x: float,
    baseline_y: float,
    tracking: float,
) -> str:
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    total_w = measure_text(font, text, scale, tracking)
    cursor = center_x - total_w / 2
    chunks: list[str] = []

    for ch in text:
        name = cmap.get(ord(ch))
        if not name:
            cursor += tracking
            continue
        rec = RecordingPen()
        glyph_set[name].draw(rec)
        chunks.append(path_from_recording(rec.value, cursor, baseline_y, scale))
        cursor += glyph_set[name].width * scale + tracking

    return " ".join(chunks)


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    out = (
        root
        / "apps"
        / "capacitor"
        / "android"
        / "app"
        / "src"
        / "main"
        / "res"
        / "drawable"
        / "splash_branding_wordmark.xml"
    )

    font_bold = TTFont(r"C:\Windows\Fonts\segoeuib.ttf")
    font_reg = TTFont(r"C:\Windows\Fonts\segoeui.ttf")
    # Android 12 branding: 200×80dp 캔버스(높이를 맞춰야 시스템이 확대하지 않음)
    vw, vh = 200, 80
    cx = vw / 2
    # 미리보기 대비 작은 블록을 캔버스 중앙에 배치
    line1 = text_to_path(
        font_bold,
        "ROUTINE",
        scale=0.0049,
        center_x=cx,
        baseline_y=38,
        tracking=7,
    )
    line2 = text_to_path(
        font_reg,
        "CHALLENGER",
        scale=0.0039,
        center_x=cx,
        baseline_y=52,
        tracking=5,
    )
    dot = "M100,27 m-1.1,0 a1.1,1.1 0 1,1 2.2,0 a1.1,1.1 0 1,1 -2.2,0"

    xml = f"""<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="{vw}dp"
    android:height="{vh}dp"
    android:viewportWidth="{vw}"
    android:viewportHeight="{vh}">
    <path
        android:fillColor="#0D9668"
        android:pathData="{dot}" />
    <path
        android:fillColor="#101418"
        android:pathData="{line1}" />
    <path
        android:fillColor="#6B7280"
        android:pathData="{line2}" />
</vector>
"""
    out.write_text(xml, encoding="utf-8")
    print(f"wrote {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())