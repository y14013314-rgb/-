import './itinerary.css';
import {cruiseDays, dayLabel} from './day-labels.js';

function dayBar(role, label) {
  const bar = document.createElement('div');
  bar.className = 'itinerary-days';
  bar.setAttribute('role', role);
  bar.setAttribute('aria-label', label);
  return bar;
}

for (const [group, list] of document.querySelectorAll('.rail-itinerary > ol').entries()) {
  const stops = [...list.children];
  const days = stops.map(stop => {
    const title = stop.querySelector('h3')?.textContent.trim() || '';
    return /^days?\s+\d/i.test(title) ? dayLabel(title) : null;
  });
  if (days.length < 2 || days.some((day, index) => !day || (index && day.start <= days[index - 1].end))) continue;

  const bar = dayBar('navigation', 'Itinerary days');
  const links = days.map(({label, start}, index) => {
    const stop = stops[index];
    if (!stop.id) stop.id = `rail-${group + 1}-day-${start}`;
    stop.tabIndex = -1;
    const link = document.createElement('a');
    link.href = '#' + stop.id;
    link.textContent = label;
    bar.append(link);
    return link;
  });
  list.before(bar);
  let active = -1;
  let frame = 0;
  function update() {
    frame = 0;
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const threshold = padding + parseFloat(getComputedStyle(stops[0]).scrollMarginTop) + 2;
    let index = 0;
    while (index + 1 < stops.length && stops[index + 1].getBoundingClientRect().top <= threshold) index++;
    if (index === active) return;
    links[active]?.removeAttribute('aria-current');
    active = index;
    const link = links[index];
    link.setAttribute('aria-current', 'step');
    const left = link.offsetLeft - bar.scrollLeft;
    if (left < 0 || left + link.offsetWidth > bar.clientWidth) {
      bar.scrollLeft += left - (bar.clientWidth - link.offsetWidth) / 2;
    }
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  update();
}

for (const [group, card] of document.querySelectorAll('details.explorer-details article').entries()) {
  const paragraph = card.querySelector('p');
  if (!paragraph || paragraph.querySelector(':not(br)')) continue;
  const text = [...paragraph.childNodes].map(node => node.nodeName === 'BR' ? '\n' : node.textContent).join('');
  const schedule = cruiseDays(text);
  if (!schedule) continue;

  const reader = document.createElement('div');
  reader.className = 'itinerary-reader';
  if (schedule.intro) {
    const intro = document.createElement('p');
    intro.textContent = schedule.intro;
    reader.append(intro);
  }
  const bar = dayBar('group', `Itinerary days for ${card.querySelector('h3').textContent}`);
  const panel = document.createElement('p');
  panel.id = `voyage-${group + 1}-day`;
  panel.setAttribute('aria-live', 'polite');
  panel.setAttribute('aria-atomic', 'true');
  panel.textContent = schedule.days[0].text;
  for (const [index, day] of schedule.days.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = day.label;
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-pressed', String(index === 0));
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      bar.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      panel.textContent = day.text;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        panel.animate([{opacity: .62}, {opacity: 1}], {duration: 180});
      }
    });
    bar.append(button);
  }
  reader.append(bar, panel);
  paragraph.classList.add('itinerary-print');
  paragraph.after(reader);
}
