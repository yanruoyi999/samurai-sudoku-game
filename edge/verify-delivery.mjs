import {unstable_dev} from 'wrangler';
import {createHmac,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const secret=randomBytes(40).toString('hex');
const worker=await unstable_dev('edge/payments.mjs',{
  local:true,config:'wrangler.payments.jsonc',experimental:{disableExperimentalWarning:true},
  vars:{PDF_DOWNLOAD_TOKEN_SECRET:secret},logLevel:'error'
});
try{
  const url='https://www.samuraisudoku.net/api/download/pdf-pack';
  const create=(productId,seconds)=>{
    const body=Buffer.from(JSON.stringify({orderId:'example',captureId:'example',productId,exp:Math.floor(Date.now()/1000)+seconds})).toString('base64url');
    return 'cf1.'+body+'.'+createHmac('sha256',secret).update(body).digest('base64url');
  };
  const product='samurai-sudoku-100-pack-v1';
  const token=create(product,90);
  const get=t=>worker.fetch(url+'?token='+t,{headers:{Host:'www.samuraisudoku.net'}});
  const ok=await get(token);
  assert.equal(ok.status,200);
  assert.match(ok.headers.get('cache-control'),/private, no-store/);
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()),readFileSync('private-assets/samurai-sudoku-100-puzzle-pack.zip'));
  for(const t of ['',token+'x',create(product,-1),create('other',90)])assert.equal((await get(t)).status,403);
  console.log('Pass: exact ZIP, no-store, missing, forged, expired, other product');
}finally{await worker.stop();}
