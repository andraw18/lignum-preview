for (const section of document.querySelectorAll('.case-details')) {
  const frame = section.querySelector('.case-detail-frame');
  const photo = frame.querySelector('.case-detail-overview');
  const sourceWidth = Number(photo.getAttribute('width'));
  const sourceHeight = Number(photo.getAttribute('height'));
  const markers = [...frame.querySelectorAll('[data-point]')];
  const inserts = [...frame.querySelectorAll('[data-detail-insert]')];
  const markerRows = markers.map(marker => Number(marker.dataset.y) / 100);
  const centerY = (Math.min(...markerRows) + Math.max(...markerRows)) / 2;
  // Express the marker spread relative to width, independent of the frame's height.
  const markerSpread = (Math.max(...markerRows) - Math.min(...markerRows)) * sourceHeight / sourceWidth;
  frame.style.setProperty('--marker-spread', markerSpread);
  const nav = section.querySelector('.case-detail-nav');
  const choices = [...section.querySelectorAll('.case-detail-index button')];
  const notes = [...section.querySelectorAll('[data-detail-note]')];
  const hint = section.querySelector('[data-detail-hint]');
  const announcement = section.querySelector('[data-detail-status]');
  const reset = section.querySelector('[data-detail-reset]');
  const close = frame.querySelector('[data-detail-close]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let activeInsert = null;
  let displayedInsert = null;
  let photoTransition;
  let opener = null;

  function cameraOffset(viewportSize, scaledSize, focus) {
    return Math.min(0, Math.max(viewportSize - scaledSize, viewportSize / 2 - scaledSize * focus));
  }

  function updateCamera() {
    const { width, height } = frame.getBoundingClientRect();
    if (!width || !height) return;
    const photoHeight = width * sourceHeight / sourceWidth;
    const overviewY = cameraOffset(height, photoHeight, centerY);
    const maxZoom = Math.max(1.15, 1.35 * sourceWidth / width);
    const zoomedMarker = activeInsert ? null : active;
    const zoom = zoomedMarker ? Math.min(Number(zoomedMarker.dataset.zoom), maxZoom) : 1;
    const x = zoomedMarker ? cameraOffset(width, width * zoom, Number(zoomedMarker.dataset.x) / 100) : 0;
    const y = zoomedMarker ? cameraOffset(height, photoHeight * zoom, Number(zoomedMarker.dataset.y) / 100) : overviewY;

    frame.style.setProperty('--detail-zoom', zoom);
    frame.style.setProperty('--detail-x', x + 'px');
    frame.style.setProperty('--detail-y', y + 'px');
    for (const [index, marker] of markers.entries()) {
      marker.style.setProperty('--point-y', (markerRows[index] * photoHeight + overviewY) + 'px');
    }
  }

  function displayPhoto(insert) {
    const previous = displayedInsert;
    displayedInsert = insert;
    photoTransition?.cancel();
    const fade = insert && insert !== previous && !reducedMotion.matches;
    for (const candidate of inserts) {
      candidate.hidden = candidate !== insert && !(fade && candidate === previous);
      candidate.classList.toggle('is-current', candidate === insert);
      candidate.setAttribute('aria-hidden', String(candidate !== insert));
    }
    if (!fade) return;
    const edge = Number(active.dataset.x) > 50 ? '0 0 0 100%' : '0 100% 0 0';
    photoTransition = insert.animate([
      {clipPath:'inset(' + edge + ')', transform:'scale(1.055)'},
      {clipPath:'inset(0)', transform:'scale(1)'}
    ], {duration:620, easing:'cubic-bezier(.22,.72,.22,1)'});
    photoTransition.finished.then(() => {
      if (previous && displayedInsert !== previous) previous.hidden = true;
    }, () => {});
  }

  async function revealInsert(insert) {
    const image = insert.querySelector('img');
    image.loading = 'eager';
    try {
      await image.decode();
    } catch {
      if (insert !== activeInsert) return;
      activeInsert = null;
      displayPhoto(null);
      updateCamera();
      return;
    }
    if (insert !== activeInsert) return;
    displayPhoto(insert);
  }

  function show(marker) {
    active = marker;
    activeInsert = inserts.find(insert => insert.dataset.detailInsert === marker?.dataset.point) ?? null;
    if (!activeInsert) displayPhoto(null);
    updateCamera();
    if (activeInsert) revealInsert(activeInsert);
    hint.hidden = Boolean(marker);
    reset.disabled = !marker;
    close.hidden = !marker;
    if (marker) {
      const bounds = frame.getBoundingClientRect();
      const top = document.querySelector('.header').offsetHeight;
      if (bounds.top < top || (bounds.bottom > innerHeight && bounds.top > top + 12)) {
        frame.scrollIntoView({block:'start', behavior:reducedMotion.matches ? 'instant' : 'smooth'});
      }
    }
    for (const point of markers) {
      point.hidden = Boolean(marker);
      point.setAttribute('aria-pressed', String(point === marker));
    }
    for (const choice of choices) choice.setAttribute('aria-pressed', String(choice.dataset.point === marker?.dataset.point));
    for (const note of notes) note.hidden = note.dataset.detailNote !== marker?.dataset.point;
    announcement.textContent = marker
      ? 'Крупный план. ' + notes.find(note => !note.hidden).querySelector('h3').textContent
      : 'Общий вид';
  }

  for (const [index, marker] of markers.entries()) {
    const choice = choices[index];
    marker.dataset.caption = notes[index].querySelector('h3').textContent;
    marker.classList.toggle('align-left', Number(marker.dataset.x) > 50);
    for (const control of [marker, choice]) {
      const highlight = enabled => {
        marker.classList.toggle('is-linked', enabled);
        choice.classList.toggle('is-linked', enabled);
      };
      control.addEventListener('pointerenter', event => highlight(event.pointerType === 'mouse'));
      control.addEventListener('pointerleave', () => highlight(false));
      control.addEventListener('focus', () => highlight(control.matches(':focus-visible')));
      control.addEventListener('blur', () => highlight(false));
      control.addEventListener('click', () => highlight(false));
    }
    marker.addEventListener('click', () => {
      opener = marker;
      show(marker);
      choices[index].focus({ preventScroll: true });
    });
  }
  for (const [index, choice] of choices.entries()) {
    choice.addEventListener('click', () => {
      opener = choice;
      if (active !== markers[index]) show(markers[index]);
    });
  }
  function step(direction) {
    const count = markers.length;
    const current = markers.indexOf(active);
    const index = current === -1
      ? (direction > 0 ? 0 : count - 1)
      : (current + direction + count) % count;
    show(markers[index]);
    return index;
  }
  for (const button of nav.querySelectorAll('[data-detail-step]')) {
    button.addEventListener('click', () => {
      opener = button;
      step(Number(button.dataset.detailStep));
    });
  }
  onPhotoSwipe(frame, step);
  section.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const index = step(event.key === 'ArrowRight' ? 1 : -1);
    choices[index].focus({ preventScroll: true });
  });
  function resetView() {
    const focusTarget = opener ?? choices[markers.indexOf(active)];
    show(null);
    opener = null;
    focusTarget?.focus({ preventScroll: true });
  }
  reset.addEventListener('click', resetView);
  close.addEventListener('click', () => {
    opener = active;
    resetView();
  });
  section.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) resetView();
  });
  show(null);
  new ResizeObserver(updateCamera).observe(frame);
  announcement.textContent = '';
  for (const control of section.querySelectorAll('[data-detail-controls]')) control.hidden = false;
}

const selection = document.querySelector('.case-feature');
if (selection) {
  const openSelectionFromHash = () => {
    if (location.hash === '#project-breakdown') {
      selection.open = true;
      selection.querySelector('#project-breakdown').scrollIntoView({ behavior: 'instant' });
    }
  };
  openSelectionFromHash();
  window.addEventListener('hashchange', openSelectionFromHash);
}
