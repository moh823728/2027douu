/* ============================================================
   2027 Countdown — Europe/Paris — script
   Spec: 2027-motion-spec.md
   ============================================================ */

"use strict";

/* ---------- Config ---------- */

// 2027-01-01T00:00:00+01:00 === 2026-12-31T23:00:00Z (fixed instant, no DST on Jan 1)
const TARGET_UTC_MS = Date.UTC(2026, 11, 31, 23, 0, 0);

// Set true once ./assets/model.glb exists. Library is local:
// ./assets/vendor/model-viewer.min.js
const HAS_MODEL = false;

const reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
const fineMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
const phoneMQ = window.matchMedia("(max-width: 600px)");

let reduced = reducedMQ.matches;
reducedMQ.addEventListener("change", (e) => {
  reduced = e.matches;
  if (reduced) {
    // drop transient digit clones immediately; CSS kills the rest
    document.querySelectorAll(".d-x").forEach((n) => n.remove());
    document.getElementById("fireworksLive").innerHTML = "";
  }
});

/* ---------- Test hook: ?preview=15 on localhost only ---------- */

const isLocal = ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
const previewParam = new URLSearchParams(location.search).get("preview");
const PREVIEW_SECONDS = isLocal && previewParam === "15" ? 15 : null;
const previewTarget = PREVIEW_SECONDS != null ? Date.now() + PREVIEW_SECONDS * 1000 : null;

/* ---------- Countdown ---------- */

const pad = (n) => String(n).padStart(2, "0");

const units = {};
document.querySelectorAll(".unit__value").forEach((el) => {
  units[el.dataset.key] = {
    el,
    slots: [...el.querySelectorAll(".digit")],
  };
});

function ensureSlots(u, len) {
  const slots = u.slots;
  while (slots.length < len) {
    const clone = slots[slots.length - 1].cloneNode(true);
    u.el.insertBefore(clone, slots[slots.length - 1].nextSibling);
    slots.push(clone);
  }
  while (slots.length > len) {
    const extra = slots.shift();
    extra.remove();
  }
}

function animateDigit(slot, ch, mode) {
  const d = slot.querySelector(".d");
  const old = d.textContent;
  if (old === ch) return;
  d.textContent = ch;
  if (reduced) return;

  const isSec = mode === "sec";
  const inEl = document.createElement("span");
  inEl.className = "d d-x " + (isSec ? "in--slide is-sec" : "in--flip");
  inEl.textContent = ch;
  const outEl = document.createElement("span");
  outEl.className = "d d-x " + (isSec ? "out--slide is-sec" : "out--flip");
  outEl.textContent = old;
  slot.append(inEl, outEl);
  setTimeout(() => { inEl.remove(); outEl.remove(); }, 480);
}

function setUnit(key, value) {
  const u = units[key];
  const str = pad(value);
  ensureSlots(u, str.length);
  const mode = key === "seconds" ? "sec" : "flip";
  for (let i = 0; i < str.length; i++) animateDigit(u.slots[i], str[i], mode);
}

const countdownEl = document.getElementById("countdown");
const cards = [...document.querySelectorAll(".unit.card")];
let lastSecond = -1;
let lastTotal = Infinity;
let nyFired = false;
let secondTimer = null;
let minuteTimer = null;

function tick() {
  const target = previewTarget ?? TARGET_UTC_MS;
  const total = Math.max(0, Math.ceil((target - Date.now()) / 1000));

  if (total === 0) {
    stopCountdown();
    return;
  }

  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  setUnit("days", d);
  setUnit("hours", h);
  setUnit("minutes", m);
  setUnit("seconds", s);

  // gold pulse on card borders during the final 10 seconds
  if (total <= 10 && total !== lastTotal) {
    cards.forEach((c) => {
      c.classList.remove("pulse");
      void c.offsetWidth;
      c.classList.add("pulse");
      setTimeout(() => c.classList.remove("pulse"), 950);
    });
  }
  lastTotal = total;
}

