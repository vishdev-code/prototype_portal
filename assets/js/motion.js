/* =====================================================================
   Scroll state for motion.css — adds .is-scrolled to <html> once the page
   has scrolled a little, so the header can pick up a shadow. One passive
   listener, batched to one update per animation frame.
   ===================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  var ticking = false;
  function update() {
    ticking = false;
    root.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();
