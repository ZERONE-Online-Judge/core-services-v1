// Delegate to the existing return link so its destination and handlers stay canonical.
const brand = document.querySelector('[data-sso-return-brand]');
const destination = document.querySelector('.site-return-link');

if (brand && destination) {
  function synchronize() {
    brand.href = destination.href;
    for (const attribute of ['target', 'rel']) {
      if (destination.hasAttribute(attribute)) brand.setAttribute(attribute, destination.getAttribute(attribute));
      else brand.removeAttribute(attribute);
    }
  }
  synchronize();
  new MutationObserver(synchronize).observe(destination, { attributes: true, attributeFilter: ['href', 'target', 'rel'] });
  brand.addEventListener('click', (event) => {
    synchronize();
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    destination.click();
  });
}
