(() => {
  const { services, ui, catalog, name, defaultLang } = window.CONTENT;
  const $ = selector => document.querySelector(selector);
  const bindings = [];
  let lang = defaultLang;
  try { lang = localStorage.getItem('lang') || lang; } catch {}
  const currencyKey = 'services-currency';
  const currencySwitch = $('.currency-switch');
  const currencyButtons = currencySwitch.querySelectorAll('button');
  const currencyFormat = {
    KZT: new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'KZT', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0 }),
    RUB: new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0 }),
    USD: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 })
  };
  const amounts = [];
  let currency = 'KZT';
  try {
    const savedCurrency = localStorage.getItem(currencyKey);
    if (Object.hasOwn(currencyFormat, savedCurrency)) currency = savedCurrency;
  } catch {}
  function bind(element, value) {
    bindings.push(() => { element.textContent = value[lang] ?? value.ru; });
  }
  function add(parent, tag, value) {
    const el = document.createElement(tag);
    parent.append(el);
    if (value) bind(el, value);
    return el;
  }
  $('.brand').firstChild.textContent = name;
  $('footer span').textContent = '© ' + name;
  bind($('h1'), ui.prices);
  bind($('#directions'), services.directionsTitle);
  bind($('#pricing'), services.pricingTitle);
  bind($('.pricing-note'), services.pricingNote);
  bind($('.currency-note'), services.paymentNote);
  bind($('#process'), services.processTitle);
  bind($('#faq'), services.faqTitle);
  const telegram = $('footer a');
  telegram.href = services.telegram.url;
  bind(telegram, services.telegram.label);
  const icons = {
    page: '<rect x="3" y="6" width="42" height="36" rx="5"/><path d="M3 16h42M10 11h1m5 0h1M10 24h18m-18 7h11"/>',
    layers: '<path d="M24 4 2 16l22 12 22-12ZM2 24l22 12 22-12M2 32l22 12 22-12"/>',
    bot: '<rect x="6" y="14" width="36" height="26" rx="6"/><path d="M24 14V6M21 32h6M2 24v6m44-6v6"/><circle cx="16" cy="24" r="2"/><circle cx="32" cy="24" r="2"/>',
    motion: '<path d="M3 38C30 38 18 10 39 10M3 29C21 29 11 10 28 6M14 42c20 0 12-21 31-21"/><circle cx="42" cy="10" r="3"/>'
  };
  for (const item of services.items) {
    const card = add($('.offers'), 'article');
    card.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${icons[item.icon] || icons.page}</svg>`;
    add(card, 'h3', item.title);
    add(card, 'p', item.text);
  }
  for (const item of services.prices) {
    const row = add($('.rates'), 'li');
    add(row, 'span', item.title);
    const amount = add(row, 'strong', item.quote);
    if (!item.price) continue;
    amount.className = 'rate-amount';
    for (const [code, formatter] of Object.entries(currencyFormat)) {
      const formattedPrice = formatter.format(item.price[code]);
      const label = add(amount, 'span', {
        ru: `${services.pricePrefix.ru} ${formattedPrice}`,
        en: `${services.pricePrefix.en} ${formattedPrice}`
      });
      amounts.push({ code, label });
    }
  }
  const steps = $('.steps');
  services.steps.forEach((step, index) => {
    const row = add(steps, 'li');
    const number = add(row, 'span');
    number.className = 'step-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1).padStart(2, '0');
    const details = add(row, 'div');
    add(details, 'h3', step.title);
    add(details, 'p', step.text);
  });
  for (const entry of services.faq) {
    const row = add($('.questions'), 'details');
    add(row, 'summary', entry.question);
    const answer = add(row, 'div');
    answer.className = 'faq-answer';
    add(answer, 'p', entry.answer);
  }
  function renderCurrency() {
    currencyButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.currency === currency));
    });
    for (const { code, label } of amounts) {
      label.setAttribute('aria-hidden', String(code !== currency));
    }
  }
  currencyButtons.forEach(button => {
    button.addEventListener('click', () => {
      currency = button.dataset.currency;
      try { localStorage.setItem(currencyKey, currency); } catch {}
      renderCurrency();
    });
  });
  function render() {
    document.documentElement.lang = lang;
    document.title = ui.prices[lang] + ' - ' + name;
    $('.home span').textContent = catalog[lang].home;
    document.querySelectorAll('.lang span').forEach(el => el.classList.toggle('on', el.dataset.lang === lang));
    bindings.forEach(update => update());
    currencySwitch.setAttribute('aria-label', services.currencyLabel[lang]);
  }
  window.bindLanguageSwitch({
    anchors: 'h1, section, article, details',
    text: '.home, h1, #directions, article, .split, footer',
    translate() {
      lang = lang === 'ru' ? 'en' : 'ru';
      try { localStorage.setItem('lang', lang); } catch {}
      render();
    }
  });
  render();
  renderCurrency();
})();
