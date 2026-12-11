const R=(...a)=>console.log('R '+a.join(' '));
(async()=>{
  const r=await fetch('https://www.heartturnglobal.org/.well-known/assetlinks.json?n='+Date.now());
  const t=await r.text();
  R('status',r.status,'ctype',r.headers.get('content-type'));
  const has=(s)=>t.includes(s);
  R('has Play key 20:EB...', has('20:EB:69:63:60:3D'));
  R('has upload key A2:33...', has('A2:33:E6:C6'));
  R('has amazon 5D:04...', has('5D:04:5C:D0'));
})().catch(e=>{R('ERR',e);process.exit(1)});
