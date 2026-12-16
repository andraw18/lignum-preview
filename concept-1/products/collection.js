const viewer = document.querySelector('.collection-viewer');
const choices = viewer.querySelector('[role=tablist]');
const tabs = [...choices.children];
const panels = [...viewer.querySelectorAll('.collection-example')];
let active = 0;
let intended = 0;
let hoverTimer;
let sequence = 0;
let fade;

function show(index) {
  active = index;
  tabs.forEach((tab, i) => {
    const current = i === active;
    tab.tabIndex = current ? 0 : -1;
    tab.setAttribute('aria-selected', String(current));
    panels[i].classList.toggle('is-active', current);
    panels[i].setAttribute('aria-hidden', String(!current));
  });
}

// Scroll only the list when a swipe or keyboard selection moves past its edge.
function revealTab(tab) {
  const box = choices.getBoundingClientRect();
  const item = tab.getBoundingClientRect();
  const offset = Math.min(0, item.top - box.top) || Math.max(0, item.bottom - box.bottom);
  if (offset) choices.scrollTop += offset;
}

async function select(index, reveal = true) {
  clearTimeout(hoverTimer);
  const request = ++sequence;
  intended = index;
  if (reveal) revealTab(tabs[index]);
  if (index === active) return;
  const image = panels[index].querySelector('img');
  image.loading = 'eager';
  // Keep the last complete photograph visible while the next file decodes.
  try { await image.decode(); } catch { /* The alt text remains available. */ }
  if (request !== sequence) return;
  fade?.cancel();
  const previous = panels[active].querySelector('.collection-frame');
  show(index);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    fade = previous.animate({visibility:['visible','visible'], zIndex:[1,1], opacity:[1,0]}, {duration:430, easing:'ease-out'});
  }
}

tabs.forEach((tab, i) => {
  const panel = panels[i];
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby',tab.id);
  panel.querySelector('.collection-note').tabIndex = 0;
  tab.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') hoverTimer = setTimeout(() => select(i, false), 120);
  });
  tab.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
  tab.addEventListener('click', () => select(i));
  tab.addEventListener('keydown', event => {
    const target = {ArrowUp:i-1, ArrowLeft:i-1, ArrowDown:i+1, ArrowRight:i+1, Home:0, End:tabs.length-1}[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = (target+tabs.length) % tabs.length;
    tabs[next].focus({preventScroll:true});
    select(next);
  });
  onPhotoSwipe(panel.querySelector('figure'), direction => select((intended+direction+tabs.length) % tabs.length));
});
show(0);
viewer.classList.add('is-ready');
choices.hidden = false;
