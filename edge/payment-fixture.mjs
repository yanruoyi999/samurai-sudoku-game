// Local-only fixture for verify-delivery. Never use this entry point for deployment.
import delivery from './payments.mjs';
const id='TESTORDER000001';
let unit, captured=false;
globalThis.fetch=async (url,options)=>{
  if(url==='https://api-m.paypal.com/v1/oauth2/token')return Response.json({access_token:'fake'});
  const base='https://api-m.paypal.com/v2/checkout/orders';
  if(url===base){
    unit=JSON.parse(options.body).purchase_units[0];
    return Response.json({id},{status:201});
  }
  const taking=url===base+'/'+id+'/capture';
  if(taking){
    if(captured)throw Error('Duplicate capture');
    captured=true;
    unit.payments={captures:[{id:'TESTCAPTURE01',status:'COMPLETED',amount:unit.amount}]};
  }else if(url!==base+'/'+id||options.method!=='GET')throw Error('Unexpected request');
  return Response.json({id,status:captured?'COMPLETED':'APPROVED',purchase_units:[unit]},{status:taking?201:200});
};
export default delivery;
