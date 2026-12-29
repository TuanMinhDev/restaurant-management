const DURATION_MS = 620;
const LANDING_SIZE = 28;

const isVisible = (element: Element) => element.getClientRects().length > 0;

export function flyToCart(source: Element | null) {
  if (!source || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = [...document.querySelectorAll('[data-cart-target]')].find(isVisible);
  const image = source.querySelector('img') ?? source;
  if (!target || !isVisible(image)) return;
  const from = image.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = Math.min(from.width, from.height, 160);
  const startX = from.left + (from.width - size) / 2;
  const startY = from.top + (from.height - size) / 2;
  const deltaX = to.left + to.width / 2 - (startX + size / 2);
  const deltaY = to.top + to.height / 2 - (startY + size / 2);
  const ghost = image.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('class');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: 'cover',
    borderRadius: '50%',
    zIndex: '1000',
    pointerEvents: 'none',
    boxShadow: '0 10px 24px rgb(20 50 30 / 28%)',
  });
  document.body.append(ghost);
  const flight = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      {
        transform: `translate(${deltaX * 0.5}px, ${Math.min(deltaY * 0.3, 0) - 70}px) scale(0.7)`,
        opacity: 1,
        offset: 0.45,
      },
      { transform: `translate(${deltaX}px, ${deltaY}px) scale(${LANDING_SIZE / size})`, opacity: 0.4 },
    ],
    { duration: DURATION_MS, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
  );
  flight.onfinish = () => {
    ghost.remove();
    target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], {
      duration: 280,
    });
  };
}
