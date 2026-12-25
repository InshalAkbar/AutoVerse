import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Premium showcase-style scroll animations (sections / colors untouched).
 * - Hero: scroll-scrubbed parallax (car zooms + drifts, title lifts away)
 * - Section heads: eyebrow slide + masked headline wipe
 * - Card grids: staggered 3D rise (perspective tilt)
 * - Perf bars fill, timeline cascade, glow parallax
 * - Magnetic buttons + cursor spotlight on cards (desktop only)
 * Elements handled here get `data-fx` so the generic [data-reveal] pass skips them.
 */
export function initScrollFx(root: HTMLElement, hero: HTMLElement): gsap.Context {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const ctx = gsap.context(() => {
    const mark = (el: Element) => el.setAttribute('data-fx', '');

    // ---------- HERO scrub parallax ----------
    const stage = hero.querySelector('.av-hero__stage');
    const title = hero.querySelector('.av-hero__title');
    const content = hero.querySelector('.av-hero__bottom');
    const heroScrub = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 };
    if (stage) gsap.to(stage, { scale: 1.18, yPercent: -6, opacity: 0.25, ease: 'none', scrollTrigger: heroScrub });
    if (title) gsap.to(title, { yPercent: -22, opacity: 0, ease: 'none', scrollTrigger: heroScrub });
    if (content) gsap.to(content, { yPercent: -35, opacity: 0, ease: 'none', scrollTrigger: heroScrub });
    gsap.to(hero.querySelector('.av-hero__ambient'), { yPercent: 18, ease: 'none', scrollTrigger: heroScrub });

    // ---------- SECTION HEADS ----------
    root.querySelectorAll<HTMLElement>('.av-section-head').forEach((head) => {
      mark(head);
      const eyebrow = head.querySelector('.av-eyebrow');
      const h = head.querySelector('h2');
      const body = head.querySelector('.av-body');
      const tl = gsap.timeline({
        scrollTrigger: { trigger: head, start: 'top 82%', once: true },
        defaults: { ease: 'power4.out' },
      });
      if (eyebrow) tl.from(eyebrow, { x: -36, opacity: 0, duration: 0.8 });
      if (h)
        tl.fromTo(
          h,
          { clipPath: 'inset(0 0 100% 0)', yPercent: 40, skewY: 5, opacity: 0 },
          { clipPath: 'inset(-10% -2% -10% -2%)', yPercent: 0, skewY: 0, opacity: 1, duration: 1.15 },
          '-=0.5'
        );
      if (body) tl.from(body, { y: 30, opacity: 0, duration: 0.9 }, '-=0.7');
    });

    // ---------- STAGGERED 3D CARD GRIDS ----------
    const grids: Array<[string, string]> = [
      ['.av-story-grid', '.av-story-card'],
      ['.av-models-grid', '.av-model-card'],
      ['.av-perf-grid', '.av-perf-card'],
      ['.av-engine-strip', ':scope > div'],
      ['.av-about-stats', '.av-about-stat'],
      ['.av-values-grid', '.av-value-card'],
      ['.av-contact-info', '.av-contact-info__card'],
    ];
    grids.forEach(([gridSel, childSel]) => {
      root.querySelectorAll<HTMLElement>(gridSel).forEach((grid) => {
        const items = Array.from(grid.querySelectorAll<HTMLElement>(childSel));
        if (!items.length) return;
        mark(grid);
        items.forEach(mark);
        gsap.fromTo(
          items,
          { y: 90, opacity: 0, scale: 0.93, rotateX: -14, transformPerspective: 900, transformOrigin: '50% 100%' },
          {
            y: 0, opacity: 1, scale: 1, rotateX: 0,
            duration: 1.1, ease: 'power4.out', stagger: 0.14,
            clearProps: 'transform',
            scrollTrigger: { trigger: grid, start: 'top 85%', once: true },
          }
        );
      });
    });

    // ---------- PERFORMANCE BARS ----------
    root.querySelectorAll<HTMLElement>('.av-perf-card__bar-fill').forEach((bar) => {
      gsap.fromTo(
        bar,
        { scaleX: 0, transformOrigin: 'left center' },
        { scaleX: 1, duration: 1.6, ease: 'power3.out',
          scrollTrigger: { trigger: bar, start: 'top 92%', once: true } }
      );
    });

    // ---------- TIMELINE cascade ----------
    const tgrid = root.querySelector<HTMLElement>('.av-timeline-grid');
    if (tgrid) {
      const items = Array.from(tgrid.querySelectorAll<HTMLElement>('.av-timeline-item'));
      mark(tgrid.closest('.av-timeline') ?? tgrid);
      items.forEach(mark);
      gsap.from(items, {
        x: -50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.18, clearProps: 'transform',
        scrollTrigger: { trigger: tgrid, start: 'top 85%', once: true },
      });
      gsap.from(tgrid.querySelectorAll('.av-timeline-item__dot'), {
        scale: 0, duration: 0.6, ease: 'back.out(3)', stagger: 0.18,
        scrollTrigger: { trigger: tgrid, start: 'top 80%', once: true },
      });
    }

    // ---------- SIDE-BY-SIDE blocks slide from opposite sides ----------
    const pairs: Array<[string, string, string]> = [
      ['.av-eng-layout', '.av-eng-stage', '.av-eng-panel'],
      ['.av-interior-layout', '.av-interior-showcase', '.av-interior-list'],
      ['.av-customizer-layout', '.av-customizer-preview', '.av-customizer-controls'],
      ['.av-contact-layout', '.av-contact-form', '.av-contact-info'],
      ['.av-about-intro', '.av-about-quote', '.av-about-stats'],
    ];
    pairs.forEach(([wrap, left, right]) => {
      const w = root.querySelector<HTMLElement>(wrap);
      const l = w?.querySelector<HTMLElement>(left);
      const r = w?.querySelector<HTMLElement>(right);
      if (!w || !l || !r) return;
      mark(l);
      mark(r);
      const tl = gsap.timeline({ scrollTrigger: { trigger: w, start: 'top 82%', once: true } });
      tl.fromTo(l, { x: -80, opacity: 0 }, { x: 0, opacity: 1, duration: 1.1, ease: 'power4.out', clearProps: 'transform' })
        .fromTo(r, { x: 80, opacity: 0 }, { x: 0, opacity: 1, duration: 1.1, ease: 'power4.out', clearProps: 'transform' }, '<0.12');
    });

    // ---------- Tech-block heads ----------
    root.querySelectorAll<HTMLElement>('.av-tech-block__head').forEach((h) => {
      mark(h);
      gsap.from(h.children, {
        y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12,
        scrollTrigger: { trigger: h, start: 'top 86%', once: true },
      });
    });

    // ---------- Glow parallax ----------
    root.querySelectorAll('.av-discover__glow, .av-about__glow').forEach((g) => {
      gsap.fromTo(g, { yPercent: -15 }, {
        yPercent: 25, ease: 'none',
        scrollTrigger: { trigger: g.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
    // Model-card cars drift slightly while scrolling
    root.querySelectorAll('.av-model-card__car').forEach((c) => {
      gsap.fromTo(c, { yPercent: 6 }, {
        yPercent: -6, ease: 'none',
        scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // ---------- Desktop-only micro interactions ----------
    if (fine) {
      root.querySelectorAll<HTMLElement>('.av-btn').forEach((btn) => {
        const qx = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
        const qy = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });
        btn.addEventListener('pointermove', (e) => {
          const r = btn.getBoundingClientRect();
          qx((e.clientX - (r.left + r.width / 2)) * 0.28);
          qy((e.clientY - (r.top + r.height / 2)) * 0.4);
        });
        btn.addEventListener('pointerleave', () => { qx(0); qy(0); });
      });

      root
        .querySelectorAll<HTMLElement>('.av-model-card, .av-story-card, .av-perf-card, .av-value-card')
        .forEach((card) => {
          card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - r.left}px`);
            card.style.setProperty('--my', `${e.clientY - r.top}px`);
          });
        });
    }
  }, root);

  requestAnimationFrame(() => ScrollTrigger.refresh());
  return ctx;
}
