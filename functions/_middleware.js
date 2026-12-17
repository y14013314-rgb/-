import {shell,withPrivateMenu,withGuideMenu,withJourneySource,guideEditLink,guideEditSlot} from '../lib/content/private-shell.mjs';
import {publishedGuides,privateNavigation} from '../lib/content/private-navigation.mjs';
import {session} from '../lib/content/auth.mjs';

export async function onRequest({next,request,env}){
  const result=await next();
  let body=result.body;
  const headers=new Headers(result.headers);
  const url=new URL(request.url),path=url.pathname;
  if(request.method==='GET'&&(result.ok||result.status===404)&&result.headers.get('Content-Type')?.includes('text/html')&&!/^\/(?:api|team|media)(?:\/|$)/.test(path)){
    let html=await result.text();
    if(result.status===404&&!html.includes('id="navigation"')){
      const message=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'<h1>Page not found</h1><p><a href="/">Return to SUKHA</a></p>';
      html=withPrivateMenu(shell('Page unavailable','Explore SUKHA journeys and destination guides.',new URL(path,request.url).href,message));
    }
    body=html;
    if(html.includes('<details class="private-menu">')){
      try{
        const layout=await publishedGuides(env.TEAM_DB);
        if(path.startsWith('/journeys/'))html=withJourneySource(html,layout,url.searchParams.get('via'));
        body=withGuideMenu(html,privateNavigation(layout));
      }
      catch{console.warn('Public guide menu is unavailable.');}
    }
    if(body.includes(guideEditSlot)){
      let editor;
      if(env.TEAM_DB&&request.headers.has('Cookie')){
        try{editor=await session(request,env);}catch{console.warn('Guide editor session is unavailable.');}
      }
      body=body.replace(guideEditSlot,editor?guideEditLink:'');
      if(editor)headers.set('Cache-Control','private, no-store');
    }
    for(const name of ['Content-Length','Content-Encoding','ETag','Last-Modified'])headers.delete(name);
    if(!headers.get('Cache-Control')?.includes('no-store'))headers.set('Cache-Control','no-store');
  }
  const response=new Response(body,{status:result.status,statusText:result.statusText,headers});
  response.headers.set('X-Frame-Options','DENY');
  if(!response.headers.has('Content-Security-Policy'))response.headers.set('Content-Security-Policy',"frame-ancestors 'none'");
  response.headers.set('X-Content-Type-Options','nosniff');
  if(!response.headers.has('Referrer-Policy'))response.headers.set('Referrer-Policy','no-referrer');
  return response;
}
