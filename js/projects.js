(() => {
  const { categories, projects, ui, defaultLang, catalog: labels, name } = window.CONTENT;
  const $ = selector => document.querySelector(selector);
  const siteRoot = new URL('../', document.baseURI);
  const projectUrl = path => new URL(path, siteRoot).href;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lang = defaultLang;
  try { lang = localStorage.getItem('lang') || lang; } catch {}
  const t = value => value?.[lang] ?? value?.ru ?? value ?? '';
  $('.brand').firstChild.textContent = name;
  $('.footer-copy').textContent = `© ${new Date().getFullYear()} ${name}`;
  let selected = '';
  const collection = $('.collection');
  const filters = $('.filters');
  const cards = projects.map((project, i) => {
    const card = $('#project').content.firstElementChild.cloneNode(true);
    const find = selector => card.querySelector(selector);
    card.style.setProperty('--accent', project.accent);
    card.style.setProperty('--bg', project.bg);
    if (project.ratio) card.style.setProperty('--preview-ratio', project.ratio);
    const demo = find('.demo'), source = find('.source');
    demo.href = projectUrl(project.url || project.video || project.image);
    const svg = !project.source && project.image?.endsWith('.svg');
    if (project.source) source.href = projectUrl(project.source);
    else if (svg) {
      source.href = projectUrl(project.image);
      source.download = '';
    } else source.remove();

    if (project.video) {
      const video = document.createElement('video');
      video.controls = video.playsInline = true;
      video.preload = 'none';
      if (project.image) video.poster = projectUrl(project.image);
      video.src = projectUrl(project.video);
      find('.preview').append(video);
    } else {
      const link = demo.cloneNode(false);
      link.removeAttribute('class');
      const image = new Image();
      image.alt = '';
      image.loading = i ? 'lazy' : 'eager';
      image.src = projectUrl(project.image);
      link.append(image);
      find('.preview').append(link);
    }
    const keys = (project.categories || []).filter(key => categories[key]);
    find('.tech').textContent = Array.isArray(project.tech) ? project.tech.join(', ') : project.tech;
    function translate() {
      const copy = labels[lang];
      find('h2').textContent = t(project.title);
      find('.summary').textContent = t(project.summary);
      find('.meta').textContent = [project.year, ...keys.map(key => t(categories[key]))].join('  ·  ');
      find('.preview > *').setAttribute('aria-label', t(project.title));
      find('.demo span').textContent = project.url || project.video ? copy.demo : copy.preview;
      source.querySelector('span').textContent = svg ? copy.svg : copy.code;
    }
    return { card, keys, translate };
  });

  function filter(animate) {
    for (const button of filters.children) button.setAttribute('aria-pressed', button.value === selected);
    let count = 0;
    for (const { card, keys } of cards) {
      if (animate) card.getAnimations().forEach(animation => animation.cancel());
      if (selected && !keys.includes(selected)) {
        card.querySelector('video')?.pause();
        card.remove();
        continue;
      }
      if (collection.children[count] !== card) collection.insertBefore(card, collection.children[count] || null);
      if (animate && !reduced) {
        card.animate([{ opacity: .25, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
          { duration: 340, delay: Math.min(count, 3) * 45, easing: 'ease-out', fill: 'backwards' });
      }
      count++;
    }
    $('[role=status]').textContent = labels[lang].count + ' ' + count;
  }

  for (const key of ['', ...Object.keys(categories)]) {
    const count = key ? cards.filter(({ keys }) => keys.includes(key)).length : cards.length;
    if (key && !count) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.value = key;
    const label = document.createElement('span');
    label.className = 'filter-label';
    const counter = document.createElement('span');
    counter.className = 'filter-count';
    counter.textContent = String(count).padStart(2, '0');
    button.append(label, ' ', counter);
    button.onclick = () => {
      if (selected === key) return;
      selected = key;
      filter(true);
    };
    filters.append(button);
  }
  function translate() {
    document.documentElement.lang = lang;
    document.title = t(ui.catalog) + ' - ' + name;
    $('h1 span').textContent = t(ui.catalog);
    $('.home span').textContent = labels[lang].home;
    $('.back-to-top span').textContent = t(ui.top);
    document.querySelectorAll('.lang span').forEach(el => el.classList.toggle('on', el.dataset.lang === lang));
    filters.setAttribute('aria-label', labels[lang].filter);
    for (const button of filters.children) {
      button.querySelector('.filter-label').textContent = button.value ? t(categories[button.value]) : labels[lang].all;
    }
    cards.forEach(item => item.translate());
    filter(false);
  }
  window.bindLanguageSwitch({
    anchors: 'article',
    text: '.home, h1, .filters, .description, footer',
    translate: () => {
      lang = lang === 'ru' ? 'en' : 'ru';
      try { localStorage.setItem('lang', lang); } catch {}
      translate();
    }
  });
  translate();
  window.bindSectionNavigation();
})();
