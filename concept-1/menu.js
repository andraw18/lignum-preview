const menuDialog = document.querySelector('#site-menu');
const menuTrigger = document.querySelector('.site-menu-trigger');

if (typeof menuDialog?.showModal === 'function' && menuTrigger) {
  const closeMenu = menuDialog.querySelector('.site-menu-close');
  const pagePath = location.pathname.endsWith('/') ? location.pathname : location.pathname + '/';
  const currentLink = [...menuDialog.querySelectorAll('nav a')].find(link => link.pathname === pagePath && !link.hash);
  currentLink?.setAttribute('aria-current', 'page');

  menuTrigger.hidden = false;
  document.documentElement.classList.add('site-menu-ready');
  menuTrigger.addEventListener('click', () => {
    menuDialog.showModal();
    menuDialog.scrollTop = 0;
    menuTrigger.setAttribute('aria-expanded', 'true');
  });
  closeMenu.addEventListener('click', () => menuDialog.close());
  menuDialog.addEventListener('close', () => menuTrigger.setAttribute('aria-expanded', 'false'));
  menuDialog.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      menuDialog.close();
      if (link.pathname === location.pathname && link.hash === location.hash) openProductFromHash();
    }
  });
}

function openProductFromHash() {
  const product = document.getElementById(location.hash.slice(1));
  if (!product?.matches('details.product')) return;
  const openProduct = document.querySelector('.product[open]');
  if (openProduct && openProduct !== product) openProduct.open = false;
  product.open = true;
  // Keep the entire selector and its photograph together on desktop.
  requestAnimationFrame(() => {
    if (location.hash !== '#' + product.id) return;
    const target = matchMedia('(max-width:620px)').matches ? product : product.closest('[data-product-gallery]');
    target?.scrollIntoView({block:'start',behavior:'instant'});
  });
}

const productLink = document.querySelector('.header-nav > a[href="#products"], .header-nav > a[href="/lignum-preview/concept-1/products/"]');
const productLinks = menuDialog?.querySelector('[data-product-links], .site-menu-detail-links:has([data-product-tab], a[href="/lignum-preview/concept-1/products/furniture/"])');

let closeActiveDropdown;
function setupDropdown(sectionLink, links, id, label) {
  const dropdown = document.createElement('div');
  dropdown.className = 'product-nav';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'product-nav-toggle';
  toggle.setAttribute('aria-label', label);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', id);

  const panel = document.createElement('div');
  panel.id = id;
  panel.className = 'product-nav-panel';
  panel.hidden = true;
  links.className = 'product-nav-list';
  panel.append(links);
  sectionLink.before(dropdown);
  dropdown.append(sectionLink, toggle, panel);

  function setDropdownOpen(open) {
    if (open === !panel.hidden) return;
    if (open) closeActiveDropdown?.();
    closeActiveDropdown = open ? () => setDropdownOpen(false) : undefined;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  sectionLink.addEventListener('click', () => setDropdownOpen(false));
  const items = [...links.querySelectorAll('a[href]')];
  toggle.addEventListener('click', event => {
    setDropdownOpen(panel.hidden);
    if (!panel.hidden && event.detail === 0) items[0]?.focus();
  });
  dropdown.addEventListener('keydown', event => {
    if (!items.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    setDropdownOpen(true);
    const index = items.indexOf(document.activeElement);
    const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? items.length : index) - 1;
    items[(next + items.length) % items.length].focus();
  });
  dropdown.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') setDropdownOpen(true);
  });
  dropdown.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !panel.contains(document.activeElement)) setDropdownOpen(false);
  });
  dropdown.addEventListener('focusout', event => {
    if (!dropdown.contains(event.relatedTarget)) setDropdownOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!dropdown.contains(event.target)) setDropdownOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    if (panel.contains(document.activeElement)) toggle.focus();
    setDropdownOpen(false);
  });
  panel.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    setDropdownOpen(false);
    if (link.pathname === location.pathname && link.hash === location.hash) openProductFromHash();
  });
}

if (productLink && productLinks) {
  setupDropdown(productLink, productLinks.cloneNode(true), 'product-nav-panel', 'Направления изделий');
}

const projectsLink = document.querySelector('.header-nav > a[href="#projects"]');
const projectList = menuDialog?.querySelector('[data-project-links]')?.cloneNode(true);
if (projectsLink && projectList) {
  // The burger links to slides. The header opens the corresponding project pages.
  for (const entry of [...projectList.children]) {
    const link = entry.querySelector('a');
    const card = document.getElementById(link.hash.slice(1));
    const destination = card?.querySelector('.gallery-case-link');
    if (entry.hidden || card?.hidden || !destination) entry.remove();
    else link.href = destination.href;
  }
  setupDropdown(projectsLink, projectList, 'project-nav-panel', 'Список проектов');
}

