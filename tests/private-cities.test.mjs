import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stateFromRows,validLayout} from '../lib/content/private-layout.mjs';
import {groupsByCity} from '../lib/content/private-cities.mjs';
import {layoutKey,privateNavigation,navigationFromRows} from '../lib/content/private-navigation.mjs';
import {privatePage} from '../lib/content/private-pages.mjs';
import {catalog} from '../lib/content/catalog-product.mjs';
import {onRequest as sharedHeader} from '../functions/_middleware.js';
import {shell,withPrivateMenu} from '../lib/content/private-shell.mjs';
const bySection=groups=>Object.fromEntries(groups.map(group=>[group.key,group.links]));

const published=product=>({slug:product.slug,published:JSON.stringify(product)});
const result=(state,path)=>privatePage(state,new URL(path,'https://site.test/private-china-tours/')).split('id="journeys"')[1].split('</section>')[0];

test('destinations show visible city guides and existing city-filter URLs still resolve',()=>{
 const state=stateFromRows([{slug:'destination-beijing',is_hidden:1}]);
 state.layout.destinations.find(guide=>guide.id==='xian').title='Xi’an Travel Guide';
 const menu=bySection(privateNavigation(state.layout)),guideNames=menu.destinations.map(link=>link.title);
 assert(guideNames.includes('Xi’an'));assert(guideNames.includes('Yangshuo'));
 assert(guideNames.includes('Beijing'));assert(!state.originals.beijing);assert(!guideNames.includes('Tibet'));
 for(const section of ['travel-styles','signature-journeys']){
  for(const city of groupsByCity(state,section).keys())assert.match(result(state,`${section}/?city=${city}`),/class="pt-card"/);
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
 const hasSanya=rows=>groupsByCity(stateFromRows(rows),'signature-journeys').has('sanya');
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
 assert(!groupsByCity(state,'travel-styles').has('suzhou'));
});

test('navigation uses each published overview’s own cards, order, and working links',()=>{
 const state=stateFromRows([]),{layout}=state;
 layout.themes.reverse();
 layout.styles.find(item=>item.id===layout.themes[0]).title='Market walks';
 layout.series.unshift(layout.series.pop());
 layout.styles.push({...layout.styles[0],id:'extra-style'});layout.themes.push('extra-style');
 layout.collections.push({...layout.collections[0],id:'extra-series'});layout.series.push('extra-series');
 const menu=bySection(privateNavigation(layout));
 assert.equal(menu['travel-styles'].length,6);
 assert.equal(menu['travel-styles'][0].title,'Market walks');
 for(const link of menu['travel-styles']){
  const html=privatePage(state,new URL(link.href,'https://site.test'));
  assert(html.includes(`<h1>${link.title.replace(/&/g,'&amp;')}</h1>`));
 }
 assert.deepEqual(menu['signature-journeys'].map(link=>link.title),['Extraordinary Journeys','Classic China','Discover China Deeper']);
 for(const link of menu['signature-journeys']){
  const url=new URL(link.href,'https://site.test');
  const group=layout.collections.find(item=>item.id===url.searchParams.get('collection'));
  assert.equal(url.hash,'#journeys');
  const html=result(state,link.href);
  for(const key of group.tours)assert(html.includes(state.tours[key].href));
 }
});

test('custom city navigation targets published guides independently of retired products and drafts',()=>{
 const layout=stateFromRows([]).layout;
 layout.navCities=[{title:'Yangshuo',guide:'guilin'},{title:'Peking',guide:'beijing'}];
 assert(validLayout(layout));
 const draft=JSON.stringify(layout),hidden={slug:'destination-beijing',is_hidden:1};
 assert(!bySection(navigationFromRows([{slug:layoutKey,draft}])).destinations.some(item=>item.title==='Peking'));
 assert.deepEqual(bySection(navigationFromRows([{slug:layoutKey,published:draft},hidden])).destinations,[
  {title:'Yangshuo',href:'/private-china-tours/destinations/guilin/'},{title:'Peking',href:'/private-china-tours/destinations/beijing/'}
 ]);
 for(const invalid of [{title:'',guide:'beijing'},{title:'Test',guide:'nonexistent'},{title:' yangshuo ',guide:'beijing'}])
  assert(!validLayout({...layout,navCities:[...layout.navCities,invalid]}));
});

test('the shared public header also enhances static pages and leaves team pages and assets alone',async()=>{
 const source=withPrivateMenu(shell('Our Story','','https://site.test/our-story/',''));
 const layout=stateFromRows([]).layout;
 layout.styles[0].title='New public theme';
 const result=async(path,type,body)=>{
  const db={prepare:()=>({bind:()=>({all:async()=>({results:[{slug:layoutKey,published:JSON.stringify(layout)}]})})})};
  return sharedHeader({request:new Request('https://site.test'+path),env:{TEAM_DB:db},
   next:()=>new Response(body,{headers:{'Content-Type':type,ETag:'old'}})});
 };
 for(const path of ['/our-story/','/search/','/travel-journal/']){
  const response=await result(path,'text/html',source),html=await response.text();
  assert.match(html,/<summary>Private Tours<\/summary><div class="city-nav-list">/);
  assert.equal((html.match(/data-nav-section=/g)||[]).length,3);assert(html.includes('New public theme'));
  assert(!html.includes('class="guide-edit"'));assert.equal(response.headers.get('ETag'),null);
 }
 assert.equal(await (await result('/team/','text/html',source)).text(),source);
 assert.equal(await (await result('/assets/test.css','text/css','body{}')).text(),'body{}');
});
