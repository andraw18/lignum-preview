(() => {
  // Safari does not focus buttons on click. Keep the detail keyboard controls active.
  document.querySelector('.case-detail-nav').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && !button.disabled) button.focus({preventScroll: true});
  });

  const slider = document.querySelector('.showroom-slider');
  const track = slider.querySelector('.showroom-track');
  const slides = [...track.querySelectorAll('figure')];
  const controls = slider.querySelector('.showroom-controls');
  const counter = controls.querySelector('.showroom-count');
  const [prev, next] = controls.querySelectorAll('button');
  const number = n => String(n).padStart(2, '0');
  let current = -1;

  function select(index) {
    if (index === current) return;
    current = index;
    slides.forEach((slide, i) => slide.setAttribute('aria-current', String(i === index)));

    counter.textContent = number(index + 1) + ' / ' + number(slides.length);
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = slider.querySelector('.showroom-stage');
  const last = slides.length - 1;
  if (!last) return;

  // Decorative bookends keep the margins balanced at both ends of the sequence.
  function edge(slide) {
    const preview = slide.cloneNode(true);
    preview.className = 'edge-preview';
    preview.setAttribute('aria-hidden', 'true');
    preview.setAttribute('aria-current', 'false');
    return preview;
  }
  track.prepend(edge(slides[last]));
  track.append(edge(slides[0]));
  slider.style.setProperty('--total', slides.length);
  slider.classList.add('is-ready');
  controls.hidden = false;

  let scheduled = false;
  function sync() {
    scheduled = false;
    const bounds = slider.getBoundingClientRect();
    const distance = Math.max(1, bounds.height - stage.offsetHeight);
    const progress = Math.min(1, Math.max(0, -bounds.top / distance)) * last;
    const index = Math.round(progress);
    // Leave a short pause on each centred photograph without trapping wheel or touch.
    const from = Math.floor(progress);
    const t = Math.max(0, Math.min(1, (progress - from - .12) / .76));
    const position = reducedMotion.matches ? index : from + t * t * (3 - 2 * t);
    slider.style.setProperty('--position', position);
    select(index);
  }

  function requestSync() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(sync);
  }

  function goTo(index) {
    if (!slides[index]) return;
    const bounds = slider.getBoundingClientRect();
    const top = scrollY + bounds.top + index / last * (bounds.height - stage.offsetHeight);
    window.scrollTo({top, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-shift]');
    if (button) goTo(current + Number(button.dataset.shift));
  });
  slider.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    goTo(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  slides.forEach((slide, index) => slide.addEventListener('click', () => goTo(index)));
  window.addEventListener('scroll', requestSync, {passive: true});
  reducedMotion.addEventListener('change', requestSync);
  const observer = new ResizeObserver(requestSync);
  observer.observe(slider);
  observer.observe(document.body);
  sync();
})();
