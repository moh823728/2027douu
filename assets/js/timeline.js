// الوقت بالثواني من بداية الأغنية. أضف أي عدد من العناصر، والترتيب يتم تلقائياً.
// lyric: { time, type:"lyric", text, words?:[وقت كل كلمة] }
// memory: { time, type:"memory", src, caption? }
window.TIMELINE = [
  { time: 1,  type: "lyric",  text: "اكتب هنا السطر الأول من أغنيتك" },
  { time: 6,  type: "lyric",  text: "وهنا يأتي السطر الثاني" },
  { time: 11, type: "memory", src: "./assets/memories/001.jpg", caption: "ذكرانا الأولى" },
  { time: 17, type: "lyric",  text: "ثم تستمر الكلمات تحت الصورة" },
  { time: 22, type: "lyric",  text: "كلمة بعد كلمة مع اللحن" },
  { time: 27, type: "memory", src: "./assets/memories/002.jpg", caption: "يوم لا يُنسى" },
  { time: 33, type: "lyric",  text: "وبعد الصورة يُكتب كلام جديد" },
  { time: 38, type: "lyric",  text: "والصفحة تنزل معه وحدها" }
];
