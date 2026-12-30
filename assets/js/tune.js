// وضع المزامنة: يعمل فقط مع secret.html?tune
(() => {
if (!new URLSearchParams(location.search).has("tune")) return;
window.TUNING = true;
const audio = document.getElementById("song");
const items = window.TIMELINE.sort((a, b) => a.time - b.time);
const r = n => Math.round(n * 100) / 100;
const words = x => x.text.trim().split(/\s+/);
let offset = window.OFFSET || 0;
window.OFFSET = 0; // تُدمج الإزاحة داخل الأوقات نفسها
const shift = (x, d) => {
  x.time = r(x.time + d);
  if (x.words) x.words = x.words.map(w => w == null ? w : r(w + d));
};
items.forEach(x => shift(x, offset));

const done = new Set(), history = [];
let byWord = false, index = 0;
const targets = () => items.flatMap((x, i) =>
  x.type === "lyric" && byWord ? words(x).map((w, k) => ({ i, k, label: w }))
  : [{ i, label: x.type === "lyric" ? x.text : "صورة: " + (x.caption || x.src) }]);

document.head.insertAdjacentHTML("beforeend", `<style>
#tune{position:fixed;inset:auto 0 0;z-index:3;background:#09132bf7;border-top:1px solid #d4af37;padding:8px 8px calc(8px + env(safe-area-inset-bottom));text-align:center}
#tune div{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;margin:4px auto;max-width:760px}
#tune button{font:inherit;color:#f5dc8a;background:none;border:1px solid #d4af37;border-radius:24px;min-height:44px;padding:2px 14px;cursor:pointer}
#tune #tap{width:100%;background:#d4af37;color:#09132b;font-weight:700;font-size:1.3rem}
#tune output{display:block;min-height:1.6em;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
main{padding-bottom:60vh!important}
</style>`);
document.body.insertAdjacentHTML("beforeend", `<section id="tune" aria-label="المزامنة">
<output id="info"></output>
<div><button id="tap">سجّل الآن (مسافة)</button></div>
<div><button data-a="play">تشغيل / إيقاف</button><button data-a="back">‏−3 ث</button><button data-a="prev">الهدف السابق</button><button data-a="next">الهدف التالي</button><button data-a="undo">تراجع</button></div>
<div>الإزاحة: <button data-o="-0.5">‏−0.5</button><button data-o="-0.1">‏−0.1</button><b id="off"></b><button data-o="0.1">‏+0.1</button><button data-o="0.5">‏+0.5</button></div>
<div><button data-a="mode"></button><button data-a="copy">نسخ</button><button data-a="save">تنزيل timeline.js</button></div>
</section>`);
const $ = s => document.querySelector("#tune " + s);
const refresh = () => audio.dispatchEvent(new Event("seeked"));
function show(msg) {
  const t = targets()[index];
  $("#info").textContent = msg || `${audio.currentTime.toFixed(2)} ث | التالي: ${t ? t.label : "انتهيت، صدّر الملف"}`;
  $("#off").textContent = offset.toFixed(1);
  $('[data-a="mode"]').textContent = byWord ? "الوضع: كلمة" : "الوضع: سطر";
}
const snapshot = () => history.push(JSON.stringify({ items, index, offset, done: [...done].map(x => items.indexOf(x)) }));
function tap() {
  const g = targets()[index];
  if (!g) return;
  if (audio.error || !audio.duration) return show("لم يُحمَّل الملف assets/audio/song.mp3");
  snapshot();
  const x = items[g.i], t = r(audio.currentTime);
  if (g.k === undefined) { x.time = t; delete x.words; }
  else {
    x.words ||= [];
    x.words[g.k] = t;
    if (g.k === 0) x.time = t;
  }
  done.add(x);
  // ما لم يُسجَّل بعد يبقى بعد آخر تسجيل
  let last = t;
  items.slice(g.i + 1).forEach(y => {
    if (!done.has(y) && y.time <= last) shift(y, last + 1 - y.time);
    last = y.time;
  });
  index++; refresh(); show();
}
function text() {
  const rows = [...items].sort((a, b) => a.time - b.time).map(x => "  " + JSON.stringify(x));
  return `window.OFFSET = 0; // ثوانٍ تُضاف لكل الأوقات\nwindow.TIMELINE = [\n${rows.join(",\n")}\n];\n`;
}
const actions = {
  play: () => audio.paused ? audio.play().catch(() => show("تعذّر تشغيل الصوت")) : audio.pause(),
  back: () => audio.currentTime = Math.max(0, audio.currentTime - 3),
  prev: () => index = Math.max(0, index - 1),
  next: () => index = Math.min(targets().length, index + 1),
  undo: () => {
    if (!history.length) return;
    const s = JSON.parse(history.pop());
    s.items.forEach((v, i) => { delete items[i].words; Object.assign(items[i], v); });
    index = s.index; offset = s.offset; done.clear(); s.done.forEach(i => done.add(items[i])); refresh();
  },
  mode: () => { byWord = !byWord; index = 0; },
  copy: () => navigator.clipboard.writeText(text()).then(() => show("تم النسخ"), () => show("تعذّر النسخ، استخدم التنزيل")),
  save: () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text()], { type: "text/javascript" }));
    a.download = "timeline.js"; a.click();
  }
};
$("#tap").onclick = tap;
document.getElementById("tune").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b || b.id === "tap") return;
  if (b.dataset.o) {
    snapshot();
    const d = +b.dataset.o;
    offset = r(offset + d);
    items.forEach(x => { if (!done.has(x)) shift(x, d); });
    refresh(); show();
  } else { actions[b.dataset.a](); if (b.dataset.a !== "copy") show(); }
});
addEventListener("keydown", e => {
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) tap(); }
});
addEventListener("keyup", e => { if (e.code === "Space") e.preventDefault(); });
addEventListener("beforeunload", e => { if (done.size) e.preventDefault(); });
audio.addEventListener("timeupdate", () => show());
show();
})();
