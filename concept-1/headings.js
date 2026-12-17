(() => {
  const root = document.documentElement;
  const key = 'lignum-headings';
  const preset = new URLSearchParams(location.search).get('headings');
  const styles = ['serif', 'sans', 'lora'];
  const preview = styles.includes(preset);

  function saved() {
    try { return sessionStorage.getItem(key) || localStorage.getItem(key); } catch { return null; }
  }

  function apply(style) {
    root.dataset.headings = styles.includes(style) ? style : 'serif';
    for (const button of document.querySelectorAll('.heading-switch button')) {
      button.setAttribute('aria-pressed', String(button.value === root.dataset.headings));
    }
  }

  // Keep comparison links independent across tabs. Only a manual choice changes the default.
  if (preview) {
    try { sessionStorage.setItem(key, preset); } catch {}
  }
  apply(preview ? preset : saved());

  document.addEventListener('DOMContentLoaded', () => {
    const group = document.querySelector('.heading-switch');
    const intro = document.querySelector('main > section:first-of-type');
    if (!group || !intro) return;
    intro.prepend(group);
    apply(root.dataset.headings);
    group.hidden = false;
    for (const button of group.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        if (button.value === root.dataset.headings) return;
        apply(button.value);
        try { sessionStorage.setItem(key, button.value); } catch {}
        try { localStorage.setItem(key, button.value); } catch {}
        if (preview) {
          const current = new URL(location.href);
          current.searchParams.set('headings', button.value);
          history.replaceState(history.state, '', current);
        }
      });
    }
    window.addEventListener('pageshow', event => {
      if (event.persisted) apply(saved() || root.dataset.headings);
    });
  });
})();
