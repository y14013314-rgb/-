import {base} from './private-seed.mjs';

// Route stops can also be mountains, provinces, or descriptions. Only named cities
// and towns contribute a city filter; the CMS determines which belong to each tour.
export const defaultCityNames='Beijing|Chengdu|Chongqing|Dali|Datong|Dunhuang|Guilin|Guiyang|Hangzhou|Harbin|Hohhot|Jiayuguan|Kaili|Kashgar|Kunming|Kuqa|Lhasa|Lijiang|Luoyang|Ordos|Pingyao|Shanghai|Shangri-La|Shenyang|Shigatse|Suzhou|Turpan|Ürümqi|Xi’an|Xining|Yangshuo|Yanji|Yichang|Yushu|Zhangjiajie|Zhangye'.split('|').join('\n');
const cityId=name=>name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’]/g,'').trim().replace(/\s+/g,'-');
const namesFor=layout=>new Map((layout.cityNames??defaultCityNames).split(/\r?\n/).map(name=>name.trim()).filter(Boolean).map(name=>[cityId(name),name]));

function cityIds(stops,names){
 return new Set(stops.flatMap(stop=>stop.split(/\s*(?:[,·&→]|\band\b)\s*/i)).map(cityId).filter(id=>names.has(id)));
}

export function groupsByCity({layout,tours},section){
 const styles=section==='travel-styles';
 const order=styles?layout.themes.slice(0,6):layout.series;
 const records=styles?layout.styles:layout.collections;
 const cities=new Map(),names=namesFor(layout);
 for(const id of order){
  const group=records.find(item=>item.id===id);
  for(const key of group?.tours||[]){
   const tour=tours[key];
   for(const city of cityIds(tour?.route||[],names)){
    if(!cities.has(city))cities.set(city,{title:names.get(city),groups:new Map()});
    const {groups}=cities.get(city);
    if(!groups.has(id))groups.set(id,{title:group.title,tours:[]});
    groups.get(id).tours.push(key);
   }
  }
 }
 return cities;
}

export function cityNavigation(state){
 const {layout}=state,destinations=new Map(),names=namesFor(layout);
 for(const id of [...layout.popular,...layout.deep,...layout.other]){
  const guide=layout.destinations.find(item=>item.id===id);
  if(!guide)continue;
  const cities=cityIds([guide.title.replace(/\s+travel (guide|ideas)$/i,'')],names);
  if(!cities.size&&names.has(guide.id))cities.add(guide.id);
  for(const city of cities){
   if(!destinations.has(city))destinations.set(city,{title:names.get(city),href:`${base}destinations/${id}/`});
  }
 }
 const menu={destinations:[...destinations.values()]};
 for(const section of ['travel-styles','signature-journeys']){
  menu[section]=Array.from(groupsByCity(state,section),([id,city])=>({title:city.title,href:`${base}${section}/?city=${encodeURIComponent(id)}#journeys`}))
   .sort((a,b)=>a.title.localeCompare(b.title,'en'));
 }
 return menu;
}

export function homeNavigation(state){
 const {layout}=state,menu=cityNavigation(state);
 menu['travel-styles']=layout.themes.slice(0,6).map(id=>{
  const style=layout.styles.find(item=>item.id===id);
  return style&&{title:style.title,href:`${base}travel-styles/${id}/`};
 }).filter(Boolean);
 menu['signature-journeys']=layout.series.map(id=>{
  const collection=layout.collections.find(item=>item.id===id);
  return collection&&{title:collection.title,href:`${base}signature-journeys/?collection=${id}#journeys`};
 }).filter(Boolean);
 return menu;
}