function stopCountdown() {
  clearTimeout(secondTimer);
  clearInterval(minuteTimer);
  if (!nyFired) {
    nyFired = true;
    document.getElementById("nyMessage").innerHTML =
      '<p class="ny-title">Happy New Year 2027</p>' +
      '<p class="ny-sub" lang="ar" dir="rtl">سنة سعيدة</p>';
    countdownEl.classList.add("is-newyear");
    launchFireworks();
  }
}

function schedule() {
  tick();
  const now = Date.now();
  secondTimer = setTimeout(function loop() {
    tick();
    secondTimer = setTimeout(loop, 1000);
  }, 1000 - (now % 1000));
  // drift guard: recompute every minute too
  minuteTimer = setInterval(tick, 60000);
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});

/* ---------- New Year fireworks (one-shot, 6s window) ---------- */

const STAR = "M0-12C1-3 3-1 12 0C3 1 1 3 0 12C-1 3-3 1-12 0C-3-1-1-3 0-12Z";
const GOLD = "#d4af37", PALE = "#f5dc8a";

function spawnFirework() {
  if (reduced) return;
  const layer = document.getElementById("fireworksLive");
  const fw = document.createElement("div");
  fw.className = "fw";
  const x = 12 + Math.random() * 76;   // vw
  const y = 12 + Math.random() * 48;   // vh
  fw.style.left = x + "vw";
  fw.style.top = y + "vh";

  const color = Math.random() > 0.5 ? GOLD : PALE;
  const rays = 8 + Math.floor(Math.random() * 4);
  let streaks = "";
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const x1 = Math.cos(a) * 10, y1 = Math.sin(a) * 10;
    const x2 = Math.cos(a) * (30 + Math.random() * 22), y2 = Math.sin(a) * (30 + Math.random() * 22);
    streaks += `<line class="fw-streak" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
  }
  fw.innerHTML =
    `<svg width="120" height="120" viewBox="-60 -60 120 120" style="transform:translate(-50%,-50%)">` +
    streaks +
    `<path class="fw-core" d="${STAR}" fill="${PALE}" transform="translate(0 0) scale(2.6)"/>` +
    `</svg>`;
  layer.appendChild(fw);
  setTimeout(() => fw.remove(), 1600);
}

function launchFireworks() {
  if (reduced) return;
  const count = phoneMQ.matches ? 3 : 6;
  for (let i = 0; i < count; i++) {
    setTimeout(spawnFirework, i * 900 + Math.random() * 400);
  }
}

/* ---------- CTA ---------- */

document.getElementById("enterBtn").addEventListener("click", () => {
  if (nyFired) return;
  document.body.animate(
    [{ filter: "brightness(1)" }, { filter: "brightness(1.18)" }, { filter: "brightness(1)" }],
    { duration: 600, easing: "ease-out" }
  );
});

/* ---------- Ambient particles (single canvas) ---------- */

const particlesCanvas = document.getElementById("fxParticles");
const pctx = particlesCanvas.getContext("2d");
let particles = [];
let pW = 0, pH = 0, pDpr = 1;
let lastFrame = 0;

function particleConfig() {
  if (phoneMQ.matches) return { count: 18, dprCap: 1.5, fps: 30 };
  if (window.innerWidth <= 1100) return { count: 35, dprCap: 2, fps: 60 };
  return { count: 60, dprCap: 2, fps: 60 };
}

function spawnParticle(anywhere) {
  return {
    x: Math.random() * pW,
    y: anywhere ? Math.random() * pH : pH + 4,
    r: 0.5 + Math.random() * 1,          // diameter 1–2.5px
    a: 0.15 + Math.random() * 0.35,      // opacity .15–.5
    speed: 6 + Math.random() * 12,       // px/s upward
    drift: (Math.random() - 0.5) * 8,     // px/s sideways
    gold: Math.random() > 0.35,
  };
}

function initParticles() {
  if (reduced) return;
  const cfg = particleConfig();
  pDpr = Math.min(window.devicePixelRatio || 1, cfg.dprCap);
  pW = particlesCanvas.clientWidth;
  pH = particlesCanvas.clientHeight;
  particlesCanvas.width = Math.round(pW * pDpr);
  particlesCanvas.height = Math.round(pH * pDpr);
  pctx.setTransform(pDpr, 0, 0, pDpr, 0, 0);
  particles = Array.from({ length: cfg.count }, () => spawnParticle(true));
}

function drawParticles(ts) {
  if (reduced || document.hidden) return;
  requestAnimationFrame(drawParticles);
  const minGap = 1000 / particleConfig().fps;
  if (ts - lastFrame < minGap) return;
  const dt = Math.min((ts - lastFrame) / 1000, 0.1) || 0.016;
  lastFrame = ts;

  pctx.clearRect(0, 0, pW, pH);
  for (const p of particles) {
    p.y -= p.speed * dt;
    p.x += p.drift * dt;
    if (p.y < -4 || p.x < -4 || p.x > pW + 4) Object.assign(p, spawnParticle(false));
    pctx.beginPath();
    pctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    pctx.fillStyle = p.gold
      ? `rgba(245,220,138,${p.a})`
      : `rgba(212,175,55,${p.a})`;
    pctx.fill();
  }
}

let resizeT;
window.addEventListener("resize", () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => { initParticles(); }, 150);
});
phoneMQ.addEventListener("change", initParticles);

/* ---------- Stage tilt + decor parallax ---------- */

const stage = document.getElementById("stage");
const ambient = document.querySelector(".ambient");
let tiltPending = false;

if (fineMQ.matches && !reduced) {
  stage.addEventListener("pointermove", (e) => {
    if (tiltPending || reduced) return;
    tiltPending = true;
    requestAnimationFrame(() => {
      tiltPending = false;
      const r = stage.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      stage.style.setProperty("--ry", (nx * 6).toFixed(2) + "deg");
      stage.style.setProperty("--rx", (-ny * 6).toFixed(2) + "deg");
      ambient.style.setProperty("--px", (nx * -10).toFixed(1) + "px");
      ambient.style.setProperty("--py", (ny * -10).toFixed(1) + "px");
    });
  });
  stage.addEventListener("pointerleave", () => {
    stage.classList.add("tilt-reset");
    stage.style.setProperty("--rx", "0deg");
    stage.style.setProperty("--ry", "0deg");
    ambient.style.setProperty("--px", "0px");
    ambient.style.setProperty("--py", "0px");
    setTimeout(() => stage.classList.remove("tilt-reset"), 550);
  });
}

/* ---------- Tripo model (dormant until HAS_MODEL = true) ---------- */

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function initModel() {
  if (!HAS_MODEL) return;
  try {
    const head = await fetch("./assets/model.glb", { method: "HEAD" });
    if (!head.ok) return;
    await loadScript("./assets/vendor/model-viewer.min.js");

    const mv = document.createElement("model-viewer");
    mv.setAttribute("src", "./assets/model.glb");
    mv.setAttribute("auto-rotate", "");
    mv.setAttribute("rotation-per-second", "8deg");
    mv.setAttribute("camera-controls", "");
    mv.setAttribute("touch-action", "pan-y");
    mv.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;" +
      "--progress-bar-color:transparent;--poster-color:transparent;";
    mv.addEventListener("load", () => {
      document.getElementById("stage").classList.add("has-model");
    });
    mv.addEventListener("error", () => {
      mv.remove(); // keep the SVG fallback
    });
    stage.appendChild(mv);
  } catch (e) {
    console.info("[2027] model-viewer unavailable, SVG fallback stays.", e);
  }
}

/* ---------- Boot ---------- */

document.addEventListener("DOMContentLoaded", () => {
  schedule();
  initParticles();
  requestAnimationFrame(drawParticles);
  initModel();
});
