const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('.header');

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('pending');
      observer.unobserve(entry.target);
    }
  }, {threshold: .08});
  for (const element of document.querySelectorAll('.about-heading, [data-reveal-info]')) {
    if (element.getBoundingClientRect().top < innerHeight) continue;
    element.classList.add('pending');
    observer.observe(element);
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      for (const element of document.querySelectorAll('.pending')) element.classList.remove('pending');
    }
  });
}

const photo = document.querySelector('.hero-photo');
const heroSlides = [...photo.querySelectorAll('.hero-slide')];
const picture = heroSlides[0].querySelector('img');
const slideButton = document.querySelector('.film');
const heroCaption = document.querySelector('[data-hero-caption]');
const siteMenu = document.querySelector('#site-menu');
const twoDigits = number => String(number).padStart(2, '0');
const heroPortrait = matchMedia('(orientation: portrait)');
let activeHeroSlide = 0;
let slidePaused = reducedMotion.matches || Boolean(navigator.connection?.saveData);
let heroVisible = !('IntersectionObserver' in window);
let slideTimer;

const heroVideos = heroSlides.map((slide, index) => {
  const video = document.createElement('video');
  video.muted = video.defaultMuted = video.playsInline = true;
  video.setAttribute('aria-hidden', 'true');
  slide.append(video);
  video.addEventListener('playing', () => video.classList.add('ready'));
  video.addEventListener('ended', () => {
    if (activeHeroSlide === index && !slidePaused) selectHero(index + 1);
  });
  // Only warm up the next film shortly before the current one finishes.
  video.addEventListener('timeupdate', () => {
    if (index === activeHeroSlide && !video.paused && video.duration - video.currentTime < 2
        && !navigator.connection?.saveData) loadHeroFilm((index + 1) % heroSlides.length);
  });
  return video;
});

function loadHeroFilm(index) {
  const video = heroVideos[index];
  if (video.querySelector('source')) return;
  const portrait = heroPortrait.matches;
  const slug = heroSlides[index].dataset.film;
  const suffix = portrait ? (index === 0 ? '-mobile' : '-portrait') : '';
  const base = 'films/' + slug + suffix;
  function addSource(file, type) {
    const source = document.createElement('source');
    source.type = type;
    source.src = file;
    video.append(source);
    return source;
  }
  video.preload = 'auto';
  const displayWidth = Math.max(innerWidth, innerHeight * 16 / 9) * (window.devicePixelRatio || 1);
  if (index === 0 && !portrait && displayWidth > 1920 && !navigator.connection?.saveData) {
    addSource(base + '-large.mp4', 'video/mp4');
  }
  addSource(base + '.mp4', 'video/mp4').onerror = () => {
    video.classList.remove('ready');
    if (index === activeHeroSlide && !slidePaused) {
      clearTimeout(slideTimer);
      slideTimer = setTimeout(() => selectHero(index + 1), 5600);
    }
  };
  video.load();
}

function selectHero(index) {
  const next = (index + heroSlides.length) % heroSlides.length;
  const previous = activeHeroSlide;
  if (next === previous) return;
  heroVideos[previous].pause();
  const incoming = heroVideos[next];
  incoming.classList.remove('ready');
  if (incoming.readyState >= 1) incoming.currentTime = 0;
  activeHeroSlide = next;
  heroSlides.forEach((slide, i) => {
    slide.classList.toggle('previous', i === previous);
    slide.classList.toggle('active', i === next);
    slide.setAttribute('aria-hidden', String(i !== next));
  });
  heroCaption.textContent = heroSlides[next].dataset.caption;
  if (!reducedMotion.matches) {
    heroCaption.animate([{opacity: 0, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}], {duration: 500});
  }
  syncHeroSlides();
}

function syncHeroSlides() {
  clearTimeout(slideTimer);
  const video = heroVideos[activeHeroSlide];
  slideButton.textContent = slidePaused ? 'Смотреть' : 'Пауза';
  slideButton.setAttribute('aria-label', slidePaused ? 'Воспроизвести видео' : 'Приостановить видео');
  if (slidePaused || document.hidden || !heroVisible || siteMenu.open) {
    video.pause();
    return;
  }
  loadHeroFilm(activeHeroSlide);
  video.play().catch(error => {
    if (error.name === 'AbortError' || video !== heroVideos[activeHeroSlide]) return;
    if (error.name === 'NotAllowedError') {
      slidePaused = true;
      syncHeroSlides();
    }
  });
}

