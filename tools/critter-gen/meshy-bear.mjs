// Turns the bare Meshy sculpt into the site's rigged, painted Bram-Core.
//   npm i --no-save meshoptimizer   (build-time only; also needs ffmpeg)
//   node tools/critter-gen/meshy-bear.mjs <meshy.glb> models/critters/bramcore-meshy.glb
// Then refresh the ?v= tokens: MESHY_MODELS -> meshy-critters.js -> crib3d.js -> index.html
import fs from 'fs';import os from 'os';import path from 'path';import zlib from 'zlib';import {execFileSync} from 'child_process';import {shape} from './meshy-shape.mjs';
const [,,src='raw.glb',out='bram.glb']=process.argv,{P,F,A,ss}=await shape(src),N=P.length/3,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bram-'));
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
// ---------- normals
const Nn=new Float32Array(P.length);
for(let i=0;i<F.length;i+=3){const[a,b,c]=[3*F[i],3*F[i+1],3*F[i+2]],u=[0,1,2].map(k=>P[b+k]-P[a+k]),v=[0,1,2].map(k=>P[c+k]-P[a+k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const q of[a,b,c])for(let k=0;k<3;k++)Nn[q+k]+=n[k]}
for(let i=0;i<Nn.length;i+=3){const l=Math.hypot(Nn[i],Nn[i+1],Nn[i+2])||1;for(let k=0;k<3;k++)Nn[i+k]/=l}
// ---------- joints. Names match the parts animateRig() drives.
const J=[['body',-1,0,0,0],['neck',0,0,.92,.12],['head',1,0,1.06,.24],['jaw',2,0,1.02,.52],['ear0',2,-.33,1.44,.25],['ear1',2,.33,1.44,.25]];
[[-.29,.6,.2],[.29,.6,.2],[-.29,.62,-.62],[.29,.62,-.62]].forEach(([x,y,z],i)=>{const b=J.length,f=i<2;J.push(['hip'+i,0,x,y,z],['knee'+i,b,x,.37,f?.2:-.68],['paw'+i,b+1,x,.15,f?.2:-.76])});
J.push(['tail',0,0,.95,-.7]);const id=Object.fromEntries(J.map((j,i)=>[j[0],i]));
const mouth=ax=>1.02+.05*(ax/.19)**2;
let W=Array.from({length:N},(_,i)=>{const x=P[3*i],y=P[3*i+1],z=P[3*i+2],w=new Float32Array(J.length);
 const d=(z+.05)*.47+(y-1.17)*.88,hd=ss(-.05,.11,d),nk=ss(-.17,.02,d)*(1-hd);let rest=1-hd-nk;
 let h=hd;const s=x<0?0:1,ax=Math.abs(x);
 const er=hd*ss(.02,.12,((ax-.33)*.55+(y-1.46)*.75))*ss(.60,.45,z)*ss(-.02,.08,z);w[id['ear'+s]]=er;h-=er;
 const jw=h*ss(.016,-.03,y-mouth(Math.min(ax,.22)))*ss(.5,.68,z)*ss(.34,.2,ax);w[id.jaw]=jw;h-=jw;w[id.head]=h;w[id.neck]=nk;
 const tl=rest*ss(-.66,-.76,z)*ss(.80,.88,y)*ss(.24,.16,ax);w[id.tail]=tl;rest-=tl;
 const lg=rest*ss(.78,.46,y)*ss(.01,.13,ax),fr=ss(-.14,0,z),bk=ss(-.24,-.42,z);
 for(const[k,m]of[[s,fr],[s+2,bk]]){const l=lg*m,kn=ss(.45,.27,y),pw=ss(.22,.10,y);w[id['hip'+k]]=l*(1-kn);w[id['knee'+k]]=l*kn*(1-pw);w[id['paw'+k]]=l*kn*pw;rest-=l}
 w[id.body]=Math.max(0,rest);return w});
for(let it=0;it<5;it++)W=W.map((w,i)=>{const o=new Float32Array(w.length);for(const v of A[i])for(let k=0;k<o.length;k++)o[k]+=W[v][k]/A[i].length;for(let k=0;k<o.length;k++)o[k]=(o[k]+w[k])/2;return o});
// ---------- unwrap: grow heightfield charts, seen along the six axes
const T=F.length/3,FN=[],lab=new Int8Array(T);
for(let t=0;t<T;t++){const n=[0,1,2].map(k=>Nn[3*F[3*t]+k]+Nn[3*F[3*t+1]+k]+Nn[3*F[3*t+2]+k]);FN.push(n);let b=-9;for(let a=0;a<3;a++)for(const g of[1,-1])if(n[a]*g>b){b=n[a]*g;lab[t]=a*2+(g<0)}}
const em=new Map();for(let t=0;t<T;t++)for(let k=0;k<3;k++){const a=F[3*t+k],b=F[3*t+(k+1)%3],q=a<b?a*N+b:b*N+a;em.has(q)?em.get(q).push(t):em.set(q,[t])}
const nb=Array.from({length:T},()=>[]);for(const v of em.values())if(v.length===2){nb[v[0]].push(v[1]);nb[v[1]].push(v[0])}
for(let it=0;it<12;it++)for(let t=0;t<T;t++){const c=new Array(6).fill(0);nb[t].forEach(o=>c[lab[o]]++);const m=c.indexOf(Math.max(...c));if(c[m]>=2){const a=m>>1,g=m&1?-1:1;if(FN[t][a]*g/3>.25)lab[t]=m}}
const UVax=[[2,1],[0,2],[0,1]],ch=new Int32Array(T).fill(-1),charts=[],RES=90;
for(let t0=0;t0<T;t0++){if(ch[t0]>=0)continue;const L=lab[t0],a=L>>1,[u,v]=UVax[a],occ=new Map(),tr=[],st=[t0],c=charts.length;ch[t0]=c;
 while(st.length){const t=st.shift(),vs=[0,1,2].map(k=>3*F[3*t+k]),cx=Math.floor((P[vs[0]+u]+P[vs[1]+u]+P[vs[2]+u])/3*RES),cy=Math.floor((P[vs[0]+v]+P[vs[1]+v]+P[vs[2]+v])/3*RES),dp=(P[vs[0]+a]+P[vs[1]+a]+P[vs[2]+a])/3,k=cx*1e4+cy;
  if(occ.has(k)&&Math.abs(occ.get(k)-dp)>.06){ch[t]=-1;continue}occ.set(k,dp);tr.push(t);for(const o of nb[t])if(ch[o]<0&&lab[o]===L){ch[o]=c;st.push(o)}}
 if(!tr.length){ch[t0]=c;tr.push(t0)}
 let b=[9,9,-9,-9];for(const t of tr)for(let k=0;k<3;k++){const q=3*F[3*t+k];b=[Math.min(b[0],P[q+u]),Math.min(b[1],P[q+v]),Math.max(b[2],P[q+u]),Math.max(b[3],P[q+v])]}
 charts.push({tr,u,v,b,w:b[2]-b[0],h:b[3]-b[1]})}
const SZ=2048,PAD=5,ord=[...charts].sort((a,b)=>b.h-a.h);
const pack=s=>{let x=PAD,y=PAD,r=0;for(const c of ord){const w=Math.ceil(c.w*s)+2*PAD,h=Math.ceil(c.h*s)+2*PAD;if(x+w>SZ){x=PAD;y+=r;r=0}if(x+w>SZ||y+h>SZ)return false;c.x=x+PAD;c.y=y+PAD;x+=w;r=Math.max(r,h)}return true};
let sc=1200;while(!pack(sc))sc*=.985;
// ---------- split vertices along seams
const vm=new Map(),VO=[],UV=[],IX=[];charts.forEach((c,ci)=>{for(const t of c.tr)for(let k=0;k<3;k++){const i=F[3*t+k],q=ci*N+i;if(!vm.has(q)){vm.set(q,VO.length);VO.push(i);UV.push((c.x+(P[3*i+c.u]-c.b[0])*sc)/SZ,(c.y+(P[3*i+c.v]-c.b[1])*sc)/SZ)}IX[3*t+k]=vm.get(q)}});
// ---------- paint
const h3=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-19);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y),c=f(z-Z);let r=0;for(let i=0;i<8;i++){const l=i&1,m=i>>1&1,n=i>>2;r+=h3(X+l,Y+m,Z+n)*(l?a:1-a)*(m?b:1-b)*(n?c:1-c)}return r};
const hx=s=>[1,3,5].map(i=>(parseInt(s.slice(i,i+2),16)/255)**2.2);
const COAT=hx('#54311a'),DARK=hx('#2b180c'),TIP=hx('#7d5029'),CARA=hx('#b48a58'),PAW=hx('#2f1c10'),MOUTH=hx('#2a0d0c'),GOLD=hx('#ffc24d'),LIME=hx('#39ff14'),SEAM=hx('#120d0a');
const seg=(p,q,a)=>{const x=q[0]-p[0],y=q[1]-p[1],t=cl(((a[0]-p[0])*x+(a[1]-p[1])*y)/(x*x+y*y));return Math.hypot(a[0]-p[0]-t*x,a[1]-p[1]-t*y)};
// Each trace: colour, half width, points. Side traces are (z,y); front ones (|x|,y); top ones (|x|,z).
const SIDE=[[GOLD,.0105,[[.10,.92],[-.10,.92],[-.20,.82],[-.42,.82],[-.52,.92],[-.62,.92]]],[GOLD,.0105,[[-.20,.82],[-.28,.72],[-.28,.60]]],[LIME,.0085,[[.02,.80],[-.10,.80],[-.18,.70],[-.18,.56]]],[LIME,.0085,[[-.38,.72],[-.50,.72],[-.58,.80],[-.72,.80]]],
 [GOLD,.0095,[[-.56,.66],[-.64,.58],[-.64,.44],[-.72,.36],[-.72,.24]]],[LIME,.0075,[[-.72,.62],[-.76,.56],[-.76,.44]]],[GOLD,.0095,[[.16,.72],[.22,.64],[.22,.44],[.16,.36],[.16,.24]]],[LIME,.0075,[[.10,.60],[.10,.46]]],
 [GOLD,.0095,[[.10,1.22],[.22,1.22],[.30,1.14],[.44,1.14]]],[LIME,.0075,[[.08,1.36],[.08,1.10],[.16,1.02],[.30,1.02]]]];
