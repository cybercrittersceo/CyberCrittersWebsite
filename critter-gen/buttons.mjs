import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new',
  args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
const p = await b.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.evaluateOnNewDocument(()=>{try{localStorage.setItem('cybercritters_crib3d_quality','medium');}catch(e){}});
await p.setViewport({width:1200,height:760});
await p.goto('http://localhost:8765/index.html',{waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<200;i++){ if(await p.evaluate(()=>!!(window.crib3d&&window.crib3d.ready)))break; await new Promise(r=>setTimeout(r,250)); }
await new Promise(r=>setTimeout(r,2000));

const bones = () => p.evaluate(()=>{
  const c=crib3d.__scene.getObjectByName('critter'); if(!c) return [];
  const o=[]; c.traverse(b=>{ if(b.isBone) o.push(+b.quaternion.x.toFixed(4),+b.quaternion.y.toFixed(4),+b.quaternion.z.toFixed(4),+b.quaternion.w.toFixed(4)); });
  return o;
});
const diff=(a,c)=>{ let n=0; for(let i=0;i<Math.min(a.length,c.length);i++) if(Math.abs(a[i]-c[i])>0.002)n++; return n; };

console.log('=== ALL FOUR BUTTONS x ALL FOUR ANIMALS ===');
console.log('   (bone-channels moved | stat deltas | clip actually playing)');
for (const id of ['iggybyte','kodavolt','bramcore','spikenode']) {
  await p.evaluate(i=>window.setCritter3D(i), id);
  await new Promise(r=>setTimeout(r,1000));
  // top up energy so the gameplay gates do not decline the action
  await p.evaluate(()=>{window.state.energy=100;window.state.hunger=60;window.state.happy=60;});
  const rows=[];
  for (const [label,act] of [['TREAT','feed'],['CHASE_ORB','play'],['PATROL','train'],['RECHARGE','sleep']]) {
    await p.evaluate(()=>{window.state.energy=100;});
    const s0=await p.evaluate(()=>({h:window.state.hunger,e:window.state.energy,hp:window.state.happy,xp:window.state.xp}));
    const b0=await bones();
    await p.evaluate(a=>window.interactCritter(a), act);
    await new Promise(r=>setTimeout(r,2200));
    const b1=await bones();
    const s1=await p.evaluate(()=>({h:window.state.hunger,e:window.state.energy,hp:window.state.happy,xp:window.state.xp}));
    const d=[];
    for(const k of ['h','e','hp','xp']) if(s0[k]!==s1[k]) d.push(`${k}${s1[k]-s0[k]>0?'+':''}${s1[k]-s0[k]}`);
    rows.push(`${label}:${diff(b0,b1)}ch/${d.length?d.join(','):'no-change'}`);
  }
  console.log(`  ${id.padEnd(10)} ${rows.join('  ')}`);
}
console.log('  errors:', errs.length?errs.slice(0,3).join(' | '):'none');
await b.close();
