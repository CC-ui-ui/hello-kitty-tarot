#!/usr/bin/env python3
"""Generate public/js/tarot-data.js from cards_manifest.json + tarot_meanings_manual.md."""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = Path(__file__).resolve().parent / "cards_manifest.json"
MANUAL = Path(__file__).resolve().parent / "tarot_meanings_manual.md"
OUTPUT = ROOT / "public" / "js" / "tarot-data.js"

ELEMENTS = {
    "major": None,
    "wands": "fire",
    "cups": "water",
    "swords": "air",
    "pentacles": "earth",
}

SUIT_TO_TYPE = {
    "权杖": "wands",
    "圣杯": "cups",
    "宝剑": "swords",
    "星币": "pentacles",
}

COURT_NUMBERS = {
    "侍从": 11,
    "Page": 11,
    "骑士": 12,
    "Knight": 12,
    "王后": 13,
    "Queen": 13,
    "国王": 14,
    "King": 14,
}


def split_keywords(text: str) -> list[str]:
    parts = re.split(r"[、,，/]", text)
    return [p.strip() for p in parts if p.strip()]


def build_meaning(name_cn: str, orientation: str, keyword_str: str, card_id: str) -> str:
    kws = split_keywords(keyword_str)
    lead = f"{name_cn}{orientation}：{keyword_str}。"
    idx = sum(ord(c) for c in card_id + orientation) % 3
    if orientation == "正位":
        tails = [
            f"能量顺畅显化，{kws[0] if kws else '核心主题'}成为理解此牌的关键。",
            f"宜围绕{'、'.join(kws[:2]) if len(kws) >= 2 else (kws[0] if kws else '当下课题')}展开思考与行动。",
            f"牌面鼓励信任{'与'.join(kws[:2]) if len(kws) >= 2 else (kws[0] if kws else '直觉')}带来的指引。",
        ]
    else:
        tails = [
            f"能量受阻或延迟，需留意{kws[0] if kws else '潜在阻碍'}方面的过度或不足。",
            f"可能表现为{'、'.join(kws[:2]) if len(kws) >= 2 else (kws[0] if kws else '内在冲突')}，宜先内省再行动。",
            f"逆位并非凶兆，而是提醒在{kws[0] if kws else '相关议题'}上需要调整节奏与期待。",
        ]
    return lead + tails[idx]


def parse_minor_number(rest: str) -> int:
    rest = rest.strip()
    if rest in ("Ace", "王牌"):
        return 1
    if rest.isdigit():
        return int(rest)
    for key, num in COURT_NUMBERS.items():
        if key in rest:
            return num
    raise ValueError(f"Unknown minor number: {rest}")


def parse_manual(text: str) -> dict[str, tuple[list, list, str, str]]:
    """Parse markdown manual -> card_id -> (upright_kw, reversed_kw, upright_meaning, reversed_meaning)."""
    results: dict[str, tuple] = {}
    lines = text.splitlines()
    i = 0

    while i < len(lines):
        line = lines[i].strip()

        major_match = re.match(r"^## (\d+) · (.+?) ", line)
        minor_match = re.match(r"^### (权杖|圣杯|宝剑|星币) (.+)$", line)

        if major_match or minor_match:
            if major_match:
                num = int(major_match.group(1))
                card_id = f"major_{num:02d}"
            else:
                suit_cn = minor_match.group(1)
                num = parse_minor_number(minor_match.group(2))
                card_id = f"{SUIT_TO_TYPE[suit_cn]}_{num:02d}"

            upright_raw = ""
            reversed_raw = ""
            i += 1
            while i < len(lines):
                s = lines[i].strip()
                if s.startswith("## ") or s.startswith("### ") or s.startswith("# "):
                    break
                orient, content = parse_orientation_line(s)
                if orient == "正位":
                    upright_raw = content
                elif orient == "逆位":
                    reversed_raw = content
                i += 1

            if upright_raw and reversed_raw:
                ukw = split_keywords(upright_raw)[:6]
                rkw = split_keywords(reversed_raw)[:6]
                results[card_id] = (
                    ukw,
                    rkw,
                    build_meaning("", "正位", upright_raw, card_id).lstrip("正位："),
                    build_meaning("", "逆位", reversed_raw, card_id).lstrip("逆位："),
                )
            continue

        i += 1

    return results


def parse_orientation_line(line: str) -> tuple[str | None, str]:
    m = re.match(r"^-\s*\*\*(正位|逆位)\*\*[：:]\s*(.+)$", line)
    if m:
        return m.group(1), m.group(2).strip()
    return None, ""


def attach_name_to_meaning(name_cn: str, meaning: str, orientation: str) -> str:
    if meaning.startswith(name_cn):
        return meaning
    if meaning.startswith(orientation):
        return f"{name_cn}{meaning}"
    return f"{name_cn}{orientation}：{meaning}"


def load_meanings_from_manual() -> dict[str, tuple]:
    if not MANUAL.exists():
        raise FileNotFoundError(f"Missing manual: {MANUAL}")
    raw = parse_manual(MANUAL.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    id_to_name = {}
    for items in manifest["cards"].values():
        for item in items:
            id_to_name[item["id"]] = item["nameCN"]

    enriched = {}
    for cid, (ukw, rkw, um, rm) in raw.items():
        name = id_to_name.get(cid, "")
        enriched[cid] = (
            ukw,
            rkw,
            attach_name_to_meaning(name, um, "正位") if name else um,
            attach_name_to_meaning(name, rm, "逆位") if name else rm,
        )
    return enriched


def main():
    meanings = load_meanings_from_manual()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    cards = []
    missing = []

    for arcana_type, items in manifest["cards"].items():
        for item in items:
            cid = item["id"]
            if cid not in meanings:
                missing.append(cid)
                continue
            ukw, rkw, um, rm = meanings[cid]
            cards.append({
                "id": cid,
                "nameCN": item["nameCN"],
                "nameEN": item["nameEN"],
                "type": arcana_type,
                "number": item["number"],
                "element": ELEMENTS[arcana_type],
                "uprightKeywords": ukw[:6],
                "reversedKeywords": rkw[:6],
                "uprightMeaning": um,
                "reversedMeaning": rm,
                "imageFile": f"{cid}.webp",
            })

    if missing:
        raise SystemExit(f"Manual missing meanings for: {', '.join(missing)}")

    cards.sort(key=lambda c: (c["type"] != "major", c["type"], c["number"]))

    js = "// Auto-generated by scripts/generate_tarot_data.py — do not edit manually\n"
    js += f"// Meanings source: scripts/tarot_meanings_manual.md ({len(cards)} cards)\n"
    js += "const CARD_BACK_ID = 'card_back';\n\n"
    js += "const TAROT_CARDS = " + json.dumps(cards, ensure_ascii=False, indent=2) + ";\n\n"
    js += """const TAROT_BY_ID = Object.fromEntries(TAROT_CARDS.map(c => [c.id, c]));

const MAJOR_ARCANA = TAROT_CARDS.filter(c => c.type === 'major');

function getCardById(id) {
  return TAROT_BY_ID[id] || null;
}

function getRandomCard(excludeIds = []) {
  const pool = TAROT_CARDS.filter(c => !excludeIds.includes(c.id));
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

function getCardImagePath(id, reversed = false) {
  const card = getCardById(id);
  if (!card) return `images/cards/${CARD_BACK_ID}.webp`;
  return `images/cards/${card.imageFile}`;
}
"""

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(js, encoding="utf-8")
    print(f"Generated {len(cards)} cards from manual -> {OUTPUT}")


if __name__ == "__main__":
    main()