const FRONT=[[GOLD,.0095,[[0,1.74],[0,1.56],[.08,1.48],[.08,1.44]]],[LIME,.0075,[[.09,1.68],[.09,1.60],[.17,1.53],[.26,1.53]]],[GOLD,.009,[[.29,.50],[.29,.40],[.24,.35],[.24,.24]]],[LIME,.0075,[[.36,.46],[.36,.32]]]];
const TOP=[[GOLD,.0105,[[0,-.02],[0,-.58]]],[GOLD,.009,[[0,-.16],[.10,-.24],[.20,-.24]]],[LIME,.008,[[0,-.34],[.09,-.42],[.09,-.54],[.15,-.60]]],[GOLD,.009,[[0,.44],[0,.12],[.09,.04]]]];
const trace=(L,a,out,m)=>{if(m<=0)return;for(const[c,w,pts]of L){let d=9;for(let i=1;i<pts.length;i++)d=Math.min(d,seg(pts[i-1],pts[i],a));for(const e of[pts[0],pts.at(-1)]){const r=Math.hypot(a[0]-e[0],a[1]-e[1]);d=Math.min(d,Math.abs(r-w*1.7)+w*.15,1)}
 const k=m*ss(w+.002,w-.002,d),g=m*.16*Math.exp(-((d/(w*3))**2)),dk=m*ss(w+.012,w+.004,d);if(k>out.k){out.k=k;out.c=c}if(g>out.g){out.g=g;out.gc=c}out.d=Math.max(out.d,dk)}};