document.querySelector('.hero-controls').hidden = false;
slideButton.addEventListener('click', () => {
  slidePaused = !slidePaused;
  syncHeroSlides();
});
for (const button of document.querySelectorAll('[data-hero-step]')) {
  button.onclick = () => selectHero(activeHeroSlide + Number(button.dataset.heroStep));
}
document.querySelector('.hero-bottom').addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  selectHero(activeHeroSlide + (event.key === 'ArrowRight' ? 1 : -1));
});
onPhotoSwipe(photo.closest('.hero'), direction => selectHero(activeHeroSlide + direction));
document.addEventListener('visibilitychange', syncHeroSlides);
siteMenu.addEventListener('toggle', syncHeroSlides);
reducedMotion.addEventListener('change', () => {
  slidePaused = reducedMotion.matches;
  syncHeroSlides();
});
heroPortrait.addEventListener('change', () => {
  for (const video of heroVideos) {
    video.classList.remove('ready');
    video.replaceChildren();
    video.load();
  }
  syncHeroSlides();
});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncHeroSlides();
  });
  observer.observe(photo.closest('.hero'));
}

async function playIntro() {
  const root = document.documentElement;
  const canPlay = () => root.classList.contains('intro-armed') &&
    !reducedMotion.matches && !location.hash && scrollY <= 30;
  if (!canPlay() || !picture.decode || !photo.animate) return;

  let animation;
  const skipOnScroll = () => {
    if (scrollY <= 30) return;
    root.classList.remove('intro-armed');
    animation?.cancel();
  };
  window.addEventListener('scroll', skipOnScroll, {passive:true});
  try {
    await picture.decode();
    if (!canPlay()) return;
    animation = photo.animate([
      {clipPath: 'inset(37% 39%)', opacity: 0},
      {clipPath: 'inset(37% 39%)', opacity: 1, offset: .24},
      {clipPath: 'inset(0% 0%)', opacity: 1}
    ], {duration: 2400, easing: 'cubic-bezier(.65,0,.2,1)'});
    document.body.classList.add('intro-playing');
    root.classList.remove('intro-armed');
    await Promise.race([animation.finished, new Promise(resolve => setTimeout(resolve, 2700))]);
  } finally {
    window.removeEventListener('scroll', skipOnScroll);
    animation?.cancel();
    document.body.classList.remove('intro-playing');
    try {sessionStorage.setItem('lignum-concept-2-intro', 'seen');} catch {}
  }
}
playIntro().catch(() => {}).finally(() => {
  document.documentElement.classList.remove('intro-armed');
  syncHeroSlides();
});

const gallery = document.querySelector('.project-gallery');
const projectWindow = gallery.querySelector('.project-window');
const track = gallery.querySelector('.project-track');
const cards = [...track.querySelectorAll('.project-card:not([hidden])')];
const projectControls = gallery.querySelector('.project-controls');
const projectCount = gallery.querySelector('[data-project-count]');
const previousProject = gallery.querySelector('[data-project-step="-1"]');
const nextProject = gallery.querySelector('[data-project-step="1"]');
const projectEnd = gallery.querySelector('.project-end');
const formatCount = twoDigits;
const clamp = (value, limit = 1) => Math.max(0, Math.min(limit, value));

function setupBenefits(section) {
  const stage = section.querySelector('.about-stage');
  const slider = section.querySelector('.benefits');
  const slides = [...slider.querySelectorAll('.advantages')];
  const nav = slider.querySelector('.benefits-nav');
  const [back, next] = nav.querySelectorAll('button');
  let active = 0;
  let travel = 0;
  let pinTop = 0;
  let frame;

  function show(index) {
    active = index;
    back.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === 1));
    slides.forEach((slide, i) => slide.setAttribute('aria-hidden', String(i !== index)));
  }

  function paint() {
    frame = undefined;
    if (!travel) return;
    const distance = pinTop - section.getBoundingClientRect().top;
    // A small dead zone prevents flicker when scrolling back and forth near the midpoint.
    const index = distance >= travel * (active ? .45 : .55) ? 1 : 0;
    if (index !== active) show(index);
  }

  function schedule() {
    if (travel && frame === undefined) frame = requestAnimationFrame(paint);
  }

  function measure() {
    // Let the entire introduction scroll into view before pinning on short screens.
    pinTop = Math.min(0, innerHeight - stage.offsetHeight);
    section.style.setProperty('--pin-top', pinTop + 'px');
    section.classList.toggle('is-scrolling', !reducedMotion.matches);
    travel = section.offsetHeight - stage.offsetHeight;
    paint();
  }

  function move(delta) {
    const index = active + delta;
    if (index < 0 || index >= slides.length) return;
    if (travel) {
      const start = scrollY + section.getBoundingClientRect().top - pinTop;
      window.scrollTo({ top: start + travel * index, behavior: 'instant' });
    }
    show(index);
  }

  show(0);
  slider.classList.add('is-ready');
  nav.hidden = false;
  back.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  onPhotoSwipe(slider, move);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', measure);
  window.addEventListener('resize', measure);
  reducedMotion.addEventListener('change', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);
  measure();
}
setupBenefits(document.getElementById('about'));

