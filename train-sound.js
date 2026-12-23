// A low chug under the room while Packet Express moves. speed() returns 0 when
// braked and 1 at the usual cruise.
const LEVEL=.25;
const COVERS='#cyber-pc:not(.hidden),#cyber-arcade.on,#win-claw:not(.hidden)';
const STORE_KEY='cc_train_sound';

function readEnabled(){
  try { return localStorage.getItem(STORE_KEY)!=='0'; }
  catch(_){ return true; }
}

export function startTrainSound(speed) {
  let enabled=readEnabled();
  const sound={gain:null,source:null,level:0};
  const slider=document.getElementById('musicVolume');
  function wanted(){
    if(!enabled || document.hidden || slider?.value==='0') return 0;
    if(document.body.classList.contains('a3d-open') || document.querySelector(COVERS)) return 0;
    return LEVEL*Math.min(1.15,speed());
  }
  function update(){
    if(!sound.context || !sound.gain || !sound.source) return;
    const level=wanted(), now=sound.context.currentTime;
    if(level!==sound.level) sound.gain.gain.setTargetAtTime(level,now,.25);
    sound.level=level;
    if(level) sound.source.playbackRate.setTargetAtTime(Math.min(1.25,Math.max(.8,.75+.25*speed())),now,.4);
  }
  sound.isEnabled=()=>enabled;
  sound.setEnabled=(on)=>{
    enabled=!!on;
    try { localStorage.setItem(STORE_KEY,enabled?'1':'0'); } catch(_){}
    update();
    return enabled;
  };
  async function start(){
    removeEventListener('click',start,true);
    removeEventListener('keydown',start,true);
    try {
      // Created inside the gesture, because browsers block sound before one.
      const context=new AudioContext();
      const reply=await fetch('audio/train-loop.mp3?v=462f1a8c2cc5');
      if(!reply.ok) return;
      const source=context.createBufferSource(), gain=context.createGain();
      source.buffer=await context.decodeAudioData(await reply.arrayBuffer());
      source.loop=true;
      gain.gain.value=0;
      source.connect(gain).connect(context.destination);
      source.start();
      Object.assign(sound,{gain,source,context});
      // A timer rather than the render loop, which stops in hidden tabs.
      setInterval(update,200);
    } catch(error) { console.warn('Train sound unavailable',error); }
  }
  addEventListener('click',start,true);
  addEventListener('keydown',start,true);
  return sound;
}
