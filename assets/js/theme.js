/* =====================================================================
   Theme loader — runs synchronously in <head>, before the page paints.
   Picks the design from ?theme= in the URL and sets <html data-theme>.
   All theme stylesheets are already linked in portal.html: aurora.css is
   the default look (and the shared Home layout), and iris.css only applies
   under [data-theme^="iris"]. Setting the attribute here, before first
   paint, means there is no flash of the wrong design.

     portal.html                       → aurora (default)
     portal.html?theme=iris-lilac      → Iris, soft lilac tiles
     portal.html?theme=iris-gradient   → Iris, gradient tiles
     portal.html?theme=iris-spectrum   → Iris + secondary palette used for meaning
   ===================================================================== */
(function () {
  'use strict';
  var THEMES = {
    'aurora':        { label: 'Aurora glass',  color: '#1d2a33', swatch: 'linear-gradient(135deg,#ffc3a6,#ffe29a 50%,#9fe3da)' },
    'iris-lilac':    { label: 'Iris Lilac',    color: '#3E0D58', swatch: 'linear-gradient(135deg,#EDE1F4,#C9AEE0)' },
    'iris-gradient': { label: 'Iris Gradient', color: '#3E0D58', swatch: 'linear-gradient(135deg,#3E0D58,#8A45B8)' },
    'iris-spectrum': { label: 'Iris Spectrum', color: '#3E0D58', swatch: 'conic-gradient(#3E0D58 0 25%,#1B949D 0 50%,#F5AD09 0 75%,#FF32AA 0)' }
  };
  var DEFAULT = 'aurora';

  var requested = null;
  try { requested = new URLSearchParams(location.search).get('theme'); } catch (e) { /* very old browser */ }
  var theme = Object.prototype.hasOwnProperty.call(THEMES, requested) ? requested : DEFAULT;

  var root = document.documentElement;
  root.setAttribute('data-theme', theme);
  window.DENIZNS_THEMES = THEMES;
  window.DENIZNS_THEME = theme;

  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEMES[theme].color);

  // Iris draws its progress ring with an SVG gradient that CSS can reference
  // as url(#irisGrad); add the definition once the body exists.
  if (theme.indexOf('iris') === 0) {
    document.addEventListener('DOMContentLoaded', function () {
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.position = 'absolute';
      svg.innerHTML = '<defs><linearGradient id="irisGrad" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#3E0D58"/><stop offset="1" stop-color="#8A45B8"/></linearGradient></defs>';
      document.body.insertBefore(svg, document.body.firstChild);
    });
  }
})();
