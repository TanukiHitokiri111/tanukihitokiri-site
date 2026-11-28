/* Страница: маршрутная линия, шапка-операция, работы, превью, idle. */
(() => {
  const { boot, onScroll, reduce, touch, gsap, ScrollTrigger, easeOut, wait } = window.Engine;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Шапка ---------- */
  const head = $('.site-head');
  const nowNum = $('.op-now__num');
  const nowLabel = $('.op-now__label');

  function setNow(op) {
    if (!op) return;
    const num = op.dataset.op || '';
    const label = op.dataset.label || '';
    if (nowNum.textContent === num) return;
    nowNum.textContent = num;
    nowLabel.textContent = label;
    if (!reduce.matches) {
      gsap.fromTo([nowNum, nowLabel], { yPercent: 60, autoAlpha: 0 }, {
        yPercent: 0, autoAlpha: 1, duration: 0.5, ease: easeOut, stagger: 0.04, overwrite: true,
      });
    }
  }

  function initOps() {
    const ops = $$('.op');
    if (!ops.length) return;

    // Текущая операция в шапке
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) setNow(e.target);
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    ops.forEach((o) => io.observe(o));

    // Заполнение рельсы
    if (!reduce.matches) {
      ops.forEach((op) => {
        const fill = $('.op__line i', op);
        if (!fill) return;
        gsap.fromTo(fill, { scaleY: 0 }, {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: op, start: 'top 72%', end: 'bottom 60%', scrub: 0.4 },
        });
      });
    }

    // Состояние шапки при скролле
    onScroll(({ y }) => head && head.classList.toggle('is-scrolled', y > 40));
  }

  /* ---------- Работы ---------- */
  function initWorks() {
    const works = $$('.work');
    if (!works.length) return;
    let current = works.find((w) => w.classList.contains('is-open')) || null;

    function sync(work, open) {
      const btn = $('.work__row', work);
      work.classList.toggle('is-open', open);
      work.classList.toggle('is-active', open);
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    works.forEach((work) => {
      const btn = $('.work__row', work);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const willOpen = !work.classList.contains('is-open');
        if (willOpen && current && current !== work) sync(current, false);
        sync(work, willOpen);
        current = willOpen ? work : null;
        ScrollTrigger.refresh();
      });
    });

    // Первая работа уже открыта разметкой — привести aria в порядок
    if (current) sync(current, true);
  }

  /* ---------- Idle: импульс по маршруту ---------- */
  function initIdle() {
    if (reduce.matches) return;
    const lines = $$('.op__line');
    if (!lines.length) return;
    const beats = lines.map((l) => {
      const b = document.createElement('b');
      l.appendChild(b);
      return b;
    });
    let i = 0;
    const pulse = () => {
      const el = beats[i % beats.length];
      i++;
      gsap.fromTo(el, { yPercent: -100, opacity: 0.9 }, {
        yPercent: 520, opacity: 0, duration: 2.1, ease: 'power1.inOut', overwrite: true,
      });
    };
    pulse();
    setInterval(() => { if (!document.hidden) pulse(); }, 2600);
  }

  /* ---------- Tagline: пословное проявление при скролле ---------- */
  function initTagline() {
    const block = $('[data-tagline]');
    if (!block) return;
    const text = block.textContent.trim();
    const words = text.split(/\s+/);
    block.textContent = '';
    const spans = words.map((w, i) => {
      const s = document.createElement('span');
      s.className = 'tagline__w';
      s.textContent = w;
      block.appendChild(s);
      if (i < words.length - 1) block.appendChild(document.createTextNode(' '));
      return s;
    });
    if (reduce.matches) { spans.forEach((s) => s.classList.add('is-on')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-on'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -35% 0px', threshold: 0.01 });
    spans.forEach((s) => io.observe(s));
  }

  /* ---------- Старт ---------- */
  boot().then(() => {
    initOps();
    initWorks();
    initIdle();
    initTagline();
    ScrollTrigger.refresh();
  });
})();
