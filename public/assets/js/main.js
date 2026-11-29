/* jump bar: hairline once scrolled, name once the big one is gone, and the section you are in */
(function () {
  var bar = document.querySelector('.bar'), h1 = document.querySelector('header h1');
  if (!bar || !h1) return;
  var links = [].slice.call(bar.querySelectorAll('.jump a')), secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var here = null, queued = false;
  function update() {
    queued = false;
    bar.classList.toggle('stuck', window.scrollY > 4);
    bar.classList.toggle('past', h1.getBoundingClientRect().bottom < 56);
    var line = window.innerHeight * 0.38, now = null, i;
    for (i = 0; i < secs.length; i++) if (secs[i] && secs[i].getBoundingClientRect().top <= line) now = links[i];
    if (now !== here) {
      if (here) { here.classList.remove('here'); here.removeAttribute('aria-current'); }
      if (now) { now.classList.add('here'); now.setAttribute('aria-current', 'true'); }
      here = now;
    }
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  update();
})();
