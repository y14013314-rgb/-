import {base,initialLayout} from './private-seed.mjs';
import {guideCities} from './private-cities.mjs';

export const navigationEditor='/team/private-tours?view=navigation';
export const layoutKey='@private-tours-layout';
export const sections={'destinations':'Destinations','travel-styles':'Travel Styles','signature-journeys':'Signature Journeys'};
export const defaultNavGroups=Object.entries(sections).map(([key,title])=>({key,title,href:`${base}${key}/`}));

export function privateNavigation(layout){
 const guides=new Set(layout.destinations.map(item=>item.id));
 const cities=layout.navCities??guideCities(layout);
 function cards(order,records,limit,href){
  return order.slice(0,limit).map(id=>records.find(item=>item.id===id)).filter(Boolean)
   .map(item=>({title:item.title,href:href(item.navTarget||item.id)}));
 }
 const links={
  destinations:cities.filter(city=>guides.has(city.guide)).map(city=>({title:city.title,href:`${base}destinations/${city.guide}/`})),
  'travel-styles':cards(layout.themes,layout.styles,6,id=>`${base}travel-styles/${id}/`),
  'signature-journeys':cards(layout.series,layout.collections,3,id=>`${base}signature-journeys/?collection=${id}#journeys`)
 };
 return (layout.navGroups??defaultNavGroups).map(group=>({...group,links:links[group.key]}));
}

function layoutFromRows(rows){
 const saved=rows.find(row=>row.slug===layoutKey)?.published;
 return saved?JSON.parse(saved):initialLayout();
}

export function navigationFromRows(rows){
 return privateNavigation(layoutFromRows(rows));
}

export async function publishedGuides(db){
 if(!db)return initialLayout();
 const {results}=await db.prepare('SELECT slug,published FROM product_content WHERE slug=?').bind(layoutKey).all();
 return layoutFromRows(results);
}
