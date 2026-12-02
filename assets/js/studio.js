/* =====================================================================
   Design studio (index.html) — live previews and the card-to-page
   opening animation. Each preview is the real portal in an iframe,
   rendered at desktop size and scaled down to fit its card.
   ===================================================================== */
(function () {
  'use strict';
  var FRAME_W = 1440, FRAME_H = 900;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));

  function fit(el) { el.style.setProperty('--s', (el.clientWidth / FRAME_W).toFixed(4)); }
  var previews = document.querySelectorAll('.preview');
  Array.prototype.forEach.call(previews, fit);
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (entries) { entries.forEach(function (e) { fit(e.target); }); });
    Array.prototype.forEach.call(previews, function (p) { ro.observe(p); });
  } else {
    window.addEventListener('resize', function () { Array.prototype.forEach.call(previews, fit); });
  }

  var opening = null;

  function open(card) {
    if (opening) return;
    var href = card.href;
    var prev = card.querySelector('.preview');
    var frame = prev.querySelector('iframe');
    if (reduce.matches || !prev.animate) { location.href = href; return; }

    var r = prev.getBoundingClientRect();
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var s0 = r.width / FRAME_W, s1 = vw / FRAME_W;

    // Hold the card's space, then lift the live preview out and grow it to fill the screen.
    var ph = document.createElement('div');
    ph.className = 'preview-ph';
    ph.style.height = r.height + 'px';
    prev.parentNode.insertBefore(ph, prev);
    card.classList.add('is-opening');
    document.body.classList.add('opening');
    prev.style.position = 'fixed';
    prev.style.top = r.top + 'px'; prev.style.left = r.left + 'px';
    prev.style.width = r.width + 'px'; prev.style.height = r.height + 'px';
    prev.style.margin = '0'; prev.style.aspectRatio = 'auto';
    frame.style.height = Math.max(FRAME_H, Math.ceil(FRAME_W * vh / vw)) + 'px';

    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    document.body.appendChild(scrim);

    var timing = { duration: 620, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' };
    var anims = [
      prev.animate([
        { top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '17px' },
        { top: '0px', left: '0px', width: vw + 'px', height: vh + 'px', borderRadius: '0px' }
      ], timing),
      frame.animate([{ transform: 'scale(' + s0 + ')' }, { transform: 'scale(' + s1 + ')' }], timing),
      scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out', fill: 'forwards' })
    ];
    opening = { card: card, prev: prev, frame: frame, ph: ph, scrim: scrim, anims: anims };
    anims[0].finished.then(function () { location.href = href; }, function () {});
  }

  // Undo the opening state when the page is restored from the back/forward cache.
  function reset() {
    if (!opening) return;
    opening.anims.forEach(function (a) { a.cancel(); });
    opening.prev.removeAttribute('style');
    opening.frame.style.height = '';
    opening.ph.remove(); opening.scrim.remove();
    opening.card.classList.remove('is-opening');
    document.body.classList.remove('opening');
    fit(opening.prev);
    opening = null;
  }

  cards.forEach(function (card) {
    card.addEventListener('click', function (e) {
      // let ctrl/cmd/shift/middle clicks open a new tab as normal
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(card);
    });
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) reset(); });
})();