let stops = [];
let cardPositions = [];
let lastStop = 0;
let travel = 0;
let pinTop = 0;
let currentProject = 0;
let galleryFrame;
let renderedOffset;

function projectOffset() {
  return clamp((pinTop - gallery.getBoundingClientRect().top) / travel) * lastStop;
}

function renderProjects() {
  galleryFrame = undefined;
  const offset = projectOffset();
  if (offset === renderedOffset) return;
  renderedOffset = offset;
  currentProject = stops.reduce((nearest, stop, index) =>
    Math.abs(offset - stop) < Math.abs(offset - stops[nearest]) ? index : nearest, 0);
  const position = reducedMotion.matches ? stops[currentProject] : offset;
  track.style.setProperty('--project-offset', -position + 'px');
  for (const [index, { card, width, link }] of cardPositions.entries()) {
    const difference = position - stops[index];
    const neighbor = stops[index + Math.sign(difference)] ?? stops[index];
    const focus = 1 - clamp(Math.abs(difference) / (Math.abs(neighbor - stops[index]) || 1));
    card.classList.toggle('is-current', index === currentProject);
    link.tabIndex = index === currentProject ? 0 : -1;
    card.style.setProperty('--project-picture-size', .87 + focus * .13);
    // Keep side previews faint and allow a small full-opacity zone at the centre.
    const blend = clamp((focus - .18) / .72);
    card.style.setProperty('--project-opacity', .28 + .72 * blend * blend * (3 - 2 * blend));
    card.style.setProperty('--project-drift', clamp(Math.abs(difference) * .03, width * .022) * Math.sign(difference) + 'px');
    card.style.setProperty('--project-scale', 1.07 - focus * .025);
  }
  projectCount.textContent = formatCount(currentProject + 1);
  previousProject.setAttribute('aria-disabled', String(currentProject === 0));
  nextProject.setAttribute('aria-disabled', String(currentProject === cards.length - 1));
  // Wait until the last photo has cleared the space for the directory link.
  projectEnd.toggleAttribute('inert', position < lastStop - cardPositions.at(-1).width * .04);
  projectControls.style.setProperty('--project-progress', (1 + position / lastStop * (cards.length - 1)) / cards.length * 100 + '%');
}

function requestProjectRender() {
  if (galleryFrame === undefined) galleryFrame = requestAnimationFrame(renderProjects);
}

function measureGallery() {
  cardPositions = cards.map(card => ({
    card, left: card.offsetLeft, width: card.offsetWidth, link: card.querySelector('.gallery-case-link'),
  }));
  const leading = cardPositions[0].left;
  stops = cardPositions.map(({ left }) => left - leading);
  lastStop = stops.at(-1);
  pinTop = header.offsetHeight;
  travel = Math.max(1, lastStop * (reducedMotion.matches ? .45 : .72));
  renderedOffset = undefined;
  gallery.style.setProperty('--project-travel', (travel + 120) + 'px');
  requestProjectRender();
}

function goToProject(index, behavior = reducedMotion.matches ? 'instant' : 'smooth') {
  const target = stops[index];
  if (target === undefined || !lastStop) return;
  const start = scrollY + gallery.getBoundingClientRect().top - pinTop;
  window.scrollTo({ top: start + target / lastStop * travel, behavior });
}

function openProjectFromHash() {
  const index = cards.findIndex(card => '#' + card.id === location.hash);
  if (index >= 0) goToProject(index, 'instant');
}

