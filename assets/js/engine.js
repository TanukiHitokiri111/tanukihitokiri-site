/* Движок: один такт (gsap.ticker), Lenis, ревилы, магнит, курсор, лоадер. */
(() => {
  const { gsap } = window;
  const { ScrollTrigger } = window;
  const { SplitText } = window;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none), (pointer: coarse)');
  const easeOut = 'expo.out';
  const easeInOut = 'expo.inOut';

  /* ---------- Scroll: Lenis на такте GSAP ---------- */
  const scroll = { y: 0, velocity: 0, progress: 0 };
  const subs = new Set();
  let lenis = null;

  function initScroll() {
    if (reduce.matches) {
      addEventListener('scroll', () => {
        const max = document.documentElement.scrollHeight - innerHeight;
        scroll.velocity = scrollY - scroll.y;
        scroll.y = scrollY;
        scroll.progress = max > 0 ? scrollY / max : 0;
        subs.forEach((f) => f(scroll));
      }, { passive: true });
      return;
    }
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, touchMultiplier: 1.2, anchors: true });
    lenis.on('scroll', (l) => {
      scroll.y = l.scroll;
      scroll.velocity = l.velocity;
      scroll.progress = l.limit > 0 ? l.scroll / l.limit : 0;
      ScrollTrigger.update();
      subs.forEach((f) => f(scroll));
    });
    gsap.ticker.add((t) => lenis && lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const onScroll = (fn) => { subs.add(fn); return () => subs.delete(fn); };

  /* ---------- Reveal ---------- */
  const dur = { lines: 1.15, words: 1.05, chars: 0.85 };
  const stag = { lines: 0.075, words: 0.03, chars: 0.016 };

  function splitReveal(el) {
    gsap.set(el, { visibility: 'hidden' });
    const type = el.dataset.split || 'lines';
    const delay = parseFloat(el.dataset.delay || '0');
    const isIntro = el.hasAttribute('data-intro');
    const st = { tween: null, done: false, requested: false };
    SplitText.create(el, {
      type: type === 'lines' ? 'lines' : `lines,${type}`,
      mask: 'lines',
      autoSplit: true,
      linesClass: 'split-line',
      onSplit(self) {
        gsap.set(el, { visibility: 'visible' });
        if (st.done) return;
        const targets = type === 'lines' ? self.lines : type === 'words' ? self.words : self.chars;
        st.tween = gsap.from(targets, {
          yPercent: 110,
          rotate: type === 'chars' ? 0 : 1.5,
          duration: dur[type],
          stagger: stag[type],
          ease: easeOut,
          delay,
          paused: isIntro && !st.requested,
          onComplete: () => { st.done = true; },
          scrollTrigger: isIntro ? undefined : { trigger: el, start: 'top 88%', once: true },
        });
        return st.tween;
      },
    });
    return () => { st.requested = true; st.tween && st.tween.play(); };
  }

  function blockReveal(el, paused) {
    gsap.set(el, { visibility: 'hidden' });
    const kind = el.dataset.reveal || 'up';
    const delay = parseFloat(el.dataset.delay || '0');
    const from = kind === 'fade' ? { autoAlpha: 0 }
      : kind === 'clip' ? { clipPath: 'inset(100% 0% 0% 0%)', autoAlpha: 1 }
      : kind === 'scale' ? { scale: 1.08, clipPath: 'inset(6% 6% 6% 6%)', autoAlpha: 1 }
      : { y: 40, autoAlpha: 0 };
    const to = kind === 'clip' || kind === 'scale' ? { clipPath: 'inset(0% 0% 0% 0%)', scale: 1 } : {};
    gsap.set(el, { visibility: 'visible' });
    return gsap.fromTo(el, from, {
      ...to, y: 0, autoAlpha: 1,
      duration: kind === 'fade' ? 0.9 : 1.2,
      ease: easeOut, delay, paused,
      scrollTrigger: paused ? undefined : { trigger: el, start: 'top 90%', once: true },
    });
  }

  function initReveals() {
    const intro = gsap.timeline({ paused: true });
    if (reduce.matches) return intro;
    document.querySelectorAll('[data-split]').forEach((el) => {
      const play = splitReveal(el);
      if (el.hasAttribute('data-intro')) intro.add(play, 0);
    });
    document.querySelectorAll('[data-reveal]').forEach((el) => {
      const paused = el.hasAttribute('data-intro');
      const t = blockReveal(el, paused);
      if (paused) intro.add(() => t.play(), 0);
    });
    document.querySelectorAll('[data-parallax]').forEach((el) => {
      const a = parseFloat(el.dataset.parallax || '0.12');
      gsap.fromTo(el, { yPercent: -a * 100 }, {
        yPercent: a * 100, ease: 'none',
        scrollTrigger: { trigger: el.parentElement || el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
    return intro;
  }

  /* ---------- Магнит ---------- */
  function initMagnetic() {
    if (touch.matches || reduce.matches) return;
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const s = parseFloat(el.dataset.magnetic || '0.3');
      const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        x((e.clientX - (r.left + r.width / 2)) * s);
        y((e.clientY - (r.top + r.height / 2)) * s);
      });
      el.addEventListener('pointerleave', () => { x(0); y(0); });
    });
  }

  /* ---------- Курсор ---------- */
  function initCursor() {
    if (touch.matches || reduce.matches) return;
    const f = document.getElementById('cursor');
    if (!f) return;
    const label = f.querySelector('[data-cursor-label]');
    const x = gsap.quickTo(f, 'x', { duration: 0.4, ease: 'power3.out' });
    const y = gsap.quickTo(f, 'y', { duration: 0.4, ease: 'power3.out' });
    addEventListener('pointermove', (e) => {
      x(e.clientX); y(e.clientY);
      const t = e.target.closest('[data-cursor]');
      const text = t ? t.dataset.cursor : '';
      f.classList.toggle('is-active', !!text);
      if (label && label.textContent !== text) label.textContent = text;
    }, { passive: true });
    document.addEventListener('pointerleave', () => f.classList.remove('is-active'));
    f.classList.add('is-ready');
  }

  /* ---------- Лоадер ---------- */
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

  async function runLoader() {
    const root = document.getElementById('loader');
    if (!root) return;
    if (reduce.matches) {
      await gsap.to(root, { autoAlpha: 0, duration: 0.2 });
      return finish(root);
    }
    const count = root.querySelector('[data-loader-count]');
    const bar = root.querySelector('[data-loader-bar]');
    const MIN = 0.35, HARD = 1.1;
    const start = performance.now();
    const shown = { v: 0 };

    await new Promise((resolve) => {
      const tick = () => {
        const el = (performance.now() - start) / 1000;
        // Шкала идёт по времени и всегда доходит до 100 к HARD — без ожидания шрифтов
        let goal = Math.min(100, (el / MIN) * 100);
        if (el >= HARD) goal = 100;
        shown.v = Math.max(shown.v, Math.min(goal, 100));
        if (count) count.textContent = String(Math.round(shown.v)).padStart(3, '0');
        if (bar) bar.style.transform = `scaleX(${shown.v / 100})`;
        if (shown.v >= 100) { gsap.ticker.remove(tick); resolve(); }
      };
      gsap.ticker.add(tick);
    });

    await gsap.timeline()
      .to(root.querySelectorAll('[data-loader-out]'), { yPercent: -110, duration: 0.4, ease: easeInOut, stagger: 0.03 })
      .to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.5, ease: easeInOut }, '-=0.18');
    finish(root);
  }

  function finish(root) {
    root.hidden = true;
    document.documentElement.classList.add('is-loaded');
  }

  /* ---------- Boot ---------- */
  async function boot() {
    initScroll();
    initCursor();
    const intro = initReveals();
    initMagnetic();
    document.documentElement.classList.add('is-booted');
    await runLoader();
    intro && intro.play();
    ScrollTrigger.refresh();
  }

  window.Engine = { boot, onScroll, reduce, touch, gsap, ScrollTrigger, easeOut, easeInOut, wait };
})();
