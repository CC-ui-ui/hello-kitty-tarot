#!/usr/bin/env python3
"""Batch convert tarot card images to WebP and archive by PRD naming convention."""

from __future__ import annotations

import json
import re
import shutil
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    print("Missing dependency: pip install Pillow")
    sys.exit(1)

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = Path(__file__).resolve().parent / "cards_manifest.json"
SOURCE_DIR = ROOT / "images" / "cards_source"
OUTPUT_DIR = ROOT / "public" / "images" / "cards"
PNG_FALLBACK_DIR = ROOT / "images" / "cards_png"
TARGET_WIDTH = 500
TARGET_HEIGHT = 860
WEBP_QUALITY = 85

# Match source files by id, Chinese name, English name, or loose aliases.
ALIAS_PATTERNS: dict[str, list[str]] = {}


def load_manifest() -> dict:
    with MANIFEST.open(encoding="utf-8") as f:
        return json.load(f)


def build_alias_map(manifest: dict) -> dict[str, str]:
    alias_map: dict[str, str] = {}

    def add(card_id: str, *labels: str) -> None:
        for label in labels:
            key = normalize(label)
            if key:
                alias_map[key] = card_id

    for group in ("major", "wands", "cups", "swords", "pentacles"):
        for card in manifest["cards"][group]:
            card_id = card["id"]
            number = card["number"]
            name_cn = card["nameCN"]
            name_en = card["nameEN"]
            add(
                card_id,
                card_id,
                card_id.replace("_", "-"),
                name_cn,
                name_en,
                name_en.lower(),
                re.sub(r"^the\s+", "", name_en, flags=re.I),
                f"{group}_{number:02d}" if group != "major" else f"major_{number:02d}",
            )
            if group == "major":
                add(card_id, f"{number:02d}", str(number), f"大{number:02d}", f"大{number}")

    back = manifest["back"]
    add(back["id"], back["id"], back["nameCN"], back["nameEN"], "back", "cardback", "牌背")

    return alias_map


def normalize(value: str) -> str:
    value = value.strip().lower()
    value = Path(value).stem.lower()
    value = re.sub(r"[\s_\-]+", "", value)
    value = re.sub(r"[^a-z0-9\u4e00-\u9fff]", "", value)
    return value


def match_card_id(filename: str, alias_map: dict[str, str]) -> str | None:
    stem = Path(filename).stem
    candidates = [
        normalize(stem),
        normalize(re.sub(r"^\d+[._-]", "", stem)),
        normalize(re.sub(r"[_-]\d+$", "", stem)),
    ]
    for candidate in candidates:
        if candidate in alias_map:
            return alias_map[candidate]
    return None


def resize_cover(image: Image.Image, width: int, height: int) -> Image.Image:
    src_w, src_h = image.size
    scale = max(width / src_w, height / src_h)
    resized = image.resize((round(src_w * scale), round(src_h * scale)), Image.Resampling.LANCZOS)
    left = (resized.width - width) // 2
    top = (resized.height - height) // 2
    return resized.crop((left, top, left + width, top + height))


def convert_one(source: Path, target_id: str) -> dict:
    with Image.open(source) as img:
        img = img.convert("RGBA")
        processed = resize_cover(img, TARGET_WIDTH, TARGET_HEIGHT)

        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        PNG_FALLBACK_DIR.mkdir(parents=True, exist_ok=True)

        webp_path = OUTPUT_DIR / f"{target_id}.webp"
        png_path = PNG_FALLBACK_DIR / f"{target_id}.png"

        processed.save(webp_path, "WEBP", quality=WEBP_QUALITY, method=6)
        processed.save(png_path, "PNG", optimize=True)

        return {
            "id": target_id,
            "source": str(source.name),
            "webp": str(webp_path.relative_to(ROOT)),
            "png": str(png_path.relative_to(ROOT)),
            "size": processed.size,
            "webp_bytes": webp_path.stat().st_size,
        }


def main() -> int:
    manifest = load_manifest()
    alias_map = build_alias_map(manifest)

    if not SOURCE_DIR.exists():
        SOURCE_DIR.mkdir(parents=True, exist_ok=True)
        print(f"Created source folder: {SOURCE_DIR}")
        print("Put original PNG/JPG files there, then run this script again.")
        return 0

    sources = [
        p
        for p in sorted(SOURCE_DIR.iterdir())
        if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
    ]

    if not sources:
        print(f"No source images found in {SOURCE_DIR}")
        return 1

    matched: dict[str, Path] = {}
    unmatched: list[str] = []

    for source in sources:
        card_id = match_card_id(source.name, alias_map)
        if not card_id:
            unmatched.append(source.name)
            continue
        if card_id in matched:
            print(f"Warning: duplicate match for {card_id}: {matched[card_id].name} and {source.name}")
        matched[card_id] = source

    results = []
    for card_id, source in sorted(matched.items()):
        print(f"Processing {source.name} -> {card_id}.webp")
        results.append(convert_one(source, card_id))

    report = {
        "processed": len(results),
        "expected": 79,
        "missing": [],
        "unmatched": unmatched,
        "files": results,
        "total_webp_bytes": sum(item["webp_bytes"] for item in results),
    }

    expected_ids = [card["id"] for group in manifest["cards"].values() for card in group]
    expected_ids.append(manifest["back"]["id"])
    report["missing"] = [card_id for card_id in expected_ids if card_id not in matched]

    report_path = ROOT / "images" / "cards_report.json"
    with report_path.open("w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    print()
    print(f"Done: {report['processed']}/79 files processed")
    print(f"Output WebP: {OUTPUT_DIR}")
    print(f"Output PNG fallback: {PNG_FALLBACK_DIR}")
    print(f"Report: {report_path}")
    print(f"Total WebP size: {report['total_webp_bytes'] / 1024 / 1024:.2f} MB")

    if unmatched:
        print("\nUnmatched source files:")
        for name in unmatched:
            print(f"  - {name}")

    if report["missing"]:
        print("\nMissing cards:")
        for card_id in report["missing"]:
            print(f"  - {card_id}")

    return 0 if not report["missing"] and not unmatched else 2


if __name__ == "__main__":
    raise SystemExit(main())
