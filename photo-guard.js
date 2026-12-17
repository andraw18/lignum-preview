// Delegate so new gallery frames and close-ups are covered as well.
(() => {
  function guardPhoto(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('img, picture')) {
      event.preventDefault();
      return;
    }
    // A linked image can start a native drag on the enclosing link.
    if (event.type === 'dragstart' && target.matches('a') && target.querySelector('img')) {
      event.preventDefault();
    }
  }

  document.addEventListener('contextmenu', guardPhoto, true);
  document.addEventListener('dragstart', guardPhoto, true);
})();
