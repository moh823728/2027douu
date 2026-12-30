(() => {
  const $ = s => document.querySelector(s);
  const root = document.documentElement, card = $('.card'), button = $('.open');
  const TOTAL = 3400, reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let anims = [], opened = false, m;

  function layout() {
    const W = innerWidth, H = innerHeight;
    const ew = Math.min(W * .88, 640, H * .72), eh = ew * .66;
    const ex = (W - ew) / 2, ey = Math.min(H * .60 - eh / 2, H - eh - 80);
    const cw = Math.min(W - 32, 580), ch = Math.min(H - 120, cw * 1.42);
    const cy = (H - ch) / 2;
    m = { H, ew, eh, ex, ey, cw, ch, cy };
    for (const [k, v] of Object.entries({ ew, eh, ex, ey, cw, ch, cy })) root.style.setProperty('--' + k, v + 'px');
  }

  function build() {
    anims.forEach(a => a.cancel());
    const { eh, ew, ey, cw, ch, cy } = m;
    const s = ew * .9 / cw;                         // عرض البطاقة داخل الظرف
    const at = ms => ms / TOTAL;
    // إزاحة تجعل أعلى البطاقة المصغرة عند top
    const dy = top => top - (cy + ch * (1 - s) / 2);
    const clip = visible => `inset(0 0 ${Math.max(0, ch - visible / s)}px 0 round 22px)`;
    // لا ترتفع البطاقة فوق هامش 16px من أعلى الشاشة
    const up = Math.max(16, ey - eh * .42);
    const run = (el, frames) => {
      const a = (typeof el === 'string' ? $(el) : el).animate(frames, { duration: TOTAL, fill: 'both' });
      a.pause(); return a;
    };
    const ease = 'cubic-bezier(.45,.05,.25,1)', out = 'cubic-bezier(.22,1,.36,1)';
    const drop = [
      { offset: 0, transform: 'translateY(0)', opacity: 1 },
      { offset: at(2250), transform: 'translateY(0)', opacity: 1, easing: ease },
      { offset: at(3050), transform: `translateY(${m.H * .3}px)`, opacity: 0 },
      { offset: 1, transform: `translateY(${m.H * .3}px)`, opacity: 0 }];
    anims = [
      run('.seal', [
        { offset: 0, opacity: 1, transform: 'scale(1)', easing: ease },
        { offset: at(450), opacity: 0, transform: 'scale(1.18)' },
        { offset: 1, opacity: 0, transform: 'scale(1.18)' }]),
      run('.flap', [
        { offset: 0, transform: 'perspective(1400px) rotateX(0deg)', zIndex: 4 },
        { offset: at(350), transform: 'perspective(1400px) rotateX(0deg)', zIndex: 4, easing: ease },
        { offset: at(900), zIndex: 4 },
        { offset: at(901), zIndex: 1 },
        { offset: at(1450), transform: 'perspective(1400px) rotateX(180deg)', zIndex: 1 },
        { offset: at(2250), transform: 'perspective(1400px) rotateX(180deg)', opacity: 1, zIndex: 1 },
        { offset: at(2900), opacity: 0 },
        { offset: 1, transform: 'perspective(1400px) rotateX(180deg)', opacity: 0, zIndex: 1 }]),
      run('.back', drop), run('.front', drop),
      run(card, [
        { offset: 0, transform: `translateY(${dy(ey + eh * .08)}px) scale(${s})`, clipPath: clip(eh * .84), zIndex: 2 },
        { offset: at(1350), transform: `translateY(${dy(ey + eh * .08)}px) scale(${s})`, clipPath: clip(eh * .84), zIndex: 2, easing: ease },
        { offset: at(2250), transform: `translateY(${dy(up)}px) scale(${s})`, clipPath: clip(eh * .84), zIndex: 2, easing: out },
        { offset: at(2251), zIndex: 6 },
        { offset: 1, transform: 'translateY(0) scale(1)', clipPath: 'inset(0 0 0px 0 round 22px)', zIndex: 6 }]),
      run('.content', [
        { offset: 0, opacity: 0 }, { offset: at(2600), opacity: 0 }, { offset: 1, opacity: 1 }]),
      run('.hint', [
        { offset: 0, opacity: 1 }, { offset: at(300), opacity: 0 }, { offset: 1, opacity: 0 }])
    ];
  }

  function finishState() {
    opened = true; button.hidden = true; card.setAttribute('aria-hidden', 'false');
  }
  function open() {
    if (opened) return;
    finishState();
    anims.forEach(a => reduce.matches ? a.finish() : a.play());
  }

  function refresh() {
    layout(); build();
    if (opened) anims.forEach(a => a.finish());
  }
  button.addEventListener('click', open);
  addEventListener('resize', refresh);
  refresh();
  // فتح تلقائي بعد لحظة قصيرة لرؤية الظرف المغلق أولاً
  // (مع reduced-motion: open() ينهي الحالة فوراً بدون أنيميشن)
  setTimeout(open, reduce.matches ? 250 : 900);
  // للمعاينة: letter.seek(ms) أو letter.open()
  window.letter = { open, seek(ms) { anims.forEach(a => { a.pause(); a.currentTime = ms; }); } };
})();
