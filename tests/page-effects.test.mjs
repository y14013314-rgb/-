import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withPageEffects} from '../lib/content/page-effects.mjs';
import {withGuideMenu, withPrivateMenu} from '../lib/content/private-shell.mjs';
import {navigationFromRows} from '../lib/content/private-navigation.mjs';
import {entryFor, renderContent} from '../lib/content/catalog-product.mjs';
import {cruiseDays, dayLabel} from '../pages/effects/day-labels.js';

const origin = 'https://sukhatrip.com';
const scripts = html => [...html.matchAll(/src="\/effects\/([^"]+)"/g)].map(match => match[1]);

test('each page loads only the effects for its content, even after repeated rendering', () => {
  const home = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const rendered = withPageEffects(home);
  assert.deepEqual(scripts(rendered), ['cards.js', 'inquiry.js']);
  assert.match(rendered, /home-v1\.css\?v=cinema-2/);
  assert.equal(withPageEffects(rendered), rendered);
  const destinations = `<head><link rel="canonical" href="${origin}/private-china-tours/destinations/"></head><main><article class="pt-card"></article></main>`;
  assert.deepEqual(scripts(withPageEffects(destinations)), ['cards.js']);
  assert.deepEqual(scripts(withPageEffects(destinations.replace('destinations/', 'travel-styles/'))), []);
  const plain = '<head></head><main>Contact us</main>';
  assert.equal(withPageEffects(plain), plain);
});

test('homepage offers three submenus inside a single Private Tours disclosure', () => {
  const asset = name => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
  const rendered = withGuideMenu(withPrivateMenu(asset('index.html')), navigationFromRows([]));
  assert.match(rendered, /href="\/private-tours\.css\?v=site-guide-5"/);
  assert.match(rendered, /src="\/private-tours\.js\?v=site-guide-5"/);
  assert.equal((rendered.match(/class="city-nav-trigger"/g)||[]).length,3);
  assert.equal((rendered.match(/class="private-menu"/g)||[]).length,1);
  assert.match(rendered, /<summary>Private Tours<\/summary><div class="city-nav-list"><details class="city-nav-group"/);
});

test('published cruise and copied rail products keep their own photos and stops', () => {
  const cruise = entryFor('yangzi-explorer').product;
  const photos = [{src: '/assets/suite.webp', alt: 'Suite photo', credit: 'Operator'}];
  const html = renderContent({...cruise, galleryUnified: true, gallery: photos}, origin);
  assert.deepEqual(scripts(withPageEffects(html)), ['gallery.js', 'river.js', 'inquiry.js']);
  assert.match(html, /class="explorer-stops">Chongqing · Fuling/);
  assert.match(html, /alt="Suite photo"/);
  const train = entryFor('baiyun').product;
  const copy = renderContent({...train, slug: 'another-train', templateSlug: 'baiyun', railMedia: 'gallery', railPhotos: photos}, origin);
  assert.deepEqual(scripts(copy), ['gallery.js', 'itinerary.js', 'inquiry.js']);
  assert.match(copy, /class="tour-photo-track"/);
});

test('published cruise sentences stay with the explicitly named day or range', () => {
  const text = '4 nights. Embark on Day 1. Days 2–4 visit the gorges. Choose one walk. Disembark on Day 5.';
  const {intro, days} = cruiseDays(text);
  assert.equal(intro, '4 nights.');
  assert.deepEqual(days.map(day => day.label), ['Day 1', 'Days 2–4', 'Day 5']);
  assert.equal([intro, ...days.map(day => day.text)].join(' '), text);
  assert.equal(dayLabel('Day 6- 10 · Westbound').label, 'Days 6–10');
  for (const prose of ['Cruise for 8 days.', 'Selected departures replace Day 2 with a walk.',
    'Day 1 aboard. Day 1 ashore.', 'Day 1 begins. Day 3 ends.', 'Day 1 or Day 2 ashore. Day 3 ends.']) {
    assert.equal(cruiseDays(prose), null);
  }
  const edited = `<head></head><details class="explorer-details"><article><p>${text}</p></article></details>`;
  assert.deepEqual(scripts(withPageEffects(edited)), ['itinerary.js']);
  assert.deepEqual(scripts(withPageEffects(edited.replace(text, 'Visit three ports.'))), []);
});
