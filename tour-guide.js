import { CircleGeometry, Mesh, MeshBasicMaterial, RingGeometry, Scene, OrthographicCamera, HemisphereLight, DirectionalLight, Box3,
  Box3Helper, Vector3, Vector4 } from 'three';

// Iggy presents from the foreground. Render just his sculpted rig after the
// room, with the same WebGL context, frame clock and a separate portrait lens.
export function createGuide(room,pin,panel,phase) {
  const stage=new Scene(), lens=new OrthographicCamera(-.5,.5,.5,-.5,.01,8);
  const sky=new HemisphereLight(0xfff9fa,0x939dda,1.65);
  const key=new DirectionalLight(0xfff0df,2.3),rim=new DirectionalLight(0x45efff,3.8);
  key.position.set(-2,3,3); rim.position.set(2,2,-2);
  stage.add(sky,key,rim);
  // The speaker stands on a shallow neon plinth, separate from the room floor.
  const base=new Mesh(new CircleGeometry(.226,64),new MeshBasicMaterial({
    color:0x130e31,transparent:true,opacity:.92,depthWrite:false
  }));
  base.scale.y=.117;
  base.position.set(0,.002,-.40);
  const edge=new Mesh(new RingGeometry(.22,.226,64),new MeshBasicMaterial({
    color:0x4ffcff,transparent:true,opacity:.92,depthWrite:false
  }));
  edge.scale.copy(base.scale);
  edge.position.copy(base.position);
  edge.position.z+=.005;
  stage.add(base,edge);
  const viewport=new Vector4(),scissor=new Vector4();
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const pose={action:'idle',blink:0,blinkNext:1,react:0,heading:0,walkT:0};
  const floor={CX:0,CZ:0,R:2,FLOOR:0};
  const box=new Box3(),target=new Vector3(),size=new Vector3(.68,.54,.72);
  const outline=new Box3Helper(box,0x59ffed);
  outline.name='tourOutline';
  outline.material.transparent=true;
  outline.material.depthWrite=false;
  let actor,step,focus,age=0,returned=false,welcome=false,side=1,masked;
  let width,height,bottom,center,ready=false;
  function restore(){
    if(masked && !room.transit()) masked.visible=true;
    masked=null;
  }
  function hide(){
    step=null;
    restore();
    pin.hidden=true;
    outline.removeFromParent();
    panel.classList.remove('presenter');
  }
  function layout(){
    if(!step) return;
    const rect=room.rect();
    if(!rect) return;
    const mobile=innerWidth<760;
    const x=mobile?.5:welcome?.44:side===1?.34:.68;
    center=rect.width*x;
    panel.style.setProperty('--speaker-x',(center+rect.left)+'px');
    const footer=panel.getBoundingClientRect();
    bottom=rect.bottom-footer.top-8;
    height=Math.max(70,Math.min(rect.height*.60,footer.top-rect.top-14,rect.width*.91));
    width=height;
  }
  const observer=new ResizeObserver(layout);
  observer.observe(panel);
  window.addEventListener('resize',layout);
  function show(stop,intro,react){
    if(!actor){
      actor=room.iggy();
      actor.group.name='iggyPresenter';
      stage.add(actor.group);
      lens.position.set(0,0,2);
      const scale=actor.top*.56;
      lens.top=scale; lens.bottom=-scale;
      lens.left=-scale; lens.right=scale;
      lens.position.y=actor.top*.49;
      lens.updateProjectionMatrix();
    }
    step=stop;
    welcome=intro;
    returned=react;
    ready=false;
    age=0;
    focus=stop.id==='train'?room.engine:room.objects.get(stop.target);
    box.setFromObject(focus);
    box.getCenter(target).project(room.camera);
    side=target.x<0?-1:1;
    pin.textContent=step.title;
    pin.hidden=intro||stop.target==='critter';
    outline.visible=!pin.hidden;
    if(!outline.parent) room.scene.add(outline);
    panel.classList.add('presenter');
    phase('explain');
    layout();
  }
  function frame(t,dt){
    if(!step) return;
    const pet=room.pet();
    if(masked && pet.group!==masked) restore();
    if(!room.transit() && pet.id==='iggybyte'){
      masked=pet.group;
      masked.visible=false;
    }
    age+=dt;
    if(!ready && age>.3){ready=true;phase('interact');}
    if(['train','rover','drone'].includes(step.id)){
      focus.getWorldPosition(target);
      target.y+=.16;
      box.setFromCenterAndSize(target,size);
    }
    const rect=room.rect();
    box.getCenter(target).project(room.camera);
    if(rect && !pin.hidden){
      const x=rect.left+(1+target.x)*rect.width/2;
      const y=rect.top+(1-target.y)*rect.height/2;
      pin.classList.toggle('edge',Math.abs(target.x)>1||Math.abs(target.y)>1||Math.abs(target.z)>1);
      pin.dataset.direction=Math.abs(target.x)>Math.abs(target.y)?(target.x<0?'←':'→'):(target.y>0?'↑':'↓');
      pin.style.left=Math.max(96,Math.min(innerWidth-96,x))+'px';
      pin.style.top=Math.max(98,Math.min(innerHeight-85,y))+'px';
    }
    outline.material.opacity=quiet.matches?.72:.69+.17*Math.sin(t*4);
    const gesture=!welcome && !returned && age<1.55;
    const looking=gesture ? side : 0;
    pose.heading+=((quiet.matches ? 0 : looking*.34)-pose.heading)*(1-Math.exp(-dt*5));
    pose.turn=looking*.55;
    pose.pitch=gesture ? (step.id==='train'||step.id==='drone'?-.38:step.id==='rover'?.24:-.08) : -.055;
    pose.sit=age>2.8;
    pose.quiet=quiet.matches;
    pose.excitement=returned?Math.max(0,1.4-age):0;
    pose.signal=gesture||welcome&&age<1.5;
    pose.age=age;
    pose.talking=age<Math.min(10,panel.querySelector('p').textContent.length/16);
    room.pose(t,dt,actor,pose,floor);
    return !!masked;
  }
  function render(renderer){
    if(!step||!height) return;
    renderer.getViewport(viewport);
    renderer.getScissor(scissor);
    const test=renderer.getScissorTest(),auto=renderer.autoClear;
    try {
      renderer.autoClear=false;
      renderer.setViewport(center-width/2,bottom,width,height);
      renderer.setScissor(center-width/2,bottom,width,height);
      renderer.setScissorTest(true);
      renderer.clearDepth();
      renderer.render(stage,lens);
    } finally {
      renderer.setViewport(viewport);
      renderer.setScissor(scissor);
      renderer.setScissorTest(test);
      renderer.autoClear=auto;
    }
  }
  return {show,hide,frame,render};
}
