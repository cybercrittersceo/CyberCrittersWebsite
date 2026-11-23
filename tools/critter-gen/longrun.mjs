import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new',
  args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--disable-dev-shm-usage']});
const p = await b.newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.evaluateOnNewDocument(()=>{try{localStorage.setItem('cybercritters_crib3d_quality','medium');}catch(e){}});
await p.setViewport({width:1100,height:700});
await p.goto('http://localhost:8765/index.html',{waitUntil:'domcontentloaded',timeout:120000});
for(let i=0;i<200;i++){ if(await p.evaluate(()=>!!(window.crib3d&&window.crib3d.ready)))break; await new Promise(r=>setTimeout(r,250)); }
await new Promise(r=>setTimeout(r,2000));

await p.evaluate(()=>{
  window.__mon = (secs)=>new Promise(done=>{
    const c=crib3d.__scene.getObjectByName('critter');
    const bones=[]; c.traverse(o=>{ if(o.isBone) bones.push(o); });
    let prev=null, snaps=0, maxJump=0, frames=0;
    let lastPos={x:c.position.x,z:c.position.z}, dist=0, moving=0;
    const restarts={};          // clip -> times its time went backwards unexpectedly
    const lastTime={};
    const t0=performance.now();
    const tick=()=>{
      const cur=bones.map(b=>b.quaternion.clone());
      if(prev){
        let w=0;
        for(let i=0;i<cur.length;i++){
          const d=Math.min(1,Math.abs(cur[i].dot(prev[i])));
          w=Math.max(w, 2*Math.acos(d)*180/Math.PI);
        }
        maxJump=Math.max(maxJump,w);
        if(w>25) snaps++;
        frames++;
      }
      prev=cur;
      const mv=Math.hypot(c.position.x-lastPos.x, c.position.z-lastPos.z);
      dist+=mv; if(mv>0.0008) moving++;
      lastPos={x:c.position.x,z:c.position.z};
      if(performance.now()-t0 < secs*1000) requestAnimationFrame(tick);
      else done({frames, snaps, maxJump:+maxJump.toFixed(2), dist:+dist.toFixed(2),
                 movingPct:+(moving/Math.max(1,frames)*100).toFixed(0)});
    };
    requestAnimationFrame(tick);
  });
});

console.log('=== 3 MINUTES OF AUTONOMOUS BEHAVIOUR PER ANIMAL ===');
for (const id of ['iggybyte','kodavolt','bramcore','spikenode']) {
  await p.evaluate(i=>window.setCritter3D(i), id);
  await new Promise(r=>setTimeout(r,1200));
  const r = await p.evaluate(()=>window.__mon(180));
  console.log(`  ${id.padEnd(10)} ${r.frames} frames | snaps>25deg: ${r.snaps} | worst jump ${r.maxJump}deg | travelled ${r.dist}m | moving ${r.movingPct}% of the time`);
}
console.log('  errors:', errs.length?[...new Set(errs)].slice(0,3).join(' | '):'none');
await b.close();
