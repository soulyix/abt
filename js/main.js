(() => {
  const C = window.CONTENT;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const make = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const flat = touch || reduced || innerHeight < 560;
  document.documentElement.classList.toggle('flat', flat);
  document.documentElement.classList.toggle('touch-layout', touch);
  if (!touch) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  let lang = C.defaultLang;
  try { lang = localStorage.getItem('lang') || lang; } catch (e) {}
  const t = v => (v && typeof v === 'object' ? v[lang] ?? v.ru : v);
  const get = path => path.split('.').reduce((o, k) => o[k], C);
  const binds = [];
  const bind = (el, value, prop = 'textContent') => { binds.push(() => { el[prop] = t(value); }); return el; };
  $$('[data-t]').forEach(el => bind(el, get(el.dataset.t)));

  const menu = $('.menu-toggle');
  const mobile = matchMedia('(max-width: 860px)');
  const menuOpen = () => menu.getAttribute('aria-expanded') === 'true';
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(!menuOpen())));
  mobile.addEventListener('change', closeMenu);
  document.addEventListener('click', e => {
    if (menuOpen() && !e.target.closest('.menu-toggle, .lang')) closeMenu();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menuOpen()) {
      closeMenu();
      menu.focus();
    }
  });

  /* плавная прокрутка */
  let lenis = null;
  if (!touch && !reduced && window.Lenis) {
    lenis = new Lenis({ lerp: .09, wheelMultiplier: .95, allowNestedScroll: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollToY = y => lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const offset = touch && (target.id === 'about' || target.id === 'projects') ? barHeight : 0;
    scrollToY(target.getBoundingClientRect().top + scrollY - offset);
    target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true });
  }));

  /* Wordmark */
  $('.brand').firstChild.textContent = C.name;
  $('.footer-copy').lastChild.textContent = ' ' + C.name;
  const hero = $('.hero');
  const mark = $('.wordmark');
  const heroDescription = $('.hero-intro p');
  const cue = $('.cue');
  // Preserve the mobile cue's original alignment when the description wraps.
  const cueLayout = new ResizeObserver(() => {
    const descriptionHeight = heroDescription.getBoundingClientRect().height;
    const cueHeight = cue.getBoundingClientRect().height;
    const offset = Math.max(0, (descriptionHeight - cueHeight) / 2);
    cue.style.setProperty('--cue-offset', `${offset}px`);
  });
  cueLayout.observe(heroDescription);
  cueLayout.observe(cue);
  const letters = [...C.name].map(ch => { const s = make('span', '', mark); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); return s; });
  mark.setAttribute('aria-label', C.name);
  const wideHero = () => innerWidth > 860 || (innerWidth >= 560 && innerHeight <= 560);
  function fitMark() {
    mark.style.fontSize = '100px';
    // Measure the rendered scale, including any transform retained by GSAP after rotation.
    const width = mark.getBoundingClientRect().width;
    const room = wideHero() ? innerWidth * .47 : mark.parentElement.clientWidth - parseFloat(getComputedStyle(mark.parentElement).paddingLeft) * 2;
    mark.style.fontSize = Math.min(100 * room / width, innerHeight * .24) + 'px';
  }

  /* ---------- обо мне ---------- */
  const statement = $('.statement');
  let wordTween = null;
  function buildStatement() {
    wordTween?.scrollTrigger?.kill(); wordTween?.kill();
    statement.textContent = '';
    t(C.about.text).split(/\s+/).forEach(word => {
      const pill = word.match(/^\{(\w+)\}$/);
      if (pill && statement.lastElementChild) {
        const previous = statement.lastElementChild;
        previous.append('\u00a0');
        make('span', 'pill pill-' + pill[1], previous).setAttribute('aria-hidden', 'true');
        return;
      }
      const s = make('span', 'w', statement);
      if (pill) { make('span', 'pill pill-' + pill[1], s).setAttribute('aria-hidden', 'true'); }
      else s.textContent = word;
      statement.append(' ');
    });
    if (!touch && !reduced) wordTween = gsap.fromTo($$('.w', statement), { opacity: .13 }, {
      opacity: 1, stagger: .1, ease: 'none',
      scrollTrigger: { trigger: statement, start: 'top 82%', end: 'bottom 48%', scrub: .4 }
    });
  }

  /* ---------- проекты ---------- */
  const stage = $('.stage'), sheet = $('.sheet');
  const reelViewport = matchMedia('(min-height: 560px)');
  const reveal = { start: .1, duration: .8, ease: 'power2.inOut' };
  const revealEase = gsap.parseEase(reveal.ease);
  let reel, reelTimeline, reelTravel = 0, reelHeight = 0, reelTime = -1;
  let reelFrom = -1, reelTo = -1;
  const techList = p => Array.isArray(p.tech) ? p.tech.join(', ') : p.tech;
  let openProject = null;
  function fillSheet() {
    const p = openProject; if (!p) return;
    $('img', sheet).src = p.image; $('img', sheet).alt = t(p.title);
    $('h3', sheet).textContent = t(p.title);
    $('.sheet-text', sheet).textContent = t(p.details || p.summary);
    const dl = $('dl', sheet); dl.textContent = '';
    [['role', t(p.role)], ['year', p.year], ['tech', techList(p)]].filter(([, v]) => v).forEach(([k, v]) => { make('dt', '', dl).textContent = t(C.ui[k]); make('dd', '', dl).textContent = v; });
  }
  function show(p) {
    openProject = p; fillSheet(); sheet.showModal(); lenis?.stop(); cursor.classList.remove('on');
  }
  $('.sheet-close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener('close', () => {
    lenis?.start();
    if (touch) requestFrame();
  });
  sheet.setAttribute('data-lenis-prevent', '');

  const featured = C.projects.filter(p => p.featured);
  const lastProject = featured.at(-1);
  const projectsMore = $('.projects-more');
  if (lastProject) {
    projectsMore.style.setProperty('--bg', lastProject.bg);
    projectsMore.style.setProperty('--accent', lastProject.accent);
  }
  const projectImages = [];
  const slides = featured.map(p => {
    const el = make('article', 'slide', stage);
    el.style.setProperty('--bg', p.bg); el.style.setProperty('--fg', p.ink); el.style.setProperty('--accent', p.accent);
    if (p.ratio) el.style.setProperty('--preview-ratio', p.ratio);
    const giant = bind(make('div', 'slide-giant', el), p.shortTitle || p.title); giant.setAttribute('aria-hidden', 'true');
    const info = make('div', 'slide-info', el);
    bind(make('h3', '', info), p.title);
    bind(make('p', '', info), p.summary);
    const meta = make('p', 'slide-meta', info);
    binds.push(() => { meta.textContent = `${t(p.role)}, ${p.year}.${techList(p) ? ' ' + techList(p) : ''}`; });
    const actions = make('div', 'slide-actions', info);
    const projectLink = (url, cls, label) => {
      const link = bind(make('a', cls, actions), label);
      link.href = url; link.target = '_blank'; link.rel = 'noopener';
    };
    if (p.url) projectLink(p.url, 'btn', C.ui.visit);
    else {
      const btn = bind(make('button', 'btn', actions), C.ui.more);
      btn.type = 'button';
      btn.addEventListener('click', () => show(p));
    }
    if (p.source) projectLink(p.source, 'slide-source', 'GitHub ↗');
    const shot = make(p.video ? 'div' : 'a', 'shot', el);
    const inner = make('span', 'shot-in', shot);
    if (p.video) {
      const video = make('video', '', inner);
      video.controls = video.playsInline = true;
      video.preload = 'none';
      video.poster = p.image;
      video.src = p.video;
      bind(video, p.title, 'ariaLabel');
    } else {
      shot.href = p.url || '#';
      shot.tabIndex = -1;
      const image = make('img', '', inner);
      if (touch) image.decoding = 'async';
      projectImages.push({ image, src: p.image });
      bind(image, p.title, 'alt');
      if (p.url) { shot.target = '_blank'; shot.rel = 'noopener'; }
      else shot.addEventListener('click', e => { e.preventDefault(); show(p); });
    }
    if (!p.video && fine && !reduced) {
      shot.addEventListener('pointermove', e => {
        const r = shot.getBoundingClientRect();
        inner.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 11 + 'deg');
        inner.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -9 + 'deg');
        cursor.classList.add('on');
      });
      shot.addEventListener('pointerleave', () => { inner.style.setProperty('--rx', '0deg'); inner.style.setProperty('--ry', '0deg'); cursor.classList.remove('on'); });
    }
    return { el, giant, shot, info, p };
  });

  stage.hidden = !slides.length;
  if (touch && !reduced && slides.length > 1) {
    reel = make('div', 'project-reel');
    stage.before(reel);
    reel.append(stage);
    reel.style.setProperty('--project-screens', 1 + (slides.length - 1) * 1.15);
  }
  if (projectImages.length) {
    // Load every slide before the pinned sequence comes into view.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const { image, src } of projectImages) image.src = src;
      observer.disconnect();
    }, { rootMargin: '800px 0px' });
    observer.observe(stage);
  }
  if (touch && !reduced) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle('in-view', isIntersecting);
      }
    }, { threshold: .25 });
    observer.observe(hero);
    observer.observe($('.about'));
    observer.observe($('.ribbons'));
    observer.observe($('.stack'));
  }

  let projectsST = null, activeSlide = 0;
  function setSlide(i) {
    activeSlide = i;
    $$('.dots button', stage).forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    slides.forEach((s, k) => {
      s.el.inert = k !== i;
      if (s.el.inert && s.p.video) $('video', s.shot).pause();
    });
  }
  function pinProjects() {
    const dots = make('div', 'dots', stage);
    const n = slides.length;
    const tl = gsap.timeline({ paused: touch, defaults: { ease: 'none' } });
    slides.forEach((s, i) => {
      s.el.style.zIndex = i + 1;
      tl.fromTo(s.giant, { xPercent: i ? 30 : 4 }, { xPercent: i === n - 1 ? 0 : -30, duration: i && i < n - 1 ? 2 : 1 }, Math.max(0, i - 1));
      if (i) {
        // следующая «комната» поднимается аркой, предыдущая отступает вглубь
        tl.fromTo(s.el, { clipPath: 'inset(100% 22% 0% 22% round 50vw 50vw 0 0)' }, { clipPath: 'inset(0% 0% 0% 0% round 0vw 0vw 0 0)', duration: reveal.duration, ease: reveal.ease }, i - 1 + reveal.start);
        tl.fromTo(s.shot, { y: () => (touch ? stage.clientHeight : innerHeight) * .35, rotate: 7 }, { y: 0, rotate: 0, duration: .8, ease: 'power3.out' }, i - 1 + .2);
        tl.fromTo(s.info, { y: 140 }, { y: 0, duration: .75, ease: 'power3.out' }, i - 1 + .25);
        tl.to(slides[i - 1].shot, { scale: .82, y: -60, duration: .8 }, i - 1 + .1);
      }
      const d = make('button', '', dots); d.type = 'button'; d.setAttribute('aria-label', `${i + 1}`);
      d.addEventListener('click', () => {
        const start = touch ? stageY : projectsST.start;
        const distance = touch ? reelTravel : projectsST.end - start;
        scrollToY(start + distance * i / (n - 1));
      });
    });
    if (touch) return tl;
    projectsST = ScrollTrigger.create({
      trigger: stage, start: 'top top', end: () => '+=' + innerHeight * (n - 1) * 1.15,
      pin: true, scrub: .6, animation: tl, invalidateOnRefresh: true, refreshPriority: 2
    });
    setSlide(0);
  }

  function configureReel() {
    document.documentElement.classList.toggle('touch-reel', reelViewport.matches);
    if (reelViewport.matches) reelTimeline = pinProjects();
    else {
      reelTimeline?.revert();
      reelTimeline = null;
      reelTime = reelFrom = reelTo = -1;
      $('.dots', stage)?.remove();
      slides.forEach(({ el }) => {
        el.style.removeProperty('z-index');
        el.inert = false;
        el.classList.remove('reel-hidden');
      });
    }
    refreshLayout();
  }

  function updateReel(y) {
    const progress = clamp((y - stageY) / reelTravel);
    const time = progress * (slides.length - 1);
    if (time === reelTime) return;
    const outgoing = Math.floor(time), incoming = Math.ceil(time);
    const mask = clamp((time - outgoing - reveal.start) / reveal.duration);
    const from = mask === 1 ? incoming : outgoing;
    const to = mask === 0 ? outgoing : incoming;
    if (from !== reelFrom || to !== reelTo) {
      slides.forEach(({ el }, index) => { el.classList.toggle('reel-hidden', index !== from && index !== to); });
      reelFrom = from;
      reelTo = to;
    }
    reelTimeline.progress(progress);
    // The same easing drives the mask edge and the ink above the visible slide.
    const edge = (1 - revealEase(mask)) * reelHeight;
    const index = edge <= barHeight / 2 ? to : from;
    if (index !== activeSlide || reelTime < 0) {
      setSlide(index);
      dirty = true;
    }
    reelTime = time;
  }

  /* ---------- стек ---------- */
  const PATTERNS = {
    window: '<rect x="14" y="16" width="72" height="68" rx="6"/><path d="M14 30H86M22 23h1M28 23h1M34 23h1M24 42h30M24 50h22"/><rect x="24" y="60" width="24" height="14" rx="7"/><rect x="60" y="40" width="18" height="34" rx="3"/>',
    curves: '<path d="M12 80C40 80 35 20 88 20M12 60c25 0 30-30 76-30M12 80c50 0 40-35 76-45"/><circle cx="12" cy="80" r="3"/><circle cx="88" cy="20" r="3"/><circle cx="50" cy="50" r="8"/>',
    rows: [18, 36, 54, 72].map(y => `<rect x="16" y="${y}" width="68" height="12" rx="4"/><path d="M22 ${y + 6}h1M28 ${y + 6}h1M52 ${y + 6}h24"/>`).join(''),
    grid: [18, 34, 50, 66, 82].map(y => [18, 34, 50, 66, 82].map(x => `<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')).join('') + '<path d="M18 34H50V66H82"/>'
  };
  const tabs = $('.tabs'), plates = $('.plates'), items = $('.layer-items'), note = $('.layer-note');
  let layer = 0;
  function setLayer(i) {
    layer = i;
    const L = C.stack[i];
    if (!L) return;
    $$('button', tabs).forEach((b, k) => b.setAttribute('aria-selected', k === i));
    plateNodes.forEach((p, k) => p.classList.toggle('on', k === i));
    $('.layer-info').style.setProperty('--c', L.color);
    note.textContent = t(L.note);
    items.textContent = '';
    L.items.forEach((name, k) => { const li = make('li', '', items); li.textContent = t(name); li.style.setProperty('--i', k); });
  }
  const stackPin = $('.stack-pin'), stackCopy = $('.stack-copy'), iso = $('.iso');
  const stackSection = $('#stack');
  const spread = Math.min(1, 3 / Math.max(1, C.stack.length - 1));
  plates.style.setProperty('--spread', spread);
  if (!C.stack.length) {
    stackSection.hidden = true;
    $('nav a[href="#stack"]').hidden = true;
  }
  let stackST = null, plateGap = 12;
  let stackTravel = 0, stackProgress = -1, stackOpenGap = 12;
  const openStack = gsap.parseEase('power2.inOut');
  const fullStackGap = h => innerWidth <= 860 ? Math.min(48, h * .06) : Math.min(108, h * .12);
  function pickLayer(i) {
    const progress = .2 + (i + .5) / C.stack.length * .8;
    if (stackST) scrollToY(stackST.start + (stackST.end - stackST.start) * progress);
    else if (stackTravel) scrollToY(stackY + stackTravel * progress);
    else { setLayer(i); refreshLayout(); }
  }
  const plateNodes = C.stack.map((L, i) => {
    const b = bind(make('button', '', tabs), L.name); b.type = 'button'; b.setAttribute('role', 'tab'); b.style.setProperty('--c', L.color);
    b.addEventListener('click', () => pickLayer(i));
    const p = make('div', 'plate', plates); p.style.setProperty('--c', L.color); p.style.setProperty('--z', (C.stack.length - 1) / 2 - i);
    p.innerHTML = `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">${PATTERNS[L.pattern] || PATTERNS.grid}</svg>`;
    p.addEventListener('click', () => pickLayer(i));
    return p;
  });
  function updateStack(progress, fullGap) {
    const open = openStack(clamp(progress / .22));
    const gap = 12 + (fullGap - 12) * open;
    if (gap !== plateGap || !plates.style.transform) {
      plateGap = gap;
      plateNodes.forEach(p => {
        p.style.transform = `translateZ(calc(var(--z) * ${gap * spread}px + var(--lift, 0px)))`;
      });
    }
    // Rotate the group without invalidating inherited styles on every SVG node.
    plates.style.transform = `rotateX(58deg) rotateZ(${-62 + 34 * progress}deg)`;
    const i = Math.floor(clamp((progress - .2) / .8, 0, .999) * C.stack.length);
    if (i !== layer) setLayer(i);
  }
  function pinStack() {
    stackST = ScrollTrigger.create({
      trigger: '.stack-pin', start: 'top top', end: () => '+=' + innerHeight * 2.4, pin: true, refreshPriority: 1,
      onUpdate: self => updateStack(self.progress, fullStackGap(innerHeight))
    });
    plates.style.setProperty('--gap', plateGap + 'px');
  }
  function configureTouchStack() {
    const pinned = reelViewport.matches;
    stackSection.classList.toggle('scroll-stack', pinned);
    if (!pinned) {
      stackProgress = -1;
      plateNodes.forEach(p => p.style.removeProperty('transform'));
      plates.style.removeProperty('transform');
    }
    refreshLayout();
  }
  function updateTouchStack(y) {
    const progress = clamp((y - stackY) / stackTravel);
    if (progress === stackProgress) return;
    stackProgress = progress;
    updateStack(progress, stackOpenGap);
  }

  if (!flat) {
    if (slides.length > 1) pinProjects();
    if (C.stack.length) pinStack();
  }

  /* ---------- контакты ---------- */
  const socialIcons = {
    Telegram: '<path d="M21.8 3.5 18.6 20c-.2 1-1 1.2-1.8.6l-5.1-3.8-2.5 2.4c-.3.3-.5.5-1 .5l.4-5.2 9.5-8.6c.4-.4-.1-.6-.6-.3L5.8 13 1 11.5c-1-.3-1-1 .2-1.5l19-7.4c.9-.3 1.8-.1 1.6.9Z"/>',
    Instagram: '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.6"/></g><circle cx="18" cy="6" r="1.3"/>',
    Discord: '<path fill-rule="evenodd" d="M5 4.7A18 18 0 0 1 9 3l.7 1.5a16 16 0 0 1 4.6 0L15 3a18 18 0 0 1 4 1.7c3 4 4.3 8.6 4 13a17 17 0 0 1-5.6 3l-1.2-2 2.2-1.2-.6-.5a14 14 0 0 1-11.6 0l-.6.5 2.2 1.2-1.2 2a17 17 0 0 1-5.6-3c-.3-4.4 1-9 4-13ZM8 10a2 2.5 0 1 0 0 5 2 2.5 0 1 0 0-5Zm8 0a2 2.5 0 1 0 0 5 2 2.5 0 1 0 0-5Z"/>',
    GitHub: '<path d="M12 1a11 11 0 0 0-3.5 21.4c.6.1.8-.2.8-.6v-2.1c-3.1.7-3.8-1.3-3.8-1.3-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.6 1.2 3.2.9.1-.7.4-1.2.7-1.5-2.5-.3-5.1-1.2-5.1-5.5 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.4.1-3 0 0 .9-.3 3.1 1.1a11 11 0 0 1 5.6 0c2.2-1.4 3.1-1.1 3.1-1.1.6 1.6.2 2.7.1 3 .7.8 1.1 1.8 1.1 3 0 4.3-2.6 5.2-5.1 5.5.4.4.8 1.1.8 2.1v3c0 .4.2.7.8.6A11 11 0 0 0 12 1Z"/>'
  };
  C.contact.links.forEach(l => {
    const a = make('a', '', make('li', '', $('.links'))); a.href = l.url; a.target = '_blank'; a.rel = 'noopener';
    const icon = socialIcons[l.icon || l.label] || '<path d="M5 4h15v15h-2V7.4L5 20.4 3.6 19l13-13H5Z"/>';
    a.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icon}</svg>`;
    bind(make('span', '', a), l.label); bind(make('span', '', a), l.handle);
  });
  $('#yr').textContent = new Date().getFullYear();

  /* ---------- язык ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    menu.setAttribute('aria-label', lang === 'ru' ? 'Меню' : 'Menu');
    document.title = t(C.ui.title);
    binds.forEach(f => f());
    // Cover the full paths at the maximum scroll offset, even with the shorter English text.
    $('.t1 textPath').textContent = `${t(C.ribbon.first)} `.repeat(7);
    $('.t2 textPath').textContent = `${t(C.ribbon.second)} `.repeat(7);
    $$('.lang span').forEach(s => s.classList.toggle('on', s.dataset.lang === lang));
    buildStatement();
    if (items.children.length) {
      const current = C.stack[layer];
      note.textContent = t(current.note);
      current.items.forEach((name, i) => { items.children[i].textContent = t(name); });
    } else setLayer(layer);
    fillSheet();
  }
  window.bindLanguageSwitch({
    anchors: '.hero, .about, .ribbons, .projects, .projects .pin-spacer, .touch-reel .project-reel, .flat:not(.touch-reel) .slide, .projects-more, .stack, .work-terms, .contact',
    text: '.bar nav, .hero-foot, .statement, .ribbons, .projects-head, .slide-info, .slide-giant, .projects-more a, .stack-copy, .work-terms-in, .contact-in, footer',
    translate() {
      lang = lang === 'ru' ? 'en' : 'ru';
      try { localStorage.setItem('lang', lang); } catch {}
      applyLang();
      if (touch) refreshLayout();
      else { ScrollTrigger.sort(); ScrollTrigger.refresh(); }
    },
    restore(y) {
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(y, { immediate: true, force: true });
      } else window.scrollTo(0, y);
      if (touch) requestFrame();
      else ScrollTrigger.update();
      projectsST?.getTween()?.progress(1);
      wordTween?.scrollTrigger?.getTween()?.progress(1);
    }
  });

  /* ---------- параллакс и ленты ---------- */
  applyLang();
  if (!reduced && !touch) {
    const rib = { trigger: '.ribbons', start: 'top bottom', end: 'bottom top', scrub: .5 };
    gsap.fromTo('.t1 textPath', { attr: { startOffset: '-28%' } }, { attr: { startOffset: '0%' }, ease: 'none', scrollTrigger: rib });
    gsap.fromTo('.t2 textPath', { attr: { startOffset: '0%' } }, { attr: { startOffset: '-28%' }, ease: 'none', scrollTrigger: { ...rib } });
    gsap.from(letters, {
      yPercent: 34, rotation: 3, opacity: 0, stagger: .055,
      duration: .92, ease: 'power4.out', clearProps: 'transform,opacity'
    });
    let pulse = [];
    mark.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      const center = letters.indexOf(event.target);
      pulse.forEach(animation => animation.cancel());
      pulse = letters.map((letter, i) => letter.animate([
        { scale: '1' }, { scale: '1.025 .94', offset: .25 },
        { scale: '.995 1.02', offset: .6 }, { scale: '1' }
      ], { duration: 420, delay: Math.abs(i - center) * 30, easing: 'ease-out' }));
    });
    gsap.to(mark, { yPercent: -35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.from('.links li', { xPercent: i => i % 2 ? 14 : -14, ease: 'none', stagger: .1, scrollTrigger: { trigger: '.links', start: 'top bottom', end: 'top 65%', scrub: .5 } });
  }

  /* ---------- курсор ---------- */
  const cursor = $('.cursor');
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (fine) addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = -(e.clientY / innerHeight * 2 - 1);
    cursor.style.translate = `${e.clientX}px ${e.clientY}px`;
  }, { passive: true });

  /* ---------- небо: ключевые кадры по прокрутке ---------- */
  const sky = window.createSky(C.stack.length);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const K = (c0, c1, c2, p1, p2, shape, alpha, desk, mob) =>
    ({ c0: rgb(c0), c1: rgb(c1), c2: rgb(c2), p1: rgb(p1), p2: rgb(p2), shape, alpha, desk, mob });
  // desk/mob: [x, y, масштаб] в долях половины высоты экрана (x умножается на соотношение сторон)
  const keys = {
    hero:    K('#050d15', '#1c3a4f', '#8fc4cf', '#86b9d6', '#f1fbff', 'crystal', 1,  [.42, .1, .66],  [0, .3, .46]),
    about:   K('#061019', '#17414c', '#7fbfb6', '#8fd6cf', '#dcefff', 'vortex',  .66, [.6, .05, .72],  [.5, .25, .55]),
    ribbons: K('#07111d', '#243b5e', '#8ba6d4', '#aac4f0', '#ffffff', 'drifts',  .8, [0, -.15, 1],    [0, -.15, .9]),
    projects: K('#050c16', '#1a3350', '#6c93bd', '#8fb6dd', '#dff6ff', 'drifts',  .82,  [0, -.45, 1.05], [0, -.45, .9]),
    stack:   K('#060e16', '#1d3c46', '#86b7bd', '#9fd3d6', '#f0c9a0', 'core', .65),
    contact: K('#050d15', '#162f41', '#7199b4', '#85bad8', '#dff6ff', 'snow', .56)
  };
  const contact = $('.contact'), links = $('.links'), dustCanvas = $('#dust');
  const sections = [$('.about'), $('.projects'), stackSection, contact];
  let anchors = [], max = 1, height = 1, aspect = 1, stackY, contactY, linksBottom, linksWidth;
  let sectionPositions, slidePositions, stageY, barHeight, stackPlacement, copyEdge;
  function measure() {
    // Font loading can change the mobile viewport after the initial WebGL setup.
    sky?.resize();
    keys.about.alpha = innerWidth <= 860 ? .24 : .66;
    const top = el => el.getBoundingClientRect().top + scrollY, h = innerHeight;
    const [about, projects, stack] = sections;
    if (touch) {
      sectionPositions = sections.filter(el => !el.hidden).map(el => [el.id, top(el)]).reverse();
      slidePositions = reelTimeline ? [] : slides.map(({ el, p }) => {
        const rect = el.getBoundingClientRect();
        return { p, start: rect.top + scrollY, end: rect.bottom + scrollY };
      });
      stageY = top(stage.hidden ? projectsMore : reel || stage);
      if (reelTimeline) {
        reelHeight = stage.offsetHeight;
        reelTravel = Math.max(1, reel.offsetHeight - reelHeight);
      }
    }
    barHeight = bar.offsetHeight;
    const ribY = top($('.ribbons')), projectsY = top(projects);
    stackY = top(stack.hidden ? contact : stack);
    contactY = top(contact);
    linksBottom = top(links) + links.offsetHeight;
    linksWidth = links.offsetWidth;
    stackTravel = stack.classList.contains('scroll-stack') ? stack.offsetHeight - stackPin.offsetHeight : 0;
    if (stackTravel) {
      const fullGap = fullStackGap(stackPin.offsetHeight);
      if (stackOpenGap !== fullGap) stackProgress = -1;
      stackOpenGap = fullGap;
    } else if (flat) plateGap = parseFloat(getComputedStyle(plates).getPropertyValue('--gap'));
    height = dustCanvas?.clientHeight || h;
    aspect = (dustCanvas?.clientWidth || innerWidth) / height;
    if (touch) measureTouchStack();
    if (innerWidth <= 860 && !wideHero()) {
      const start = bar.offsetHeight + 8, end = mark.offsetTop - 14;
      const scale = clamp((end - start) / height, .2, Math.min(.46, aspect * .96));
      keys.hero.mob = [0, 1 - (start + end) / height, scale];
    }
    max = Math.max(1, document.documentElement.scrollHeight - h);
    anchors = [
      [0, keys.hero], [h * .12, keys.hero],
      [top(about) - h * .1, keys.about], [ribY - h * .8, keys.about],
      [ribY - h * .15, keys.ribbons],
      [projectsY, keys.projects], [stackY - h, keys.projects],
      ...(C.stack.length ? [[stackY, keys.stack, true], [contactY - h, keys.stack]] : []),
      [Math.min(contactY, max), keys.contact, true]
    ];
    for (let i = 1; i < anchors.length; i++) {
      anchors[i][0] = Math.max(anchors[i][0], anchors[i - 1][0] + 1);
    }
  }
  const mix = (a, b, f) => a === b ? a : a.map((v, i) => v + (b[i] - v) * f);
  function measureStack() {
    const r = iso.getBoundingClientRect();
    const cy = r.top + r.height / 2 - stackPin.getBoundingClientRect().top;
    return [(r.left + r.right) / height - aspect, 1 - 2 * cy / height, plates.offsetWidth * 2 / height];
  }
  function measureTouchStack() {
    stackPlacement = measureStack();
    const copy = stackCopy.getBoundingClientRect();
    copyEdge = [2 * copy.right / height - aspect, copy.bottom - stackPin.getBoundingClientRect().top];
  }
  function stateAt(y, rect, viewportHeight) {
    let i = 0;
    while (i < anchors.length - 2 && y > anchors[i + 1][0]) i++;
    const [y0, A] = anchors[i], [y1, B, full] = anchors[i + 1];
    const f = clamp((y - y0) / (y1 - y0)), s = f * f * (3 - 2 * f);
    const same = A.shape === B.shape;
    const place = k => {
      if (k === keys.stack) return touch ? stackPlacement : measureStack();
      if (k === keys.contact) return [0, aspect < 1 ? -.66 : -.74, aspect];
      if (k === keys.hero && touch && wideHero() && innerHeight <= 560) {
        return [.44 * aspect, 0, .59];
      }
      const v = (k === keys.hero ? wideHero() : innerWidth > 860) ? k.desk : k.mob;
      return [v[0] * aspect, v[1], v[2]];
    };
    let ta = place(A), tb = A === B ? ta : place(B);
    if (same && A !== B) ta = tb = mix(ta, tb, s);

    // Keep the mask, the plates and the morph on the same scroll sample.
    // The opaque project area includes the catalog link below the pinned slides.
    const top = 1 - 2 * rect.top / height, bottom = 1 - 2 * (stackY - y) / height;
    const exit = clamp((1 - bottom) / 2);
    const stackVisible = y > stackY - height && y < contactY;
    const copy = stackVisible && !touch && stackCopy.getBoundingClientRect();
    const stackTop = stackTravel ? Math.max(stackY - y, Math.min(0, stackY + stackTravel - y)) : stackY - y;
    return {
      c0: mix(A.c0, B.c0, s), c1: mix(A.c1, B.c1, s), c2: mix(A.c2, B.c2, s),
      p1: mix(A.p1, B.p1, s), p2: mix(A.p2, B.p2, s),
      scroll: y / viewportHeight, alpha: A.alpha + (B.alpha - A.alpha) * s,
      from: A.shape, to: B.shape, mix: same ? 0 : s, ta, tb,
      morph: same ? 0 : full ? f : clamp((f - .28) / .44),
      cut: [top, bottom],
      lift: rect.top > 0 ? .6 * clamp(top + 1, 0, 2) : -1.2 * exit * exit * (3 - 2 * exit),
      gap: 2 * plateGap * spread / height,
      copy: stackVisible && touch ? [copyEdge[0], 1 - 2 * (copyEdge[1] + stackTop) / height] :
        copy ? [2 * copy.right / height - aspect, 1 - 2 * copy.bottom / height] : [-10, 10],
      contact: [1 - 2 * (contactY - y) / height, 1 - 2 * (linksBottom - y) / height, linksWidth / height]
    };
  }

  /* ---------- шапка, часы, цвет интерфейса ---------- */
  const bar = $('.bar'), time = $('.clock time'), fill = $('.clock b'), navLinks = $$('.bar nav a[href^="#"]');
  let lastUI = '', lastSection, lastMinute;
  function updateUI(y, state, sr, viewportHeight) {
    let current = null;
    if (touch) {
      current = sectionPositions.find(([, top]) => top < y + viewportHeight * .5)?.[0];
    } else {
      for (const section of sections) {
        if (!section.hidden && section.getBoundingClientRect().top < viewportHeight * .5) current = section.id;
      }
    }
    if (!mobile.matches) {
      const p = clamp(y / max), minutes = Math.round(23 * 60 + 40 + p * 390) % 1440;
      if (minutes !== lastMinute) {
        lastMinute = minutes;
        time.firstChild.data = String(minutes / 60 | 0).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
      }
      fill.style.transform = `scaleY(${p})`;
    }
    let project;
    if (slides.length && !flat && sr.top < 40 && sr.bottom > 60) project = slides[activeSlide].p;
    else if (reelTimeline && sr.top < barHeight && y < stackY) project = slides[activeSlide].p;
    else if (touch) project = slidePositions.find(({ start, end }) => start < y + 40 && end > y + 40)?.p;
    else if (flat) {
      const s = slides.find(s => { const r = s.el.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; });
      project = s?.p;
    }
    // Let the actual slide gradient and its animated clip show through the header.
    const overProjects = sr.top < barHeight && y < stackY;
    bar.classList.toggle('over-projects', overProjects);
    const reelBehindBar = reelTimeline && y >= stageY && y + barHeight <= stageY + reelTravel + reelHeight;
    bar.classList.toggle('reel-backdrop', Boolean(reelBehindBar));
    // Fade the existing gradient in as scrolling starts so the snow cannot blink out in one frame.
    const progress = clamp(y / 40);
    const veilAlpha = progress * progress * (3 - 2 * progress);
    const veil = overProjects || veilAlpha === 0
      ? 'transparent'
      : `rgb(${state.c0.map(v => v * 255 | 0).join(' ')} / ${veilAlpha})`;
    const ink = project?.ink || '';
    const key = ink + project?.bg + veil;
    if (key !== lastUI) {
      lastUI = key;
      document.documentElement.style.setProperty('--bar', ink || 'var(--ink)');
      bar.style.setProperty('--veil', veil);
      bar.style.setProperty('--bar-surface', project?.bg || 'var(--night)');
    }
    if (current !== lastSection) {
      lastSection = current;
      navLinks.forEach(a => a.getAttribute('href') === '#' + current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }
  }

  let shownY = -1, clock = 0, dirty = true, state;
  const idleMouse = { x: 0, y: -5 };
  function frame(delta, y, viewportHeight) {
    if (document.hidden || sheet.open) return;
    const moved = y !== shownY;
    // A language refresh can seek the timeline without firing its update callback.
    if (projectsST) {
      const index = Math.round(projectsST.animation.time());
      if (index !== activeSlide) { setSlide(index); dirty = true; }
    }
    if (reduced && !moved && !dirty) return;
    if (!reduced) clock += Math.min(delta, 50) / 1000;
    mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06;
    if (moved || dirty) {
      const rect = touch ? { top: stageY - y } : (stage.hidden ? projectsMore : stage).getBoundingClientRect();
      state = stateAt(y, rect, viewportHeight);
      state.covered = rect.top <= 0 && stackY - y >= viewportHeight;
      updateUI(y, state, rect, viewportHeight);
      shownY = y; dirty = false;
    }
    if (!state.covered) sky?.draw(state, clock, reduced || !fine || mobile.matches ? idleMouse : mouse, delta);
  }
  let pendingFrame = 0, lastFrame = -Infinity;
  function requestFrame() {
    if (!pendingFrame && !document.hidden && !sheet.open) pendingFrame = requestAnimationFrame(touchFrame);
  }
  function touchFrame(now) {
    pendingFrame = 0;
    if (document.hidden || sheet.open) return;
    // Read viewport geometry before any timeline or plate writes.
    const y = scrollY, viewportHeight = innerHeight;
    if (reelTimeline) updateReel(y);
    // Spin on every scroll sample. Only the opening changes ring spacing.
    const previousGap = plateGap;
    if (stackTravel) updateTouchStack(y);
    const delta = now - lastFrame;
    if (dirty || previousGap !== plateGap || delta >= 32) {
      frame(Number.isFinite(delta) ? delta : 16, y, viewportHeight);
      lastFrame = now;
    }
    // Covered canvases sleep until a scroll or layout change exposes them again.
    if (dirty || y !== shownY || (sky && !reduced && !state?.covered)) requestFrame();
  }
  function refreshLayout() {
    measure();
    dirty = true;
    if (touch) requestFrame();
  }
  if (touch) {
    addEventListener('scroll', requestFrame, { passive: true });
    document.addEventListener('visibilitychange', requestFrame);
    new ResizeObserver(refreshLayout).observe($('main'));
    if (!reduced && C.stack.length) {
      new ResizeObserver(() => {
        measureTouchStack();
        dirty = true;
        requestFrame();
      }).observe(stackCopy);
    }
  } else gsap.ticker.add((_, delta) => frame(delta, scrollY, innerHeight));

  // Keep the WebGL viewport in sync while the debounced layout refresh is pending.
  if (dustCanvas && sky && !touch) new ResizeObserver(() => {
    if (dustCanvas.clientHeight !== height || dustCanvas.clientWidth !== Math.round(aspect * height)) {
      measure();
      dirty = true;
    }
  }).observe(dustCanvas);

  let lastW = innerWidth, lastH = innerHeight, lastCanvasH = dustCanvas?.clientHeight, timer;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // на телефонах высота прыгает из-за панели браузера - не пересобираем
      if (touch && innerWidth === lastW && dustCanvas?.clientHeight === lastCanvasH) {
        dirty = true;
        requestFrame();
        return;
      }
      if (!fine && innerWidth === lastW && Math.abs(innerHeight - lastH) < 140 && dustCanvas?.clientHeight === lastCanvasH) return;
      lastW = innerWidth; lastH = innerHeight; lastCanvasH = dustCanvas?.clientHeight;
      fitMark();
      if (touch) refreshLayout();
      else ScrollTrigger.refresh();
    }, 180);
  });
  if (!touch) ScrollTrigger.addEventListener('refresh', refreshLayout);
  document.fonts.load("100px Dela").then(fitMark);
  document.fonts.ready.then(() => {
    fitMark();
    if (touch) refreshLayout();
    else { ScrollTrigger.sort(); ScrollTrigger.refresh(); }
  });
  if (touch) {
    fitMark();
    if (reel) {
      configureReel();
      reelViewport.addEventListener('change', configureReel);
    } else refreshLayout();
    if (!reduced && C.stack.length) {
      configureTouchStack();
      reelViewport.addEventListener('change', configureTouchStack);
    }
  } else measure();
})();
