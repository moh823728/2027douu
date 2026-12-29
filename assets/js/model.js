const HAS_MODEL = false; // اجعلها true بعد إضافة assets/model.glb
if (HAS_MODEL) {
  const lib = document.createElement('script');
  lib.type = 'module';
  lib.src = './assets/vendor/model-viewer.min.js';
  document.head.append(lib);
  const mv = document.createElement('model-viewer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.entries({ src: './assets/model.glb', alt: '2027 centerpiece', 'camera-controls': '', 'disable-zoom': '',
    'touch-action': 'pan-y', 'shadow-intensity': '0.8', 'shadow-softness': '1', exposure: '0.9',
    'rotation-per-second': '8deg', 'interaction-prompt': 'none' }).forEach(([k, v]) => mv.setAttribute(k, v));
  if (!reduce) mv.setAttribute('auto-rotate', '');
  const stage = document.querySelector('.stage');
  mv.addEventListener('load', () => stage.classList.add('has-model'));
  mv.addEventListener('error', () => mv.remove());
  stage.append(mv);
}
