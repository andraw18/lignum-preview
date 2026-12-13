(() => {
  const root = document.documentElement;
  const storageKey = 'lignum-theme';
  try {
    root.dataset.theme = localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
  } catch {
    root.dataset.theme = 'light';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.concept-theme-toggle');
    if (!toggle) return;

    const studio = document.body.classList.contains('concept-one');
    const themeColor = document.querySelector('meta[name="theme-color"]');
    function setTheme(dark) {
      root.dataset.theme = dark ? 'dark' : 'light';
      toggle.setAttribute('aria-pressed', String(dark));
      if (studio && themeColor) themeColor.content = dark ? '#0c0c0c' : '#ffffff';
      toggle.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
    }

    setTheme(root.dataset.theme === 'dark');
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const dark = root.dataset.theme !== 'dark';
      if (studio && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.startViewTransition(() => setTheme(dark));
      } else setTheme(dark);
      try {
        localStorage.setItem(storageKey, dark ? 'dark' : 'light');
      } catch {
        // The theme still applies when storage is disabled.
      }
    });

    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      try { setTheme(localStorage.getItem(storageKey) === 'dark'); } catch {}
    });
    window.addEventListener('storage', event => {
      if (event.key === storageKey) setTheme(event.newValue === 'dark');
    });
  });
})();
