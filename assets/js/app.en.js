/* ============================================================
   螢火蟲SUGO Girl — interactions
   Vanilla JS, no dependencies.
============================================================ */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  /* ---------- 1. Header: scroll state, progress bar, to-top ---------- */
  var header = $('#siteHeader');
  var progress = $('#scrollProgress');
  var toTop = $('#toTop');
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (progress) {
      var doc = document.documentElement;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, y / max));
      progress.style.transform = 'scaleX(' + ratio + ')';
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: scrollBehavior });
    });
  }

  /* ---------- 2. Mobile navigation ---------- */
  var navToggle = $('.nav-toggle');
  var navLinks = $('#navLinks');
  if (navToggle && navLinks) {
    var setNav = function (open) {
      navLinks.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? "Close menu" : "Open menu");
    };
    navToggle.addEventListener('click', function () {
      setNav(!navLinks.classList.contains('is-open'));
    });
    $$('a', navLinks).forEach(function (a) {
      a.addEventListener('click', function () { setNav(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
        setNav(false);
        navToggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (!navLinks.classList.contains('is-open')) return;
      if (!navLinks.contains(e.target) && !navToggle.contains(e.target)) setNav(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) setNav(false);
    });
  }

  /* ---------- 3. Scroll reveal ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- 4. FAQ: one open at a time (also native details name) ---------- */
  var faqItems = $$('.faq-item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (item.open) {
        faqItems.forEach(function (other) {
          if (other !== item) other.open = false;
        });
      }
    });
  });

  /* ---------- 5. Firefly canvas ---------- */
  (function initFireflies() {
    var canvas = $('#fireflies');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var hero = canvas.closest('.hero') || canvas.parentElement;
    var colors = ['204,255,63', '255,210,90', '232,255,168'];
    var sprites = colors.map(function (col) {
      var s = document.createElement('canvas');
      s.width = 64; s.height = 64;
      var c = s.getContext('2d');
      var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(' + col + ',1)');
      g.addColorStop(0.16, 'rgba(' + col + ',.82)');
      g.addColorStop(0.42, 'rgba(' + col + ',.22)');
      g.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
      return s;
    });

    var W = 0, H = 0, dpr = 1, flies = [], raf = 0, last = 0;
    var isVisible = true;
    var motionPref = null;
    try { motionPref = window.localStorage.getItem('firefly-motion'); } catch (e) {}
    var motionOn = motionPref === 'on' ? true : (motionPref === 'off' ? false : !reduceMotion);
    var motionBtn = $('#motionToggle');
    var pointer = { x: -9999, y: -9999 };
    var rand = function (a, b) { return a + Math.random() * (b - a); };

    function makeFly() {
      return {
        x: rand(0, W), y: rand(0, H),
        r: rand(0.8, 2.1),
        size: rand(26, 92),
        col: Math.floor(Math.random() * colors.length),
        alpha: rand(0.2, 0.75),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.25, 0.9),
        drift: rand(0.06, 0.34),
        vx: rand(-0.12, 0.12),
        vy: rand(-0.14, 0.08),
        tw: rand(0.5, 1.6)
      };
    }

    function build() {
      var count = Math.round((W * H) / 16500);
      count = W < 640 ? Math.min(64, Math.max(36, Math.round(count * 1.35))) : Math.min(105, Math.max(28, count));
      flies = [];
      for (var i = 0; i < count; i++) flies.push(makeFly());
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (!motionOn) draw(0, 0);
    }

    function draw(now, step) {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (var i = 0; i < flies.length; i++) {
        var f = flies[i];
        if (step > 0) {
          f.x += (Math.cos(now * 0.0004 * f.speed + f.phase) * f.drift + f.vx) * step;
          f.y += (Math.sin(now * 0.0004 * f.speed * 1.35 + f.phase) * f.drift + f.vy) * step;

          if (pointer.x > -1000) {
            var dx = f.x - pointer.x;
            var dy = f.y - pointer.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 120 && dist > 0.01) {
              var push = ((120 - dist) / 120) * 0.75 * step;
              f.x += (dx / dist) * push;
              f.y += (dy / dist) * push;
            }
          }

          if (f.x < -60) f.x = W + 40;
          if (f.x > W + 60) f.x = -40;
          if (f.y < -60) f.y = H + 40;
          if (f.y > H + 60) f.y = -40;
        }

        var twinkle = 0.55 + 0.45 * Math.sin(now * 0.001 * f.tw + f.phase * 2);
        var alpha = f.alpha * twinkle;
        var s = f.size * (0.85 + 0.35 * twinkle);

        ctx.globalAlpha = Math.max(0, alpha);
        ctx.drawImage(sprites[f.col], f.x - s / 2, f.y - s / 2, s, s);

        ctx.globalAlpha = Math.min(1, alpha * 1.3);
        ctx.fillStyle = '#efffb0';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.globalAlpha = 1;
    }

    function tick(now) {
      if (!isVisible) { raf = 0; last = 0; return; }
      if (!last) last = now;
      var step = Math.min(2.4, (now - last) / 16.667);
      last = now;
      draw(now, W < 640 ? step * 1.35 : step);
      raf = window.requestAnimationFrame(tick);
    }

    function start() {
      if (!motionOn || raf) return;
      last = 0;
      raf = window.requestAnimationFrame(tick);
    }
    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }

    resize();
    if (motionOn) start(); else draw(0, 0);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
        if (isVisible) start(); else stop();
      }, { threshold: 0.01 }).observe(hero);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else if (isVisible) start();
    });

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        resize();
        if (!motionOn) draw(0, 0);
      }, 150);
    });

    function syncMotionButton() {
      if (!motionBtn) return;
      motionBtn.setAttribute('aria-pressed', motionOn ? 'true' : 'false');
      var state = motionBtn.querySelector('[data-motion-state]');
      if (state) state.textContent = motionOn ? "On" : "Close";
    }
    syncMotionButton();
    if (motionBtn) {
      motionBtn.addEventListener('click', function () {
        motionOn = !motionOn;
        try { window.localStorage.setItem('firefly-motion', motionOn ? 'on' : 'off'); } catch (e) {}
        syncMotionButton();
        if (motionOn) { last = 0; start(); }
        else { stop(); draw(0, 0); }
      });
    }

    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = hero.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', function () {
      pointer.x = -9999; pointer.y = -9999;
    });
  })();

  /* ---------- 6. Quiz ---------- */
  (function initQuiz() {
    var quiz = $('.quiz');
    if (!quiz) return;
    var steps = $$('[data-quiz-step]', quiz);
    var counter = $('#quizCounter');
    var bar = $('#quizBar');
    var result = $('#quizResult');
    var resultTitle = $('#quizResultTitle');
    var resultText = $('#quizResultText');
    var resultCta = $('#quizResultCta');
    var restart = $('#quizRestart');
    if (!steps.length || !result) return;

    var index = 0, voice = 0, text = 0, live = 0;

    var RESULTS = {
  "voice": {
    "title": "Voice Firefly",
    "text": "Your light starts when you speak. You love using tone, stories, and quick wit to hold a room—a Voice Chat Host who never has to show their face could be the most comfortable stage for you.",
    "cta": "Apply as a Voice Chat Host",
    "type": "語聊師"
  },
  "text": {
    "title": "Text Firefly",
    "text": "Your light lives between the lines. You notice the little things, remember details, and take your time with a reply—a Text Chat Host who never needs to turn on the mic is just right for you.",
    "cta": "Apply as a Text Chat Host",
    "type": "字聊師"
  },
  "live": {
    "title": "Live Firefly",
    "text": "Your light is meant to be seen by a crowd. You love sharing, setting the mood, and the live, in-the-moment energy of a stream—going live is where you shine most naturally.",
    "cta": "Apply as a Live Host",
    "type": "直播"
  },
  "all": {
    "title": "Three-mode Firefly",
    "text": "Voice, text, or live—you can find your rhythm in all three. You like talking, taking your time over written replies, and sharing your light on stream—choose \"I'd like to learn about all three\" at your interview, and we'll help you find the most comfortable starting point.",
    "cta": "I'd like to learn about all three",
    "type": "三種都想了解"
  }
};

    function showStep(i) {
      steps.forEach(function (s, n) { s.hidden = n !== i; });
      if (result) result.hidden = true;
      if (counter) {
        counter.textContent = '0' + (i + 1) + ' / 0' + steps.length;
      }
      if (bar) bar.style.width = (((i + 1) / steps.length) * 100).toFixed(2) + '%';
    }

    function showResult() {
      var top = Math.max(voice, text, live);
      var key = top >= 2 ? (voice === top ? 'voice' : text === top ? 'text' : 'live') : 'all';
      var r = RESULTS[key];
      if (resultTitle) resultTitle.textContent = r.title;
      if (resultText) resultText.textContent = r.text;
      if (resultCta) {
        resultCta.setAttribute('data-apply-type', r.type);
        resultCta.innerHTML = r.cta + ' <span aria-hidden="true">→</span>';
      }
      steps.forEach(function (s) { s.hidden = true; });
      if (result) {
        result.hidden = false;
        result.setAttribute('tabindex', '-1');
        result.focus({ preventScroll: true });
      }
      if (counter) counter.textContent = 'RESULT';
      if (bar) bar.style.width = '100%';
    }

    quiz.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-quiz-answer]') : null;
      if (!btn || !quiz.contains(btn)) return;
      if (btn.dataset.quizAnswer === 'voice') voice += 1;
      else if (btn.dataset.quizAnswer === 'live') live += 1;
      else text += 1;
      index += 1;
      if (index < steps.length) showStep(index); else showResult();
    });

    if (restart) {
      restart.addEventListener('click', function () {
        index = 0; voice = 0; text = 0;
        showStep(0);
        var first = steps[0].querySelector('[data-quiz-answer]');
        if (first) first.focus({ preventScroll: true });
      });
    }

    showStep(0);
  })();

  /* ---------- 7. Diamond → USD calculator ---------- */
  (function initCalculator() {
    var range = $('#diamondRange');
    if (!range) return;
    var diamondsOut = $('#calcDiamonds');
    var usdOut = $('#calcUSD');
    var fmt = function (n) {
      return n.toLocaleString('en-US');
    };
    function render() {
      var v = Number(range.value) || 0;
      var min = Number(range.min) || 0;
      var max = Number(range.max) || 1000000;
      var pct = ((v - min) / (max - min)) * 100;
      range.style.setProperty('--p', pct + '%');
      if (diamondsOut) diamondsOut.textContent = fmt(v) + "Diamond";
      if (usdOut) usdOut.textContent = 'US$ ' + fmt(Math.round(v / 10000));
    }
    range.addEventListener('input', render);
    render();
  })();

  /* ---------- 8. Application form ---------- */
  (function initApplyForm() {
    var form = $('#applyForm');
    if (!form) return;
    var success = $('#applySuccess');
    var successName = $('#successName');
    var successType = $('#successType');
    var again = $('#applyAgain');

    function fieldOf(key) {
      var err = form.querySelector('[data-error="' + key + '"]');
      return err ? err.closest('.field') : null;
    }
    function setError(key, msg) {
      var err = form.querySelector('[data-error="' + key + '"]');
      var field = fieldOf(key);
      if (err) err.textContent = msg;
      if (field) field.classList.add('has-error');
    }
    function clearErrorField(target) {
      var field = target.closest ? target.closest('.field') : null;
      if (!field) return;
      field.classList.remove('has-error');
      var err = field.querySelector('.field__error');
      if (err) err.textContent = '';
      if (target.removeAttribute) target.removeAttribute('aria-invalid');
    }

    form.addEventListener('input', function (e) {
      clearErrorField(e.target);
    });
    form.addEventListener('change', function (e) {
      clearErrorField(e.target);
    });

    function firstInvalid() {
      var name = form.elements.namedItem('name');
      var age = form.elements.namedItem('age');
      var lineId = form.elements.namedItem('lineId');
      var consent = form.elements.namedItem('consent');
      var times = $$('input[name="times"]:checked', form);
      var invalid = null;

      if (name && name.value.trim().length < 2) {
        setError('name', name.value.trim() ? "Please enter at least 2 characters." : "Please enter your name or nickname.");
        name.setAttribute('aria-invalid', 'true');
        invalid = invalid || name;
      }
      var ageVal = age ? Number(age.value) : NaN;
      if (!age || !age.value) {
        setError('age', "Please enter your age.");
        if (age) age.setAttribute('aria-invalid', 'true');
        invalid = invalid || age;
      } else if (isNaN(ageVal) || ageVal < 18) {
        setError('age', "You must be 18 or older to apply.");
        age.setAttribute('aria-invalid', 'true');
        invalid = invalid || age;
      } else if (ageVal > 80) {
        setError('age', "Please enter an age under 80.");
        age.setAttribute('aria-invalid', 'true');
        invalid = invalid || age;
      }
      if (lineId && !lineId.value.trim()) {
        setError('lineId', "Please enter your LINE account or ID.");
        lineId.setAttribute('aria-invalid', 'true');
        invalid = invalid || lineId;
      }
      if (!times.length) {
        setError('times', "Please select at least one time slot that works for you.");
        invalid = invalid || form.querySelector('input[name="times"]');
      }
      if (consent && !consent.checked) {
        setError('consent', "Please check the box to agree before submitting.");
        consent.setAttribute('aria-invalid', 'true');
        invalid = invalid || consent;
      }
      return invalid;
    }

    var applyStatus = $('#applyStatus');
    var submitting = false;

    function getApplyEndpoint() {
      var meta = document.querySelector('meta[name="apply-endpoint"]');
      return (meta && meta.getAttribute('content')) || '/api/apply';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (submitting) return;

      $$('.field.has-error', form).forEach(function (f) { f.classList.remove('has-error'); });
      $$('.field__error', form).forEach(function (el) { el.textContent = ''; });
      $$('[aria-invalid="true"]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
      if (applyStatus) applyStatus.hidden = true;

      var invalid = firstInvalid();
      if (invalid) {
        invalid.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
        if (invalid.focus) invalid.focus({ preventScroll: true });
        return;
      }

      var typeChecked = form.querySelector('input[name="type"]:checked');
      var type = typeChecked ? typeChecked.value : '';
        var typeLabel = typeChecked && typeChecked.parentElement.querySelector('span') ? typeChecked.parentElement.querySelector('span').textContent.trim() : type;
      var name = (form.elements.namedItem('name').value || '').trim();
      var times = $$('input[name="times"]:checked', form).map(function (c) { return c.value; });
      var payload = {
        name: name,
        type: type,
        age: Number(form.elements.namedItem('age').value),
        lineId: form.elements.namedItem('lineId').value.trim(),
        lineName: form.elements.namedItem('lineName').value.trim(),
        identity: form.elements.namedItem('identity').value,
        experience: form.elements.namedItem('experience').value,
        days: form.elements.namedItem('days').value,
        ig: form.elements.namedItem('ig').value.trim(),
        times: times,
        why: form.elements.namedItem('why').value.trim(),
        consent: true,
        source: 'website'
      };

      try {
        window.localStorage.setItem('fireflygirl-application', JSON.stringify(payload));
      } catch (err) { /* storage can be unavailable on file:// — ignore */ }

      var submitBtn = form.querySelector('button[type="submit"]');
      var submitLabel = submitBtn ? submitBtn.innerHTML : '';
      submitting = true;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Submitting…"; }

      fetch(getApplyEndpoint(), {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (!res.ok || !data || data.ok !== true) throw new Error('apply failed');
          if (successName) successName.textContent = name;
          if (successType) successType.textContent = typeLabel || "Firefly Partner";
          form.hidden = true;
          if (success) {
            success.hidden = false;
            success.focus({ preventScroll: true });
            success.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
          }
        });
      }).catch(function () {
        if (applyStatus) {
          applyStatus.hidden = false;
          applyStatus.innerHTML = "Submission failed. Please try again later, or add our official LINE <a href=\"https://line.me/R/ti/p/@178hbbxe\" target=\"_blank\" rel=\"noopener\">@178hbbxe</a> to contact us.";
          applyStatus.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
        }
      }).then(function () {
        submitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = submitLabel;
        }
      });
    });

    if (again) {
      again.addEventListener('click', function () {
        if (success) success.hidden = true;
        form.hidden = false;
        var nameInput = form.elements.namedItem('name');
        if (nameInput) nameInput.focus({ preventScroll: true });
        form.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
      });
    }
  })();

  /* ---------- 9. Apply-type prefill from job cards / quiz result ---------- */
  function chooseApplyType(value) {
    var form = $('#applyForm');
    if (!form) return;
    var radios = $$('input[name="type"]', form);
    radios.forEach(function (r) { r.checked = r.value === value; });
    var success = $('#applySuccess');
    if (success && !success.hidden) {
      // A previous submission is showing. Bring the form back so it can be edited.
      success.hidden = true;
      form.hidden = false;
    }
    radios.forEach(function (r) { r.dispatchEvent(new Event('change', { bubbles: true })); });
  }
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-apply-type]') : null;
    if (!trigger) return;
    chooseApplyType(trigger.getAttribute('data-apply-type'));
  });

  /* ---------- 10. Copy official LINE ID ---------- */
  var copyLineBtn = $('#copyLineBtn');
  if (copyLineBtn) {
    var originalLabel = copyLineBtn.textContent;
    copyLineBtn.addEventListener('click', function () {
      var text = '@178hbbxe';
      function done(ok) {
        copyLineBtn.textContent = ok ? "Copied ✓" : "Please copy manually: @178hbbxe";
        window.setTimeout(function () { copyLineBtn.textContent = originalLabel; }, 2400);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { legacyCopy(); });
      } else {
        legacyCopy();
      }
      function legacyCopy() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        done(ok);
      }
    });
  }
  /* ---------- 11. Gallery lightbox ---------- */
  (function initGallery() {
    var dialog = $('#girlLightbox');
    var triggers = $$('[data-girl-open]');
    if (!dialog || !triggers.length || typeof dialog.showModal !== 'function') return;
    var photo = $('#lightboxPhoto');
    var nameEl = $('#lightboxName');
    var roleEl = $('#lightboxRole');
    var quoteEl = $('#lightboxQuote');
    var countEl = $('#lightboxCount');
    var closeBtn = $('#lightboxClose');
    var prevBtn = $('#lightboxPrev');
    var nextBtn = $('#lightboxNext');
    var current = 0;

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function render(i) {
      var n = triggers.length;
      current = ((i % n) + n) % n;
      var t = triggers[current];
      photo.src = t.getAttribute('data-photo') || '';
      photo.alt = t.getAttribute('data-alt') || '';
      nameEl.textContent = t.getAttribute('data-name') || '';
      roleEl.textContent = t.getAttribute('data-role') || '';
      quoteEl.textContent = t.getAttribute('data-quote') || '';
      countEl.textContent = pad(current + 1) + ' / ' + pad(n);
    }

    triggers.forEach(function (t, i) {
      t.addEventListener('click', function () {
        render(i);
        document.body.classList.add('lightbox-open');
        dialog.showModal();
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', function () { dialog.close(); });
    if (prevBtn) prevBtn.addEventListener('click', function () { render(current - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { render(current + 1); });

    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });

    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); render(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); render(current + 1); }
    });

    dialog.addEventListener('close', function () {
      document.body.classList.remove('lightbox-open');
      if (triggers[current]) triggers[current].focus({ preventScroll: true });
    });
  })();


  /* ---------- 12. Copy SUGO referral code ---------- */
  $$('[data-copy-code]').forEach(function (btn) {
    var code = btn.getAttribute('data-copy-code') || '';
    var note = btn.querySelector('small');
    var original = note ? note.textContent : '';
    var timer = 0;
    function feedback(ok) {
      if (!note) return;
      note.textContent = ok ? "Copied" : "Please copy manually";
      btn.classList.toggle('is-copied', ok);
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        note.textContent = original;
        btn.classList.remove('is-copied');
      }, 1800);
    }
    btn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () { feedback(true); }, function () { feedback(false); });
      } else {
        var ta = document.createElement('textarea');
        ta.value = code; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        feedback(ok);
      }
    });
  });
})();