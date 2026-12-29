/* 2027 — محرك الغيوم: Canvas مع التفاف كامل حول الشاشة.
   الربط: <script src="./assets/js/clouds.js" defer></script>
   الاختبار: ?motion=1 لتجاوز reduced-motion (محلياً)، ?debug=1 للمؤشرات. */
(() => {
  'use strict';
  const DIR = 1; // 1 = لليمين (تخرج يميناً وتدخل يساراً)، -1 = العكس
  const BASE = new URL('../clouds/', document.currentScript.src).href;
  const params = new URLSearchParams(location.search);
  const local = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  const force = local && params.get('motion') === '1';
  const debug = params.has('debug');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // puffs: [رقم الصورة، موضع البداية 0..1، الارتفاع 0..1، العرض px، السرعة px/s، الشفافية]
  const PRESETS = {
    desktop: { far: { tile: 2048, h: 520, y: .03, v: 18, a: .45, img: 'far' }, puffs: [
      [1, .05, .24, 620, 46, .60], [2, .38, .14, 440, 38, .45], [3, .70, .30, 560, 62, .65],
      [4, .22, .46, 700, 84, .50], [2, .58, .54, 520, 72, .42], [1, .88, .40, 480, 100, .48]] },
    tablet: { far: { tile: 1536, h: 460, y: .12, v: 14, a: .42, img: 'far' }, puffs: [
      [1, .05, .26, 480, 36, .62], [3, .55, .32, 440, 48, .65], [4, .30, .46, 560, 66, .48],
      [2, .80, .56, 400, 56, .42]] },
    phone: { far: null, puffs: [
      [1, .05, .27, 270, 30, .66], [3, .50, .35, 240, 42, .62], [4, .78, .49, 300, 55, .46]] }
  };

  let layer = document.querySelector('.moonlayer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'moonlayer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<div class="moon"></div>';
    document.body.prepend(layer);
  }
  layer.querySelectorAll('.cloud').forEach(el => el.remove()); // إزالة غيوم CSS القديمة

  const canvas = document.createElement('canvas');
  canvas.id = 'clouds';
  layer.append(canvas);
  const ctx = canvas.getContext('2d');

  const images = {};
  const load = name => images[name] || (images[name] = Object.assign(new Image(), {
    src: BASE + name + '.webp',
    onload: () => draw(),
    onerror: () => console.error('[clouds] تعذر تحميل', BASE + name + '.webp')
  }));
  const ready = img => img.complete && img.naturalWidth > 0;

  let W = 0, H = 0, cfg, mode, elapsed = 0, last = 0, raf = 0, manual = false, optIn = false, fps = 0;

  function resize() {
    W = innerWidth; H = innerHeight;
    mode = W < 600 ? 'phone' : W <= 1100 ? 'tablet' : 'desktop';
    cfg = PRESETS[mode];
    const d = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (cfg.far) load(cfg.far.img);
    cfg.puffs.forEach(p => load('puff-' + p[0]));
    draw();
  }

  const mod = (n, m) => ((n % m) + m) % m;

  // تخفيف الغيوم فوق القمر والعنوان حتى يبقيا واضحين
  function protect(selector, strength, sx, sy) {
    const el = document.querySelector(selector);
    if (!el) return;
    const r = el.getBoundingClientRect();
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.translate(r.left + r.width / 2, r.top + r.height / 2);
    ctx.scale(r.width * sx, r.height * sy);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(.55, `rgba(0,0,0,${strength * .7})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function draw() {
    if (!cfg) return;
    ctx.clearRect(0, 0, W, H);
    const f = cfg.far;
    if (f && ready(images[f.img])) {
      ctx.globalAlpha = f.a;
      const off = mod(DIR * f.v * elapsed, f.tile);
      for (let x = off - f.tile; x < W; x += f.tile) ctx.drawImage(images[f.img], x, H * f.y, f.tile + 1, f.h);
    }
    for (const [n, start, y, w, v, a] of cfg.puffs) {
      const img = images['puff-' + n];
      if (!ready(img)) continue;
      // المدى = الشاشة + عرض الغيمة، فالقفزة تحدث وهي خارج الشاشة بالكامل
      const span = W + w;
      const x = mod(start * span + DIR * v * elapsed, span) - w;
      const h = w * img.naturalHeight / img.naturalWidth;
      ctx.globalAlpha = a;
      ctx.drawImage(img, x, H * y - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
    protect('.moon', .5, 1.1, 1.1);
    protect('h1', .7, .8, 1.1);
    if (debug) hud();
  }

  function hud() {
    ctx.save();
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = '#fff6d5';
    ctx.strokeStyle = 'rgba(255,246,213,.7)';
    ctx.setLineDash([6, 6]);
    for (const x of [2, W - 2]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    const y = H * (mode === 'phone' ? .57 : .62);
    ctx.textAlign = 'left';  ctx.fillText(DIR > 0 ? 'ENTER ▶▶' : '◀◀ EXIT', 10, y);
    ctx.textAlign = 'right'; ctx.fillText(DIR > 0 ? 'EXIT ▶▶' : '◀◀ ENTER', W - 10, y);
    ctx.textAlign = 'left';
    ctx.fillText(`${mode} | t=${elapsed.toFixed(1)}s | fps=${fps.toFixed(0)} | reduced=${reduce.matches}`, 10, H - 10);
    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, .1);
    last = now;
    elapsed += dt;
    if (dt > 0) fps = fps ? fps * .95 + .05 / dt : 1 / dt;
    draw();
    raf = requestAnimationFrame(frame);
  }

  const allowed = () => !reduce.matches || force || optIn;

  function start() {
    cancelAnimationFrame(raf); raf = 0;
    if (manual || document.hidden) return;
    if (!allowed()) { draw(); return; }
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // عند تقليل الحركة: المشهد ثابت، والزائر يختار تشغيلها بنفسه
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cloud-toggle';
  function syncButton() {
    button.hidden = !reduce.matches || force;
    button.textContent = optIn ? 'إيقاف حركة السماء' : 'تشغيل حركة السماء';
  }
  button.addEventListener('click', () => { optIn = !optIn; syncButton(); start(); });
  document.body.append(button);

  reduce.addEventListener('change', () => { optIn = false; syncButton(); start(); });
  document.addEventListener('visibilitychange', start);
  addEventListener('resize', resize);
  if (document.fonts) document.fonts.ready.then(draw);

  window.CloudFx = {
    renderAt(t) { manual = true; cancelAnimationFrame(raf); elapsed = t; draw(); },
    play() { manual = false; start(); },
    state: () => ({ mode, elapsed, running: !!raf && allowed(), reducedMotion: reduce.matches })
  };

  console.info('[clouds] reducedMotion =', reduce.matches);
  resize(); syncButton(); start();
})();
