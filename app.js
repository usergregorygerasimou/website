/* Aegean RIB Experience — interaction layer */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------
     1. Loading screen
        Full sequence on the first page of a visit, a short
        handoff on every page after that.
     --------------------------------------------------------- */
  var loader = $('#loader');

  if (loader) {
    var seen = false;
    try { seen = sessionStorage.getItem('are-visited') === '1'; } catch (e) {}
    if (seen) loader.classList.add('quick');

    var hold = reduced ? 250 : (seen ? 700 : 2100);
    var bar = $('.loader-bar', loader);
    var pct = $('#loader-pct');
    var t0 = performance.now();

    var step = function (now) {
      var p = Math.min(1, (now - t0) / hold);
      var eased = 1 - Math.pow(1 - p, 3);
      if (bar) bar.style.width = (eased * 100).toFixed(1) + '%';
      if (pct) pct.textContent = Math.round(eased * 100);
      if (p < 1) { requestAnimationFrame(step); } else { done(); }
    };

    var done = function () {
      try { sessionStorage.setItem('are-visited', '1'); } catch (e) {}
      loader.classList.add('done');
      document.body.classList.remove('is-loading');
      document.body.classList.add('ready');
      setTimeout(function () { loader.setAttribute('hidden', ''); }, 900);
    };

    requestAnimationFrame(step);
  } else {
    document.body.classList.add('ready');
  }

  /* ---------------------------------------------------------
     2. Navbar: glass on scroll, hide when scrolling down
     --------------------------------------------------------- */
  var navbar = $('.navbar');
  var progress = $('#scroll-progress');
  var dock = $('.dock');
  var lastY = window.scrollY || 0;
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    var max = document.documentElement.scrollHeight - window.innerHeight;

    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

    if (navbar) {
      navbar.classList.toggle('scrolled', y > 60);
      // only hide once well past the fold, and never while the menu is open
      var hide = y > 400 && y > lastY && !document.body.classList.contains('menu-open');
      navbar.classList.toggle('hidden', hide);
    }
    if (dock) dock.classList.toggle('show', y > window.innerHeight * 0.5);

    lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------------------------------------------------------
     3. Mobile drawer
     --------------------------------------------------------- */
  var burger = $('.burger');
  var drawer = $('.drawer');

  if (burger && drawer) {
    $$('nav a', drawer).forEach(function (a, i) {
      a.style.animationDelay = (0.14 + i * 0.06) + 's';
    });

    burger.addEventListener('click', function () {
      var open = drawer.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
      if (open && navbar) navbar.classList.remove('hidden');
    });

    var close = function () {
      drawer.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
    };

    drawer.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('open')) close();
    });
  }

  /* ---------------------------------------------------------
     4. Reveal on scroll
     --------------------------------------------------------- */
  var targets = $$('[data-reveal]');

  if (targets.length && 'IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.style.transitionDelay = (parseFloat(el.getAttribute('data-reveal')) || 0) + 's';
        el.classList.add('revealed');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('revealed'); });
  }

  /* ---------------------------------------------------------
     5. Hero parallax
     --------------------------------------------------------- */
  var heroBg = $('.hero-background');
  if (heroBg && heroBg.tagName === 'IMG' && !reduced) {
    var pTick = false;
    window.addEventListener('scroll', function () {
      if (pTick) return;
      pTick = true;
      requestAnimationFrame(function () {
        var y = window.scrollY || 0;
        if (y < window.innerHeight * 1.3) {
          heroBg.style.translate = '0 ' + (y * 0.2).toFixed(1) + 'px';
        }
        pTick = false;
      });
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     6. Pointer effects: cursor, card tilt and glare, magnets
     --------------------------------------------------------- */
  if (finePointer && !reduced) {
    var ring = document.createElement('div');
    var dot = document.createElement('div');
    ring.className = 'cursor-ring';
    dot.className = 'cursor-dot';
    document.body.appendChild(ring);
    document.body.appendChild(dot);

    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      if (!ring.classList.contains('is-ready')) {
        ring.classList.add('is-ready');
        dot.classList.add('is-ready');
      }
    }, { passive: true });

    (function follow() {
      rx += (mx - rx) * 0.17;
      ry += (my - ry) * 0.17;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(follow);
    })();

    var hot = 'a, button, .card, input, select, textarea';
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest && e.target.closest(hot)) ring.classList.add('is-active');
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest && e.target.closest(hot)) ring.classList.remove('is-active');
    });

    // Cards: a small tilt plus a glare that tracks the pointer
    $$('.card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (px * 100) + '%');
        card.style.setProperty('--my', (py * 100) + '%');
        card.style.transform =
          'perspective(1000px) rotateX(' + ((0.5 - py) * 4).toFixed(2) + 'deg) ' +
          'rotateY(' + ((px - 0.5) * 5).toFixed(2) + 'deg) translateY(-10px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });

    // Primary calls to action pull gently toward the pointer
    $$('.btn-primary').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform =
          'translate(' + (e.clientX - r.left - r.width / 2) * 0.2 + 'px,' +
          (e.clientY - r.top - r.height / 2) * 0.28 + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     7. Back to top
     --------------------------------------------------------- */
  var toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------------------------------------------------------
     8. Booking form
        Posts to Formspree in the background so the visitor stays
        on the page, with the result shown inline.
     --------------------------------------------------------- */
  var form = $('#booking-form');
  if (form) {
    var status = $('#form-status');
    var button = form.querySelector('button[type="submit"]');

    var say = function (msg, state) {
      if (!status) return;
      status.textContent = msg;
      status.className = 'form-status' + (state ? ' is-' + state : '');
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!form.checkValidity()) {
        say(form.getAttribute('data-invalid'), 'error');
        var bad = form.querySelector(':invalid');
        if (bad) bad.focus();
        return;
      }

      say(form.getAttribute('data-sending'), 'busy');
      if (button) button.disabled = true;

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        form.reset();
        say(form.getAttribute('data-ok'), 'ok');
      }).catch(function () {
        say(form.getAttribute('data-err'), 'error');
      }).then(function () {
        if (button) button.disabled = false;
      });
    });
  }
})();
