import { launch, newPage } from './harness/cdp.mjs';
import assert from 'node:assert/strict';
const base=process.env.BASE||'http://localhost:8765';
const {browser,close}=await launch({});
const p=await newPage(browser);
const level=(want,label)=>p.waitFor(new Function('return Math.abs(train.gain.gain.value-('+want+'))<.015'),{timeout:6000,label});
try {
  // The sound needs no 3D room, so a light page keeps this quick.
  await p.goto(base+'/faq.html');
  await p.eval(async()=>{
    const {startTrainSound}=await import('/train-sound.js');
    document.body.insertAdjacentHTML('beforeend','<div id="cyber-pc" class="hidden"></div>');
    window.speed=1; window.train=startTrainSound(()=>speed);
  });
  assert.equal(await p.eval(()=>train.gain),null);
  await p.eval(()=>{document.body.click();});
  await p.waitFor(()=>!!train.gain,{timeout:8000,label:'decoded'});
  assert.equal(await p.eval(()=>train.source.loop && train.context.state==='running'),true);
  // Encoder padding would leave a gap on every lap.
  const length=await p.eval(()=>train.source.buffer.duration);
  assert(Math.abs(length-10)<.03,'loop length '+length);
  await level(.25,'moving');
  await p.eval(()=>{speed=0;}); await level(0,'braked');
  await p.eval(()=>{speed=2.3;}); await level(.2875,'capped at hyper');
  await p.eval(()=>{document.querySelector('#cyber-pc').classList.remove('hidden');}); await level(0,'PC open');
  await p.eval(()=>{document.querySelector('#cyber-pc').classList.add('hidden');}); await level(.2875,'PC closed');
  await p.eval(()=>{document.body.classList.add('a3d-open');}); await level(0,'3D game open');
  console.log('Train sound follows speed and stays quiet under apps');
} catch(error) { console.error(error); process.exitCode=1; } finally { await close(); }
process.exit(); // the harness keeps its request timers for three minutes