onPhotoSwipe(projectWindow, direction => goToProject(currentProject + direction));
projectControls.hidden = false;
gallery.classList.add('is-pinned');
gallery.querySelector('[data-project-total]').textContent = formatCount(cards.length);
for (const button of [previousProject, nextProject]) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    goToProject(currentProject + Number(button.dataset.projectStep));
  });
}
projectWindow.addEventListener('keydown', event => {
  if (event.target !== projectWindow || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  goToProject(clamp(currentProject + (event.key === 'ArrowLeft' ? -1 : 1), cards.length - 1));
});
siteMenu.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#project-"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const index = cards.findIndex(card => '#' + card.id === link.hash);
  if (index === -1) return;
  event.preventDefault();
  if (link.hash !== location.hash) history.pushState(null, '', link.hash);
  goToProject(index);
});

if ('IntersectionObserver' in window) {
  const preloadProjects = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    for (const card of cards) {
      const image = card.querySelector('img[loading="lazy"]');
      if (image) image.loading = 'eager';
    }
    preloadProjects.disconnect();
  }, {rootMargin: '850px'});
  preloadProjects.observe(gallery);
}
window.addEventListener('scroll', requestProjectRender, {passive: true});
window.addEventListener('resize', measureGallery);
window.addEventListener('hashchange', openProjectFromHash);
reducedMotion.addEventListener('change', measureGallery);
measureGallery();
document.fonts.ready.then(measureGallery);

window.addEventListener('pageshow', event => {
  if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward' || !location.hash.startsWith('#project-')) return;
  document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(openProjectFromHash)));
});

const productTabs = document.querySelector('.product-tabs');
const productButtons = [...productTabs.querySelectorAll('[role="tab"]')];
const productPanel = document.querySelector('#product-panel');
const productTitle = document.querySelector('[data-product-title]');
const productDescription = document.querySelector('[data-product-description]');
const productMore = document.querySelector('[data-product-more]');
const productCredit = document.querySelector('[data-product-credit]');
const productPhoto = productPanel.querySelector('.product-image');
const swapProduct = imageSwitcher(productPhoto);
const products = [
  ['furniture', '/lignum-preview/assets/case-capital-vitrine-v2.webp', 'Шкаф из орехового шпона со стеклянными фасадами', 'Кухни, гардеробные и встроенные системы хранения по индивидуальным чертежам.', 'ЖК «Капитал Тауэрс»', '50% 68%'],
  ['glazing', '/lignum-preview/assets/product-glazing.webp', 'Панорамное остекление с деревянными рамами', 'Окна, порталы, зимние сады и входные группы из дерева, дерево-алюминия и алюминия.', 'Визуализация', '50% 46%'],
  ['doors', '/lignum-preview/assets/product-door-catalog.webp', 'Скрытая дверь в плоскости дубовой панели', 'Межкомнатные двери со скрытым или традиционным коробом и стеновые панели по размерам проекта.', 'ЖК «Река»', '50% 52%'],
  ['upholstery', '/lignum-preview/assets/product-upholstery-catalog.webp', 'Диван с тёмной обивкой в светлой гостиной', 'Диваны, кресла, кровати и пуфы. Форму, габариты и обивку подбираем под интерьер.', 'Каталог мягкой мебели', '62% 66%'],
  ['parquet', '/lignum-preview/assets/product-parquet-catalog.webp', 'Паркетная доска с укладкой ёлкой', 'Подбираем породу дерева, оттенок и рисунок укладки с учётом материалов интерьера.', 'Каталог паркетной доски', '50% 57%'],
  ['partitions', '/lignum-preview/assets/case-vish-wardrobe.webp', 'Стеклянная перегородка в тёмном профиле', 'Стационарные и раздвижные перегородки, стеклянные ограждения. Профиль и стекло подбираем под задачу.', 'ЖК «Вишнёвый сад»', '50% 55%'],
];
let selectedProduct = 0;
let requestedProduct = 0;
let productHoverTimer;
let productRequest = 0;

