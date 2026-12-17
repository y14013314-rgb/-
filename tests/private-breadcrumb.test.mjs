import test from 'node:test';
import assert from 'node:assert/strict';
import {stateFromRows} from '../lib/content/private-layout.mjs';
import {privatePage} from '../lib/content/private-pages.mjs';
import {catalog,renderContent} from '../lib/content/catalog-product.mjs';

test('guide paths follow the navigation title, preview link and custom back settings',()=>{
 const state=stateFromRows([]);
 const page=path=>privatePage(state,new URL(path,'https://site.test/private-china-tours/'));
 const guide=state.layout.destinations.find(item=>item.id==='beijing');
 state.layout.navGroups.find(group=>group.key==='destinations').title='Places & Regions';
 const html=page('destinations/beijing/');
 assert.equal(html.match(/class="pt-back"/g).length,1);
 assert.match(html,/<a href="\/">Home<\/a>.*?href="\/private-china-tours\/destinations\/">Places &amp; Regions<\/a>.*?aria-current="page">Beijing<\/span>/);
 assert.match(page('travel-styles/wildlife/?layout-preview=1'),/travel-styles\/\?layout-preview=1">Travel Styles<\/a>.*?aria-current="page">Wildlife &amp; Nature<\/span>/);
 guide.hero={back:'Back to <guides>'};
 assert.match(page('destinations/beijing/'),/>Back to &lt;guides&gt;<\/a>/);
 guide.hero.back='';
 assert.doesNotMatch(page('destinations/beijing/'),/class="pt-back"/);
});

test('journey paths use the visible heading once and respect a hidden back link',()=>{
 const item=catalog['icons-natural-wonders'].product;
 const html=renderContent(item,'https://site.test');
 const heading=html.match(/<h1>(.*?)<\/h1>/)[1];
 assert(html.includes(`aria-current="page">${heading}</span>`));
 assert.doesNotMatch(renderContent({...item,heroBack:''},'https://site.test'),/class="pt-back"/);
});

test('a journey links back only to a recognized published guide and respects custom links',async()=>{
 const {withJourneySource}=await import('../lib/content/private-shell.mjs');
 const {layout}=stateFromRows([]);
 const product=catalog['icons-natural-wonders'].product;
 const html=renderContent(product,'https://site.test');
 const via='/private-china-tours/destinations/beijing/';
 assert.match(withJourneySource(html,layout,via),/Destinations<\/a>.*?href="\/private-china-tours\/destinations\/beijing\/">Beijing<\/a>.*?aria-current="page"/);
 for(const invalid of ['//outside.test','/private-china-tours/destinations/unknown/',null]){
  assert.equal(withJourneySource(html,layout,invalid),html);
 }
 const custom=renderContent({...product,heroBack:'All trips'},'https://site.test');
 assert.equal(withJourneySource(custom,layout,via),custom);
});
