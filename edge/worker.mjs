import { defaultsOn } from '../lib/region-policy.ts';
import manifest from '../.cf-out/manifest.json';
const host = 'www.samuraisudoku.net';
const alias = 'samuraisudoku.net';
const rules = manifest.redirects.map(r=>({...r, test:new RegExp(r.regex)}));
function asset(env, url, path, headers = {}) {
  const target = new URL(url);
  target.pathname = path;
  target.search = '';
  return env.ASSETS.fetch(new Request(target,{headers}));
}
const worker = {
  async fetch(req,env,ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
    const live = url.hostname === host;
    if (url.hostname === alias || (live && url.protocol === 'http:')) {
      url.hostname = host;
      url.protocol = 'https:';
      return Response.redirect(url,308);
    }
    if (p === '/api/pvuv-default') {
      const enabled = live && defaultsOn(req.cf?.country) && req.headers.get('sec-gpc') !== '1' && req.headers.get('dnt') !== '1';
      return Response.json(enabled,{headers:{'Cache-Control':'private, no-store','Vary':'*'}});
    }
    if (p.length>1 && p.endsWith('/')) {
      url.pathname=p.replace(/\/+$/,'') || '/';
      return Response.redirect(url,308);
    }
    for (const r of rules) {
      const match = r.test.exec(p);
      if (!match) continue;
      url.hash = r.destination.split("#")[1] || "";
      url.pathname = r.destination.split("#")[0].replace('/:path*',match[1] ? '/'+match[1] : '');
      return Response.redirect(url,r.statusCode);
    }
    if (p === '/') {
      const cookie=req.headers.get('cookie')?.match(/(?:^|;\s*)NEXT_LOCALE=(en|zh)(?:;|$)/)?.[1];
      const pref=(req.headers.get('accept-language')||'').split(',').map(v=>v.trim().split(';q='))
        .filter(([v])=>/^(en|zh)(-|$)/i.test(v)).filter(v=>v[1]!=='0').sort((a,b)=>Number(b[1]??1)-Number(a[1]??1));
      url.pathname='/'+(cookie || pref[0]?.[0].slice(0,2).toLowerCase() || 'en');
      return new Response(null,{status:307,headers:{Location:url.href,'Cache-Control':'private, no-store'}});
    }
    if(/^\/(en|zh)\/games\/samurai\/printable\/[^/]+$/.test(p)){
      url.pathname='/'+p.split('/')[1]+'/printable-samurai-sudoku';
      url.hash='free-3-puzzle-pack';
      return Response.redirect(url,308);
    }
    // Keep all checkout and signed download requests on the private service.
    if (['/api/paypal/orders','/api/paypal/orders/capture','/api/download/pdf-pack','/samuraisudoku.zip'].includes(p)) {
      if(!live)return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}});
      try {
        return await env.PAYMENTS.fetch(req);
      } catch {
        return Response.json({error:'Checkout temporarily unavailable.'},{status:503,headers:{'Cache-Control':'private, no-store'}});
      }
    }
    if (!['GET','HEAD'].includes(req.method)) return new Response(null,{status:405});
    if (p.startsWith('/__pages/') || p.startsWith('/.')) return new Response(null,{status:404});
    // During the transition an older snapshot must not mask a newly published puzzle.
    const day=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    const daily=/^\/(?:en|zh)\/games\/samurai\/(\d{4}-\d{2}-\d{2})$/.exec(p) ||
      /^\/puzzles\/\d{4}\/(\d{4}-\d{2}-\d{2})\.json$/.exec(p);
    const hub=/^\/(en|zh)(\/games\/samurai(\/(archive|daily))?)?$/.test(p) ||
      ['/puzzles/index.json','/llms.txt','/sitemap.xml'].includes(p);
    if(live && ((daily && daily[1]>manifest.latest && daily[1]<=day) || (hub && day>manifest.latest))){
      try{
        const origin=await fetch(req);
        if(origin.ok || daily)return origin;
      }catch{
        if(daily)return new Response('Puzzle temporarily unavailable',{status:503,headers:{'Retry-After':'300'}});
      }
    }
    const page=manifest.pages[p];
    const rsc=false;
    const res=page ? await asset(env,url,page+(rsc?'.rsc':'.html')) : await env.ASSETS.fetch(req);
    if(live && res.status===404 && p.startsWith('/_next/static/'))return fetch(req);
    const headers=new Headers(res.headers);
    headers.set('X-Content-Type-Options','nosniff');
    headers.set('X-Hosting','samurai-cf');
    if(!live) headers.set('X-Robots-Tag','noindex, nofollow');
    if(page){
      headers.set('Content-Type',rsc?'text/x-component':'text/html; charset=utf-8');
      headers.set('Vary','RSC, Next-Router-Prefetch, Next-Router-State-Tree, Accept-Encoding');
      headers.set('Cache-Control','public, max-age=0, must-revalidate');
    }
    if (manifest.meta[p]) headers.set('Content-Type',manifest.meta[p]);
    if(page)headers.set('Content-Language',p.split('/')[1]);
    if(p.startsWith('/puzzles/') || p==='/sw.js')headers.set('Cache-Control','public, max-age=0, must-revalidate');
    if(p.startsWith('/downloads/') && res.ok)headers.set('Cache-Control','public, max-age=31536000, immutable');
    return new Response(req.method==='HEAD'?null:res.body,{status:res.status,headers});
  }
};
export default worker;
