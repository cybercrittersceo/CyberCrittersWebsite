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

// per-frame bone sampler: a SNAP is a frame-to-frame jump far above the median
await p.evaluate(()=>{
  window.__rec = null;
  window.__startRec = ()=>{
    const c=crib3d.__scene.getObjectByName('critter');
    const bones=[]; c.traverse(o=>{ if(o.isBone) bones.push(o); });
    const rec={bones, prev:null, deltas:[], stop:null};
    const tick=()=>{
      const cur=bones.map(bn=>bn.quaternion.clone());
      if(rec.prev){
        let worst=0;
        for(let i=0;i<cur.length;i++){
          const d=Math.min(1,Math.abs(cur[i].dot(rec.prev[i])));
          worst=Math.max(worst, 2*Math.acos(d)*180/Math.PI);
        }
        rec.deltas.push(worst);
      }
      rec.prev=cur;
      rec.raf=requestAnimationFrame(tick);
    };
    rec.raf=requestAnimationFrame(tick);
    window.__rec=rec;
  };
  window.__stopRec = ()=>{
    const r=window.__rec; if(!r) return null;
    cancelAnimationFrame(r.raf);
    const d=r.deltas.slice().sort((a,b)=>a-b);
    if(!d.length) return null;
    const med=d[Math.floor(d.length/2)], p99=d[Math.floor(d.length*0.99)], mx=d[d.length-1];
    const snaps=r.deltas.filter(v=>v>25).length;   // absolute: a real snap is a big single-frame jump
    return {frames:r.deltas.length, median:+med.toFixed(3), p99:+p99.toFixed(2), max:+mx.toFixed(2), snaps};
  };
});

console.log('=== PER-FRAME BONE MOTION: snap detection (worst bone jump between frames) ===');
for (const id of ['iggybyte','kodavolt','bramcore','spikenode']) {
  await p.evaluate(i=>window.setCritter3D(i), id);
  await new Promise(r=>setTimeout(r,900));
  // force the previously-broken states
  await p.evaluate(()=>{ window.__startRec(); });
  await p.evaluate(()=>window.interactCritter('sleep'));   // RECHARGE -> rest/sleep poses
  await new Promise(r=>setTimeout(r,9000));
  const r1 = await p.evaluate(()=>window.__stopRec());
  await p.evaluate(()=>{ window.__startRec(); });
  await p.evaluate(()=>window.interactCritter('train'));   // PATROL -> walking
  await new Promise(r=>setTimeout(r,8000));
  const r2 = await p.evaluate(()=>window.__stopRec());
  const fmt=(r,l)=>`${l} med ${r.median}deg p99 ${r.p99} max ${r.max} snaps ${r.snaps}`;
  console.log(`  ${id.padEnd(10)} ${fmt(r1,'rest:')}  |  ${fmt(r2,'walk:')}`);
}
console.log('  errors:', errs.length?errs.slice(0,3).join(' | '):'none');
await b.close();
