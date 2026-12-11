const { chromium } = require('playwright');
const R=(...a)=>console.log('R '+a.join(' '));
function lum(hex){hex=hex.replace('#','');if(hex.length===3)hex=[...hex].map(c=>c+c).join('');const n=i=>parseInt(hex.substr(i,2),16)/255;const f=c=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;const[r,g,b]=[f(n(0)),f(n(2)),f(n(4))];return 0.2126*r+0.7152*g+0.0722*b;}
function toHex(rgb){const m=(rgb||'').match(/[\d.]+/g);if(!m)return'#808080';return'#'+m.slice(0,3).map(x=>Math.round(+x).toString(16).padStart(2,'0')).join('');}
function ratio(a,b){const L1=lum(toHex(a)),L2=lum(toHex(b));return(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);}
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:'dark'});
  // prime a night preference on the bible origin so the pop-up iframe would inherit it (the bug scenario)
  await ctx.addInitScript(()=>{try{localStorage.setItem('htg.bible.state',JSON.stringify({night:true,nightPick:true}));}catch(e){}});
  const p=await ctx.newPage();
  await p.goto('https://www.heartturnglobal.org/kids/?n='+Date.now(),{waitUntil:'networkidle',timeout:60000});
  await p.waitForTimeout(2000);
  // click the floating Bible button
  const fab=await p.$('.hb-fab, [aria-label*="Bible" i]');
  R('found Bible button:', !!fab);
  if(!fab){await b.close();return;}
  await fab.click();
  await p.waitForTimeout(4000);
  const fr=p.frames().find(f=>/\/bible\//.test(f.url()));
  R('pop-up iframe loaded:', !!fr, fr?fr.url().slice(0,60):'');
  if(!fr){await b.close();return;}
  await fr.waitForTimeout(2500);
  const k=await fr.evaluate(()=>{const el=document.querySelector('.bx-read,.bx-text,.look-kids .bx,.bx')||document.body;const cs=getComputedStyle(el);return{bg:cs.backgroundColor,fg:cs.color,paper:cs.getPropertyValue('--bx-paper').trim(),ink:cs.getPropertyValue('--bx-ink').trim(),cls:el.className};});
  R('POPUP reader:',JSON.stringify(k));
  R('POPUP contrast text-vs-bg:', ratio(k.fg,k.bg!=='rgba(0, 0, 0, 0)'?k.bg:k.paper).toFixed(2),'(need >=4.5)');
  await b.close();
})().catch(e=>{R('ERR',e.message);process.exit(1)});
