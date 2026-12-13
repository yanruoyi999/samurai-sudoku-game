import { POST as order } from '../app/api/paypal/orders/route.ts';
import { POST as capture } from '../app/api/paypal/orders/capture/route.ts';
import { GET as redirect } from '../app/samuraisudoku.zip/route.ts';
import { isPayPalOrdersConfigured, PDF_PACK_DOWNLOAD_FILENAME, PDF_PACK_PRODUCT_ID } from '../lib/paypal-api.ts';
import { verifyDownloadToken } from '../lib/download-token.ts';
import pack from '../private-assets/samurai-sudoku-100-puzzle-pack.zip';

const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff'};
const error=(status,message)=>Response.json({error:message},{status,headers});

const delivery={
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.hostname!=='www.samuraisudoku.net')return error(404,'Unknown host');
    const path=url.pathname;
    const reading=['GET','HEAD'].includes(request.method);
    if(path==='/samuraisudoku.zip' && reading)return redirect(request);
    if(path==='/api/download/pdf-pack' && reading){
      const token=url.searchParams.get('token')||'';
      if(!token.startsWith('cf1.')){
        // Only the old issuer may validate a pre-cutover signature during the drain.
        if(Date.now()<Date.parse(env.LEGACY_UNTIL) && /^[a-zA-Z0-9_-]{1,2048}\.[a-zA-Z0-9_-]{43}$/.test(token)){
          return fetch(request);
        }
        return error(403,'Invalid or expired download link.');
      }
      try{
        const claim=verifyDownloadToken(token.slice(4),env.PDF_DOWNLOAD_TOKEN_SECRET?.trim()||'');
        if(claim.productId!==PDF_PACK_PRODUCT_ID)throw Error('Product mismatch');
      }catch{return error(403,'Invalid or expired download link.');}
      return new Response(request.method==='HEAD'?null:pack,{headers:{...headers,
        'Content-Type':'application/zip','Content-Length':String(pack.byteLength),'Accept-Ranges':'none',
        'Content-Disposition':'attachment; filename="'+PDF_PACK_DOWNLOAD_FILENAME+'"'}});
    }
    if(!['/api/paypal/orders','/api/paypal/orders/capture'].includes(path))return error(404,'Not found');
    if(request.method!=='POST')return error(405,'POST required');
    if(env.PAYPAL_ENVIRONMENT!=='live'||!isPayPalOrdersConfigured()||!pack.byteLength)return error(503,'Checkout unavailable');
    if(path==='/api/paypal/orders')return order(request);
    const response=await capture(request);
    if(!response.ok)return response;
    const data=await response.json();
    data.downloadUrl=data.downloadUrl.replace('?token=','?token=cf1.');
    return Response.json(data,{headers});
  },
};
export default delivery;
