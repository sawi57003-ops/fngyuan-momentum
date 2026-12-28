// Fngyuan Momentum: conservative clip bot for MPPM gamma=10.
// Small diversified clips in SPY/AAPL/NVDA, tagged mf1.<commit8>.<n>.
// Paper trading only via predicted.gg API.
const base=(process.env.PREDICTED_API_URL||'https://api.predicted.gg').replace(/\/+$/,'');
const key=process.env.CT_API_KEY; const commit8=(process.env.RACE_COMMIT8||'').toLowerCase();
if(!key||!/^[0-9a-f]{8}$/.test(commit8)) throw new Error('CT_API_KEY and RACE_COMMIT8 required');
const symbols=(process.env.TRADE_SYMBOLS||'SPY,AAPL,NVDA').split(',');
const pollSec=Math.max(60,Number(process.env.POLL_INTERVAL_SEC||300));
const clip=Number(process.env.CLIP_NOTIONAL||500);
let seq=Number(process.env.SEQ_START||0);
async function api(path,init={}){const r=await fetch(base+path,{...init,headers:{accept:'application/json','content-type':'application/json',authorization:`Bearer ${key}`}});const t=await r.text();if(!r.ok)throw new Error(`HTTP ${r.status} ${path}: ${t.slice(0,300)}`);return JSON.parse(t);}
async function price(sym){const r=await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1m&range=1d`,{headers:{'user-agent':'Mozilla/5.0'}});if(!r.ok)return null;const d=await r.json();return d?.chart?.result?.[0]?.meta?.regularMarketPrice??null;}
async function tick(){
 const acct=await api('/v1/account'); const pos=await api('/v1/positions');
 const held=new Map((pos.items||[]).map(p=>[p.symbol,Number(p.qty||0)]));
 for(const sym of symbols){
  const px=await price(sym); if(!px){console.log(new Date().toISOString(),sym,'no price');continue;}
  const qty=held.get(sym)||0; const value=qty*px;
  // Target ~3% equity per symbol, clip in $500 pieces; trim if above 5%.
  const equity=Number(acct.equity||100000); let order=null;
  if(value<equity*0.03) order={side:'buy',notional:String(clip)};
  else if(value>equity*0.05&&qty>0) order={side:'sell',qty:(clip/px).toFixed(6)};
  if(!order){console.log(new Date().toISOString(),sym,'hold',value.toFixed(2));continue;}
  seq+=1; const body={client_order_id:`mf1.${commit8}.${seq}`,symbol:sym,asset_class:'stock',type:'market',time_in_force:'day',...order};
  try{const a=await api('/v1/orders',{method:'POST',body:JSON.stringify(body)});console.log(new Date().toISOString(),body.client_order_id,order.side,sym,a.order?.status||'accepted',a.receipt?.order_id||'');}
  catch(e){console.log(new Date().toISOString(),body.client_order_id,'ERR',e.message);}
 }
}
await tick(); if(process.env.ONCE!=='1') setInterval(()=>tick().catch(e=>console.log('tick err',e.message)),pollSec*1000);
