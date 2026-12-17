import {editorDefaults,entryFor} from './catalog-product.mjs';
import {journeyEditor} from './journey-days.mjs';
import {guidePlanDefaults} from './private-editorial.mjs';
import {guideCities} from './private-cities.mjs';
import {signatures} from './private-seed.mjs';

// Use published names because editors may repurpose a guide without changing its URL.
const localNames={
 beijing:'北京',chengdu:'成都|四川',xian:'西安',chongqing:'重庆',shanghai:'上海',zhangjiajie:'张家界',guilin:'桂林|阳朔',
 yunnan:'云南|昆明|大理|丽江|香格里拉|腾冲|西双版纳|景迈山|普洱|Kunming|Dali|Lijiang|Shangri-La|Tengchong|Xishuangbanna|Jingmai Mountain|Pu’er',
 tibet:'西藏|拉萨|日喀则|Lhasa|Shigatse',xinjiang:'新疆|喀什|吐鲁番|乌鲁木齐|Kashgar|Turpan|Ürümqi',
 gansu:'甘肃|敦煌|张掖|嘉峪关|兰州|甘南|Dunhuang|Zhangye|Jiayuguan|Lanzhou|Gannan',
 guangdong:'广东|广州|深圳|Guangzhou|Shenzhen',shanxi:'山西|大同|平遥|Datong|Pingyao',henan:'河南|洛阳|郑州|Luoyang|Zhengzhou',
 jiangnan:'江南|苏州|杭州|Suzhou|Hangzhou',guizhou:'贵州|贵阳|凯里|Guiyang|Kaili',
 'inner-mongolia':'内蒙古|呼和浩特|鄂尔多斯|呼伦贝尔|Hohhot|Ordos|Hulunbuir',
 northeast:'东北|哈尔滨|沈阳|延吉|长白山|Harbin|Shenyang|Yanji|Changbai Mountain',
 ningxia:'宁夏|银川|沙坡头|中卫|Yinchuan|Shapotou|Zhongwei'
};
const normalize=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/['’]s\b/g,'').replace(/['’‘ʼ]/g,'').replace(/[-‐–—]/g,' ');
const nonVisit=/(?:\b(?:optional|instead of|without (?:visiting|stopping)|do not visit|no stop in|fly over|pass(?:ing)? through|layover|transit|connection in|via|similar to|inspired by)\b|可选|自选|不游览|不前往|仅转机|途经不停留)/i;

function visitText(product){
 const entry=entryFor(product),schedule=journeyEditor(product,entry)?.journey;
 const parts=[product.destinationNames,product.privateEditorial?.route,product.privateEditorial?.days,product.cardCopy?.route,...(product.route||[])];
 const addDays=days=>{for(const day of days||[])parts.push(day.title,day.description);};
 if(schedule){
  parts.push(...schedule.route);addDays(schedule.itinerary);
  const label=product.values?.field0;
  if(/^private journey\s*·/i.test(label)&&label!==entry.product.values.field0)parts.push(label);
 }
 for(const field of entry.fields||[])if(field.label==='询价目的地')parts.push(product.values[field.key]);
 if(signatures.some(row=>row[0]===entry.product.slug)&&product.privateEditorial?.route===undefined)parts.push(product.values.field6);
 if(entry.category==='destinations')parts.push(guidePlanDefaults({},product,entry).days);
 const transport=['yangtze-river-cruises','silk-road-luxury-trains'].includes(entry.category);
 const plan=product.plan??(transport?editorDefaults(product,'https://sukhatrip.com').plan:null);
 addDays(plan?.itinerary??product.itinerary);
 for(const variant of [...(plan?.voyages||[]),...(plan?.editions||[]).filter(item=>item.ownItinerary)]){
  parts.push(variant.stops,variant.route);addDays(variant.itinerary);
 }
 addDays((product.sections||[]).filter(item=>/^(?:day\s*\d|第.{1,3}天)/i.test(item.title)));
 return parts.filter(value=>typeof value==='string')
  .flatMap(part=>part.split(/[.!?;,\n。！？；，]+|\bthen\b|\bbut\b|随后|然后/i))
  .map(clause=>normalize(clause.split(nonVisit)[0])).join('\n');
}

export function matchedDestinations(product,layout){
 const content=visitText(product);
 const cities=layout.navCities??guideCities(layout);
 return layout.destinations.filter(guide=>{
  const titles=guide.title.replace(/\s+travel (guide|ideas)$/i,'').split(/\s*(?:&|,)\s*/);
  const key=normalize(titles[0]).replace(/^northeast china$/,'northeast').replace(/\s+/g,'-');
  const names=[...titles,...(localNames[key]||'').split('|'),...cities.filter(city=>city.guide===guide.id).map(city=>city.title)];
  return names.filter(Boolean).some(name=>{
   const literal=normalize(name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   return /\p{Script=Han}/u.test(name)?content.includes(literal):new RegExp(`(?<![a-z0-9])${literal}(?![a-z0-9])`).test(content);
  });
 }).map(guide=>guide.id);
}

export function effectiveTours(guide,automatic){
 const excluded=new Set(guide.excludedTours);
 const ids=new Set([...guide.tours,...automatic.filter(id=>!excluded.has(id))]);
 return [...new Set([...(guide.tourOrder||[]).filter(id=>ids.has(id)),...ids])];
}

export function storeTourSelection(guide,previous){
 const automatic=guide.matchedTours;
 if(!automatic)return;
 delete guide.matchedTours;
 const chosen=guide.tours;
 const manual=new Set(previous?.tours);
 guide.tours=chosen.filter(id=>manual.has(id)||!automatic.includes(id));
 const excluded=[...new Set([...(previous?.excludedTours||[]),...automatic])].filter(id=>!chosen.includes(id));
 if(excluded.length)guide.excludedTours=excluded;else delete guide.excludedTours;
 delete guide.tourOrder;
 if(effectiveTours(guide,automatic).some((id,index)=>id!==chosen[index]))guide.tourOrder=chosen;
}
