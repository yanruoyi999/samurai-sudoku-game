import { mkdirSync, readFileSync, writeFileSync, cpSync, rmSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
const out = '.cf-out/assets';
rmSync(out, { recursive: true, force: true });
cpSync('public', out, {recursive:true});
cpSync('.next/static', out+'/_next/static',{recursive:true});
function put(path, data) {
  mkdirSync(dirname(out+path),{recursive:true});
  writeFileSync(out+path,data);
}
const redirects = JSON.parse(readFileSync('.next/routes-manifest.json')).redirects.filter(r=>!r.internal && !r.has);
const pages = {};
const meta = {};
put('/_headers','/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Content-Type-Options: nosniff\n');
const src='.next/server/app/';
for(const f of readdirSync(src,{recursive:true})){
  if(f.endsWith('.body')){
    const path='/'+f.slice(0,-5);
    meta[path]=JSON.parse(readFileSync(src+path+'.meta')).headers['content-type'];
    put(path,readFileSync(src+f));
  }
}
const sitemap=[...readFileSync(out+'/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const extra={latest:JSON.parse(readFileSync('public/puzzles/index.json')).puzzles[0].id};
const targets=new Set(sitemap);
for(const route of Object.keys(JSON.parse(readFileSync('.next/server/app-paths-manifest.json')))){
  if(route.startsWith("/_") || !route.endsWith('/page'))continue;
  for(const lang of ['en','zh']){
    const path=route.slice(0,-5).replace('[locale]',lang);
    if(!path.includes('['))targets.add(path);
  }
}
for(const {id} of JSON.parse(readFileSync('public/puzzles/index.json')).puzzles){
  for(const lang of ['en','zh'])targets.add('/'+lang+'/games/samurai/'+id);
}
const queue=[...targets];
async function snapshot(){
  while(queue.length){
    const p=queue.shift();
    const r=await fetch('http://127.0.0.1:3741'+p,{redirect:'manual'});
    if(r.status===308 || r.status===307){
      const dest=new URL(r.headers.get('location'),r.url);
      if(dest.host!=='127.0.0.1:3741')throw Error('Unexpected redirect '+p);
      redirects.push({regex:'^'+p+'$',destination:dest.pathname+dest.hash,statusCode:r.status});
      continue;
    }
    const html=await r.text();
    if(!r.ok || html.includes('NEXT_HTTP_ERROR_FALLBACK;404') || !html.includes('</html>'))throw Error(p+' '+r.status);
    pages[p]='/__pages'+p;
    put(pages[p]+'.html',html);
  }
}
await Promise.all(Array.from({length:4},snapshot));
const llms=await fetch('http://127.0.0.1:3741/llms.txt');
if(!llms.ok)throw Error('llms');
put('/llms.txt',await llms.text());

for(const p of sitemap)if(!pages[p])throw Error('Missing sitemap path '+p);
const ads=await fetch('http://127.0.0.1:3741/ads.txt');
if(!ads.ok)throw Error('ads');
put('/ads.txt',await ads.text());
writeFileSync('.cf-out/manifest.json',JSON.stringify({pages,meta,redirects,...extra}));
console.log({pages:Object.keys(pages).length,sitemap:sitemap.length,redirects:redirects.length});
