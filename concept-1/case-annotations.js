(() => {
  const annotations = document.querySelector('.case-annotated');
  const camera = annotations.querySelector('.annotation-camera');
  const markers = [...annotations.querySelectorAll('.annotation-marker')];
  const notes = annotations.querySelector('.annotation-notes');
  const close = annotations.querySelector('.annotation-close');
  let activeMarker = null;

  function selectMarker(marker) {
    const previous = activeMarker;
    activeMarker = marker === previous ? null : marker;
    for (const button of markers) {
      const active = button === activeMarker;
      button.hidden = Boolean(activeMarker) && !active;
      button.setAttribute('aria-expanded', String(active));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
    }
    notes.hidden = !activeMarker;
    camera.style.setProperty('--camera-zoom', activeMarker?.dataset.zoom ?? '1');
    if (activeMarker) {
      camera.style.setProperty('--camera-x', activeMarker.style.getPropertyValue('--point-x'));
      camera.style.setProperty('--camera-y', activeMarker.style.getPropertyValue('--point-y'));
    } else {
      previous?.focus({preventScroll: true});
    }
  }

  for (const marker of markers) {
    marker.hidden = false;
    marker.addEventListener('click', () => selectMarker(marker));
  }
  annotations.querySelector('[data-annotation-heading]').hidden = false;
  close.addEventListener('click', () => selectMarker(null));
  annotations.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeMarker) selectMarker(null);
  });
})();
