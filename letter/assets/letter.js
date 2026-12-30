/* 2027 — حركة فتح الرسالة. تبدأ تلقائياً.
   للتعديل: SPEED (أكبر = أسرع) أو أزمنة T بالمللي ثانية.
   من الرابط: ?speed=0.25 للإبطاء ، ?motion=1 لتجاوز reduced-motion.
   من Console: letter.replay() ، letter.pause() ، letter.play() ، letter.seek(3000) */
(() => {
  'use strict';
  const SPEED = 1;
  const T = {
    total: 6500,
    enter: [0, 1200],      // دخول الظرف والإضاءة
    seal: [1400, 2300],    // انكسار الختم
    flap: [2200, 3600],    // رفع الغطاء
    peek: [3600, 4400],    // خروج جزئي
    rise: [4750, 5350],    // بعد توقف 350ms: ارتفاع ونزول الظرف
    settle: [5350, 6100],  // الاستقرار في المنتصف
    text: [5700, 6500]     // ظهور النص سطراً سطراً
  };
  const $ = s => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = params.get('motion') === '1';
  const rate = SPEED * (Number(params.get('speed')) || 1);
  const playButton = $('.play'), card = $('.card');
  let anims = [], m, optIn = false;

  const calm = () => reduce.matches && !forced && !optIn;

  function layout() {
    const W = document.documentElement.clientWidth, H = innerHeight;
    const ew = Math.min(W * .88, 640, H * .72), eh = ew * .66;
    const ex = (W - ew) / 2, ey = Math.min(H * .60 - eh / 2, H - eh - 40);
    const cw = Math.min(W - 32, 580), ch = Math.min(H - 80, cw * 1.42);
    const cy = (H - ch) / 2;
    m = { H, ew, eh, ex, ey, cw, ch, cy };
    for (const k of ['ew', 'eh', 'ex', 'ey', 'cw', 'ch', 'cy']) document.documentElement.style.setProperty('--' + k, m[k] + 'px');
  }

  // stops: [زمن بالمللي, خصائص, منحنى الانتقال إلى المحطة التالية]
  function run(el, stops) {
    const frames = stops.map(([t, props, easing]) => ({ offset: t / T.total, ...props, ...(easing && { easing }) }));
    if (stops[0][0] > 0) frames.unshift({ ...frames[0], offset: 0, easing: 'linear' });
    const last = frames[frames.length - 1];
    if (last.offset < 1) frames.push({ ...last, offset: 1 });
    const a = (typeof el === 'string' ? $(el) : el).animate(frames, { duration: T.total, fill: 'both' });
    a.pause();
    a.playbackRate = rate;
    anims.push(a);
  }

  function build() {
    anims.forEach(a => a.cancel());
    anims = [];
    const { H, ew, eh, ey, cw, ch, cy } = m;
    const soft = 'cubic-bezier(.45,.05,.25,1)', out = 'cubic-bezier(.22,1,.36,1)';
    const inn = 'cubic-bezier(.55,0,.85,.45)', done = 'cubic-bezier(.15,.55,.45,1)';
    const s = ew * .9 / cw;
    const at = top => `translateY(${top - (cy + ch * (1 - s) / 2)}px) scale(${s})`;
    const clip = `inset(0px 0px ${Math.max(0, ch - eh * .84 / s)}px 0px round 22px)`;
    const inside = ey + eh * .08, peek = ey - eh * .24, high = Math.max(16, ey - eh * .46);
    const flip = d => `perspective(1100px) rotateX(${d}deg)`;
    const mid = (T.flap[0] + T.flap[1]) / 2;

    run('.rig', [[T.enter[0], { opacity: 0, transform: 'translateY(48px)' }, out], [T.enter[1], { opacity: 1, transform: 'translateY(0px)' }]]);
    run('.glow', [[200, { opacity: 0, transform: 'scale(.8)' }, soft], [1500, { opacity: 1, transform: 'scale(1)' }, soft],
      [T.rise[0], { opacity: .8, transform: 'scale(1.05)' }, soft], [T.settle[0], { opacity: 0, transform: 'scale(1.1)' }]]);

    [['.half-a', -1], ['.half-b', 1]].forEach(([sel, dir]) => run(sel, [
      [T.seal[0], { opacity: 1, transform: 'translate(0px,0px) rotate(0deg) scale(1)', filter: 'brightness(1)' }, soft],
      [T.seal[0] + 250, { opacity: 1, transform: 'translate(0px,0px) rotate(0deg) scale(1.14)', filter: 'brightness(1.5)' }, out],
      [T.seal[0] + 450, { opacity: 1, transform: `translate(${dir * ew * .025}px,0px) rotate(${dir * 9}deg) scale(1.1)`, filter: 'brightness(1.15)' }, inn],
      [T.seal[1], { opacity: 0, transform: `translate(${dir * ew * .09}px,${eh * .3}px) rotate(${dir * 34}deg) scale(1)`, filter: 'brightness(.8)' }]]));

    // الغطاء: z-index يتبدل عند 90 درجة بالضبط حيث يكون الغطاء غير مرئي
    run('.flap', [[T.flap[0], { transform: flip(0), zIndex: 4 }, inn], [mid, { transform: flip(90), zIndex: 4 }],
      [mid + 1, { transform: flip(90), zIndex: 1 }, done], [T.flap[1], { transform: flip(180), zIndex: 1, opacity: 1 }],
      [T.rise[0], { transform: flip(180), zIndex: 1, opacity: 1, translate: '0px 0px' }, soft],
      [T.rise[1], { transform: flip(180), zIndex: 1, opacity: 0, translate: `0px ${H * .28}px` }]]);
    run('.flap .outer', [[T.flap[0], { filter: 'brightness(1)' }, inn], [mid, { filter: 'brightness(1.75)' }]]);
    run('.flap .inner', [[mid, { filter: 'brightness(.35)' }, done], [T.flap[1], { filter: 'brightness(1)' }]]);
    run('.shade', [[T.flap[0], { opacity: 0, transform: 'scaleY(.9)' }, out], [T.flap[0] + 300, { opacity: .85, transform: 'scaleY(1)' }, soft],
      [mid + 200, { opacity: .55, transform: 'scaleY(.55)' }, soft], [T.flap[1], { opacity: 0, transform: 'scaleY(.2)' }]]);

    ['.back', '.front'].forEach(sel => run(sel, [[T.rise[0], { opacity: 1, transform: 'translateY(0px)' }, soft],
      [T.rise[1], { opacity: 0, transform: `translateY(${H * .28}px)` }]]));

    run(card, [
      [T.peek[0], { transform: at(inside), clipPath: clip, zIndex: 2 }, soft],
      [T.peek[1], { transform: at(peek), clipPath: clip, zIndex: 2 }],
      [T.rise[0], { transform: at(peek), clipPath: clip, zIndex: 2 }, soft],
      [T.rise[1], { transform: at(high), clipPath: clip, zIndex: 2 }, soft],
      [T.rise[1] + 1, { transform: at(high), clipPath: clip, zIndex: 6 }, soft],
      [T.settle[1], { transform: 'translateY(0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 22px)', zIndex: 6 }]]);
    run('.halo', [[T.settle[0], { opacity: 0, transform: 'scale(.8)' }, soft], [T.settle[1], { opacity: 1, transform: 'scale(1.06)' }, soft],
      [T.total, { opacity: .7, transform: 'scale(1)' }]]);

    const lines = [...document.querySelectorAll('.content > *')];
    const step = (T.text[1] - T.text[0] - 400) / (lines.length - 1);
    lines.forEach((el, i) => {
      const from = T.text[0] + i * step;
      run(el, [[from, { opacity: 0, transform: 'translateY(14px)' }, out], [from + 400, { opacity: 1, transform: 'translateY(0px)' }]]);
    });
  }

  const finish = () => { anims.forEach(a => { a.pause(); a.currentTime = T.total; }); card.setAttribute('aria-hidden', 'false'); };
  const play = () => anims.forEach(a => a.play());
  const pause = () => anims.forEach(a => a.pause());
  const seek = ms => anims.forEach(a => { a.pause(); a.currentTime = ms; });
  const replay = () => { card.setAttribute('aria-hidden', 'true'); seek(0); play(); };

  function start() {
    playButton.hidden = !(reduce.matches && !forced);
    if (calm()) { finish(); return; }
    card.setAttribute('aria-hidden', 'false');
    replay();
  }

  // إعادة حساب المقاسات مع الحفاظ على موضع الحركة (شريط المتصفح في الهاتف يغير الارتفاع)
  addEventListener('resize', () => {
    if (!anims.length) return;
    const t = anims[0].currentTime, running = anims[0].playState === 'running';
    layout(); build(); seek(t);
    if (running) play();
  });
  playButton.addEventListener('click', () => { optIn = true; playButton.hidden = true; replay(); });
  reduce.addEventListener('change', () => { optIn = false; start(); });
  window.letter = { play, pause, replay, seek, finish, duration: T.total };

  // ابدأ بعد تحميل الصور والخطوط، وعندما تكون الصفحة ظاهرة
  const images = [...document.images].map(i => i.decode().catch(() => console.error('[letter] تعذر تحميل', i.src)));
  Promise.all([...images, document.fonts.ready]).then(() => {
    layout(); build();
    if (!document.hidden) return start();
    document.addEventListener('visibilitychange', function wait() {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', wait);
      start();
    });
  });
})();
