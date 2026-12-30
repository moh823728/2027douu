#!/usr/bin/env python3
"""حوّل ملف LRC ‏([mm:ss.xx]) إلى مسودة timeline.js متوافقة مع secret-page-v3.

الاستخدام:
    python tools/lrc_to_timeline.py song.lrc                 # مسودة جديدة
    python tools/lrc_to_timeline.py song.lrc --offset 3.5     # إزاحة زمنية (ثوانٍ)
    python tools/lrc_to_timeline.py song.lrc --keep-memories  # إبقاء عناصر memory من timeline.js الحالي
    python tools/lrc_to_timeline.py song.lrc --out assets/js/timeline.js --keep-memories

ملاحظات:
- --offset موجب يؤخر كل الأزمنة (ي suit نسخ أغنية تبدأ متأخرة عن المرجع).
- العناصر التي تحمل وسوماً موسيقية فقط [ti:] [ar:] [offset] تُتجاهل.
- السطر الذي فيه أكثر من طابع زمني يأخذ أول طابع فقط.
"""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TIMELINE_JS = ROOT / "assets" / "js" / "timeline.js"

def parse_lrc(path):
    items = []
    tag_re = re.compile(r"\[(\d+):(\d+(?:\.\d+)?)\]")
    for raw in Path(path).read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line:
            continue
        stamps = tag_re.findall(line)
        if not stamps:
            continue  # metadata like [ti:] [ar:] or plain text
        m, s = stamps[0]
        t = int(m) * 60 + float(s)
        # احذف كل الطوابع الزمنية من النص
        text = tag_re.sub("", line).strip()
        if text:
            items.append({"time": round(t, 2), "type": "lyric", "text": text})
    # إزالة التكرار: نفس الوقت + نفس النص
    seen, out = set(), []
    for it in items:
        k = (it["time"], it["text"])
        if k not in seen:
            seen.add(k); out.append(it)
    return out

def load_existing(path):
    """يقرأ timeline.js الحالي ويعيد عناصر memory فقط."""
    if not path.exists():
        return []
    src = path.read_text(encoding="utf-8")
    m = re.search(r"window\.TIMELINE\s*=\s*(\[.*?\])\s*;", src, re.S)
    if not m:
        return []
    try:
        arr = json.loads(m.group(1))
    except json.JSONDecodeError:
        # fallback: استخرج كائنات memory يدوياً
        return [dict(time=float(x), type="memory", src=s, caption=c)
                for x, s, c in re.findall(
                    r'"time":\s*([\d.]+)[^}]*?"type":\s*"memory"[^}]*?"src":\s*"([^"]*)"[^}]*?"caption":\s*"([^"]*)"',
                    m.group(1))]
    return [x for x in arr if x.get("type") == "memory"]

def main():
    ap = argparse.ArgumentParser(description="LRC → timeline.js draft (secret-page-v3)")
    ap.add_argument("lrc", help="ملف LRC")
    ap.add_argument("--offset", type=float, default=0.0,
                    help="إزاحة بالثواني تُضاف لكل الأزمنة (موجب = تأخير)")
    ap.add_argument("--keep-memories", action="store_true",
                    help="الإبقاء على عناصر memory من timeline.js الحالي ودمجها")
    ap.add_argument("--timeline", default=str(TIMELINE_JS),
                    help="مسار timeline.js الحالي لقراءة الذكريات")
    ap.add_argument("--out", default=str(ROOT / "assets" / "js" / "timeline.draft.js"),
                    help="ملف الإخراج (افتراضي: timeline.draft.js)")
    a = ap.parse_args()

    lyrics = parse_lrc(a.lrc)
    if not lyrics:
        sys.exit("لا توجد أسطر صالحة في ملف LRC")

    memories = load_existing(Path(a.timeline)) if a.keep_memories else []

    off = a.offset
    for it in lyrics + memories:
        it["time"] = round(it["time"] + off, 2)
    items = sorted(lyrics + memories, key=lambda x: x["time"])

    out = Path(a.out)
    out.write_text(
        "// وُلّد من LRC عبر tools/lrc_to_timeline.py — راجعه قبل الاستخدام.\n"
        "// الوقت بالثواني من بداية الأغنية. OFFSET: إزاحة عامة بالثواني (موجب = تأخير).\n"
        "// ملاحظة: --offset خُبز داخل الأزمنة مباشرة، لذا OFFSET=0 هنا.\n"
        "window.OFFSET = 0;\n"
        "window.TIMELINE = [\n"
        + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in items)
        + "\n];\n",
        encoding="utf-8")

    print(f"أسطر: {len(lyrics)} | ذكريات محفوظة: {len(memories)} | offset: {off:+.2f}s")
    print(f"كتب: {out}")
    print("لتفعيله: انسخه إلى assets/js/timeline.js أو مرّر --out assets/js/timeline.js")

if __name__ == "__main__":
    main()
