#!/usr/bin/env python3
"""Sync deployable assets into public/ (web root only)."""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
CARDS_SRC = ROOT / "images" / "cards"
CARDS_DST = PUBLIC / "images" / "cards"


def main() -> int:
    if not PUBLIC.is_dir():
        print(f"Missing public directory: {PUBLIC}")
        return 1

    required = [
        PUBLIC / "index.html",
        PUBLIC / "css" / "style.css",
        PUBLIC / "js" / "app.js",
    ]
    missing = [p for p in required if not p.is_file()]
    if missing:
        print("Public web root incomplete. Missing:")
        for p in missing:
            print(f"  - {p.relative_to(ROOT)}")
        return 1

    if not CARDS_SRC.is_dir():
        print(f"No card images at {CARDS_SRC}")
        print("Run process_cards.py first, then prepare_public.py")
        return 1

    CARDS_DST.mkdir(parents=True, exist_ok=True)
    count = 0
    for src in CARDS_SRC.glob("*.webp"):
        shutil.copy2(src, CARDS_DST / src.name)
        count += 1

    print(f"Synced {count} card WebP files -> {CARDS_DST.relative_to(ROOT)}")
    print(f"Serve with: cd public && py -3 -m http.server 8080 --bind 127.0.0.1")
    return 0


if __name__ == "__main__":
    sys.exit(main())
