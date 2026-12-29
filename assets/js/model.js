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
  (async () => {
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
        src: './assets/model.glb', alt: '2027 centerpiece',
        'camera-controls': '', 'disable-zoom': '',
        'touch-action': 'pan-y',
        'shadow-intensity': '0.8', 'shadow-softness': '1', exposure: '0.9',
        'rotation-per-second': '8deg', 'interaction-prompt': 'none',
      }).forEach(([k, v]) => mv.setAttribute(k, v));
      if (!reduce) mv.setAttribute('auto-rotate', '');

      const stage = document.querySelector('.stage');
      mv.addEventListener('load', () => stage.classList.add('has-model'));
      mv.addEventListener('error', () => mv.remove()); // fallback آمن: idle+mist يبقيان
      stage.append(mv);
    } catch (e) {
      console.info('[model] unavailable, placeholder stays.', e);
    }
  })();
}
