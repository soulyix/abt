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