function selectProduct(index) {
  clearTimeout(productHoverTimer);
  if (index === requestedProduct) return;
  const request = ++productRequest;
  requestedProduct = index;
  const [slug, image, alt, description, credit, crop] = products[index];
  swapProduct(image, alt, [crop], () => {
    selectedProduct = index;
    for (const [offset, button] of productButtons.entries()) {
      button.setAttribute('aria-selected', String(offset === selectedProduct));
      button.tabIndex = offset === selectedProduct ? 0 : -1;
    }
    productPanel.setAttribute('aria-labelledby', productButtons[index].id);
    productTitle.textContent = productButtons[index].textContent;
    productDescription.textContent = description;
    productCredit.textContent = credit;
    if (!reducedMotion.matches) {
      productTitle.parentElement.animate([{opacity: .2, transform:'translateY(12px)'}, {opacity:1, transform:'none'}], {duration:540, easing:'cubic-bezier(.22,.72,.22,1)'});
    }
    const url = 'products/' + slug + '/';
    productMore.setAttribute('href', url);
    productPhoto.setAttribute('href', url);
  }).finally(() => {
    if (request === productRequest) requestedProduct = selectedProduct;
  });
}

onPhotoSwipe(productPanel, direction => selectProduct((requestedProduct + direction + products.length) % products.length));
productTabs.hidden = false;
for (const [index, button] of productButtons.entries()) {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(productHoverTimer);
    productHoverTimer = setTimeout(() => selectProduct(index), 100);
  });
  button.addEventListener('pointerleave', () => clearTimeout(productHoverTimer));
  button.addEventListener('click', () => selectProduct(index));
  button.addEventListener('keydown', event => {
    const targets = {
      ArrowUp: index - 1, ArrowLeft: index - 1, ArrowDown: index + 1, ArrowRight: index + 1,
      Home: 0, End: productButtons.length - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = (targets[event.key] + productButtons.length) % productButtons.length;
    productButtons[next].focus();
    selectProduct(next);
  });
}

function setupProcess(section) {
  const stage = section.querySelector('.process-stage');
  const panels = [...stage.querySelectorAll('.step-panel')];
  const count = stage.querySelector('.process-count span');
  const compact = matchMedia('(max-height: 480px), (max-width: 319px)');
  let frame;
  let previous = -1;
  let current = -1;

  section.style.setProperty('--steps', panels.length);
  function paint() {
    frame = undefined;
    if (!section.classList.contains('is-pinned')) return;
    const distance = section.offsetHeight - stage.offsetHeight;
    const progress = clamp((pinTop - section.getBoundingClientRect().top) / Math.max(distance, 1));
    if (previous === progress) return;
    previous = progress;
    section.style.setProperty('--progress', progress);

    const index = Math.min(Math.floor(progress * panels.length), panels.length - 1);
    if (index === current) return;
    section.style.setProperty('--direction', index > current ? 1 : -1);
    section.dataset.step = index + 1;
    count.textContent = twoDigits(index + 1);
    panels[current]?.classList.remove('is-current');
    panels[index].classList.add('is-current');
    current = index;
  }

  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(paint);
  }
  function sync() {
    section.classList.toggle('is-pinned', !reducedMotion.matches && !compact.matches);
    schedule();
  }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('pageshow', event => {
    schedule();
    // The pinned sections above change the anchor position after initial layout.
    if (!event.persisted && location.hash === '#process') {
      document.fonts.ready.then(() => requestAnimationFrame(() => {
        if (location.hash === '#process') section.scrollIntoView({ behavior: 'instant' });
      }));
    }
  });
  compact.addEventListener('change', sync);
  reducedMotion.addEventListener('change', sync);
  document.fonts.ready.then(schedule);
  sync();
}
setupProcess(document.querySelector('.process'));

const tour = document.querySelector('.showroom-tour');
const tourViewport = tour.querySelector('.tour-viewport');
const tourLayers = [...tour.querySelector('.tour-frames').children];
const tourFrames = [...tour.querySelectorAll('.tour-frame')];
const materialSteps = tour.querySelector('.material-steps');
const materialScenes = [...materialSteps.children].map(step => Number(step.dataset.tourStep));
const tourSteps = [...tour.querySelectorAll('[data-tour-step]')];
const tourTitle = tour.querySelector('#tour-title');
const tourDescription = tour.querySelector('#tour-description');
const tourScenes = [
  ['Экспозиция', 'Кухня с каменным островом и деревянными фасадами.'],
  ['Материалы', 'Образцы фасадов и отделки.'],
  ['Материалы', 'Рисунок дерева и детали фурнитуры.'],
  ['Материалы', 'Фактура и оттенки обивочных тканей.'],
  ['Общий вид', 'Кухня и зона встреч в выставочном пространстве.'],
  ['Вход', 'Шоурум LIGNUM · Офис 305']
];
const lastScene = tourLayers.length - 1;
tour.style.setProperty('--scenes', lastScene);
let tourFrame;
let selectedScene = -1;
let staticScene = 0;
let tourPosition;
let tourClickAnimations = [];

