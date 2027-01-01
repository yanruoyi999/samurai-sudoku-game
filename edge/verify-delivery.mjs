import {unstable_dev} from 'wrangler';
import {createHmac,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const secret=randomBytes(40).toString('hex');
const legacy=randomBytes(40).toString('hex');
const worker=await unstable_dev('edge/payment-fixture.mjs',{
  local:true,config:'wrangler.payments.jsonc',experimental:{disableExperimentalWarning:true},
  vars:{PDF_DOWNLOAD_TOKEN_SECRET:secret,LEGACY_PDF_DOWNLOAD_TOKEN_SECRET:legacy,PAYPAL_ENVIRONMENT:'live',NEXT_PUBLIC_PAYPAL_CLIENT_ID:'test',PAYPAL_CLIENT_SECRET:'dummy'},logLevel:'error'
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
  const body=token.split('.')[1];
  const old=body+'.'+createHmac('sha256',legacy).update(body).digest('base64url');
  assert.equal((await get(old)).status,200);
  assert.equal((await get(token.slice(4))).status,403);
  assert.equal((await get('cf1.'+old)).status,403);
  const host='www.samuraisudoku.net';
  const post=(path,data,origin='https://'+host)=>worker.fetch('https://'+host+'/api/paypal/orders'+path,{
    method:'POST',headers:{Host:host,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  assert.equal((await post('',{},'https://example.org')).status,403);
  const start=await post('',{});
  assert.equal(start.status,201);
  const order=await start.json();
  const confirm=data=>post('/capture',data);
  assert.equal((await confirm({...order,recoverOnly:'false'})).status,400);
  assert.equal((await confirm({...order,recoverOnly:true})).status,409);
  const paid=await confirm(order);
  assert.equal(paid.status,200);
  assert.equal((await paid.json()).newCapture,true);
  assert.equal((await confirm({...order,recoveryKey:'0'.repeat(32),recoverOnly:true})).status,409);
  const recovered=await confirm({...order,recoverOnly:true});
  assert.equal(recovered.status,200);
  const result=await recovered.json();
  assert.equal(result.newCapture,false);
  assert.equal((await get(new URL(result.downloadUrl,url).searchParams.get('token'))).status,200);
  console.log('Pass: isolated keys, simulated create, capture once, recovery and redownload');
  console.log('Pass: exact ZIP, no-store, missing, forged, expired, other product');
}finally{await worker.stop();}
