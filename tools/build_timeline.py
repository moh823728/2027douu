#!/usr/bin/env python3
"""يولّد assets/js/timeline.js من ملف assets/audio/song.mp3.

- يقرأ المدة الفعلية للأغنية عبر ffprobe.
- يوزّع أسطراً تجريبية (lyric) وذكريات (memory) على مدة الأغنية —
  هذه tiempos مبدئية فقط؛ اضبطها يدوياً أو بوضع المزامنة ?sync=1.
- OFFSET_MS: إزاحة عامة بالمللي ثانية — موجبة = العناصر تظهر أبكر.

تشغيل:  python tools/build_timeline.py
ثم عدّل النصوص/الأوقات في assets/js/timeline.js كما تشاء.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "assets" / "audio" / "song.mp3"
OUT = ROOT / "assets" / "js" / "timeline.js"


def duration() -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(AUDIO)],
        capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("ffprobe فشل — تأكد أن song.mp3 موجود وأن ffmpeg مثبت.")
    return float(r.stdout.strip())


def build_items(dur: float):
    """هيكل أولي: مقدمة + مقاطع كل ~13ث + 4 ذكريات موزعة."""
    items = []
    lyric_texts = [
        "هنا تبدأ حكايتنا", "والكلمات تمشي مع اللحن", "كل سطر يذكرنا بيوم",
        "والصورة تحكي ما لا يوصف", "نغوص في الذكريات معاً", "والأغنية لا تتوقف",
        "كل ذكرى لها وقتها", "ونحن نمشي نحو النهاية", "وهذا آخر ما نكتب",
        "لكل عام وأنتم بخير",
    ]
    mem_times = [dur * f for f in (0.22, 0.42, 0.62, 0.82)]
    mem_i = 0
    t = 6.0
    li = 0
    while t < dur - 8:
        if mem_i < len(mem_times) and t >= mem_times[mem_i]:
            items.append({
                "time": round(t, 1), "type": "memory",
                "src": f"./assets/memories/{mem_i + 1:03d}.jpg",
                "caption": f"ذكرى رقم {mem_i + 1}",
            })
            mem_i += 1
            t += 5.0
            continue
        items.append({"time": round(t, 1), "type": "lyric",
                      "text": lyric_texts[li % len(lyric_texts)]})
        li += 1
        t += 13.0
    return items


def main():
    dur = duration()
    items = build_items(dur)
    body = json.dumps(items, ensure_ascii=False, indent=2)
    # timeline.js قابل للتعديل اليدوي — لا تستبدله بالسكربت إلا بعد نسخه
    OUT.write_text(
        "// الوقت بالثواني من بداية الأغنية. عُدّل النصوص والأوقات يدوياً.\n"
        "// OFFSET_MS: إزاحة عامة بالمللي ثانية — موجبة = العناصر تظهر أبكر.\n"
        "// اضبطها بدقة عبر ?sync=1 في المتصفح ثم انسخ القيمة إلى هنا.\n"
        "window.TIMELINE_OFFSET_MS = 0;\n"
        "window.TIMELINE = " + body + ";\n",
        encoding="utf-8")
    print(f"المدة: {dur:.1f}ث | عناصر: {len(items)} | كُتب: {OUT}")
    print("التالي: افتح http://localhost:8000/secret.html?sync=1&seek=30 للضبط.")


if __name__ == "__main__":
    main()