function labelTour(index) {
  if (selectedScene === index) return;
  selectedScene = index;
  tourViewport.classList.toggle('at-entry', index === tourLayers.length - 1);
  const isMaterial = materialScenes.includes(index);
  materialSteps.hidden = !isMaterial;
  const caption = tourTitle.textContent === tourScenes[index][0] ? tourDescription : tourTitle.closest('.tour-title');
  caption.getAnimations().forEach(animation => animation.cancel());
  tourTitle.textContent = tourScenes[index][0];
  tourDescription.textContent = tourScenes[index][1];
  if (!reducedMotion.matches) {
    caption.animate([{ opacity: .56, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
      { duration: 260, easing: 'cubic-bezier(.22,.72,.22,1)' });
  }
  tourLayers.forEach((layer, i) => layer.setAttribute('aria-hidden', String(i !== index)));
  const zone = isMaterial ? materialScenes[0] : index;
  for (const step of tourSteps) {
    const activeStep = materialSteps.contains(step) ? index : zone;
    if (Number(step.dataset.tourStep) === activeStep) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  }
}

// Each scroll position describes a complete frame, including after a fast reversal.
function updateTour() {
  tourFrame = undefined;
  const rect = tour.getBoundingClientRect();
  const distance = Math.max(1, rect.height - tourViewport.offsetHeight);
  const position = reducedMotion.matches ? staticScene
    : clamp((pinTop - rect.top) / distance) * lastScene;
  if (position === tourPosition) return;
  for (const animation of tourClickAnimations) animation.cancel();
  tourClickAnimations = [];

  const back = Math.floor(position);
  const front = Math.min(lastScene, back + 1);
  // Leave a short pause at each full photograph.
  const betweenMaterials = materialScenes.includes(back) && materialScenes.includes(front);
  const hold = betweenMaterials ? .27 : .1;
  const t = clamp((position - back - hold) / (1 - 2 * hold));
  const reveal = t * t * (3 - 2 * t);
  const current = reveal < .58 ? back : front;
  const ready = index => tourFrames[index].complete && tourFrames[index].naturalWidth > 0;
  if (!ready(current)) return;
  const complete = ready(back) && ready(front);
  tourPosition = complete ? position : undefined;
  for (const [i, layer] of tourLayers.entries()) {
    layer.style.opacity = '';
    if (!complete || reveal === 0 || reveal === 1) {
      layer.style.clipPath = i === current ? 'none' : 'inset(50%)';
      layer.style.transform = 'none';
    } else if (i === back) {
      layer.style.clipPath = 'none';
      layer.style.transform = 'scale(' + (1 + reveal * .045) + ')';
    } else if (i === front) {
      layer.style.clipPath = betweenMaterials ? 'none' : 'inset(' + ((1 - reveal) * 50) + '%)';
      if (betweenMaterials) layer.style.opacity = reveal;
      layer.style.transform = 'scale(' + (1 + (1 - reveal) * .065) + ')';
    } else {
      layer.style.clipPath = 'inset(50%)';
      layer.style.transform = 'none';
    }
  }
  labelTour(current);
}

function requestTourRender() {
  if (tourFrame === undefined) tourFrame = requestAnimationFrame(updateTour);
}

function syncTourMotion() {
  tour.classList.toggle('is-ready', !reducedMotion.matches);
  requestTourRender();
}

for (const step of tourSteps) {
  const index = Number(step.dataset.tourStep);
  step.addEventListener('click', () => {
    if (reducedMotion.matches) {
      staticScene = index;
      requestTourRender();
      return;
    }
    const distance = tour.offsetHeight - tourViewport.offsetHeight;
    const start = scrollY + tour.getBoundingClientRect().top - pinTop;
    const previous = selectedScene;
    window.scrollTo({ top: start + distance * index / lastScene, behavior: 'instant' });
    requestTourRender();
    // Only explicit navigation gets a timed transition. Scrolling cancels it.
    if (previous < 0 || previous === index || !tourFrames[index].naturalWidth) return;
    if (tourFrame !== undefined) cancelAnimationFrame(tourFrame);
    updateTour();
    const timing = { duration: 520, easing: 'cubic-bezier(.22,.72,.22,1)' };
    const fade = materialScenes.includes(previous) && materialScenes.includes(index);
    const transition = fade
      ? { clipPath: ['inset(0)', 'inset(0)'], opacity: [0, 1] }
      : { clipPath: ['inset(50%)', 'inset(0)'] };
    if (previous > index) timing.direction = 'reverse';
    tourClickAnimations = [
      tourLayers[Math.min(previous, index)].animate({ clipPath: ['inset(0)', 'inset(0)'] }, timing),
      tourLayers[Math.max(previous, index)].animate(transition, timing),
    ];
  });
}
for (const frame of tourFrames) {
  frame.addEventListener('load', requestTourRender);
  if (!frame.srcset) continue;
  const useDefaultPhoto = () => frame.removeAttribute('srcset');
  if (frame.complete && !frame.naturalWidth) useDefaultPhoto();
  else frame.addEventListener('error', useDefaultPhoto, { once: true });
}
tour.querySelector('.tour-navigation').hidden = false;
if ('IntersectionObserver' in window) {
  const preloadTour = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    for (const frame of tourFrames) frame.loading = 'eager';
    preloadTour.disconnect();
  }, {rootMargin: '1000px'});
  preloadTour.observe(tour);
}
window.addEventListener('scroll', requestTourRender, {passive: true});
window.addEventListener('resize', requestTourRender);
window.addEventListener('pageshow', requestTourRender);
reducedMotion.addEventListener('change', syncTourMotion);
syncTourMotion();