const paint=(p,n)=>{const[x,y,z]=p,ax=Math.abs(x),d=(z+.05)*.47+(y-1.17)*.88,hd=ss(-.03,.03,d);
 const f=hd>.5?[0,.35,-.94]:y<.55?[0,-1,0]:[0,-.35,-.94],k=(x*f[0]+y*f[1]+z*f[2])*.9,q=[x-k*f[0],y-k*f[1],z-k*f[2]];
 const s1=vn(q[0]*110,q[1]*110,q[2]*110),s2=vn(q[0]*230+9,q[1]*230,q[2]*230),big=vn(x*5+3,y*5,z*5),mid=vn(x*17,y*17+7,z*17);
 let c=COAT.map((v,i)=>mix(v,DARK[i],.35*ss(.35,.8,big)+.25*mid*(1-hd)));
 const back=ss(.25,.95,n[1])*(1-hd);c=c.map((v,i)=>mix(v,DARK[i],.35*back));
 const muz=hd*ss(1.06,.9,Math.hypot(ax/.235,(y-1.05)/.185))*ss(.5,.62,z),chest=(1-hd)*ss(.34,.5,z)*ss(.5,.62,y)*ss(.27,.17,ax),belly=ss(-.35,-.85,n[1])*(1-hd)*ss(.25,.4,y)*ss(.34,.2,ax);
 const brow=hd*ss(.065,.03,Math.hypot((ax-.19)*.8,(y-1.45)*1.4))*ss(.3,.5,z)*.7,inner=hd*ss(.13,.085,Math.hypot(ax-.44,(y-1.58)*.95))*ss(.1,.5,n[2])*ss(.1,.2,z)*ss(.345,.375,ax);
 const lt=Math.max(muz,chest*.8,belly*.65,brow,inner*.9);c=c.map((v,i)=>mix(v,CARA[i],lt));
 const pw=ss(.21,.11,y+.03*(mid-.5));c=c.map((v,i)=>mix(v,PAW[i],pw*.85));
 const st=(s1*.6+s2*.4-.5);c=c.map((v,i)=>v*(1+1.15*st)+(st>.12?TIP[i]*(st-.12)*.55*(1-pw):0));
 if(pw>.5&&n[2]>.1){const o=ax-.3,e=Math.min(Math.abs(o-.055),Math.abs(o+.055));c=c.map(v=>v*(1-.6*ss(.012,.005,e)))}
 const ml=hd*ss(.6,.65,z)*ss(.2,.185,ax)*ss(.014,.008,Math.abs(y-mouth(ax)));c=c.map((v,i)=>mix(v,MOUTH[i],ml));
 const o={k:0,g:0,d:0,c:GOLD,gc:GOLD},no=1-Math.max(muz,inner);
 trace(SIDE,[z,y],o,ss(.5,.68,Math.abs(n[0]))*no);trace(FRONT,[ax,y],o,ss(.45,.65,n[2])*no*(y>1||y<.55?1:0));trace(TOP,[ax,z],o,ss(.62,.8,n[1])*no*(z<.05?1-hd:hd));
 const band=y<.45?Math.abs(y-.215):9;const bk=ss(.011,.007,band);if(bk>o.k){o.k=bk;o.c=ax>0?GOLD:LIME}o.d=Math.max(o.d,ss(.024,.016,band));
 c=c.map((v,i)=>mix(mix(v,SEAM[i],o.d*.8),o.c[i]*.55,o.k));
 return[c,[0,1,2].map(i=>Math.max(o.c[i]*o.k,o.gc[i]*o.g*(1-o.k)))]};
