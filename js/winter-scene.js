(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky = window.createSky(4, true);
  if (!sky) return;
  const dust = document.getElementById('dust');
  const state = {
    c0: [.02,.05,.08], c1: [.1,.21,.29], c2: [.52,.73,.8],
    p1: [.52,.72,.85], p2: [.88,.96,1], alpha: .35,
    from: 'snow', to: 'snow', morph: 0, mix: 0, gap: 0, lift: 0,
    cut: [-3,-4], copy: [-10,10], contact: [-3,-4,0]
  };
  const mouse = { x: 0, y: -5 };
  let last = 0, frame = 0;
  function schedule() {
    if (!frame && !document.hidden && !reduced) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    schedule();
    if (document.hidden) return;
    if (now - last < 32 && last) return;
    state.scroll = reduced ? 0 : scrollY / innerHeight;
    sky.draw(state, reduced ? 0 : now / 1000, mouse, 0);
    last = now;
  }
  function resize() {
    sky.resize();
    state.ta = state.tb = [0, -.91, dust.clientWidth / dust.clientHeight];
    if (reduced) draw(0);
  }
  new ResizeObserver(resize).observe(dust);
  document.addEventListener('visibilitychange', schedule);
  const projectLabel = document.querySelector('[data-project-particles]');
  if (reduced && projectLabel) {
    let pending = false, nearby = false;
    const refresh = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; draw(0); });
    };
    new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      refresh();
    }, { rootMargin: '120px 0px' }).observe(projectLabel);
    addEventListener('scroll', () => { if (nearby) refresh(); }, { passive: true });
    new MutationObserver(refresh).observe(document.documentElement, { attributeFilter: ['lang'] });
    document.fonts.ready.then(refresh);
  }
  resize();
  schedule();
})();
