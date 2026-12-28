/* Classic Builders — public site behaviour.
   Plain JavaScript, no libraries, no trackers. The page looks and scrolls the
   same whether or not the server is running; only the quote form needs it. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------------- year ---------------- */
  var yearEl = $('#year');
  if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }

  /* ---------------- sticky bar ---------------- */
  var bar = $('#bar');
  var onScroll = function () {
    if (bar) { bar.classList.toggle('stuck', window.scrollY > 24); }
    /* phones: the quote bar at the bottom, from just past the first screen
       until the form is in view */
    var q = $('#quote');
    var past = window.scrollY > window.innerHeight * 0.6;
    var atForm = !!q && q.getBoundingClientRect().top < window.innerHeight * 0.8;
    document.body.classList.toggle('past-hero', past);
    document.body.classList.toggle('quote-ready', past && !atForm);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------------- reveal on scroll ---------------- */
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var io = null;
  if (!reduce && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }
  var watch = function (root) {
    var items = (root || document).querySelectorAll('.reveal:not(.in)');
    for (var i = 0; i < items.length; i++) {
      if (io) { io.observe(items[i]); } else { items[i].classList.add('in'); }
    }
  };
  /* Sections are only hidden for the ease-in once this script is running and
     watching them, so a failed script can never hide any words. */
  watch(document);
  if (io) { document.documentElement.classList.add('motion'); }

  var getJSON = function (url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) { throw new Error('not ok'); }
      return r.json();
    });
  };

  /* ---------------- settings from content.json ----------------
     Only fills in things that are actually known. Nothing is ever
     shown as a placeholder. */
  var applyContent = function (c) {
    var b = (c && c.business) || {};
    var i, els;

    if (b.areaLine) {
      els = document.querySelectorAll('[data-area]');
      for (i = 0; i < els.length; i++) { els[i].textContent = b.areaLine; }
    }
    if (b.instagram) {
      els = document.querySelectorAll('[data-ig]');
      for (i = 0; i < els.length; i++) { els[i].setAttribute('href', b.instagram); }
    }
    /* Facebook and LinkedIn stay hidden until a real address is filled in. */
    [['facebook', /^https:\/\/([a-z-]+\.)?facebook\.com\/./i], ['linkedin', /^https:\/\/([a-z-]+\.)?linkedin\.com\/./i]].forEach(function (s) {
      var a = $('[data-social="' + s[0] + '"]');
      if (a && s[1].test(b[s[0]] || '')) { a.setAttribute('href', b[s[0]]); a.hidden = false; }
    });
    if (b.instagramHandle) {
      var h = $('[data-ig-handle]');
      if (h) { h.textContent = b.instagramHandle; }
    }
    /* Email shows up only once there is one. */
    if (b.email) {
      var em = $('[data-email]');
      if (em) {
        em.setAttribute('href', 'mailto:' + b.email);
        em.textContent = b.email;
        em.hidden = false;
      }
    }
    if (b.registrationNumber) {
      var reg = $('[data-reg]');
      if (reg) {
        reg.textContent = 'MA Home Improvement Contractor Reg. #' + b.registrationNumber;
        reg.hidden = false;
      }
    }
  };

  getJSON('content.json').then(applyContent).catch(function () {
    /* opened straight off the disk: the words in the HTML stand on their own */
  });

  /* ---------------- services: the big picture follows the list ---------------- */
  var stage = $('#svcStage');
  var svcs = document.querySelectorAll('.svc');
  if (stage && svcs.length) {
    var shots = [];
    for (var s = 0; s < svcs.length; s++) {
      var c = svcs[s].querySelector('img').cloneNode(false);
      c.alt = '';
      stage.appendChild(c);
      shots.push(c);
    }
    var pick = function (n) {
      for (var k = 0; k < shots.length; k++) {
        shots[k].classList.toggle('on', k === n);
        svcs[k].classList.toggle('on', k === n);
      }
    };
    pick(0);
    Array.prototype.forEach.call(svcs, function (li, n) {
      li.addEventListener('mouseenter', function () { pick(n); });
    });
    if ('IntersectionObserver' in window) {
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { pick(Number(e.target.getAttribute('data-i'))); } });
      }, { rootMargin: '-48% 0px -48% 0px' });
      Array.prototype.forEach.call(svcs, function (li) { so.observe(li); });
    }
  }

  /* ---------------- before / after ---------------- */
  var ba = $('#ba');
  if (ba) {
    var range = ba.querySelector('.ba-range');
    var setPos = function () { ba.style.setProperty('--pos', range.value + '%'); };
    range.addEventListener('input', setPos);
    setPos();
  }

  /* ---------------- work gallery ---------------- */
  var KINDS = [['all', 'All'], ['framing', 'Framing'], ['siding', 'Siding'], ['bathrooms', 'Bathrooms'],
    ['doors', 'Doors'], ['outside', 'Decks and Concrete']];
  var FIRST = window.innerWidth < 620 ? 5 : 9;
  var showAll = false;
  var kind = 'all';

  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text !== undefined && text !== null) { n.textContent = text; }
    return n;
  };
  var photoURL = function (f) { return 'photos/' + f; };

  var lb = $('#lb');
  var lbJob = null;
  var lbAt = 0;
  var lbShow = function (n) {
    lbAt = (n + lbJob.photos.length) % lbJob.photos.length;
    $('#lbImg').src = photoURL(lbJob.photos[lbAt]);
    $('#lbImg').alt = lbJob.title;
    $('#lbCap').textContent = lbJob.title + (lbJob.photos.length > 1 ? ', ' + (lbAt + 1) + ' of ' + lbJob.photos.length : '');
    lb.classList.toggle('one', lbJob.photos.length < 2);
  };
  if (lb) {
    lb.querySelector('.lb-x').addEventListener('click', function () { lb.close(); });
    lb.querySelector('.lb-prev').addEventListener('click', function () { lbShow(lbAt - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { lbShow(lbAt + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.tagName === 'FIGURE') { lb.close(); } });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { lbShow(lbAt - 1); }
      if (e.key === 'ArrowRight') { lbShow(lbAt + 1); }
    });
  }

  var makeJob = function (job) {
    var art = el('article', 'job reveal' + (job.size ? ' job-' + job.size : ''));
    art.setAttribute('data-kind', job.service || '');
    var b = el('button', 'job-open');
    b.type = 'button';
    b.setAttribute('aria-label', 'Open photos: ' + job.title);
    var img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = job.title;
    img.src = photoURL(job.photos[0]);
    b.appendChild(img);
    if (job.photos.length > 1) { b.appendChild(el('span', 'job-count', job.photos.length + ' photos')); }
    b.addEventListener('click', function () {
      if (!lb || !lb.showModal) { return; }
      lbJob = job;
      lbShow(0);
      lb.showModal();
    });
    art.appendChild(b);
    art.appendChild(el('h3', 'job-title', job.title));
    if (job.caption) { art.appendChild(el('p', 'job-note', job.caption)); }
    return art;
  };

  var refresh = function () {
    var tiles = document.querySelectorAll('.job');
    var n = 0;
    for (var i = 0; i < tiles.length; i++) {
      var hit = kind === 'all' || tiles[i].getAttribute('data-kind') === kind;
      if (hit) { n++; }
      tiles[i].hidden = !hit || (kind === 'all' && !showAll && n > FIRST);
    }
    var more = $('#more');
    if (more) { more.hidden = !(kind === 'all' && !showAll && n > FIRST); }
    var cs = document.querySelectorAll('#chips button');
    for (i = 0; i < cs.length; i++) { cs[i].setAttribute('aria-pressed', String(cs[i].getAttribute('data-k') === kind)); }
  };

  var buildGallery = function (jobs) {
    var g = $('#gallery');
    var chips = $('#chips');
    if (!g) { return; }
    jobs.forEach(function (job) { if (job.photos && job.photos.length) { g.appendChild(makeJob(job)); } });
    KINDS.forEach(function (k) {
      var b = el('button', 'chip', k[1]);
      b.type = 'button';
      b.setAttribute('data-k', k[0]);
      b.addEventListener('click', function () { kind = k[0]; refresh(); });
      chips.appendChild(b);
    });
    refresh();
    watch(g);
  };
  /* a service opens Our Work on that type of job; the link does the scrolling */
  Array.prototype.forEach.call(document.querySelectorAll('.svc a[data-kind]'), function (a) {
    a.addEventListener('click', function () { kind = a.getAttribute('data-kind'); refresh(); });
  });
  var moreBtn = $('#more');
  if (moreBtn) { moreBtn.addEventListener('click', function () { showAll = true; refresh(); }); }

  getJSON('photos/manifest.json')
    .then(function (m) { buildGallery((m && m.jobs) || []); })
    .catch(function () { /* the Instagram link below still works */ });

  /* ---------------- quote form ---------------- */
  var form = $('#quoteForm');
  if (!form) { return; }

  var errBox = $('#formErr');
  var submitBtn = $('#qsubmit');
  var submitLabel = $('#qsubmitLabel');
  var loadedAt = $('#loadedAt');
  var tokenEl = $('#formToken');
  var botLabel = $('#botLabel');
  var photosInput = $('#photos');
  var MAX_PHOTOS = 6;
  var MAX_MB = 40;          /* before shrinking */
  var BUSY = 'We’re getting a lot of requests right now. Please try again tomorrow, or message us on Instagram.';

  if (loadedAt) { loadedAt.value = String(Date.now()); }

  var showErr = function (msg) {
    if (!errBox) { return; }
    errBox.textContent = msg;
    errBox.hidden = false;
    errBox.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  };
  var clearErr = function () {
    if (errBox) { errBox.hidden = true; }
    var bad = form.querySelectorAll('.f-bad');
    for (var i = 0; i < bad.length; i++) { bad[i].classList.remove('f-bad'); }
  };

  if (photosInput) {
    photosInput.addEventListener('change', function () {
      var files = photosInput.files;
      if (!files) { return; }
      if (files.length > MAX_PHOTOS) {
        showErr('Please choose ' + MAX_PHOTOS + ' photos or fewer.');
        photosInput.value = '';
        return;
      }
      for (var i = 0; i < files.length; i++) {
        if (files[i].size > MAX_MB * 1024 * 1024) {
          showErr('That photo is too large. Please keep each one under ' + MAX_MB + ' MB.');
          photosInput.value = '';
          return;
        }
      }
      clearErr();
    });
  }

  var markBad = function (name) {
    var input = form.querySelector('[name="' + name + '"]');
    if (!input) { return; }
    var f = input.closest ? input.closest('.f') : null;
    if (f) { f.classList.add('f-bad'); }
  };

  var REQUIRED = [
    ['name', 'your name'],
    ['phone', 'a phone number'],
    ['town', 'your town'],
    ['workType', 'the type of work'],
    ['details', 'a project description'],
    ['timing', 'your timing'],
    ['botAnswer', 'the answer to the quick check']
  ];

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearErr();

    var missing = [];
    REQUIRED.forEach(function (pair) {
      var input = form.querySelector('[name="' + pair[0] + '"]');
      if (!input || !String(input.value).trim()) { missing.push(pair[1]); markBad(pair[0]); }
    });
    if (missing.length) {
      showErr('Please add ' + missing.join(', ') + '.');
      return;
    }

    showErr('This is a draft, so nothing was sent. On the finished website, your request would go through here.');
    return;
  });
})();
