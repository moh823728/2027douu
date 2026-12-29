const HAS_MODEL = true; // assets/model.glb موجود (Tripo، meshopt ~2.4MB)

function loadScript(src, type) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    if (type) s.type = type;
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

if (HAS_MODEL) {
  // file:// يمنع تحميل الـ GLB — نعرض تنبيهاً واضحاً بدل فراغ صامت
  if (location.protocol === 'file:') {
    const note = document.createElement('div');
    note.className = 'cta-note';
    note.setAttribute('aria-live', 'polite');
    note.textContent = 'شغّل OPEN-SITE.bat أو افتح http://localhost:8000 لعرض المجسم';
    document.body.append(note);
    note.style.transition = 'opacity .4s ease';
    setTimeout(() => { note.style.opacity = '0'; setTimeout(() => note.remove(), 450); }, 6000);
  }
  (async () => {
    // file:// لن يعمل — لا فائدة من محاولة التحميل
    if (location.protocol === 'file:') return;
    // فحص WebGL أولاً — model-viewer لا يعمل بدونها (أجهزة/متصفحات قديمة أو
    // تسريع عتاد معطّل)
    const gl = document.createElement('canvas').getContext('webgl2')
            || document.createElement('canvas').getContext('webgl');
    if (!gl) {
      console.warn('[model] WebGL غير متوفر في هذا المتصفح — المجسم لن يظهر. فعّل تسريع الأجهزة.');
      return;
    }
    try {
      // model-viewer لا يضمّ مفكك meshopt — نوفّره محلياً (نسخة classic script
      // من three.js مع إزالة سطر export) قبل إنشاء العنصر
      await loadScript('./assets/vendor/model-viewer.min.js', 'module');
      const MVClass = window.ModelViewerElement || customElements.get('model-viewer');
      if (MVClass) {
        try { MVClass.meshoptDecoderLocation = './assets/vendor/meshopt_decoder.js'; }
        catch (e) { /*Readonly في بعض البناءات — الـ fallback يبقى */ }
      }

      const mv = document.createElement('model-viewer');
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      Object.entries({
        src: './assets/model.glb', alt: 'مجسم 2027',
        'camera-controls': '', 'disable-zoom': '',
        'touch-action': 'pan-y',
        'shadow-intensity': '0.8', 'shadow-softness': '1', exposure: '0.9',
        'rotation-per-second': '8deg', 'interaction-prompt': 'none',
      }).forEach(([k, v]) => mv.setAttribute(k, v));
      if (!reduce) mv.setAttribute('auto-rotate', '');

      const stage = document.querySelector('.stage');
      mv.addEventListener('load', () => {
        stage.classList.add('has-model');
        console.info('[model] تم تحميل المجسم بنجاح');
      });
      mv.addEventListener('error', (e) => {
        console.warn('[model] فشل تحميل المجسم:', e.detail || e);
        mv.remove(); // fallback آمن: idle+mist يبقيان
      });
      stage.append(mv);
    } catch (e) {
      console.info('[model] unavailable, placeholder stays.', e);
    }
  })();
}
