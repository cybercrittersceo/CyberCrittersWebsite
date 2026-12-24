import { visitorName } from './visitor.js?v=b6601ea259f9';
import { stops } from './tour-stops.js?v=5b7e93e59154';
// Keep text navigation usable even if WebGL or the Three.js CDN fails.
let connect;

export async function mountTour(room) {
  await ready;
  const {createGuide} = await import('./tour-guide.js?v=2b8891f544e9');
  return connect(room,createGuide);
}

const $ = id => document.getElementById(id);
const apps = '.y2k-window:not(.hidden), [role="dialog"]:not(.hidden), #cyber-arcade.on, #attract3d.on, #cyber-pc';

const ready = initialize();
async function initialize() {
  const name = await visitorName().catch(() => 'Guest');
  const key = 'cybercritters_tour:' + name;
  const panel = $('iggy-tour'), launch = $('tour-launch');
  const shortcuts=document.querySelectorAll('[data-iggy-launch]');
  let room,guide,said;
  // Iggy barks once for each new line. Persisted mute toggle & boombox volume zero keep him quiet.
  const yap=new Audio('audio/iggy-bark.mp3?v=2410669fa2e4');
  const BARK_MUTE_KEY='cybercritters_iggy_bark_muted';
  function isBarkMuted(){
    if (window.__iggyBarkMuted === true) return true;
    try { return localStorage.getItem(BARK_MUTE_KEY)==='1'; } catch { return !!window.__iggyBarkMuted; }
  }
  function applyBarkAudioState(muted){
    yap.muted=!!muted;
    yap.volume=muted ? 0 : 0.6;
    if (muted) {
      try { yap.pause(); yap.currentTime=0; } catch {}
    }
  }
  let barkMuted=isBarkMuted();
  window.__iggyBarkMuted=barkMuted;
  applyBarkAudioState(barkMuted);
  function syncMuteBtn(){
    const mb=panel.querySelector('[data-tour="mute-bark"]');
    if(!mb) return;
    mb.setAttribute('aria-pressed', barkMuted ? 'true' : 'false');
    mb.textContent=barkMuted ? 'BARK MUTED' : 'BARK ON';
    mb.title=barkMuted ? 'Unmute Iggy bark sound' : 'Mute Iggy bark sound';
  }
  function toggleBarkMute(){
    barkMuted=!isBarkMuted();
    window.__iggyBarkMuted=barkMuted;
    try { localStorage.setItem(BARK_MUTE_KEY, barkMuted ? '1' : '0'); } catch {}
    applyBarkAudioState(barkMuted);
    syncMuteBtn();
  }
  syncMuteBtn();
  function bark(line){
    if(line===said) return;
    said=line;
    if(isBarkMuted() || $('musicVolume')?.value==='0'){
      applyBarkAudioState(true);
      return;
    }
    applyBarkAudioState(false);
    yap.currentTime=0;
    yap.play().catch(()=>{}); // Browsers block sound before the first click.
  }
  const route=stops;
  const fallback=setTimeout(()=>{if(!guide) draw();},10000);
  connect=(scene,create)=>{
    room=scene;
    guide=create(room,$('tour-pin'),panel,phase);
    clearTimeout(fallback);
    draw();
    sync();
    return guide;
  };
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  let status = saved?.status || 'welcome';
  let index = Math.max(0, route.findIndex(s=>s.id===saved?.stop));
  const completed = new Set(Array.isArray(saved?.completed) ? saved.completed : []);
  const button = action => panel.querySelector('[data-tour="'+action+'"]');
  let suspended = false;
  const active = () => status==='running' || status==='welcome';
  const busy = () => [...document.querySelectorAll(apps)].some(el =>
    el.offsetWidth && el.offsetHeight && !el.classList.contains('blog-window-minimized') &&
    !(el.id==='win-habitat' && status==='welcome'));

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({
        version:1, status, stop:route[index].id, completed:[...completed], updated:Date.now()
      }));
    } catch {} // In-memory progress is enough when storage is blocked.
  }
  function phase(value) {
    const step=route[index];
    const intro=status==='welcome';

    panel.dataset.phase=value;
    $('tour-phase').textContent=intro?'Welcome':value==='text'?'Field guide':
      value==='explain'?'Look here':step.action===false?'Explore':'Your turn';
    button('try').hidden=intro || step.action===false || value!=='interact';
    if(!intro) panel.querySelector('p').textContent=step.text;
  }
  function draw(focus=false,returned=false) {
    const welcome = status==='welcome', step = route[index];
    panel.hidden = !active() || suspended;
    if (!active()) observer.disconnect();
    else observe();
    launch.hidden = !panel.hidden || suspended;
    for(const shortcut of shortcuts) shortcut.hidden=launch.hidden;
    $('iggy-shortcut').querySelector('small').textContent=status==='paused'
      ? 'Resume at stop '+(index+1) : status==='completed' ? 'Replay the guided tour' : 'Start the guided tour';
    launch.textContent = status==='paused' ? '🐶 RESUME TOUR' : '🐶 TOUR WITH IGGY';
    if (panel.hidden) {
      guide?.hide();
      yap.pause();
      if (!suspended) said=null; // Returning from Try it is not a new line.
      if (focus && !launch.hidden) launch.focus();
      return;
    }

    $('tour-count').textContent = welcome ? '' : (index+1)+' / '+route.length;
    $('tour-user').textContent = welcome ? 'Digital Crib' : name;
    panel.querySelector('h2').textContent = welcome ? 'Hey, '+name+'!' : step.title;
    panel.querySelector('p').textContent = welcome ?
      'I’m Iggy-Byte. Want to explore the Digital Crib with me? I’ll show you the games and how to stay safe online.' : step.text;
    const meter = panel.querySelector('progress');
    meter.max = route.length;
    meter.value = welcome ? 0 : index+1;
    button('back').hidden = welcome;
    button('back').disabled = !index;
    if(guide && room.objects.has(step.target)){
      guide.show(step,welcome,returned);
    } else {
      if(guide) { guide.hide(); console.warn('Tour target unavailable',step.target); }
      phase('text');
    }
    button('next').textContent = welcome ? 'Start tour' : index===route.length-1 ? 'Finish' : 'Next';
    button('pause').textContent = welcome ? 'Maybe later' : 'Pause';
    button('skip').textContent = welcome ? 'Skip tour' : 'Skip';
    if (focus) button('next').focus({preventScroll:true});
    panel.scrollTop = 0;
    bark(welcome ? 'welcome' : step.id);
  }
  function change(action) {
    if (action==='mute-bark') { toggleBarkMute(); return; }
    if (action==='try') {
      const step = route[index];
      suspended = true;
      save();
      draw();
      try {
        if (step.action==='floorplan') window.openFloorplan();
        else if (step.action) window.openWindow(step.action);
        else room.objects.get(step.target)?.userData.action();
      } finally { setTimeout(sync,100); }
      return;
    }
    if (action==='start' || (action==='next' && status==='welcome')) {
      if (status!=='paused') { index=0; completed.clear(); }
      status='running';
      window.playSfx?.('guide');
      // The desktop opens this panel by default. Clear the view on opt-in.
      if (!$('win-habitat').classList.contains('hidden')) window.closeWindow('win-habitat');
    } else if (action==='next') {
      completed.add(route[index].id);
      if (index===route.length-1) { status='completed'; window.playSfx?.('guide'); }
      else index++;
    } else if (action==='back') index=Math.max(0,index-1);
    else if (action==='skip') status='skipped';
    else if (action==='close' || action==='pause') status=status==='welcome' ? 'later' : 'paused';
    else return;
    save();
    draw(true);
    sync();
  }
  function sync() {
    if (!active()) return;
    const open = busy();
    if (open===suspended) return;
    suspended=open;
    draw(!open && status==='running',!open);
  }
  // Watch opening/closing windows, including games launched directly in 3D.
  const observer = new MutationObserver(records => {
    if (active() && records.some(r => r.target===document.body ||
        r.target.matches('.y2k-window,[role="dialog"],#cyber-arcade,#attract3d'))) sync();
  });
  function observe() {
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  }
  for(const control of [launch,...shortcuts]) control.addEventListener('click',()=>change('start'));
  if (!panel.dataset.tourBound) {
    panel.dataset.tourBound='1';
    panel.addEventListener('click',e=>{
      const btn=e.target.closest?.('[data-tour]');
      if(!btn || !panel.contains(btn)) return;
      const act=btn.dataset.tour;
      if(act==='mute-bark'){
        e.preventDefault();
        e.stopPropagation();
        toggleBarkMute();
        return;
      }
      change(act);
    });
  }
  document.addEventListener('keydown',e=>{
    if (panel.hidden) return;
    if (e.key==='Escape') { e.stopPropagation(); change('close'); }
    if (panel.contains(e.target) && [' ','Enter'].includes(e.key)) e.stopPropagation();
  });
  if (status==='running') { status='paused'; save(); }
}
