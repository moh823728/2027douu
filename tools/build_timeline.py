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


# كلمات «أوعدك» — عايض (ألبوم ثمان آلام 2018)
LYRICS = [
    "أوعدك ببقى أحبك حتى لو صبري خلص",
    "ولو بعادك كان موجع نقسمه نص بنص",
    "جدد جرحي بسؤالك بس حبيبي لا تخف",
    "ما درى لو راح عمري برجع أعيدك سلف",
    "علم اللي ما يعرفك إيش بوجودك فرق",
    "قلهم لا غلا بروحي وإنك أجمل ما انخلق",
    "لأجل هذا من الطبيعي إني أبكيك بأنين",
    "عمركم شفتوا مفارق ما كسره خوف الحنين",
    "وش أقول وإنت شايف حالتي أصعب كثير",
    "اتفقنا فالمواجع واختلفنا بالمصير",
    "رح تطمن مالي غيرك إنت حبك للأبد",
    "ما تفرقنا مسافة وإحنا روحين بجسد",
    "ضمني وبكذب وأكذب نقي تاريخ واسم",
    "خل نتخيل لقانا وراح أصدق وأبتسم",
    "هاك قلبي ولا تحاتي وعطني منك أي شي",
    "خذ سنيني وذكرياتي واعتبرني فيك حي",
]
MEM_AFTER = {3: 1, 7: 2, 11: 3, 15: 4}  # بعد أي سطر تظهر ذكرى
MEM_CAPTIONS = ["ذكرانا الأولى", "يوم لا يُنسى", "لحظة غاب فيها الزمن", "إلى اللقاء القادم"]


def build_items(dur: float):
    """يوزّع الكلمات على مدة الأغنية بنسبة طول كل سطر — توقيت تقريبي."""
    # البداية 21.5ث: أول وادي طاقة مكتشف = دخول الغناء بعد المقدمة
    start, end = 21.5, dur - 14.0
    words = [len(l.split()) for l in LYRICS]
    gaps = len(MEM_AFTER) * 7.5
    window = (end - start) - gaps
    total = sum(words)
    items, t = [], start
    for i, line in enumerate(LYRICS):
        d = window * words[i] / total
        items.append({"time": round(t, 1), "type": "lyric", "text": line})
        t += d
        if i in MEM_AFTER:
            n = MEM_AFTER[i]
            items.append({"time": round(t + 1.5, 1), "type": "memory",
                          "src": f"./assets/memories/{n:03d}.jpg",
                          "caption": MEM_CAPTIONS[n - 1]})
            t += 7.5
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
