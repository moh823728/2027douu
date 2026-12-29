(() => {
  const sky = document.getElementById('stars'), fx = document.getElementById('fx');
  const s = sky.getContext('2d'), f = fx.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  let W, H, C, stars = [], dust = [], sparks = [], rockets = [], meteor = null;
  let px = 0, py = 0, tx = 0, ty = 0, last = 0, nextMeteor = 3, nextShot = 1.5, finaleUntil = 0, raf = 0;

  const config = () => innerWidth < 600
    ? { stars: 80, dust: 16, meteor: [10, 16], shot: [5, 7], max: 160, dpr: 1.5, burst: 36 }
    : innerWidth < 1100
    ? { stars: 150, dust: 35, meteor: [7, 12], shot: [3.5, 5], max: 300, dpr: 1.75, burst: 54 }
    : { stars: 220, dust: 60, meteor: [5, 9], shot: [2.5, 4], max: 500, dpr: 2, burst: 72 };

  function resize() {
    C = config(); W = innerWidth; H = innerHeight;
    const d = Math.min(devicePixelRatio || 1, C.dpr);
    for (const [el, ctx] of [[sky, s], [fx, f]]) {
      el.width = W * d; el.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    stars = Array.from({ length: C.stars }, (_, i) => {
      const z = i % 3 + 1;
      return { x: rand(0, W), y: rand(0, H * .8), z, r: .35 * z, p: rand(0, 6.28) };
    });
    dust = Array.from({ length: C.dust }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(.6, 1.8), v: rand(5, 16) }));
  }

  function burst(x, y) {
    const hue = Math.random() < .5 ? '212,175,55' : '245,220,138';
    const n = Math.min(C.burst, C.max - sparks.length);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + rand(-.05, .05), v = rand(50, 170);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(1, 1.8), age: 0, hue });
    }
  }

  // الانفجارات على الجانبين والأعلى حتى لا تزاحم المحتوى
  function launch() {
    const side = Math.random() < .5;
    const x = side ? rand(W * .04, W * .24) : rand(W * .76, W * .96);
    // الجهة اليمنى أخفض حتى لا تغطي القمر
    const target = side ? rand(H * .1, H * .42) : rand(H * .4, H * .52);
    rockets.push({ x, y: H, target, v: H * .7 });
  }

  function line(ctx, x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function draw(t, dt) {
    px += (tx - px) * .04; py += (ty - py) * .04;
    s.clearRect(0, 0, W, H);
    for (const q of stars) {
      s.fillStyle = `rgba(236,232,221,${.35 + .3 * Math.sin(t * .8 + q.p)})`;
      s.beginPath(); s.arc(q.x + px * q.z * 4, q.y + py * q.z * 4, q.r, 0, 6.283); s.fill();
    }
    s.fillStyle = 'rgba(245,220,138,.4)';
    for (const q of dust) {
      q.y -= q.v * dt; q.x += Math.sin(t * .4 + q.y * .01) * 4 * dt;
      if (q.y < -4) { q.y = H + 4; q.x = rand(0, W); }
      s.beginPath(); s.arc(q.x, q.y, q.r, 0, 6.283); s.fill();
    }
    if (!meteor && t > nextMeteor) meteor = { x: rand(W * .2, W), y: rand(0, H * .3), age: 0 };
    if (meteor) {
      meteor.age += dt; meteor.x -= 520 * dt; meteor.y += 240 * dt;
      const k = Math.max(0, Math.sin(Math.PI * meteor.age / .9));
      const g = s.createLinearGradient(meteor.x, meteor.y, meteor.x + 130, meteor.y - 60);
      g.addColorStop(0, `rgba(255,246,213,${.8 * k})`); g.addColorStop(1, 'rgba(255,246,213,0)');
      line(s, meteor.x, meteor.y, meteor.x + 130, meteor.y - 60, g, 1.4);
      if (meteor.age > .9) { meteor = null; nextMeteor = t + rand(...C.meteor); }
    }

    // تلاشي المسارات مع بقاء الخلفية شفافة
    f.globalCompositeOperation = 'destination-out';
    f.fillStyle = `rgba(0,0,0,${1 - Math.pow(.86, dt * 60)})`;
    f.fillRect(0, 0, W, H);
    f.globalCompositeOperation = 'lighter';
    const finale = t < finaleUntil;
    if (t > nextShot) { launch(); nextShot = t + (finale ? rand(.35, .8) : rand(...C.shot)); }
    rockets = rockets.filter(r => {
      const y0 = r.y; r.y -= r.v * dt;
      line(f, r.x, y0, r.x, r.y, 'rgba(245,220,138,.5)', 1.2);
      if (r.y > r.target) return true;
      burst(r.x, r.y); return false;
    });
    sparks = sparks.filter(p => {
      p.age += dt; const x0 = p.x, y0 = p.y;
      p.vx *= Math.pow(.98, dt * 60); p.vy = p.vy * Math.pow(.98, dt * 60) + 42 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.age / p.life;
      if (a <= 0) return false;
      line(f, x0, y0, p.x, p.y, `rgba(${p.hue},${a * (finale ? .9 : .6)})`, 1.3);
      return true;
    });
  }

  function loop(ms) {
    const t = ms / 1000, dt = Math.min(t - last, .05); last = t;
    draw(t, dt);
    raf = requestAnimationFrame(loop);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function start() {
    stop();
    if (document.hidden) return;
    last = performance.now() / 1000;
    if (reduce.matches) { f.clearRect(0, 0, W, H); sparks = []; rockets = []; meteor = null; nextMeteor = Infinity; draw(last, 0); return; }
    if (!isFinite(nextMeteor)) nextMeteor = last + 3;
    nextShot = Math.max(nextShot, last + 1);
    raf = requestAnimationFrame(loop);
  }

  addEventListener('resize', () => { resize(); start(); });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduce.matches) return;
    tx = e.clientX / W - .5; ty = e.clientY / H - .5;
  });
  addEventListener('newyear', () => { finaleUntil = performance.now() / 1000 + 25; nextShot = 0; start(); });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduce.addEventListener('change', start);
  resize(); start();
})();