const col=new Uint8Array(SZ*SZ*3),emi=new Uint8Array(SZ*SZ*3),own=new Uint8Array(SZ*SZ),enc=v=>Math.round(255*cl(v)**(1/2.2));
for(let i=0;i<SZ*SZ;i++){col[3*i]=88;col[3*i+1]=56;col[3*i+2]=32}
for(let t=0;t<T;t++){const I=[0,1,2].map(k=>IX[3*t+k]),U=I.map(i=>[UV[2*i]*SZ,UV[2*i+1]*SZ]),D=(U[1][0]-U[0][0])*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*(U[1][1]-U[0][1]);if(Math.abs(D)<1e-7)continue;
 const e=1.5,x0=Math.floor(Math.min(...U.map(u=>u[0]))-e),x1=Math.ceil(Math.max(...U.map(u=>u[0]))+e),y0=Math.floor(Math.min(...U.map(u=>u[1]))-e),y1=Math.ceil(Math.max(...U.map(u=>u[1]))+e);
 for(let y=Math.max(0,y0);y<Math.min(SZ,y1);y++)for(let x=Math.max(0,x0);x<Math.min(SZ,x1);x++){const X=x+.5-U[0][0],Y=y+.5-U[0][1];let b=(X*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*Y)/D,g=((U[1][0]-U[0][0])*Y-X*(U[1][1]-U[0][1]))/D,a=1-b-g,inn=a>=-.001&&b>=-.001&&g>=-.001;
  if(!inn){a=cl(a);b=cl(b);g=cl(g);const s=a+b+g;a/=s;b/=s;g/=s;const px=a*U[0][0]+b*U[1][0]+g*U[2][0],py=a*U[0][1]+b*U[1][1]+g*U[2][1];if(Math.hypot(px-x-.5,py-y-.5)>2.5)continue}
  const o=y*SZ+x,lv=inn?2:1;if(own[o]>=lv)continue;own[o]=lv;const w=[a,b,g],p=[0,0,0],n=[0,0,0];I.forEach((i,q)=>{const v=3*VO[i];for(let k=0;k<3;k++){p[k]+=w[q]*P[v+k];n[k]+=w[q]*Nn[v+k]}});
  const[c,m]=paint(p,n);for(let k=0;k<3;k++){col[3*o+k]=enc(c[k]);emi[3*o+k]=enc(m[k])}}}
