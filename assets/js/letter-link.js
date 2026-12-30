/* يوضع في sit/assets/js/ ويربط الصفحة الأولى بصفحة الرسالة في sit/letter/ */
(() => {
  const DELAY_AFTER_ZERO = 4000; // مهلة للاحتفال قبل الانتقال
  const go = () => { location.href = './letter/index.html'; };
  window.goToLetter = go;
  document.addEventListener('click', e => {
    if (!e.target.closest('.cta')) return;
    e.preventDefault(); e.stopImmediatePropagation(); go();
  }, true);
  // حدث newyear يطلقه countdown.js عند الصفر. الانتقال التلقائي مرة واحدة في الجلسة.
  addEventListener('newyear', () => {
    try {
      if (sessionStorage.getItem('letter-shown')) return;
      sessionStorage.setItem('letter-shown', '1');
    } catch (e) {}
    setTimeout(go, DELAY_AFTER_ZERO);
  });
})();
