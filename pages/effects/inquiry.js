import './inquiry.css';

function preview(form, before, describe) {
  const box = document.createElement('div');
  box.className = 'journey-preview';
  const label = document.createElement('strong');
  label.textContent = 'Your journey so far';
  const value = document.createElement('p');
  value.setAttribute('role', 'status');
  value.setAttribute('aria-atomic', 'true');
  box.append(label, value);
  before.before(box);
  let timer;
  function refresh() {
    clearTimeout(timer);
    const text = describe().filter(Boolean).join(' · ') || 'Your travel preferences will appear here.';
    if (text === value.textContent) return;
    const changed = Boolean(value.textContent);
    value.textContent = text;
    if (changed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      value.animate([{opacity: .65}, {opacity: 1}], {duration: 180});
    }
  }
  form.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 350);
  });
  form.addEventListener('change', refresh);
  form.addEventListener('reset', () => queueMicrotask(refresh));
  refresh();
  return refresh;
}

function party(field, single, plural) {
  const count = field.valueAsNumber;
  return count > 0 && field.validity.valid ? `${count} ${count === 1 ? single : plural}` : '';
}
const departure = value => value.trim() && `Departure ${value.trim()}`;

const home = document.querySelector('#home-quick-inquiry');
if (home) {
  preview(home, home.querySelector('label[for="home-ideas"]'), () => [
    home.elements['Travel interest'].value, departure(home.elements['Preferred date'].value)
  ]);
}

const product = document.querySelector('#cruise-inquiry');
if (product) {
  const {departure: date, cabin, adults, children, extension} = product.elements;
  const ship = product.querySelector('#cruise-ship');
  const voyage = product.querySelector('#cruise-voyage');
  const refresh = preview(product, product.querySelector('h4'), () => [
    ship.textContent.trim(), voyage.textContent.trim(), departure(date.value),
    party(adults, 'adult', 'adults'), party(children, 'child', 'children'),
    cabin.value.trim() && `Cabin: ${cabin.value.trim()}`, extension.value.trim() && `Extension: ${extension.value.trim()}`
  ]);
  const selection = new MutationObserver(refresh);
  for (const field of [ship, voyage]) selection.observe(field, {childList: true, characterData: true, subtree: true});
}

const quote = document.querySelector('#quote-builder');
if (quote && !product) {
  const dialog = quote.closest('dialog');
  let journey = '';
  const refresh = preview(quote, quote.elements.Requirements.closest('label'), () => [
    journey, quote.elements.Destinations.value.trim(), departure(quote.elements.Departure.value),
    party(quote.elements.Travelers, 'traveler', 'travelers'),
    ...[...quote.querySelectorAll('[name="Interest"]:checked')].map(input => input.value)
  ]);
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && dialog.open && !quote.hidden && !dialog.contains(link)) {
      journey = link.dataset.quoteJourney || '';
      refresh();
    }
  });
}