const jpg=(buf,name,q)=>{fs.writeFileSync(`${tmp}/a.ppm`,Buffer.concat([Buffer.from(`P6\n${SZ} ${SZ}\n255\n`),buf]));execFileSync('ffmpeg',['-loglevel','error','-y','-i',`${tmp}/a.ppm`,'-q:v',String(q),`${tmp}/${name}.jpg`]);return fs.readFileSync(`${tmp}/${name}.jpg`)};
const cj=jpg(col,'col',5),ej=jpg(emi,'emi',4);
// ---------- write GLB
const M=VO.length,pos=new Float32Array(M*3),nor=new Int8Array(M*4),uv=new Uint16Array(M*2),jo=new Uint8Array(M*4),we=new Uint8Array(M*4);
VO.forEach((i,m)=>{for(let k=0;k<3;k++){pos[3*m+k]=P[3*i+k];nor[4*m+k]=Math.round(127*Nn[3*i+k])}for(let k=0;k<2;k++)uv[2*m+k]=Math.round(cl(UV[2*m+k])*65535);
 const t=[...W[i]].map((w,k)=>[w,k]).sort((a,b)=>b[0]-a[0]).slice(0,4),s=t.reduce((a,b)=>a+b[0],0);let r=255;t.forEach(([w,k],q)=>{const v=q===3?0:Math.round(255*w/s);jo[4*m+q]=v?k:0;we[4*m+q]=v;r-=v});we[4*m]+=r});
