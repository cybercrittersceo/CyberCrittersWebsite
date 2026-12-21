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
console.log('=== NOSE STAYS ATTACHED THROUGH EVERY ANIMATION ===');
console.log('  (distance from nose-tip vertex to nearest muzzle vertex, sampled over time)');
for (const id of ['iggybyte','kodavolt','bramcore','spikenode']) {
  await p.evaluate(i=>window.setCritter3D(i), id);
  await new Promise(r=>setTimeout(r,800));
  const r = await p.evaluate(async ()=>{
    const c = crib3d.__scene.getObjectByName('critter');
    const V = crib3d.__cam.position.clone().constructor;
    let skinned=null; c.traverse(o=>{ if(o.isSkinnedMesh && !skinned) skinned=o; });
    if(!skinned) return {err:'no skinned mesh'};
    const pos = skinned.geometry.attributes.position;
    // the forward-most vertices are the nose; the ring just behind is the muzzle
    // These models are authored facing -Z (Blender +Y -> glTF -Z), so the
    // SNOUT is at MINIMUM z. The first version of this test used maxZ and was
    // therefore measuring the RUMP, which legitimately deforms when the hips
    // and spine move - that is where the bear's phantom "8mm nose slide"
    // came from.
    let maxZ=-1e9, minZ=1e9;
    for(let i=0;i<pos.count;i++){ const z=pos.getZ(i); if(z>maxZ)maxZ=z; if(z<minZ)minZ=z; }
    const noseIdx=[], muzIdx=[];
    for(let i=0;i<pos.count;i++){
      const z=pos.getZ(i);
      if(z < minZ+0.012) noseIdx.push(i);
      else if(z > minZ+0.020 && z < minZ+0.055) muzIdx.push(i);
    }
    if(!noseIdx.length||!muzIdx.length) return {err:'could not isolate nose/muzzle'};
    const sample=()=>{
      const a=new V(), bb=new V();
      skinned.updateMatrixWorld(true);
      // skinned positions: use the bound skeleton
      const get=(i)=>{ const v=new V().fromBufferAttribute(pos,i);
        if(skinned.applyBoneTransform) skinned.applyBoneTransform(i,v); else skinned.boneTransform&&skinned.boneTransform(i,v);
        return v.applyMatrix4(skinned.matrixWorld); };
      let best=1e9;
      const n0=get(noseIdx[0]);
      for(const mi of muzIdx.slice(0,40)) best=Math.min(best, n0.distanceTo(get(mi)));
      return best;
    };
    const out=[];
    for (const act of ['look','sniff','eat','walk','react']) {
      const parts = crib3d.__scene.getObjectByName('critter');
      window.playCritterAction(act==='look'?'pet':act==='sniff'?'train':act==='eat'?'feed':act==='walk'?'train':'pet');
      const ds=[];
      for(let k=0;k<10;k++){ await new Promise(r=>setTimeout(r,140)); ds.push(sample()); }
      const mn=Math.min(...ds), mx=Math.max(...ds);
      out.push(`${act}:${(mx-mn).toFixed(4)}`);
    }
    return {out, nose:noseIdx.length, muz:muzIdx.length};
  });
  if (r.err) { console.log(`  ${id.padEnd(10)} ${r.err}`); continue; }
  const worst = Math.max(...r.out.map(s=>parseFloat(s.split(':')[1])));
  console.log(`  ${id.padEnd(10)} gap variation per clip -> ${r.out.join('  ')}   worst ${worst.toFixed(4)} m -> ${worst<0.004?'ATTACHED':'DETACHING'}`);
}
console.log('  errors:', errs.length?errs.slice(0,3).join(' | '):'none');
await b.close();
