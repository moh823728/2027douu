(() => {
const $ = id => document.getElementById(id);
const audio = $("song"), story = $("story");
const items = [...window.TIMELINE].sort((a, b) => a.time - b.time);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let raf = 0, current = -1, userScrolledAt = 0;
let silent = false, clock = 0, since = null, accum = 0; // ساعة بديلة إن لم يُرفع الصوت

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
};
const ARROW = '<svg class="arrow" aria-hidden="true" viewBox="0 0 150 110">' +
  '<g class="h"><path pathLength="1" d="M145 20C110 5 65 20 70 48S55 90 8 62"/><path pathLength="1" d="M27 62 8 62 16 80"/></g></svg>';
const DOWN = '<g class="v"><path pathLength="1" d="M75 4C120 30 35 55 75 100"/><path pathLength="1" d="M58 90 75 101 84 83"/></g></svg>';

const nodes = items.map(item => {
  let node;
  if (item.type === "memory") {
    node = el("section", "mem");
    node.innerHTML = ARROW.replace("</svg>", DOWN);
    const fig = el("figure"), img = el("img");
    img.loading = "lazy"; img.decoding = "async"; img.alt = item.caption || "صورة من ذكرياتنا";
    img.onerror = () => img.replaceWith(el("div", "missing", "الصورة لم تُرفع بعد: " + item.src));
    img.src = item.src;
    fig.append(img);
    if (item.caption) fig.append(el("figcaption", "", item.caption));
    node.append(fig);
  } else {
    node = el("p", "line");
    item.text.trim().split(/\s+/).forEach(w => node.append(el("span", "", w), " "));
  }
  node.hidden = true;
  story.append(node);
  return node;
});

const OFFSET = () => (window.TIMELINE_OFFSET_MS || 0) / 1000; // إزاحة عامة بالمللي ثانية
const now = () => (silent ? clock + accum + (since === null ? 0 : (performance.now() - since) / 1000) : audio.currentTime) + OFFSET();
const playing = () => silent ? since !== null : !audio.paused;

// تنزل الصفحة بنعومة كل إطار حتى يصبح العنصر الحالي في منتصف الشاشة
function follow() {
  const node = nodes[current];
  if (!node || Date.now() - userScrolledAt < 4000) return;
  const r = node.getBoundingClientRect();
  const max = document.documentElement.scrollHeight - innerHeight;
  const d = Math.min(max, Math.max(0, scrollY + r.top + r.height / 2 - innerHeight / 2)) - scrollY;
  if (Math.abs(d) < 2) return;
  scrollBy(0, reduced ? d : Math.sign(d) * Math.max(1, Math.abs(d) * 0.04));
}
function render() {
  const t = now();
  let last = -1;
  items.forEach((item, i) => {
    const show = t >= item.time, node = nodes[i];
    if (show) last = i;
    if (node.hidden === show) {
      node.hidden = !show;
      node.classList.remove("draw");
      if (show && item.type === "memory") { node.offsetWidth; node.classList.add("draw"); }
    }
    if (show && item.type === "lyric") {
      const spans = node.querySelectorAll("span");
      const end = Math.min(items[i + 1]?.time ?? item.time + 4, item.time + 6);
      const step = (end - item.time) * 0.85 / spans.length;
      spans.forEach((s, k) => s.classList.toggle("on", t >= (item.words?.[k] ?? item.time + k * step)));
    }
  });
  current = last;
}
function loop() {
  render();
  follow();
  // تحديث واجهة التحكم
  toggleBtn.textContent = playing() ? "⏸" : "▶";
  if (!scrubbing) seekEl.value = Math.round(now() / dur() * 1000);
  tunerUpdate();
  raf = playing() && !document.hidden ? requestAnimationFrame(loop) : 0;
}
function sync() {
  cancelAnimationFrame(raf);
  loop();
}
// ---- Sync Tuner: ?sync=1 يعرض الوقت الحالي والعنصر النشط وأزرار ضبط OFFSET ----
const SYNC = new URLSearchParams(location.search).get("sync") === "1";
const tuner = $("tuner");
function tunerUpdate() {
  if (!SYNC || !tuner || tuner.hidden) return;
  $("t-time").textContent = audio.currentTime.toFixed(2) + "s";
  const t = now();
  let act = -1;
  items.forEach((it, i) => { if (it.time <= t) act = i; });
  const it = items[act];
  $("t-item").textContent = act < 0 ? "—" : `${act + 1}/${items.length} ${it.type} @${it.time}s`;
  $("t-off").textContent = "offset: " + (window.TIMELINE_OFFSET_MS || 0) + "ms";
}
if (SYNC && tuner) {
  tuner.hidden = false;
  [-100, -10, -1, 1, 10, 100].forEach(d => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = (d > 0 ? "+" : "") + d;
    b.onclick = () => { window.TIMELINE_OFFSET_MS = (window.TIMELINE_OFFSET_MS || 0) + d; tunerUpdate(); };
    tuner.append(b);
  });
  tunerUpdate();
}

const showControls = () => { controls.hidden = false; };
const dur = () => { const d = audio.duration; return isFinite(d) && d > 0 ? d : (items.at(-1)?.time ?? 0) + 8; };

let audioMissing = false; // song.mp3 غير موجود/تالف → وضع صامت + تنبيه
async function play() {
  if (silent) { since ??= performance.now(); $("gate").hidden = true; showControls(); if (audioMissing) $("silent-note").hidden = false; return sync(); }
  try { await audio.play(); $("gate").hidden = true; showControls(); }
  catch (e) {
    // أي فشل تشغيل → أظهر زر المحاولة اليدوية (سياسات autoplay تختلف بين المتصفحات)
    console.warn("[secret] audio.play() failed:", e.name, e.message);
    $("gate").hidden = false;
  }
  sync();
}
function seek(t) { clock = t; accum = 0; }
function useSilent() { silent = true; }
function silentSeek(t) { clock = t; accum = 0; since ??= performance.now(); }

// ---- أزرار التحكم: تشغيل/إيقاف + إعادة + شريط تنقل ----
const controls = $("controls"), toggleBtn = $("toggle"), replayBtn = $("replay"), seekEl = $("seek");
let scrubbing = false;
toggleBtn.onclick = () => {
  if (silent) {
    if (since === null) since = performance.now();
    else { accum += (performance.now() - since) / 1000; since = null; }
    sync();
  } else audio.paused ? play() : audio.pause();
};
replayBtn.onclick = () => {
  if (silent) { clock = 0; accum = 0; since ??= performance.now(); return sync(); }
  audio.currentTime = 0;
  if (audio.paused) play();
};
seekEl.addEventListener("input", () => { scrubbing = true; });
seekEl.addEventListener("change", () => {
  scrubbing = false;
  const t = seekEl.value / 1000 * dur();
  if (silent) { silentSeek(t); sync(); }
  else audio.currentTime = t;
});

$("start").onclick = play;
audio.onerror = () => { audioMissing = true; useSilent(); sync(); };
audio.onplay = audio.onpause = audio.onended = audio.onseeked = sync;
["wheel", "touchmove"].forEach(n => addEventListener(n, () => userScrolledAt = Date.now(), { passive: true }));
addEventListener("keydown", e => { if (/Arrow|Page|Home|End/.test(e.key)) userScrolledAt = Date.now(); });
document.addEventListener("visibilitychange", sync);

const preview = new URLSearchParams(location.search).get("t"); // للمعاينة: ?t=13
if (preview !== null) { useSilent(); seek(+preview); }
play(); // في وضع المعاينة أيضاً: silent + since يبدأان عبر play()
})();
