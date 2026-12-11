const R=(...a)=>console.log('R '+a.join(' '));
(async()=>{
  const sw=await (await fetch('https://www.heartturnglobal.org/bible/sw.js?n='+Date.now())).text();
  R('sw version:', (sw.match(/v3-2[0-9][0-9]/)||['?'])[0]);
  const css=await (await fetch('https://www.heartturnglobal.org/bible/bible.css?n='+Date.now())).text();
  R('bible.css has color-scheme:light:', /color-scheme:\s*light/.test(css));
  R('bible.css bx-find input uses bx-ink:', /\.bx-find input[^}]*var\(--bx-ink\)/s.test(css) || /bx-find[\s\S]{0,200}--bx-ink/.test(css));
  const lk=await (await fetch('https://www.heartturnglobal.org/bible/look-kids.css?n='+Date.now())).text();
  R('look-kids.css pins --bx-paper (light):', /--bx-paper/.test(lk), 'sample:', (lk.match(/--bx-paper:\s*#[0-9a-fA-F]+/)||['none'])[0]);
})().catch(e=>{R('ERR',e.message);process.exit(1)});
