import { POST as order } from '../app/api/paypal/orders/route.ts';
import { POST as capture } from '../app/api/paypal/orders/capture/route.ts';
import { GET as redirect } from '../app/samuraisudoku.zip/route.ts';
import { isPayPalOrdersConfigured, PDF_PACK_DOWNLOAD_FILENAME, PDF_PACK_PRODUCT_ID } from '../lib/paypal-api.ts';
import { verifyDownloadToken } from '../lib/download-token.ts';
import pack from '../private-assets/samurai-sudoku-100-puzzle-pack.zip';

const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff'};
const error=(status,message)=>Response.json({error:message},{status,headers});

export function deliveryFor(host,mode){
return {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.hostname!==host)return error(404,'Unknown host');
    const path=url.pathname;
    const reading=['GET','HEAD'].includes(request.method);
    if(path==='/samuraisudoku.zip' && reading)return redirect(request);
    if(path==='/api/download/pdf-pack' && reading){
      const token=url.searchParams.get('token')||'';
      const current=token.startsWith('cf1.');
      const raw=current?token.slice(4):token;
      if(!/^[a-zA-Z0-9_-]{1,2048}\.[a-zA-Z0-9_-]{43}$/.test(raw))return error(403,'Invalid download link.');
      const secret=current?env.PDF_DOWNLOAD_TOKEN_SECRET:env.LEGACY_PDF_DOWNLOAD_TOKEN_SECRET;
      try{
        const claim=verifyDownloadToken(raw,secret?.trim()||'');
        if(claim.productId!==PDF_PACK_PRODUCT_ID)throw Error('Product mismatch');
      }catch{
        // Never grant access from an unsigned claim. The original browser can
        // exchange its saved order + recovery key after PayPal verification.
        const zh=request.headers.get('accept-language')?.toLowerCase().startsWith('zh');
        const locale=zh?'zh':'en';
        const message=zh?'无法验证此链接。请在购买时的浏览器恢复下载，无需再次付款。':'This link could not be verified. Restore the download in the browser you used to pay. Do not pay again.';
        const html=`<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Samurai Sudoku</title><main><h1>Samurai Sudoku</h1><p>${message}</p><p><a href="/${locale}/printable-samurai-sudoku#paid-100-puzzle-pack">${zh?'恢复下载':'Restore download'}</a></p><a href="/${locale}/contact">${zh?'换了设备？联系支持':'Changed devices? Contact support'}</a></main></html>`;
        return new Response(request.method==='HEAD'?null:html,{status:403,headers:{...headers,'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}});
      }
      return new Response(request.method==='HEAD'?null:pack,{headers:{...headers,
        'Content-Type':'application/zip','Content-Length':String(pack.byteLength),'Accept-Ranges':'none',
        'Content-Disposition':'attachment; filename="'+PDF_PACK_DOWNLOAD_FILENAME+'"'}});
    }
    if(!['/api/paypal/orders','/api/paypal/orders/capture'].includes(path))return error(404,'Not found');
    if(request.method!=='POST')return error(405,'POST required');
    if(env.PAYPAL_ENVIRONMENT!==mode||process.env.PAYPAL_ENVIRONMENT!==mode||!isPayPalOrdersConfigured()||!pack.byteLength)return error(503,'Checkout unavailable');
    if(path==='/api/paypal/orders')return order(request);
    const response=await capture(request);
    if(!response.ok)return response;
    const data=await response.json();
    data.downloadUrl=data.downloadUrl.replace('?token=','?token=cf1.');
    return Response.json(data,{headers});
  },
};
}
export default deliveryFor('www.samuraisudoku.net','live');
