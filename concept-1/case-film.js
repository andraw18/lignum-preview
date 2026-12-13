{
  const slug = document.currentScript.dataset.film;
  const hero = document.querySelector('.case-hero');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(orientation: portrait)');
  const video = document.createElement('video');
  video.className = 'case-film';
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.loop = true;
  video.setAttribute('aria-hidden', 'true');
  hero.querySelector('.case-hero-image').after(video);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'case-film-toggle';
  hero.querySelector('.case-hero-copy').append(button);

  // Match each cover to the first frame of its shot in the 30 fps film.
  const photo = new URLSearchParams(location.search).get('photo');
  const start = slug === 'reka' ? (photo === 'doors' ? 95 : 319) / 30
    : slug === 'new-arbat' && photo === 'library' ? 237 / 30 : 0;
  let visible = false;
  let paused = motion.matches || navigator.connection?.saveData;
  let resumeAt = start;

  function label() {
    button.textContent = paused ? 'Смотреть видео' : 'Пауза';
    button.classList.toggle('is-paused', Boolean(paused));
  }
  function sync() {
    label();
    if (paused || !visible || document.hidden) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) {
      video.src = '/lignum-preview/concept-1/films/' + slug + (portrait.matches ? '-portrait' : '') + '.mp4';
    }
    video.play().catch(error => {
      if (error.name === 'AbortError') return;
      paused = true;
      label();
    });
  }
  video.addEventListener('loadedmetadata', () => {
    if (resumeAt) video.currentTime = resumeAt;
  });
  video.addEventListener('playing', () => video.classList.add('is-playing'));
  video.addEventListener('error', () => {
    video.classList.remove('is-playing');
    button.hidden = true;
    paused = true;
  });
  button.onclick = () => { paused = !paused; sync(); };
  motion.addEventListener('change', () => { paused = motion.matches; sync(); });
  portrait.addEventListener('change', () => {
    if (!video.hasAttribute('src')) return;
    resumeAt = video.currentTime;
    video.classList.remove('is-playing');
    video.removeAttribute('src');
    video.load();
    button.hidden = false;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  label();
}
