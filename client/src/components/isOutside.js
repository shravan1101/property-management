// True when a click on a <dialog> landed on the dimmed backdrop, not its padding.
export function isOutside(event) {
  const box = event.currentTarget.getBoundingClientRect();
  return event.target === event.currentTarget &&
    (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
}