const tourFilm = document.querySelector('#showroom-film');
const tourPlay = tour.querySelector('.tour-play');
if (typeof tourFilm.showModal === 'function') {
  const player = tourFilm.querySelector('video');
  tourPlay.hidden = false;
  tourPlay.addEventListener('click', () => {
    const portrait = matchMedia('(orientation: portrait)').matches;
    const source = portrait ? player.dataset.portrait : player.dataset.src;
    tourFilm.classList.toggle('is-portrait', portrait);
    if (player.getAttribute('src') !== source) player.src = source;
    tourFilm.showModal();
    player.currentTime = 0;
    player.play().catch(() => { /* Native controls remain available. */ });
  });
  tourFilm.addEventListener('click', event => {
    if (event.target === tourFilm || event.target.closest('.tour-close')) tourFilm.close();
  });
  tourFilm.addEventListener('close', () => player.pause());
}

const designStory = document.querySelector('.design-story');
const designStage = designStory.querySelector('.design-stage');
const designPhoto = designStory.querySelector('.design-photo');
const designScan = designStory.querySelector('.design-scan');
const shortLandscape = matchMedia('(max-height: 480px) and (orientation: landscape)');
let designFrame;

const comparison = designStory.querySelector('.design-compare');
let lastScrollY;
function paintComparison(percentage) {
  designPhoto.style.clipPath = `inset(0 ${100 - percentage}% 0 0)`;
  designScan.style.setProperty('--scan-x', `${percentage}%`);
  designScan.style.setProperty('--handle-x', `clamp(20px, ${percentage}%, 100% - 20px)`);
  comparison.value = Math.round(percentage);
  comparison.setAttribute('aria-valuetext', Math.round(percentage) + '% фотографии');
}
comparison.addEventListener('input', () => paintComparison(Number(comparison.value)));

function updateDesignStory() {
  designFrame = undefined;
  const animate = !reducedMotion.matches && !shortLandscape.matches;
  designStory.classList.toggle('is-ready', animate);
  comparison.hidden = false;
  const distance = Math.max(1, designStory.offsetHeight - designStage.offsetHeight);
  const top = designStory.getBoundingClientRect().top;
  if (lastScrollY !== undefined && (top > innerHeight || top < -designStory.offsetHeight)) return;
  if (animate && lastScrollY !== scrollY) {
    const progress = clamp((pinTop - top) / distance);
    paintComparison(clamp((progress - .1) / .8) * 100);
  } else if (!animate && lastScrollY === undefined) paintComparison(50);
  lastScrollY = scrollY;
}

function requestDesignUpdate() {
  if (designFrame === undefined) designFrame = requestAnimationFrame(updateDesignStory);
}

window.addEventListener('scroll', requestDesignUpdate, {passive: true});
function resetComparison() {
  lastScrollY = undefined;
  requestDesignUpdate();
}
window.addEventListener('resize', resetComparison);
reducedMotion.addEventListener('change', resetComparison);
requestDesignUpdate();
