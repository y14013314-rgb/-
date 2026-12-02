import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';

export function animateRoutes(maps) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    for (const {card, trace} of maps) {
      gsap.fromTo(trace, {strokeDashoffset: 1}, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {trigger: card, start: 'top 87%', end: 'center 48%', scrub: true}
      });
    }
    const disclosures = new Set(maps.map(({card}) => card.closest('details')).filter(Boolean));
    const refresh = () => ScrollTrigger.refresh();
    for (const disclosure of disclosures) disclosure.addEventListener('toggle', refresh);
    return () => {
      for (const disclosure of disclosures) disclosure.removeEventListener('toggle', refresh);
    };
  });
}