const ibm=new Float32Array(J.flatMap(([,,x,y,z])=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1])),idx=M<65536?new Uint16Array(IX):new Uint32Array(IX);
const bv=[],bufs=[];let off=0;const add=(b,target)=>{b=Buffer.from(b.buffer?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b);bv.push({buffer:0,byteOffset:off,byteLength:b.length,...(target?{target}:{})});const pad=(4-b.length%4)%4;bufs.push(b,Buffer.alloc(pad));off+=b.length+pad;return bv.length-1};
const mm=[[9,9,9],[-9,-9,-9]];pos.forEach((v,i)=>{mm[0][i%3]=Math.min(mm[0][i%3],v);mm[1][i%3]=Math.max(mm[1][i%3],v)});
const vNor=add(nor,34962);bv[vNor].byteStride=4;
const acc=[{bufferView:add(pos,34962),componentType:5126,count:M,type:'VEC3',min:mm[0],max:mm[1]},{bufferView:vNor,componentType:5120,normalized:true,count:M,type:'VEC3'},{bufferView:add(uv,34962),componentType:5123,normalized:true,count:M,type:'VEC2'},{bufferView:add(jo,34962),componentType:5121,count:M,type:'VEC4'},{bufferView:add(we,34962),componentType:5121,normalized:true,count:M,type:'VEC4'},{bufferView:add(idx,34963),componentType:M<65536?5123:5125,count:IX.length,type:'SCALAR'},{bufferView:add(ibm),componentType:5126,count:J.length,type:'MAT4'}];
const nodes=J.map(([name,pa,x,y,z],i)=>{const q=pa<0?[0,0,0]:J[pa].slice(2),k=J.map((j,m)=>j[1]===i?m:-1).filter(m=>m>=0);return{name,translation:[x-q[0],y-q[1],z-q[2]],...(k.length?{children:k}:{})}});
nodes.push({name:'BramCore',mesh:0,skin:0});
const doc={asset:{version:'2.0',generator:'CyberCritters meshy-bear'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0,nodes.length-1]}],nodes,skins:[{joints:J.map((_,i)=>i),inverseBindMatrices:6,skeleton:0}],
 meshes:[{name:'BramCore',primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2,JOINTS_0:3,WEIGHTS_0:4},indices:5,material:0}]}],materials:[{name:'BramCoat',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.88},emissiveTexture:{index:1},emissiveFactor:[1,1,1]}],
 textures:[{source:0,sampler:0},{source:1,sampler:0}],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],images:[{bufferView:add(cj),mimeType:'image/jpeg'},{bufferView:add(ej),mimeType:'image/jpeg'}],accessors:acc,bufferViews:bv,buffers:[{byteLength:off}]};
let js=Buffer.from(JSON.stringify(doc));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat(bufs),hd=Buffer.alloc(20),bh=Buffer.alloc(8);
hd.write('glTF',0);hd.writeUInt32LE(2,4);hd.writeUInt32LE(28+js.length+bin.length,8);hd.writeUInt32LE(js.length,12);hd.write('JSON',16);bh.writeUInt32LE(bin.length,0);bh.write('BIN\0',4);
fs.writeFileSync(out,Buffer.concat([hd,js,bh,bin]));fs.rmSync(tmp,{recursive:true});
const at=(x,y)=>{let b=[9];for(let i=0;i<N;i++){if(P[3*i+2]<.3)continue;const d=Math.hypot(P[3*i]-x,P[3*i+1]-y);if(d<b[0])b=[d,P[3*i+2]]}return b[1].toFixed(3)};
console.log('surface z: eye',at(.2,1.3),'inner',at(.13,1.3),'outer',at(.27,1.3),'nose',at(0,1.13),at(0,1.17),'chest',at(0,.74),at(0,.66));
console.log({tris:T,verts:M,charts:charts.length,texelsPerUnit:sc|0,glbKB:(28+js.length+bin.length)>>10,colKB:cj.length>>10,emiKB:ej.length>>10});
