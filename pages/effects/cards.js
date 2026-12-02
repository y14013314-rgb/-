import {animate} from 'motion/mini';

const preference = matchMedia('(prefers-reduced-motion: reduce)');
const playing = new Map();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting);
    visible.forEach(({target}, index) => {
      observer.unobserve(target);
      if (preference.matches || target.contains(document.activeElement)) return;
      const animation = animate(target, {
        opacity: [0.12, 1],
        transform: ['translateY(14px)', 'translateY(0)']
      }, {duration: 0.48, delay: Math.min(index, 3) * 0.075, ease: [0.2, 0.7, 0.3, 1]});
      playing.set(target, animation);
      animation.then(() => {
        target.style.removeProperty('opacity');
        target.style.removeProperty('transform');
        playing.delete(target);
      });
    });
  }, {threshold: 0.08});

  for (const card of document.querySelectorAll('.home-featured .home-trip, main .pt-card')) {
    observer.observe(card);
    card.addEventListener('focusin', () => playing.get(card)?.complete());
  }
  preference.addEventListener('change', () => {
    if (preference.matches) for (const animation of playing.values()) animation.complete();
  });
}
