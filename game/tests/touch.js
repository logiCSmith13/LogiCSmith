/* Touch check: solves the first gate by tapping on a phone (both ways up) and a tablet, and fails if any control is off screen.
   Run: node game/tests/touch.js [folder for screenshots] */
const path=require('path'),assert=require('assert');let pw;try{pw=require('playwright')}catch(e){pw=require(path.join(require('child_process').execSync('npm root -g').toString().trim(),'playwright'))}
const {chromium}=pw,out=process.argv[2],page='file://'+path.join(__dirname,'..','index.html');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all([['port',390,844],['land',844,390],['tab',1024,768]].map(async([n,w,h])=>{
const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>{console.error(n,e.message);process.exit(1)});
await p.addInitScript(()=>{const t=setInterval(()=>{if(window.FW)FW.manual=true},1)});
await p.goto(page);await p.waitForFunction(()=>window.FW&&FW.test);
const run=n=>p.evaluate(n=>{for(let i=0;i<n;i++)FW.test.tick(1/30);},n);const shot=async k=>{if(!out)return;await p.evaluate(()=>FW.test.render());await p.screenshot({path:`${out}/${n}-${k}.png`});};
const fits=()=>p.evaluate(()=>{const bad=[];document.querySelectorAll('button,#fq,#fdock,.slot,.sheet').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&e.offsetParent!==null&&(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<-1))bad.push(e.id||e.className||e.textContent)});return bad.join()});
await run(40);await shot('title');assert.equal(await fits(),'',n+' title off screen');await p.tap('#go');await run(90);await shot('play');
const tapAt=async(x,y,z)=>{const s=await p.evaluate(([x,y,z])=>{const v=new THREE.Vector3(x,y,z).project(FW.test.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},[x,y,z]);await p.touchscreen.tap(Math.max(20,Math.min(w-20,s[0])),Math.max(70,Math.min(h-20,s[1])));};
for(let k=0;k<20&&await p.evaluate(()=>FW.test.S.embers<3);k++){const o=await p.evaluate(()=>{const q=FW.player.pl.pos;const l=FW.test.ores.filter(o=>o.live&&!o.i).sort((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)-Math.hypot(b.x-q.x,b.z-q.z))[0];return [l.x,l.z]});await tapAt(o[0],.7,o[1]);await run(70);}
const x0=await p.evaluate(()=>FW.player.pl.pos.x+FW.player.pl.pos.z);await p.evaluate(()=>{FW.player.pl.rollCd=0});await p.locator('#b-roll').dispatchEvent('pointerdown');await run(12);assert.equal(await p.evaluate(()=>FW.test.S.embers),3,n+' embers by touch');assert(Math.abs(await p.evaluate(()=>FW.player.pl.pos.x+FW.player.pl.pos.z)-x0)>.5,n+' roll button');await run(30);
for(let k=0;k<6&&await p.evaluate(()=>FW.test.S.mode)!=='forge';k++){const a=await p.evaluate(()=>FW.test.rifts[0].at.toArray());await tapAt(a[0],1,a[2]);await run(80);}
const rr=await p.evaluate(()=>FW.test.rifts[0].rift);for(let i=0;i<rr.rows[0].units;i++)await p.tap('.frow[data-row=a] [data-d="1"]');await p.tap('.frow[data-row=b] [data-d="1"]');await run(60);await shot('build');assert.equal(await fits(),'',n+' forge off screen');
await p.tap('[data-slot=total]');await p.tap('#f-reforge');await run(20);await shot('steps');
for(const st of rr.steps){for(const ch of String(st.a))await p.tap(`#fpad button:text-is("${ch}")`);await p.tap('#fpad .ok');}await run(190);await shot('boon');assert.equal(await p.evaluate(()=>FW.test.S.mode),'boon');assert.equal(await fits(),'',n+' powers off screen');await c.close();}));
console.log('TOUCH_OK');await b.close()})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
