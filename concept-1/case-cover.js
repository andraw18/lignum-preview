const alternateCover = document.querySelector('[data-cover-variant]');
if (alternateCover.dataset.coverVariant === new URLSearchParams(location.search).get('photo')) {
  document.querySelector('.case-hero-image').replaceWith(alternateCover.content);
  const card = alternateCover.dataset.coverVariant === 'doors' ? 'project-reka-doors' : 'project-arbat-library';
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('.case-return').hash = card;
  });
}
