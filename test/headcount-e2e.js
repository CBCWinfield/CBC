'use strict';
// Head count: admin page, PIN page, totals, remembered phones. Usage: BASE=http://localhost:3100 node test/headcount-e2e.js
const assert=require('node:assert');const BASE=process.env.BASE||'http://localhost:3100';
class B{constructor(){this.c={}}async go(p,o={}){const r=await fetch(BASE+p,{redirect:'manual',...o,headers:{...(o.headers||{}),Cookie:Object.entries(this.c).map(([k,v])=>k+'='+v).join('; ')}});for(const s of r.headers.getSetCookie()){const[kv]=s.split(';');const i=kv.indexOf('=');const k=kv.slice(0,i),v=kv.slice(i+1);if(v)this.c[k]=v;else delete this.c[k]}const body=await r.text();const m=/name="csrf-token" content="([^"]+)"/.exec(body)||/name="_csrf" value="([^"]+)"/.exec(body);if(m)this.csrf=m[1];return{status:r.status,location:r.headers.get('location'),body}}
async post(p,d){if(!this.csrf)await this.go('/');const b=new URLSearchParams();b.append('_csrf',this.csrf);for(const[k,v]of Object.entries(d))b.append(k,v);return this.go(p,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:b})}
async follow(r){while(r.location)r=await this.go(r.location);return r}}
(async()=>{
 const a=new B();await a.go('/login');let r=await a.post('/login',{email:'centralbaptistchurchcalendar@gmail.com',password:'testpass123'});assert.ok(r.location);
 r=await a.go('/checkin/count?service=sunday');assert.strictEqual(r.status,200,r.body.slice(0,300));assert.match(r.body,/Head count/);assert.match(r.body,/No PIN yet/);assert.doesNotMatch(r.body,/hc-teens/);
 r=await a.go('/checkin/count?service=wednesday');assert.match(r.body,/hc-teens/);assert.match(r.body,/hc-little/);
 const sun=/name="date" value="([^"]+)"/.exec((await a.go('/checkin/count?service=sunday')).body)[1];
 r=await a.follow(await a.post('/checkin/count',{service:'sunday',date:sun,adults:'84',kids:'23'}));assert.match(r.body,/Total <strong>107<\/strong>/);
 const wed=/name="date" value="([^"]+)"/.exec((await a.go('/checkin/count?service=wednesday')).body)[1];
 r=await a.follow(await a.post('/checkin/count',{service:'wednesday',date:wed,adults:'40',kids:'15',teens:'9',little:'6'}));assert.match(r.body,/Total <strong>70<\/strong>/);
 assert.match(r.body,/Wednesday average/);
 r=await a.go('/checkin/attendance');assert.strictEqual(r.status,200);assert.match(r.body,/Week of/);assert.match(r.body,/<strong>107<\/strong>/);assert.match(r.body,/<strong>70<\/strong>/);
 r=await a.go('/checkin/attendance.csv');assert.match(r.body,/Date,Service,Adults,Kids,Teens,Infants and toddlers,Total,Entered by/);assert.match(r.body,/Sunday,84,23,,,107/);assert.match(r.body,/Wednesday,40,15,9,6,70/);
 r=await a.go('/checkin/admin');assert.match(r.body,/href="\/checkin\/count"/);
 // public page
 const p=new B();r=await p.go('/count');assert.match(r.body,/isn’t turned on yet/);
 await a.follow(await a.post('/checkin/count/pin',{pin:'4321'}));
 r=await p.go('/count');assert.match(r.body,/name="pin"/);
 r=await p.follow(await p.post('/count/pin',{pin:'1111'}));assert.match(r.body,/isn’t right/);
 r=await p.post('/count',{service:'sunday',date:sun,adults:'1',kids:'1'});r=await p.follow(r);assert.match(r.body,/name="pin"/);
 r=await p.follow(await p.post('/count/pin',{pin:'4321'}));assert.match(r.body,/Total for Sunday/);assert.match(r.body,/value="84"/);
 r=await p.follow(await p.post('/count',{service:'sunday',date:sun,adults:'90',kids:'25'}));assert.match(r.body,/Total <strong>115<\/strong>/);
 const fresh=new B();fresh.c={cbc_count:p.c.cbc_count};r=await fresh.go('/count');assert.match(r.body,/Total for Sunday/,'remembered without session');
 await a.follow(await a.post('/checkin/count/pin',{pin:'9999'}));r=await fresh.go('/count');assert.match(r.body,/name="pin"/,'new PIN locks old phones');
 r=await p.go('/checkin/count');assert.ok((r.status>=300&&r.status<400&&/login/.test(r.location))||r.status===403,'public user cannot open admin: '+r.status);
 console.log('ALL OK');process.exit(0)})().catch(e=>{console.error(e.message);process.exit(1)});
