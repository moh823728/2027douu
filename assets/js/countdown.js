(() => {
  const TARGET = Date.parse('2027-01-01T00:00:00+01:00');
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const preview = local && Number(new URLSearchParams(location.search).get('preview'));
  const end = preview ? Date.now() + preview * 1000 : TARGET;
  const cards = [...document.querySelectorAll('.card')];
  let timer = 0, done = false;

  function update() {
    clearTimeout(timer);
    const left = end - Date.now();
    const total = Math.max(0, Math.ceil(left / 1000));
    const values = [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60];
    cards.forEach((card, i) => {
      const el = card.querySelector('.num > span'), text = String(values[i]).padStart(2, '0');
      if (el.textContent !== text) {
        el.textContent = text;
        el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
        if (i === 3 && total > 0 && total <= 10) cards.forEach(c => {
          c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse');
        });
      }
    });
    if (total === 0) return finish();
    timer = setTimeout(update, (left % 1000) || 1000);
  }

  function finish() {
    if (done) return; done = true;
    document.body.classList.add('is-2027');
    document.querySelector('.finale').innerHTML = '<strong>Happy New Year 2027</strong><span lang="ar" dir="rtl">سنة سعيدة</span>';
    dispatchEvent(new Event('newyear'));
  }

  // انتظر تحميل scene.js حتى يستقبل حدث newyear
  document.addEventListener('DOMContentLoaded', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !done) update(); });

  // زر Enter 2027: رسالة قصيرة عند الضغط
  const cta = document.querySelector('.cta');
  if (cta) cta.addEventListener('click', () => {
    const note = document.createElement('div');
    note.className = 'cta-note';
    note.setAttribute('aria-live', 'polite');
    note.textContent = 'كل عام وأنت بخير';
    document.body.append(note);
    note.style.transition = 'opacity .4s ease';
    setTimeout(() => { note.style.opacity = '0'; setTimeout(() => note.remove(), 450); }, 1750);
  });
})();
