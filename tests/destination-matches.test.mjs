import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../lib/content/catalog-product.mjs';
import {initialLayout} from '../lib/content/private-seed.mjs';
import {matchedDestinations,effectiveTours,storeTourSelection} from '../lib/content/destination-matches.mjs';

test('new journey matches destination and visited day cities without matching transit, optional, or promotional copy',()=>{
 const product={...catalog['classic-china'].product,templateSlug:'classic-china',slug:'new-route',title:'Shanghai template title',destinationNames:'北京',
  journey:{route:['Beijing'],itinerary:[{title:'Old city walls',description:'Take the train to Xi’an via Shanghai. Optional extension to Chengdu.'}]}};
 const layout=initialLayout();
 assert.deepEqual(matchedDestinations(product,layout),['beijing','xian']);
 layout.navCities=[{title:'阳朔县',guide:'guilin'}];
 product.destinationNames='阳朔县 / Guilin / Yangshuo';
 assert.deepEqual(matchedDestinations(product,layout),['beijing','guilin','xian']);
 const reassigned=layout.destinations.find(item=>item.id==='gansu');
 reassigned.title='Guangdong & South China';
 product.destinationNames='Dunhuang';
 assert(!matchedDestinations(product,layout).includes('gansu'));
});

test('laying out recommendations preserves manual order, removals, and newly published matches',()=>{
 const previous={id:'beijing',tours:['manual']};
 const guide={...previous,tours:['auto-b','manual'],matchedTours:['auto-a','auto-b']};
 storeTourSelection(guide,previous);
 assert.deepEqual(guide.tours,['manual']);
 assert.deepEqual(guide.excludedTours,['auto-a']);
 assert.deepEqual(effectiveTours(guide,['auto-a','auto-b','later']),['auto-b','manual','later']);
 assert.deepEqual(effectiveTours(guide,[]),['manual']);
 const restored={...guide,matchedTours:['auto-a','auto-b'],tours:['manual','auto-a','auto-b']};
 storeTourSelection(restored,guide);
 assert.deepEqual(effectiveTours(restored,['auto-a','auto-b']),['manual','auto-a','auto-b']);
});

test('regional guides use current titles and match route stops in Chinese or English',()=>{
 const layout=initialLayout();
 layout.destinations.find(item=>item.id==='gansu').title='Guangdong & South China';
 layout.destinations.find(item=>item.id==='northeast').title='Northeast China';
 const product={...catalog['classic-china'].product,templateSlug:'classic-china',slug:'route',
  journey:{route:['Yinchuan','西双版纳','Harbin','Dunhuang'],itinerary:[]}};
 const matches=matchedDestinations(product,layout);
 assert.deepEqual(matches.sort(),['ningxia','northeast','yunnan']);
 product.journey.route=['Guangzhou','Xi’an’s City Wall'];
 assert.deepEqual(matchedDestinations(product,layout).sort(),['gansu','xian']);
});
