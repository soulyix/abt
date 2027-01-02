window.bindSectionNavigation = function (scrollToSection = target => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
}) {
  function goToSection(target) {
    scrollToSection(target);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    goToSection(target);
  });

  if (location.protocol === 'file:') return;
  const url = new URL(location.href);
  const hash = url.hash;
  url.hash = '';
  url.pathname = url.pathname.replace(/\/index\.html$/, '/');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  if (!hash) return;
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (target) {
    // Wait for the page layout before using the incoming fragment.
    addEventListener('load', async () => {
      await document.fonts.ready;
      goToSection(target);
    }, { once: true });
  }
};

// Keep the visible section in place while translated text reflows above it.
window.bindLanguageSwitch = function ({ anchors, text, translate, restore }) {
  const button = document.querySelector('.lang');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let switching = false;

  button.addEventListener('click', async () => {
    if (switching) return;
    switching = true;
    const fades = [];
    try {
      const animated = !reduced.matches && !!button.animate;
      if (animated) {
        for (const el of document.querySelectorAll(text)) {
          const rect = el.getBoundingClientRect();
          if (rect.bottom <= 0 || rect.top >= innerHeight || !rect.height) continue;
          const opacity = getComputedStyle(el).opacity;
          fades.push(el.animate([{ opacity }, { opacity: 0 }], {
            duration: 110, easing: 'ease-in', fill: 'forwards'
          }));
        }
        await Promise.allSettled(fades.map(fade => fade.finished));
      }

      const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
      const anchor = [...document.querySelectorAll(anchors)].reverse().find(el =>
        el.offsetHeight && el.getBoundingClientRect().top <= innerHeight * .3
      );
      const top = anchor?.getBoundingClientRect().top;
      translate();
      // Native scroll anchoring may already have compensated for the new height.
      const delta = anchor ? anchor.getBoundingClientRect().top - top : 0;
      const target = atEnd ? document.documentElement.scrollHeight - innerHeight : scrollY + delta;
      if (restore) restore(target);
      else window.scrollTo(0, target);

      for (const fade of fades) {
        const el = fade.effect.target;
        el.animate([{ opacity: 0 }, { opacity: fade.effect.getKeyframes()[0].opacity }], {
          duration: 210, easing: 'ease-out'
        });
      }
    } finally {
      fades.forEach(fade => fade.cancel());
      switching = false;
    }
  });
};
