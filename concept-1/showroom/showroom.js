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
    controls.style.setProperty('--slide', index);
    counter.textContent = number(index + 1) + ' / ' + number(slides.length);
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
  }

  function sync() {
    const center = track.getBoundingClientRect().left + track.clientWidth / 2;
    const index = slides.findIndex(slide => slide.getBoundingClientRect().right >= center);
    if (index >= 0) select(index);
  }

  function goTo(index) {
    const slide = slides[index];
    if (!slide) return;
    const delta = slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollBy({left: delta + (slide.offsetWidth - track.clientWidth) / 2});
  }

  controls.style.setProperty('--total', slides.length);
  controls.hidden = slides.length < 2;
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
  track.addEventListener('scroll', sync, {passive: true});
  new ResizeObserver(sync).observe(track);
  sync();
})();
