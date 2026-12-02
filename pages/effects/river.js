import './river.css';

const namespace = 'http://www.w3.org/2000/svg';
const river = 'M8 35 C34 35 36 12 63 16 S94 43 120 33 S152 7 175 16 S207 44 234 31 S264 12 292 19';
const maps = [];
const directions = new Map();

for (const stops of document.querySelectorAll('.explorer-route .explorer-stops')) {
  const names = stops.textContent.split(/\s*(?:·|→|➝)\s*/).map(name => name.trim()).filter(Boolean);
  if (names.length < 2) continue;
  const figure = document.createElement('figure');
  figure.className = 'voyage-route-map';
  const [start, end] = [names[0], names.at(-1)];
  const pair = [start, end].sort().join('|');
  if (!directions.has(pair)) directions.set(pair, start);
  if (directions.get(pair) !== start) figure.classList.add('voyage-route-return');
  figure.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', '0 0 300 52');
  const base = document.createElementNS(namespace, 'path');
  base.setAttribute('d', river);
  const trace = base.cloneNode();
  trace.setAttribute('class', 'voyage-route-trace');
  trace.setAttribute('pathLength', '1');
  svg.append(base, trace);
  const labels = document.createElement('figcaption');
  for (const name of [start, end]) {
    const label = document.createElement('span');
    label.textContent = name;
    labels.append(label);
  }
  figure.append(svg, labels);
  stops.before(figure);
  const length = base.getTotalLength();
  names.forEach((name, index) => {
    const position = base.getPointAtLength(length * index / (names.length - 1));
    const point = document.createElementNS(namespace, 'circle');
    point.setAttribute('cx', position.x);
    point.setAttribute('cy', position.y);
    point.setAttribute('r', index === 0 || index === names.length - 1 ? 3.8 : 2.7);
    const title = document.createElementNS(namespace, 'title');
    title.textContent = name;
    point.append(title);
    svg.append(point);
  });
  maps.push({card: stops.closest('article'), trace});
}

const titles = maps.map(({card}) => ({
  title: card.querySelector('h3')?.textContent.trim().toLowerCase(),
  figure: card.querySelector('.voyage-route-map')
}));
for (const card of document.querySelectorAll('details.explorer-details article')) {
  const paragraph = card.querySelector('p');
  if (!/\bday\s+1\b/i.test(paragraph?.textContent || '')) continue;
  const heading = card.querySelector('h3')?.textContent.toLowerCase() || '';
  const matching = titles.filter(({title}) => title && heading.includes(title));
  if (matching.length !== 1) continue;
  const figure = matching[0].figure.cloneNode(true);
  paragraph.before(figure);
  maps.push({card, trace: figure.querySelector('.voyage-route-trace')});
}

if (maps.length && 'IntersectionObserver' in window) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting) || preference.matches) return;
    observer.disconnect();
    preference.removeEventListener('change', observe);
    import('./river-scroll.js').then(({animateRoutes}) => animateRoutes(maps)).catch(() => {});
  }, {rootMargin: '450px 0px'});
  const observe = () => {
    if (!preference.matches) maps.forEach(({card}) => observer.observe(card));
  };
  observe();
  preference.addEventListener('change', observe);
}
