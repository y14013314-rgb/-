import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stateFromRows,validLayout} from '../lib/content/private-layout.mjs';
import {cityNavigation,homeNavigation} from '../lib/content/private-cities.mjs';
import {privatePage} from '../lib/content/private-pages.mjs';
import {catalog} from '../lib/content/catalog-product.mjs';
import {withHomeCityMenu} from '../lib/content/private-shell.mjs';

const published=product=>({slug:product.slug,published:JSON.stringify(product)});
const result=(state,path)=>privatePage(state,new URL(path,'https://site.test/private-china-tours/')).split('id="journeys"')[1].split('</section>')[0];

test('homepage navigation keeps city choices separate from six themes and three signature collections',()=>{
 const menu=homeNavigation(stateFromRows([]));
 assert(menu.destinations.some(link=>link.title==='Beijing'));
 assert.deepEqual(menu['travel-styles'].map(link=>link.title),[
  'Wildlife & Nature','Hiking & Trekking','Culture & Heritage',
  'Silk Road & Ancient Routes','Off-the-Beaten-Path','Food & Local Life'
 ]);
 assert.deepEqual(menu['signature-journeys'].map(link=>link.title),[
  'Classic China','Discover China Deeper','Extraordinary Journeys'
 ]);
 const html=withHomeCityMenu('<details class="private-menu"><summary>Private Tours</summary><div></div></details>',menu);
 assert.match(html,/href="\/private-china-tours\/travel-styles\/wildlife\/">Wildlife &amp; Nature/);
 assert.match(html,/href="\/private-china-tours\/signature-journeys\/\?collection=classic#journeys">Classic China/);
 assert.doesNotMatch(html,/travel-styles\/\?city=/);
 assert.doesNotMatch(html,/signature-journeys\/\?city=/);
});

test('each city link is backed by visible guides or matching journeys in its own section',()=>{
 const state=stateFromRows([{slug:'destination-beijing',is_hidden:1}]);
 state.layout.destinations.find(guide=>guide.id==='xian').title='Xi’an Travel Guide';
 const menu=cityNavigation(state),guideNames=menu.destinations.map(link=>link.title);
 assert(guideNames.includes('Xi’an'));assert(guideNames.includes('Yangshuo'));
 assert(!guideNames.includes('Beijing'));assert(!guideNames.includes('Tibet'));
 for(const section of ['travel-styles','signature-journeys']){
  assert.equal(new Set(menu[section].map(link=>link.href)).size,menu[section].length);
  for(const {href} of menu[section])assert.match(result(state,href),/class="pt-card"/);
 }
 assert.match(result(state,'travel-styles/?city=chengdu'),/Food &amp; Local Life/);
 assert.doesNotMatch(result(state,'travel-styles/?city=chengdu'),/\/journeys\/china-cultural-discovery\//);
 assert.match(result(state,'signature-journeys/?city=harbin'),/winter-wonders/);
 assert.doesNotMatch(result(state,'signature-journeys/?city=harbin'),/southwest-cultures/);
 assert.match(result(state,'signature-journeys/?city=unknown'),/No published journeys/);
});

test('city recognition and route changes follow separate publication steps and work with legacy products',()=>{
 const initial=stateFromRows([]),layout=structuredClone(initial.layout);
 layout.cityNames+='\nSanya';
 const layoutRow={slug:'@private-tours-layout',draft:JSON.stringify(layout)};
 const signature={...catalog['icons-natural-wonders'].product,privateEditorial:{route:"Sanya\nXi'an\nSanya"}};
 const routeRow={slug:signature.slug,draft:JSON.stringify(signature)};
 const hasSanya=rows=>cityNavigation(stateFromRows(rows))['signature-journeys'].some(link=>link.title==='Sanya');
 assert(validLayout(layout));assert(!hasSanya([layoutRow,routeRow]));
 assert(!hasSanya([layoutRow,published(signature)]));
 layoutRow.published=layoutRow.draft;
 assert(!hasSanya([layoutRow,routeRow]));assert(hasSanya([layoutRow,published(signature)]));
 const state=stateFromRows([layoutRow,published(signature)]);
 assert.equal((result(state,'signature-journeys/?city=sanya').match(/\/journeys\/icons-natural-wonders\//g)||[]).length,1);
 assert.match(result(state,'signature-journeys/?city=xian'),/icons-natural-wonders/);
 assert.doesNotMatch(result(state,'signature-journeys/?city=beijing'),/icons-natural-wonders/);
 assert(!hasSanya([layoutRow,{...published(signature),is_hidden:1}]));
});

test('a style can include an edited multi-city destination guide and only its displayed themes',()=>{
 const layout=stateFromRows([]).layout;
 layout.styles.find(item=>item.id==='food').tours=['destination-shanghai'];
 const product=structuredClone(catalog['destination-shanghai'].product);
 product.values.field1='Shanghai, Suzhou & Hangzhou';
 const state=stateFromRows([published(product),{slug:'@private-tours-layout',published:JSON.stringify(layout)}]);
 assert.match(result(state,'travel-styles/?city=suzhou'),/Food &amp; Local Life/);
 assert.match(result(state,'travel-styles/?city=suzhou'),/\/destinations\/shanghai\//);
 state.layout.themes=state.layout.themes.filter(id=>id!=='food');
 assert(!cityNavigation(state)['travel-styles'].some(city=>city.title==='Suzhou'));
});
