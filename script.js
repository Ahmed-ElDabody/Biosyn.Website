/* ============================================================
   BIOSYN PHARMACEUTICALS — SHARED SCRIPT
   ============================================================ */
(function () {
  // Sends a form to Netlify and fails loudly if the server did not accept it
  function send(body) {
    return fetch('/', { method: 'POST', body: body }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r; });
  }

  function showFail(form, text) {
    let p = form.querySelector('.form-fail');
    if (!p) { p = document.createElement('p'); p.className = 'form-fail'; p.setAttribute('role', 'alert'); form.appendChild(p); }
    p.textContent = text;
    form.addEventListener('submit', () => p.remove(), { once: true });
  }

  // --- NAV scroll style + progress bar ---
  const nav = document.getElementById('nav');
  const progress = document.getElementById('scrollProgress');
  function onScroll() {
    const y = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', y > 50);
    if (progress) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = h > 0 ? (y / h) * 100 + '%' : '0%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // --- Mobile menu ---
  const toggle = document.getElementById('navToggle');
  const drawer = document.getElementById('navMobile');
  if (toggle && drawer) {
    const setMenu = open => {
      toggle.classList.toggle('active', open);
      drawer.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setMenu(!drawer.classList.contains('open')));
    drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', e => {
      if (drawer.classList.contains('open') && !drawer.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
    window.matchMedia('(min-width: 1181px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  }

  // --- Scroll reveal ---
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  document.querySelectorAll('[data-animate]').forEach(el => io.observe(el));

  // --- Pipeline bars ---
  const pipeIo = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in-view'); pipeIo.unobserve(e.target); } });
  }, { threshold: 0.3 });
  document.querySelectorAll('.pipe-card').forEach(el => pipeIo.observe(el));

  // --- Number counters ---
  function animateCount(el, target, dur = 1700) {
    const t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3);
    function tick(now) {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = Math.floor(target * ease(p)).toString();
      if (p < 1) requestAnimationFrame(tick); else el.textContent = target.toString();
    }
    requestAnimationFrame(tick);
  }
  const cIo = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const t = parseInt(e.target.dataset.count, 10);
        if (!isNaN(t) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) animateCount(e.target, t, 900);
        cIo.unobserve(e.target);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-count]').forEach(el => cIo.observe(el));

  // --- Smooth scroll for in-page anchors ---
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function (e) {
      const id = this.getAttribute('href');
      if (id.length > 1) {
        const t = document.querySelector(id);
        if (t) { e.preventDefault(); window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 80, behavior: 'smooth' }); }
      }
    });
  });

  // --- Resource tabs (resources page) ---
  const resTabs = document.querySelectorAll('.res-tab');
  const resCards = document.querySelectorAll('.res-card');
  if (resTabs.length) {
    resTabs.forEach(tab => tab.addEventListener('click', () => {
      resTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const f = tab.dataset.tab;
      resCards.forEach(c => { c.style.display = (f === 'all' || c.dataset.type === f) ? 'flex' : 'none'; });
    }));
  }

  // --- Contact form (Netlify Forms via AJAX) ---
  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      const orig = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = 'Sending...';
      send(new URLSearchParams(new FormData(form)))
        .then(() => {
          btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Message Sent';
          btn.style.background = 'var(--cyan-500)';
          btn.style.color = 'var(--navy-900)';
          let note = form.querySelector('.form-success');
          if (!note) {
            note = document.createElement('p');
            note.className = 'form-success';
            note.setAttribute('role', 'status');
            form.appendChild(note);
          }
          note.innerHTML = 'Thank you! Your message has been sent successfully. Our team will respond within one business day.';
          note.style.display = 'block';
          setTimeout(() => { form.reset(); btn.disabled = false; btn.innerHTML = orig; btn.style.background = ''; btn.style.color = ''; }, 4000);
        })
        .catch(() => {
          btn.disabled = false; btn.innerHTML = orig;
          showFail(form, 'Your message was not sent. Please try again, or email info@biosyn-ph.com.');
        });
    });
  }

  // --- Newsletter (footer) ---
  document.querySelectorAll('.footer-form').forEach(f => {
    const msg = f.parentElement.querySelector('.footer-form-msg');
    f.addEventListener('submit', ev => {
      ev.preventDefault();
      const btn = f.querySelector('button');
      btn.disabled = true;
      send(new URLSearchParams(new FormData(f)))
        .then(() => { msg.textContent = 'Thank you. You are on our list.'; f.reset(); })
        .catch(() => { msg.textContent = 'That did not go through. Please email info@biosyn-ph.com.'; })
        .finally(() => { btn.disabled = false; });
    });
  });

  // --- Job application modal ---
  const applyModal = document.getElementById('applyModal');
  if (applyModal) {
    const jobName = document.getElementById('applyJobName');
    const positionField = document.getElementById('applyPosition');
    const applyForm = document.getElementById('applyForm');
    const successBox = document.getElementById('applySuccess');
    const cvInput = document.getElementById('aCV');
    const submitLabel = applyForm.querySelector('.apply-submit').innerHTML;
    applyForm.noValidate = true;
    const cvText = document.getElementById('aCVText');
    const cvLabel = document.getElementById('aCVLabel');

    let opener = null;
    function openModal(job) {
      opener = document.activeElement;
      jobName.textContent = job;
      positionField.value = job;
      applyModal.classList.add('open');
      applyModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      document.getElementById('aName').focus();
    }
    function closeModal() {
      applyModal.classList.remove('open');
      applyModal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      if (opener) opener.focus();
      setTimeout(() => {
        applyForm.reset();
        applyForm.querySelectorAll('.apply-field').forEach(f => f.classList.remove('invalid'));
        successBox.classList.remove('show');
        const sb = applyForm.querySelector('.apply-submit');
        sb.style.display = ''; sb.disabled = false; sb.innerHTML = submitLabel;
        if (cvText) cvText.textContent = 'Choose file (PDF or Word, up to 8 MB)';
        if (cvLabel) cvLabel.classList.remove('has-file');
      }, 250);
    }

    document.querySelectorAll('.apply-btn').forEach(btn => {
      btn.addEventListener('click', () => openModal(btn.dataset.job || 'this position'));
    });
    document.getElementById('applyClose').addEventListener('click', closeModal);
    document.getElementById('applyOverlay').addEventListener('click', closeModal);
    document.addEventListener('keydown', e => { if (!applyModal.classList.contains('open')) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') { // keep keyboard focus inside the dialog
        const els = [...applyModal.querySelectorAll('button, input:not([type=hidden])')].filter(x => x.offsetParent);
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      } });

    if (cvInput) {
      cvInput.addEventListener('change', () => {
        if (cvInput.files.length) {
          cvText.textContent = cvInput.files[0].name;
          cvLabel.classList.add('has-file');
          cvInput.closest('.apply-field').classList.remove('invalid');
        }
      });
    }

    applyForm.addEventListener('submit', function (e) {
      e.preventDefault();
      let valid = true;
      const fields = [
        { id: 'aName', check: v => v.trim().length > 0 },
        { id: 'aMobile', check: v => v.trim().length > 0 },
        { id: 'aEmail', check: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
        { id: 'aCV', check: () => cvInput.files.length > 0 && cvInput.files[0].size <= 8 * 1024 * 1024 }
      ];
      fields.forEach(f => {
        const el = document.getElementById(f.id);
        const wrap = el.closest('.apply-field');
        if (!f.check(el.value)) { wrap.classList.add('invalid'); valid = false; }
        else wrap.classList.remove('invalid');
      });
      if (!valid) return;

      const btn = applyForm.querySelector('.apply-submit');
      btn.disabled = true;
      btn.innerHTML = 'Submitting...';
      const formData = new FormData(applyForm);
      send(formData)
        .then(() => { btn.style.display = 'none'; successBox.classList.add('show'); })
        .catch(() => {
          btn.disabled = false;
          btn.innerHTML = 'Submit Application';
          btn.innerHTML = submitLabel;
          showFail(applyForm, 'Your application was not sent. Please try again, or email your CV to info@biosyn-ph.com.');
        });
    });
  }

  // --- FAQ accordion ---
  document.querySelectorAll('.faq-q').forEach(q => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => { i.classList.remove('open'); i.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); });
      if (!isOpen) { item.classList.add('open'); q.setAttribute('aria-expanded', 'true'); }
    });
  });

  // --- Year ---
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  // --- Contact page: /contact#report preselects the side-effect topic ---
  const topic = document.getElementById('cTopic');
  const preselect = () => { if (topic && location.hash === '#report') { topic.value = 'Side Effect / Product Concern'; topic.scrollIntoView({ block: 'center' }); } };
  preselect();
  window.addEventListener('hashchange', preselect);
})();
