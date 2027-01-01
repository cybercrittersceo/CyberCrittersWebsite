import { launch, newPage, sleep } from './harness/cdp.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stops } from '../tour-stops.js';

const base = process.env.BASE || 'http://127.0.0.1:8765';
const {browser,close}=await launch({gpu:true});
const p=await newPage(browser);
const send=(method,params)=>browser.send(method,params,p.sessionId);
const shot=async name=>{
  await sleep(450);
  if(process.env.SHOTS) await p.screenshot(process.env.SHOTS+'/'+name+'.png');
};
const click=action=>p.eval(a=>{
  const b=document.querySelector(a==='launch'?'#tour-launch':'[data-tour="'+a+'"]');
  if (!b.offsetWidth || b.disabled) throw Error('Unavailable '+a);
  b.click();
},action);
const title=()=>p.eval(()=>document.querySelector('#iggy-tour h2').textContent);
const ready=()=>p.waitFor(()=>window.crib3d?.ready &&
  document.querySelector('#crib3dLoader').style.display==='none' &&
  document.querySelector('#tour-launch').textContent.includes('🐶') &&
  document.querySelector('#iggy-tour progress').max>1,{timeout:90000,label:'guide'});
const visible=()=>p.waitFor(()=>!document.querySelector('#iggy-tour').hidden,{label:'dialogue'});
const record=()=>p.eval(()=>JSON.parse(localStorage.cybercritters_anon_identity));
const memory=()=>p.eval(()=>JSON.parse(localStorage['cybercritters_tour:'+JSON.parse(localStorage.cybercritters_anon_identity).name]));
try {
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`{
    window.barks=0;
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      if(this.src.includes('iggy-bark')){barks++;window.yap=this;}
      return play.call(this);
    };
    const real=window.fetch;window.signups=0;
    window.confirm=()=>true;
    let body='Original comment';
    const articleId=new URL(location).searchParams.get('id');
    window.fetch=async(url,...rest)=>{
      const reply=obj=>new Response(JSON.stringify(obj));
      if(String(url).includes('hn.algolia.com'))return reply({hits:[]});
      if(String(url).includes('identitytoolkit.googleapis.com')){signups++;return reply({localId:'test-owner',idToken:'test',refreshToken:'test'})}
      if(String(url).includes('securetoken.googleapis.com'))return reply({user_id:'test-owner',id_token:'test',refresh_token:'test'});
      if(String(url).includes('firestore.googleapis.com')){
        const fields={articleId,body,author:'Reader',authorKey:'test-owner',isoDate:new Date().toISOString()};
        return reply(body?[{document:{name:'comments/saved',fields:Object.fromEntries(
          Object.entries(fields).map(([k,stringValue])=>[k,{stringValue}]))}}]:[]);
      }
      if(url==='/api/comments'){
        const payload=JSON.parse(rest[0].body);
        if(payload.id!=='saved'||rest[0].headers.Authorization!=='Bearer test')throw Error('Wrong owner');
        body=payload.action==='delete'?'':payload.body;
        return reply({ok:true});
      }
      if(String(url).includes('/api/admin-auth'))return reply({authenticated:false});
      return real(url,...rest);
    };
  }`});
  await p.goto(base+'/');
  await ready(); await visible();
  const user=await record();
  assert((await title()).includes(user.name));
  assert.equal(await p.eval(()=>signups),0);
  await shot('welcome');
  // Iggy barks but never speaks: no Voice control, and no speech API in the bundle.
  // Clicking nothing here on purpose - the welcome state matters to the
  // 'later' assertion just below.
  assert.equal(await p.eval(()=>document.querySelectorAll('[data-tour=voice]').length),0);
  assert.equal(await p.eval(()=>document.querySelectorAll('#iggy-tour [aria-pressed]').length),0);
  await click('pause');
  assert.equal((await memory()).status,'later');
  await p.goto(base+'/');
  await p.waitFor(()=>window.crib3d?.ready && !document.querySelector('#tour-launch').hidden,{timeout:90000});
  assert.equal(await p.eval(()=>document.querySelector('#iggy-tour').hidden),true);
  await click('launch');
  await visible();
  assert.deepEqual(await p.eval(()=>[...crib3d.objects.keys()]).then(keys=>stops.filter(s=>!keys.includes(s.target))),[]);
  assert.equal(await p.eval(()=>document.querySelector('#iggy-tour progress').max),stops.length);
  const snapshot=()=>p.eval(()=>[crib3d.__cam.position.toArray(),state.activeCritterId,state.bitz]);
  const before=await snapshot();
  await sleep(750);
  await shot('presenter');
  const roster=readFileSync('crib.js','utf8').split('const CRITTER_DB = [')[1].split('        ];')[0];
  const names=[...roster.matchAll(/name: '([^']+)'/g)].map(m=>m[1]);
  assert.equal(names.length,6);
  for(const name of names) assert(stops.map(s=>s.text).join(' ').toUpperCase().includes(name));
  assert.equal(await p.eval(()=>navigator.serviceWorker.ready.then(r=>!!r.active)),true);
  assert.equal(await p.eval(()=>barks),1);
  await click('next'); await click('back');
  assert.equal(await p.eval(()=>barks),3);
  await p.waitFor(()=>yap.ended,{label:'bark heard to the end'});
  assert.equal(await title(),stops[0].title);
  await click('pause'); assert.equal((await memory()).status,'paused');
  await p.goto(base+'/');
  await p.waitFor(()=>window.crib3d?.ready && document.querySelector('#tour-launch').textContent.includes('RESUME'),{timeout:90000});
  await click('launch');
  let expectedBalance=before[2];
  await p.eval(async()=>{
    const {Vector4}=await import('three');
    // Inspect the live render pass without modifying the scene or camera.
    const room=crib3d.__scene;
    window.guideFrames=[];
    const update=room.onBeforeRender;
    room.onBeforeRender=function(renderer,...args){
      update.call(room,renderer,...args);
      if(renderer.sampled) return;
      renderer.sampled=true;
      const render=renderer.render;
      renderer.render=function(scene,camera){
        const actor=scene.children.find(o=>o.name==='iggyPresenter');
        if(actor && guideFrames.length<200){
          const frame={size:renderer.getViewport(new Vector4()).w,x:actor.position.x,z:actor.position.z,yaw:actor.rotation.y};
          const rotations=[];
          actor.traverse(m=>{if(m.isGroup)rotations.push(m.rotation.x,m.rotation.y);});
          guideFrames.push({...frame,rotations});
        }
        return render.call(this,scene,camera);
      };
    };
  });
  const firstUse={desk:10,rover:15,train:15,ball:20};
  for (let i=0;i<stops.length;i++) {
    const s=stops[i];
    assert.equal(await title(),s.title);
    await p.waitFor(()=>document.querySelector('#iggy-tour').dataset.phase==='interact',
          {timeout:10000,label:'present '+s.id});
    assert.equal(await p.eval(()=>crib3d.__scene.getObjectByName('tourOutline').visible),s.target!=='critter');
    if (s.id==='crew') {
      await p.eval(()=>setCritter3D('kodavolt'));
      await p.waitFor(()=>guideFrames.length>8);
      assert(await p.eval(()=>crib3d.objects.get('critter').visible));
      await shot('companion');
      await p.eval(()=>setCritter3D('iggybyte'));
    }
    if(s.id==='pc') {
      await shot('highlight');
      await click('try');
      await p.waitFor(()=>document.body.classList.contains('pc-open'));
      await shot('desktop');
      await p.waitFor(()=>!!document.querySelector('#cyber-pc:not(.booting)'));
      await p.eval(()=>closeCyberPC());
      await visible();
    }
    if(s.id==='arcade'){
      const beforeTry=await p.eval(()=>barks);
      await shot('controls');
      await click('try');
      await p.waitFor(()=>document.querySelector('#cyber-arcade.on') && document.querySelector('#iggy-tour').hidden);
      await shot('demo');
      await p.eval(()=>CyberArcade.close());
      await visible();assert.equal(await title(),s.title);
      assert.equal(await p.eval(()=>barks),beforeTry);
      await shot('resumed');
    }
    if(s.id==='train'){
      await click('try');
      await visible();
    } else if(s.action!==false && !['pc','arcade'].includes(s.id)){
      console.log('Opening',s.id);
      await click('try');
      await p.waitFor(()=>document.querySelector('#iggy-tour').hidden &&
        !!document.querySelector('.y2k-window:not(.hidden),[role=dialog]:not(.hidden),#cyber-arcade.on,#attract3d.on'),{timeout:5000,label:s.id});
      await p.eval(()=>{
        if(document.querySelector('#cyber-arcade.on')) CyberArcade.close();
        if(document.querySelector('#attract3d.on')) closeAttraction3D();
        for(const w of document.querySelectorAll('.y2k-window:not(.hidden)')) closeWindow(w.id);
        if(!document.querySelector('#pixelAndroidModal').classList.contains('hidden')) closePixelAndroidModal();
        if(!document.querySelector('#pcSpecsModal').classList.contains('hidden')) closePcSpecsModal();
        for(const w of document.querySelectorAll('[role=dialog]:not(.hidden)')) w.querySelector('button').click();
      });
      await visible();
      if(s.id==='rover'){
        // The normal rover handler pays once. A repeat must never pay again.
        assert.equal((await snapshot())[2],expectedBalance+15);
        await p.waitFor(()=>document.querySelector('#iggy-tour').dataset.phase==='interact');
        await click('try');
        await p.eval(()=>closeRoverCommand());
        await visible();
        assert.equal((await snapshot())[2],expectedBalance+15);
      }
    }
    expectedBalance+=firstUse[s.id]||0;
    assert.equal((await snapshot())[2],expectedBalance,s.id+' balance');
    if(s.id==='done')await shot('completion');
    await click('next');
  }
  assert.deepEqual(await snapshot(),[before[0],before[1],expectedBalance]);
  assert.equal((await memory()).status,'completed');
  const frames=await p.eval(()=>guideFrames);
  assert(frames.every(f=>f.x===0 && f.z===0 && f.size>300));
  assert(frames.some(f=>f.rotations.some((v,i)=>Math.abs(v-frames[0].rotations[i])>.05)));
  console.log('Stationary animated presenter verified',frames.length,'frames',stops.length,'stops');
  assert(await p.eval(()=>!crib3d.__scene.getObjectByName('tourIggy') && crib3d.objects.get('critter').visible));
  const article=JSON.parse(readFileSync('data/articles.json'))[0];
  await p.goto(base+'/article.html?id='+encodeURIComponent(article.id));
  await p.waitFor(()=>!!document.querySelector('.article-comments-identity'));
  assert((await p.eval(()=>document.querySelector('.article-comments-identity').textContent)).includes(user.name));
  await p.waitFor(()=>!!document.querySelector('.article-comment-badge'));
  await p.eval(()=>{
    document.querySelector('.article-comment-menu-toggle').click();
    document.querySelector('.article-comment-menu-item').click();
    document.querySelector('.article-comment-edit-form textarea').value='Edited comment';
    document.querySelector('.article-comment-edit-save').click();
  });
  await p.waitFor(()=>document.querySelector('.article-comment-body')?.textContent==='Edited comment');
  await p.eval(()=>{
    document.querySelector('.article-comment-menu-toggle').click();
    document.querySelector('.article-comment-menu-item--danger').click();
  });
  await p.waitFor(()=>!document.querySelector('.article-comment-body'));
  assert.equal((await record()).key,'test-owner');
  assert.equal(await p.eval(()=>signups),1);
  await p.goto(base+'/');
  await p.waitFor(()=>window.crib3d?.ready && !document.querySelector('#tour-launch').hidden,{timeout:90000});
  await shot('returning');
  assert.equal((await record()).name,user.name);
  assert.equal((await record()).key,'test-owner');
  assert.equal(await p.eval(()=>signups),0);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await p.setViewport({width:390,height:844,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await sleep(600);
  await click('launch');
  await visible();await shot('mobile');
  const tap=async action=>{
    const point=await p.eval(a=>{
      const b=document.querySelector('[data-tour="'+a+'"]').getBoundingClientRect();
      return {x:b.left+b.width/2,y:b.top+b.height/2};
    },action);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await sleep(250);
  };
  const position=()=>p.eval(()=>crib3d.objects.get('critter').position.toArray().filter((_,i)=>i!==1));
  const still=await position();
  await tap('next');assert.equal(await title(),stops[1].title);
  assert.deepEqual(await position(),still);
  await p.waitFor(()=>!document.querySelector('[data-tour=try]').hidden);
  await tap('try');
  await p.waitFor(()=>!document.querySelector('#win-habitat').classList.contains('hidden'));
  await p.eval(()=>closeWindow('win-habitat'));
  await visible();
  await tap('back');assert.equal(await title(),stops[0].title);
  await tap('pause');assert.equal((await memory()).status,'paused');
  await click('launch');await visible();
  await tap('close');assert.equal((await memory()).status,'paused');
  await click('launch');await visible();
  await tap('skip');assert.equal((await memory()).status,'skipped');
  assert.deepEqual(p.errors.filter(e=>!e.includes('Failed to load resource')),[]);
  console.log('Shared comment identity, returning visitor and mobile replay passed');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    const context=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.includes('webgl')?null:context.call(this,type,...args);
    }
  `});
  await p.goto(base+'/');
  await p.waitFor(()=>!document.querySelector('#tour-launch').hidden,{timeout:25000,label:'text fallback'});
  await click('launch');
  for(const step of stops){
    assert.equal(await title(),step.title);
    assert.equal(await p.eval(()=>document.querySelector('#iggy-tour p').textContent),step.text);
    await click('next');
  }
  console.log('All 39 explanations accessible without WebGL');
} catch(e) {
  console.log(p.errors.slice(-8),p.logs.slice(-3),await title());
  await shot('failure');
  throw e;
} finally {await close()}
process.exit(); // the harness keeps its request timers for three minutes