openProductFromHash();
window.addEventListener('hashchange', openProductFromHash);
window.addEventListener('pageshow', event => { if (!event.persisted) openProductFromHash(); });

// Horizontal gestures never intercept vertical page scrolling.
function onPhotoSwipe(element, step) {
  let start;
  element.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  element.addEventListener('touchend', event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = start.clientX - touch.clientX;
    const dy = start.clientY - touch.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.6)) step(Math.sign(dx));
  }, {passive:true});
}

function setupPageMotion() {
  const bar = document.querySelector('.header');
  if (!bar) return;
  const hero = document.querySelector('.hero, .case-hero');
  const copy = hero?.querySelector('.hero-copy,.case-hero-copy');
  const about = document.querySelector('.concept-home #about');
  const aboutCopy = about?.querySelector('.about-grid');
  const sections = [...bar.querySelectorAll('a[href^="#"]')].map(link => [link, document.getElementById(link.hash.slice(1))]);
  let raf;
  function paint() {
    raf = null;
    const height = bar.offsetHeight;
    const bottom = hero?.getBoundingClientRect().bottom ?? 0;
    bar.classList.toggle('over-photo', bottom > height / 2);
    const pastIntro = (about?.getBoundingClientRect().bottom ?? bottom) <= height;
    bar.classList.toggle('has-surface', pastIntro);
    bar.classList.toggle('over-copy', !pastIntro && !!aboutCopy && aboutCopy.getBoundingClientRect().top <= height + 12);
    if (copy) copy.style.opacity = Math.max(0, Math.min(1, (bottom - height - copy.offsetHeight) / 140));
    for (const [link, target] of sections) {
      if (!target) continue;
      const rect = target.getBoundingClientRect();
      const last = target.id === 'contact' && rect.bottom <= innerHeight + 1;
      const active = last || (rect.top <= height + 32 && rect.bottom > height + 32 && scrollY + innerHeight < document.documentElement.scrollHeight - 1);
      if (active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(paint);
  }
  for (const event of ['scroll','resize','pageshow']) addEventListener(event, schedule, {passive:true});
  addEventListener('pagehide', () => document.documentElement.classList.remove('smooth-links'));
  addEventListener('pageshow', () => requestAnimationFrame(() => {
    document.documentElement.classList.add('smooth-links');
  }));
  paint();

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || !('IntersectionObserver' in window)) return;
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      reveal.unobserve(el);
      if (el.matches('.directory-image img')) {
        const zoomIn = () => el.classList.add('is-revealed');
        if (el.complete) zoomIn();
        else el.addEventListener('load', zoomIn, {once:true});
        continue;
      }
      if (preference.matches || entry.boundingClientRect.top < 0 || !el.animate) continue;
      const image = el.matches('img');
      const frames = image
        ? [{clipPath:'inset(0 0 25%)', scale:'1.035'}, {clipPath:'inset(0)', scale:'1'}]
        : [{opacity:0, translate:'0 24px'}, {opacity:1, translate:'0 0'}];
      el.animate(frames, {duration:image ? 1150 : 780, easing:'cubic-bezier(.2,.72,.15,1)'});
    }
  }, {rootMargin:'0px 0px -3%'});
  for (const el of document.querySelectorAll('.collection-intro > *, .collection-frame img, .collection-spec img, .collection-spec dl div, .collection-contact > *, .case-story > *, .case-section-heading, .case-photo img, .case-directory img, .showroom-photo-grid img, .case-next-copy, .principles li, .gallery-heading, .catalog .section-title, .showroom-heading, .collaboration .section-title, .footer-intro, .footer-contacts, .inner-intro > *, .product-detail h1')) {
    reveal.observe(el);
  }
}
setupPageMotion();

// The product panel keeps the same link as its selected category changes.
const productPreviewLink = document.querySelector('#product-panel .product-image');
function openingData(link) {
  if (link !== productPreviewLink) return link.dataset;
  const tabId = link.closest('[role="tabpanel"]').getAttribute('aria-labelledby');
  return document.getElementById(tabId)?.dataset ?? link.dataset;
}
if (productPreviewLink) {
  const warmCover = () => {
    const {openingCover} = openingData(productPreviewLink);
    if (openingCover && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const cover = new Image();
      cover.src = openingCover;
    }
  };
  productPreviewLink.addEventListener('pointerenter', warmCover);
  productPreviewLink.addEventListener('focus', warmCover);
}

