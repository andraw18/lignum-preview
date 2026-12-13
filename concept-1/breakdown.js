(() => {
  const details = new Map([
    ['door', {
      title: 'Скрытая дверь',
      photo: 'doors.webp',
      position: '50% 68%',
      material: 'Дубовый шпон',
      description: 'Полотно установили в одной плоскости со стеновыми панелями.',
    }],
    ['panels', {
      title: 'Стеновые панели',
      photo: 'reka-portrait-retouched.webp',
      position: '86% 28%',
      material: 'Дубовый шпон',
      description: 'Дубовые панели объединяют прихожую и скрытые двери в одну плоскость.',
    }],
    ['partition', {
      title: 'Стеклянная перегородка',
      photo: 'reka-detail.webp',
      position: '50% 50%',
      material: 'Алюминий и наборное стекло',
      description: 'Перегородка зонирует апартаменты. В тёмном профиле сочетаются стекло с разными фактурами и глухие вставки.',
    }],
  ]);

  const review = document.querySelector('#project-breakdown');
  const panel = review.querySelector('#breakdown-detail');
  const title = review.querySelector('#breakdown-detail-title');
  const image = review.querySelector('[data-detail-image]');
  const scheme = review.querySelector('.breakdown-scheme');
  const schemeDrawing = scheme.querySelector('use');
  const schemeCaption = review.querySelector('[data-scheme-caption]');
  const material = review.querySelector('[data-detail-material]');
  const description = review.querySelector('[data-detail-description]');
  const detailButtons = [...review.querySelectorAll('[data-detail]')];
  const modeButtons = [...review.querySelectorAll('button[data-mode]')];
  const save = review.querySelector('[data-save-detail]');
  const selectionButton = review.querySelector('[data-open-selection]');
  const dialog = review.querySelector('.breakdown-dialog');
  const count = review.querySelector('[data-selection-count]');
  const list = dialog.querySelector('[data-selection-list]');
  const empty = dialog.querySelector('[data-selection-empty]');
  const contact = dialog.querySelector('[data-selection-contact]');
  const designerLink = dialog.querySelector('[data-designer-link]');
  const mailLink = dialog.querySelector('[data-selection-mail]');
  const storageKey = 'lignum-reka-selection';

  let current = 'door';
  let selection = readSelection() ?? new Set();

  function readSelection() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      return new Set(Array.isArray(stored) ? stored.filter(id => details.has(id)) : []);
    } catch {
      return null;
    }
  }

  function updateSelection(id, saveDetail) {
    selection = readSelection() ?? selection;
    if (saveDetail) selection.add(id);
    else selection.delete(id);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...selection]));
    } catch { /* The current selection still works if browser storage is unavailable. */ }
    renderSelection();
  }

  function renderSaveButton() {
    const saved = selection.has(current);
    save.setAttribute('aria-pressed', String(saved));
    save.firstChild.textContent = saved ? 'В подборке ' : 'В подборку ';
    save.lastElementChild.textContent = saved ? '✓' : '+';
  }

  function renderMailLink() {
    const subject = 'Подборка по проекту ЖК «Река»';
    const items = [...selection].map(id => '• ' + details.get(id).title);
    const project = designerLink.value.trim();
    const body = [
      'Здравствуйте! Хочу обсудить решения из проекта ЖК «Река».',
      '',
      ...items,
      ...(project ? ['', 'Ссылка на мой проект: ' + project] : []),
    ].join('\r\n');
    mailLink.href = 'mailto:info@lignumdesign.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  function renderSelection() {
    count.textContent = selection.size;
    empty.hidden = selection.size > 0;
    contact.hidden = selection.size === 0;
    list.replaceChildren();
    for (const id of selection) {
      const item = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = details.get(id).title;
      const remove = document.createElement('button');
      remove.className = 'breakdown-line';
      remove.type = 'button';
      remove.textContent = 'Убрать';
      remove.setAttribute('aria-label', 'Убрать из подборки: ' + name.textContent);
      remove.addEventListener('click', () => {
        updateSelection(id, false);
        (list.querySelector('button') ?? dialog.querySelector('header button')).focus();
      });
      item.append(name, remove);
      list.append(item);
    }
    renderSaveButton();
    renderMailLink();
  }

  function setMode(mode) {
    const showScheme = mode === 'scheme';
    panel.dataset.mode = mode;
    image.setAttribute('aria-hidden', String(showScheme));
    scheme.setAttribute('aria-hidden', String(!showScheme));
    schemeCaption.hidden = !showScheme;
    for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }

  function selectDetail(id) {
    current = id;
    const detail = details.get(id);
    title.textContent = detail.title;
    image.src = '/lignum-preview/assets/' + detail.photo;
    image.alt = detail.title + ' в ЖК «Река»';
    image.style.objectPosition = detail.position;
    material.textContent = detail.material;
    description.textContent = detail.description;
    schemeDrawing.setAttribute('href', '#breakdown-scheme-' + id);
    scheme.setAttribute('aria-label', 'Схема по фотографии. ' + detail.title);
    for (const button of detailButtons) button.setAttribute('aria-pressed', String(button.dataset.detail === id));
    renderSaveButton();
  }

  for (const button of detailButtons) button.addEventListener('click', () => selectDetail(button.dataset.detail));
  for (const button of modeButtons) button.addEventListener('click', () => setMode(button.dataset.mode));
  save.addEventListener('click', () => updateSelection(current, !selection.has(current)));
  selectionButton.addEventListener('click', () => dialog.showModal());
  designerLink.addEventListener('input', renderMailLink);
  mailLink.addEventListener('click', event => {
    if (!designerLink.reportValidity()) event.preventDefault();
  });
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    selection = readSelection() ?? selection;
    renderSelection();
  });

  selectDetail(current);
  setMode('photo');
  renderSelection();
  for (const control of review.querySelectorAll('[data-breakdown-control]')) control.hidden = false;
  review.dataset.ready = '';
})();
