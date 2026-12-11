const { chromium } = require('playwright');
const R=(...a)=>console.log('R '+a.join(' '));
function lum(hex){hex=hex.replace('#','');if(hex.length===3)hex=[...hex].map(c=>c+c).join('');const n=i=>parseInt(hex.substr(i,2),16)/255;const f=c=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;const [r,g,b]=[f(n(0)),f(n(2)),f(n(4))];return 0.2126*r+0.7152*g+0.0722*b;}
function toHex(rgb){const m=(rgb||'').match(/\d+/g);if(!m)return '#808080';return '#'+m.slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join('');}
function ratio(a,b){const L1=lum(toHex(a)),L2=lum(toHex(b));return (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);}
(async()=>{
  const b=await chromium.launch();
  // 1) kids pop-up Bible, night primed, dark device -> must NOT be navy-on-navy
  const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:'dark'});
  await ctx.addInitScript(()=>{try{localStorage.setItem('htg.bible.state',JSON.stringify({night:true,nightPick:true}));}catch(e){}});
  const p=await ctx.newPage();
  await p.goto('https://www.heartturnglobal.org/bible/?look=kids&n='+Date.now(),{waitUntil:'networkidle',timeout:60000});
  await p.waitForTimeout(3000);
  const k=await p.evaluate(()=>{const el=document.querySelector('.bx-read, .bx-text, .look-kids .bx, .bx');if(!el)return{err:'no reader'};const cs=getComputedStyle(el);return{bg:cs.backgroundColor,fg:cs.color,paper:cs.getPropertyValue('--bx-paper').trim(),ink:cs.getPropertyValue('--bx-ink').trim(),cls:el.className};});
  R('KIDS pop-up reader:',JSON.stringify(k));
  if(k.paper&&k.ink)R('KIDS contrast paper/ink:',ratio(k.paper,k.ink).toFixed(2),'(need >=4.5)');
  await ctx.close();
  // 2) app-mode search input on dark device -> typed text readable in white bubble
  const ctx2=await b.newContext({viewport:{width:390,height:844},colorScheme:'dark'});
  const p2=await ctx2.newPage();
  await p2.goto('https://www.heartturnglobal.org/bible/?app=1&n='+Date.now(),{waitUntil:'networkidle',timeout:60000});
  await p2.waitForTimeout(2500);
  const s=await p2.evaluate(()=>{const i=document.querySelector('.bx-find input, input[type=search], #bxQ, .bx-find input[type=text]');if(!i)return{err:'no search input found'};const cs=getComputedStyle(i);return{bg:cs.backgroundColor,fg:cs.color,caret:cs.caretColor};});
  R('SEARCH input:',JSON.stringify(s));
  if(s.bg&&s.fg)R('SEARCH contrast text/bg:',ratio(s.fg,s.bg).toFixed(2),'(need >=4.5)');
  await b.close();
})().catch(e=>{R('ERR',e.message);process.exit(1)});
