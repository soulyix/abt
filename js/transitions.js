window.bindSectionNavigation = function (scrollToSection = (target, immediate) => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: immediate || reduced ? 'instant' : 'smooth' });
}) {
  const destinationKey = 'section-navigation';
  const localFile = location.protocol === 'file:';

  function findSection(hash) {
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return null; }
  }

  function goToSection(target, immediate = false) {
    scrollToSection(target, immediate);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link?.hash || link.origin !== location.origin || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    const hash = url.hash;
    url.hash = '';

    if (url.pathname === location.pathname && url.search === location.search) {
      const target = findSection(hash);
      if (!target) return;
      event.preventDefault();
      goToSection(target);
      return;
    }

    // Pass the section to the next page without putting its fragment in the URL.
    if (localFile) return;
    try {
      sessionStorage.setItem(destinationKey, JSON.stringify({ url: url.href, hash }));
    } catch { return; }
    event.preventDefault();
    location.assign(url);
  });

  if (localFile) return;

  function cleanURL() {
    const url = new URL(location.href);
    url.hash = '';
    url.pathname = url.pathname.replace(/\/index\.html$/, '/');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function followFragment() {
    const target = findSection(location.hash);
    if (target) goToSection(target, true);
    cleanURL();
  }

  addEventListener('hashchange', followFragment);

  const initialURL = location.href;
  let destination;
  try {
    const saved = sessionStorage.getItem(destinationKey);
    sessionStorage.removeItem(destinationKey);
    destination = JSON.parse(saved);
  } catch {}

  const section = destination?.url === initialURL ? findSection(destination.hash) : null;
  if (!location.hash && !section) {
    cleanURL();
    return;
  }

  // Wait for the page layout before scrolling to the incoming section.
  addEventListener('load', async () => {
    await document.fonts.ready;
    if (location.href !== initialURL) return;
    if (location.hash) followFragment();
    else {
      goToSection(section);
      cleanURL();
    }
  }, { once: true });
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
