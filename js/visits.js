(() => {
  const endpoint = 'https://abt-visits.soulyix.workers.dev/visits';
  if (!endpoint || location.origin !== 'https://soulyix.space' || window.top !== window.self) return;

  const counter = document.querySelector('.visit-counter');
  const counts = counter.querySelector('.visit-counts');
  const storageKey = 'visit-token';
  let totals;
  let pending = false;

  function getToken() {
    const stored = localStorage.getItem(storageKey);
    if (stored) return stored;
    const token = crypto.randomUUID();
    localStorage.setItem(storageKey, token);
    return token;
  }

  function render() {
    if (!totals) return;
    counts.textContent = document.documentElement.lang === 'en'
      ? `Today: ${totals.today} · Total: ${totals.total}`
      : `Сегодня: ${totals.today} · Всего: ${totals.total}`;
    counter.hidden = false;
  }

  async function load() {
    if (pending) return;
    pending = true;
    try {
      const token = localStorage.getItem(storageKey) || (navigator.locks
        ? await navigator.locks.request(storageKey, getToken)
        : getToken());
      const response = await fetch(endpoint, {
        method: 'POST',
        body: token,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        keepalive: true,
        signal: AbortSignal.timeout(4500)
      });
      if (!response.ok) throw new Error('Visit counter unavailable');
      const data = await response.json();
      if (!Number.isSafeInteger(data.today) || !Number.isSafeInteger(data.total)
          || data.today < 0 || data.total < data.today) throw new Error('Invalid visit counts');
      totals = data;
      render();
    } catch {
      totals = undefined;
      counter.hidden = true;
    } finally {
      pending = false;
    }
  }

  function loadWhenVisible() {
    if (document.visibilityState !== 'visible') {
      document.addEventListener('visibilitychange', loadWhenVisible);
      return;
    }
    document.removeEventListener('visibilitychange', loadWhenVisible);
    load();
  }

  new MutationObserver(render).observe(document.documentElement, { attributeFilter: ['lang'] });
  window.addEventListener('pageshow', event => {
    if (event.persisted) loadWhenVisible();
  });
  loadWhenVisible();
})();