let projectCover;
document.addEventListener('click', event => {
  const link = event.target.closest('#product-panel .product-image, .gallery-case-link, .case-directory a, .case-next > a, .collection-next a');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const image = link.querySelector('img:not([aria-hidden="true"])');
  if (!image?.complete || !image.naturalWidth || !Element.prototype.animate) return;
  const href = link.href;
  const {openingCover, openingPosition} = openingData(link);
  const card = image.parentElement.getBoundingClientRect();
  const windowBounds = link.closest('.project-window')?.getBoundingClientRect() ?? {left:0, right:innerWidth};
  const visibleTop = Math.max(0, document.querySelector('.header').offsetHeight - card.top);
  const visibleLeft = Math.max(0, windowBounds.left - card.left);
  const visibleRight = Math.max(0, card.right - windowBounds.right);
  const visibleBottom = Math.max(0, card.bottom - innerHeight);
  if (card.width <= visibleLeft + visibleRight || card.height <= visibleTop + visibleBottom) return;

  event.preventDefault();
  if (projectCover) return;
  projectCover = document.createElement('div');
  projectCover.className = 'project-opening';
  projectCover.setAttribute('aria-hidden', 'true');
  const coverImage = new Image();
  coverImage.alt = '';
  coverImage.src = image.currentSrc || image.src;
  coverImage.style.objectPosition = getComputedStyle(image).objectPosition;
  projectCover.append(coverImage);
  document.body.append(projectCover);

  const openingMotion = { duration: 720, easing: 'cubic-bezier(.69, .02, .22, 1)', fill: 'both' };
  if (link.closest('.case-directory')) {
    // Continue from the current automatic zoom and hover instead of resetting the crop.
    const scale = image.getBoundingClientRect().width / card.width;
    coverImage.animate([
      {transform: `scale(${scale})`, opacity: getComputedStyle(image).opacity},
      {transform: 'scale(1)', opacity: 1},
    ], openingMotion);
  }
  const zoom = projectCover.animate([
    {
      left: card.left + 'px', top: card.top + 'px', width: card.width + 'px', height: card.height + 'px',
      clipPath: `inset(${visibleTop}px ${visibleRight}px ${visibleBottom}px ${visibleLeft}px)`,
    },
    { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', clipPath: 'inset(0px)' },
  ], openingMotion);
  if (openingCover) {
    const destination = new Image();
    destination.alt = '';
    destination.src = openingCover;
    Object.assign(destination.style, { position: 'absolute', inset: '0', opacity: '0', objectPosition: openingPosition });
    projectCover.append(destination);
    destination.decode().then(() => {
      if (zoom.playState !== 'running') return;
      const delay = Math.max(0, 360 - zoom.currentTime);
      destination.animate([{opacity: 0}, {opacity: 1}], {duration: 280, delay, fill: 'forwards'});
    }).catch(() => {});
  }
  const openCase = () => location.assign(href);
  zoom.finished.then(openCase, openCase);
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  projectCover?.remove();
  projectCover = undefined;
});

// Preview the destination in the desktop menu without stealing focus.
const menuPreview = menuDialog?.querySelector('.menu-preview');
if (menuPreview) {
  const frame = menuPreview.querySelector('div');
  const label = menuPreview.querySelector('figcaption');
  let hoveredLink;
  async function previewLink(event) {
    const link = event.target.closest('a[data-preview]');
    if (!link || link === hoveredLink || !menuPreview.offsetWidth) return;
    hoveredLink = link;
    const image = new Image();
    image.alt = '';
    image.src = link.dataset.preview;
    try { await image.decode(); } catch { return; }
    if (link !== hoveredLink) return;
    const previous = frame.lastElementChild;
    frame.replaceChildren(previous, image);
    label.textContent = link.textContent.trim();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const reveal = image.animate([
        {clipPath:'inset(100% 0 0)', transform:'scale(1.09)'},
        {clipPath:'inset(0)', transform:'scale(1)'}
      ], {duration:580,easing:'cubic-bezier(.22,.72,.22,1)'});
      await reveal.finished.catch(() => {});
    }
    previous.remove();
  }
  menuDialog.addEventListener('pointerover', previewLink);
  menuDialog.addEventListener('focusin', previewLink);
}
