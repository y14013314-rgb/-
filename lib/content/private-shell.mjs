import {base} from './private-seed.mjs';
import {navigationEditor,sections} from './private-navigation.mjs';
export const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export {sections};
const separator='<span aria-hidden="true">›</span>';
export function guideBreadcrumb(href,label,title){
 if(!label)return '';
 return `<div class="pt-back" role="navigation" aria-label="Breadcrumb"><a href="/">Home</a>${separator}<a href="${escape(href)}">${escape(label)}</a>${separator}<span aria-current="page">${escape(title)}</span></div>`;
}
export function withJourneySource(html,layout,via){
 const source=via?.match(/^\/private-china-tours\/(destinations|travel-styles)\/([a-z0-9-]+)\/$/);
 if(!source)return html;
 const [,section,id]=source;
 const guide=(section==='destinations'?layout.destinations:layout.styles).find(item=>item.id===id);
 if(!guide)return html;
 const title=layout.navGroups?.find(item=>item.key===section)?.title??sections[section];
 return html.replace(`${separator}<a href="${base}signature-journeys/">Signature Journeys</a>`,()=>
  `${separator}<a href="${base}${section}/">${escape(title)}</a>${separator}<a href="${via}">${escape(guide.title)}</a>`);
}
export const guideEditLink=`<a class="guide-edit" href="${navigationEditor}">编辑全站导览</a>`;
export const guideEditSlot='<!--private-guide-editor-->';
export function withGuideMenu(html,options,preview=false){
 const linkTo=href=>{
  if(!preview)return escape(href);
  const url=new URL(href,'https://sukhatrip.com');
  url.searchParams.set('layout-preview','1');
  return escape(url.pathname+url.search+url.hash);
 };
 const groups=options.map(({key,title,href,links})=>{
  const items=links.map(item=>`<a href="${linkTo(item.href)}">${escape(item.title)}</a>`).join('');
  const edit=key==='destinations'?(preview?guideEditLink:guideEditSlot):'';
  return `<details class="city-nav-group" data-nav-section="${escape(key)}" name="private-tour-index"><summary class="city-nav-trigger">${escape(title)}</summary><div class="city-nav-panel"><a class="city-nav-index" href="${linkTo(href)}">All ${escape(title.toLowerCase())}</a><div class="city-nav-links">${items}</div>${edit}</div></details>`;
 }).join('');
 return html.replace(/<details class="private-menu"><summary>Private Tours<\/summary><div>(?:<a\b[^>]*>[^<]*<\/a>)+<\/div><\/details>/,
  ()=>`<details class="private-menu" data-guide-menu><summary>Private Tours</summary><div class="city-nav-list">${groups}</div></details>`).replace(/(\/private-tours\.(?:css|js))(?:\?[^"]*)?"/g,'$1?v=site-guide-5"');
}
export function withPrivateMenu(html){
 if(/<link rel="canonical" href="[^"]*\/journeys\//.test(html)){
  if(!html.includes('/pages-inquiry.js'))html=html.replace('</head>','<script defer src="/pages-inquiry.js"></script></head>');
  html=html.replace(/<a\b(?=[^>]*href="\/#request-quote")(?!(?:[^>]*data-pages-inquiry))[^>]*>/g,tag=>tag.replace('<a ','<a data-pages-inquiry '));
 }
 return html.replace(/(<nav\b[^>]*\bid="navigation"[^>]*>\s*)<a\b[^>]*href="\/private-china-tours\/"[^>]*>[\s\S]*?<\/a>/,(_,open)=>open+'<details class="private-menu"><summary>Private Tours</summary><div>'+Object.entries(sections).map(([key,label])=>`<a href="${base}${key}/">${label}</a>`).join('')+'</div></details>').replace('</head>',end=>html.includes('/private-tours.css')?end:'<link rel="stylesheet" href="/private-tours.css"><script defer src="/private-tours.js"></script>'+end);
}
export function shell(title,intro,canonical,content){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} | SUKHA</title><meta name="description" content="${escape(intro)}"><link rel="canonical" href="${escape(canonical)}"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/quote-builder.css"><script defer src="/app.js"></script><script defer src="/quote-builder.js"></script><script defer src="/pages-inquiry.js"></script></head><body><a class="skip" href="#main">Skip to content</a><header><a class="brand" href="/"><span class="logo-crop"><img src="/assets/logo-transparent.png" alt="SUKHA Travel"></span></a><nav id="navigation" aria-label="Main navigation"><a href="/private-china-tours/">Private Tours</a><a href="/silk-road-luxury-trains/">Train Journeys</a><a href="/yangtze-river-cruises/">River Cruises</a><a href="/our-story/">About Us</a></nav><a class="button nav-cta" data-pages-inquiry href="/#request-quote">Plan My Trip ↗</a><button id="menu-toggle" aria-expanded="false" aria-controls="navigation" aria-label="Open navigation">☰</button></header><main class="pt" id="main">${content}</main><footer class="pt-footer"><a href="/">SUKHA Travel</a> · <a href="/privacy/">Privacy Policy</a> · <a href="/booking-information/">Booking Information</a></footer></body></html>`;}
export function inquiry(title,destination=''){return `<a class="button" href="/#request-quote" data-pages-inquiry data-quote-journey="${escape(title)}" data-quote-destinations="${escape(destination)}">Plan a private journey ↗</a>`;}
export function signatureSource([slug,title,days,places,route],layout){
 const stops=places.split(' ').map(id=>layout.destinations.find(place=>place.id===id));
 const intro=`${days} suggested days · ${route}`;
 const cover=stops.find(place=>place.image),origin='https://sukha-travel-20261103.racinglight1.chatgpt.site';
 const content=`<p class="eyebrow">PRIVATE TOURS / SIGNATURE JOURNEYS</p><h1>${escape(title)}</h1><p class="lede">${escape(intro)}</p><figure class="editorial-figure"><img class="pt-hero" src="${cover.image}" alt="${escape(cover.title)}"></figure><section><h2>Journey highlights</h2><p>${escape(stops.map(place=>place.experiences[0].title).slice(0,3).join(' · '))}</p></section><section><h2>Route overview</h2><p>${escape(route)}</p></section><section><h2>Day-by-day planning</h2><p>This route is a starting point. Your designer will confirm the daily stops, transfers and stays around your dates and pace.</p></section>`;
 return shell(title,intro,`${origin}/journeys/${slug}/`,content).replace('</head>',`<meta property="og:image" content="${origin}${cover.image}"></head>`);
}
