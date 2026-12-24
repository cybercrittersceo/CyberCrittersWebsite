// Rigs the textured Meshy Boston Terrier and paints Iggy-Byte's circuits onto it.
//   npm i --no-save meshoptimizer   (build-time only; also needs ffmpeg)
//   node tools/critter-gen/meshy-iggy.mjs <meshy.glb> models/critters/iggybyte-meshy.glb
// Then refresh the ?v= tokens: MESHY_MODELS -> meshy-critters.js -> crib3d.js -> index.html
import fs from 'fs';import os from 'os';import path from 'path';import {execFileSync} from 'child_process';import {MeshoptSimplifier as MS} from 'meshoptimizer';
const [,,src,out]=process.argv,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'iggy-'));
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const b=fs.readFileSync(src),n0=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n0)),bn=b.subarray(28+n0);
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],k={VEC3:3,VEC2:2,SCALAR:1}[a.type],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],o=(v.byteOffset||0)+(a.byteOffset||0);return new T(bn.buffer.slice(bn.byteOffset+o,bn.byteOffset+o+a.count*k*T.BYTES_PER_ELEMENT))};
const q=j.meshes[0].primitives[0],P=acc(q.attributes.POSITION),Nn=acc(q.attributes.NORMAL),UV=acc(q.attributes.TEXCOORD_0),F=new Uint32Array(acc(q.indices)),N=P.length/3,T=F.length/3;
let lo=9;for(let i=1;i<P.length;i+=3)lo=Math.min(lo,P[i]);
// Feet to the floor; the rod of a tail becomes the breed's short bobtail
for(let i=0;i<P.length;i+=3){P[i+1]-=lo;const z=P[i+2],y=P[i+1];if(z<-.44&&y>.88){const k=ss(-.44,-.5,z);P[i+2]=-.44+(z+.44)*.3;P[i]*=1+.35*k;P[i+1]=mix(y,.985+(y-.985)*1.35+(-.44-P[i+2])*.35,k)}}
// ---------- joints. Names match the parts animateRig() drives.
const J=[['body',-1,0,0,0],['neck',0,0,.98,.36],['head',1,0,1.15,.52],['jaw',2,0,1.11,.62],['ear0',2,-.2,1.46,.52],['ear1',2,.2,1.46,.52]];
[[-.155,.79,.40],[.155,.79,.40],[-.155,.79,-.34],[.155,.79,-.34]].forEach(([x,y,z],i)=>{const k=J.length,f=i<2;J.push(['hip'+i,0,x,y,z],['knee'+i,k,x,f?.5:.49,f?.39:-.31],['paw'+i,k+1,x,f?.14:.27,f?.45:-.55])});
J.push(['tail',0,0,.98,-.42]);const id=Object.fromEntries(J.map((v,i)=>[v[0],i]));
const mouth=ax=>1.105-.07*(ax/.105)**1.4;
const headOf=(y,z)=>ss(-.06,.08,(z-.5)*.86+(y-1.18)*.5);
let W=Array.from({length:N},(_,i)=>{const x=P[3*i],y=P[3*i+1],z=P[3*i+2],ax=Math.abs(x),s=x<0?0:1,w=new Float32Array(J.length);
 const hd=headOf(y,z),nk=ss(-.1,.1,(z-.35)*.45+(y-.98)*.89)*(1-hd);let rest=1-hd-nk,h=hd;
 const er=hd*ss(-.02,.07,(y-1.44)*.8+(ax-.16)*.6);w[id['ear'+s]]=er;h-=er;
 const jw=h*ss(.01,-.02,y-mouth(Math.min(ax,.12)))*ss(.11,.07,ax)*ss(.66,.76,z);w[id.jaw]=jw;h-=jw;w[id.head]=h;w[id.neck]=nk;
 const tl=rest*ss(-.41,-.46,z)*ss(.87,.92,y)*ss(.10,.06,ax);w[id.tail]=tl;rest-=tl;
 const lg=rest*ss(.84,.56,y)*ss(.03,.11,ax);
 for(const[k,m,f]of[[s,ss(.14,.30,z),1],[s+2,ss(-.08,-.24,z),0]]){const l=lg*m,kn=ss(.57,.42,y),pw=f?ss(.19,.10,y):ss(.33,.21,y);w[id['hip'+k]]=l*(1-kn);w[id['knee'+k]]=l*kn*(1-pw);w[id['paw'+k]]=l*kn*pw;rest-=l}
 w[id.body]=Math.max(0,rest);return w});
// smooth the weights across UV seams, so the coat never splits
const wm=new Map(),weld=new Int32Array(N);let M0=0;for(let i=0;i<N;i++){const k=[0,1,2].map(a=>Math.round(P[3*i+a]*1e5)).join();if(!wm.has(k))wm.set(k,M0++);weld[i]=wm.get(k)}
const A=Array.from({length:M0},()=>new Set());for(let i=0;i<F.length;i+=3)for(let k=0;k<3;k++){const a=weld[F[i+k]],c=weld[F[i+(k+1)%3]];if(a!==c){A[a].add(c);A[c].add(a)}}
let G=[];for(let i=0;i<N;i++)G[weld[i]]=W[i];
for(let it=0;it<10;it++)G=G.map((w,i)=>{const o=new Float32Array(w.length);for(const v of A[i])for(let k=0;k<o.length;k++)o[k]+=G[v][k]/A[i].size;for(let k=0;k<o.length;k++)o[k]=(o[k]+w[k])/2;return o});
// ---------- paint the circuits over Meshy's own coat
const SZ=2048,img=i=>{const v=j.bufferViews[j.images[i].bufferView],f=`${tmp}/i${i}`;fs.writeFileSync(f,bn.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));return f};
const col=execFileSync('ffmpeg',['-loglevel','error','-i',img(0),'-vf',`scale=${SZ}:${SZ}`,'-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:1e8}),emi=Buffer.alloc(col.length),own=new Uint8Array(SZ*SZ);
const hx=s=>[1,3,5].map(i=>(parseInt(s.slice(i,i+2),16)/255)**2.2),CY=hx('#00f3ff'),PK=hx('#ff2bb5'),AQ=hx('#62f2e4'),RO=hx('#f2578d'),GO=hx('#f2d06b'),BOARD=hx('#12171e'),SEAM=hx('#05070c');
const seg=(p,q,a)=>{const x=q[0]-p[0],y=q[1]-p[1],t=cl(((a[0]-p[0])*x+(a[1]-p[1])*y)/(x*x+y*y));return Math.hypot(a[0]-p[0]-t*x,a[1]-p[1]-t*y)};
// Side traces are (z,y), top ones (|x|,z), chest ones (|x|,y); each ends in a solder ring
const SIDE=[[CY,.0085,[[.27,.975],[.10,.975],[.03,.925],[-.17,.925],[-.24,.97],[-.35,.97]]],[PK,.0095,[[.30,.90],[.08,.90],[.0,.85],[-.19,.85],[-.27,.90],[-.40,.90]]],[PK,.0085,[[.24,.825],[.12,.825],[.05,.775],[-.12,.775]]],[CY,.0075,[[.18,.755],[.12,.71],[-.02,.71]]],
 [CY,.008,[[-.27,.83],[-.27,.72],[-.33,.66],[-.33,.56]]],[PK,.008,[[-.38,.83],[-.41,.76],[-.41,.64]]],[PK,.008,[[.40,.82],[.40,.70],[.37,.64],[.37,.52]]],[CY,.007,[[.33,.76],[.33,.64]]]];
const TOP=[[CY,.008,[[0,.14],[0,-.36]]],[PK,.0075,[[0,.04],[.055,-.02],[.055,-.14]]],[CY,.0075,[[0,-.16],[.05,-.22],[.05,-.31]]]];
const CHEST=[[AQ,.0055,[[.02,.56],[.02,.70],[.034,.725],[.034,.80]]],[AQ,.0055,[[.048,.57],[.048,.68],[.064,.705],[.064,.86]]],[AQ,.0055,[[.077,.60],[.077,.74],[.093,.765],[.093,.89]]],[RO,.005,[[.106,.66],[.106,.80]]],[GO,.005,[[0,.62],[0,.77]]],[AQ,.005,[[.122,.74],[.122,.92]]]];
const chip=(a,c,h)=>{const x=Math.abs(a[0]-c[0]),y=Math.abs(a[1]-c[1]),d=Math.max(x,y)-h;const pin=d>0&&d<.011&&Math.min(x,y)<h&&((Math.min(x,y)+.0045)%.015)<.006;return[Math.abs(d)<.0035||pin,d<0]};
const trace=(L,a,o,m,ring=1)=>{if(m<=0)return;for(const[c,w,p]of L){let d=9;for(let i=1;i<p.length;i++)d=Math.min(d,seg(p[i-1],p[i],a));for(const e of[p[0],p.at(-1)]){const r=Math.hypot(a[0]-e[0],a[1]-e[1]);if(r<w*1.1)d=9;d=Math.min(d,Math.abs(r-w*1.9)+w*.25)}
 const k=m*ss(w+.0015,w-.0015,d),g=m*.14*Math.exp(-((d/(w*2.6))**2));if(k>o.k){o.k=k;o.c=c}if(g>o.g){o.g=g;o.gc=c}}};
const paint=(p,n,c)=>{const[x,y,z]=p,ax=Math.abs(x),lum=.3*c[0]+.6*c[1]+.1*c[2],black=ss(.16,.05,lum),hd=headOf(y,z),o={k:0,g:0,c:CY,gc:CY};
 if(hd<.5&&y>.5){
  // the logo's circuit-board chest takes the place of the white bib
  const pan=ss(.27,.33,z)*ss(.545,.56,y)*ss(.02,.14,n[2]+.25*ss(.62,.8,y))*Math.max(1-black,ss(.35,.6,n[2])*ss(.15,.135,ax))*(1-hd*2);
  if(pan>0){c=c.map((v,i)=>mix(v,BOARD[i],pan));const a=[ax,y];trace(CHEST,a,o,pan);o.g*=.35;for(const[q,h]of[[[0,.875],.028],[[.052,.945],.024]]){const[l,ins]=chip(a,q,h);if(l&&pan>o.k){o.k=pan;o.c=AQ}else if(ins){o.k=0;o.g=0;c=c.map((v,i)=>mix(v,SEAM[i],pan))}}}
  trace(SIDE,[z,y],o,ss(.45,.65,Math.abs(n[0]))*black*(1-pan));trace(TOP,[ax,z],o,ss(.65,.82,n[1])*black*(1-pan)*(y>.9?1:0));
 }
 const lip=hd*ss(.7,.74,z)*ss(.092,.082,ax)*ss(.0055,.003,Math.abs(y-mouth(ax)));c=c.map((v,i)=>mix(v,[.02,.006,.008][i],lip));
 return[c.map((v,i)=>mix(v,o.c[i]*.6,o.k)),[0,1,2].map(i=>Math.max(o.c[i]*o.k,o.gc[i]*o.g*(1-o.k)))]};
const enc=v=>Math.round(255*cl(v)**(1/2.2));
for(let t=0;t<T;t++){const I=[F[3*t],F[3*t+1],F[3*t+2]],U=I.map(i=>[UV[2*i]*SZ,UV[2*i+1]*SZ]),D=(U[1][0]-U[0][0])*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*(U[1][1]-U[0][1]);if(Math.abs(D)<1e-7)continue;
 const x0=Math.floor(Math.min(...U.map(u=>u[0]))-2),x1=Math.ceil(Math.max(...U.map(u=>u[0]))+2),y0=Math.floor(Math.min(...U.map(u=>u[1]))-2),y1=Math.ceil(Math.max(...U.map(u=>u[1]))+2);
 for(let y=Math.max(0,y0);y<Math.min(SZ,y1);y++)for(let x=Math.max(0,x0);x<Math.min(SZ,x1);x++){const X=x+.5-U[0][0],Y=y+.5-U[0][1];let e=(X*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*Y)/D,g=((U[1][0]-U[0][0])*Y-X*(U[1][1]-U[0][1]))/D,a=1-e-g;const inn=a>=-.001&&e>=-.001&&g>=-.001;
  if(!inn){a=cl(a);e=cl(e);g=cl(g);const s=a+e+g;a/=s;e/=s;g/=s;if(Math.hypot(a*U[0][0]+e*U[1][0]+g*U[2][0]-x-.5,a*U[0][1]+e*U[1][1]+g*U[2][1]-y-.5)>2.5)continue}
  const o=y*SZ+x,lv=inn?2:1;if(own[o]>=lv)continue;const w=[a,e,g],p=[0,0,0],n=[0,0,0];I.forEach((i,k)=>{for(let c=0;c<3;c++){p[c]+=w[k]*P[3*i+c];n[c]+=w[k]*Nn[3*i+c]}});
  if(own[o]===0){own[o]=lv;const[c,m]=paint(p,n,[0,1,2].map(k=>(col[3*o+k]/255)**2.2));for(let k=0;k<3;k++){col[3*o+k]=enc(c[k]);emi[3*o+k]=enc(m[k])}}}}
const jpg=(buf,name,qv)=>{fs.writeFileSync(`${tmp}/a.ppm`,Buffer.concat([Buffer.from(`P6\n${SZ} ${SZ}\n255\n`),buf]));execFileSync('ffmpeg',['-loglevel','error','-y','-i',`${tmp}/a.ppm`,'-q:v',String(qv),`${tmp}/${name}.jpg`]);return fs.readFileSync(`${tmp}/${name}.jpg`)};
const cj=jpg(col,'col',5),ej=jpg(emi,'emi',4);execFileSync('ffmpeg',['-loglevel','error','-y','-i',img(2),'-vf','scale=1024:1024','-pix_fmt','yuvj444p','-q:v','4',`${tmp}/n.jpg`]);const nj=fs.readFileSync(`${tmp}/n.jpg`);
// ---------- slim the mesh, keeping the UV seams, and write the GLB
await MS.ready;const at=new Float32Array(N*5);for(let i=0;i<N;i++)at.set([Nn[3*i],Nn[3*i+1],Nn[3*i+2],UV[2*i],UV[2*i+1]],5*i);
const[SI]=MS.simplifyWithAttributes(F,P,3,at,5,[.4,.4,.4,.6,.6],null,22000*3,.02,[]);
const vm=new Map(),VO=[],IX=Array.from(SI,i=>{if(!vm.has(i)){vm.set(i,VO.length);VO.push(i)}return vm.get(i)}),M=VO.length;
const pos=new Float32Array(M*3),nor=new Int8Array(M*4),uv=new Uint16Array(M*2),jo=new Uint8Array(M*4),we=new Uint8Array(M*4);
VO.forEach((i,m)=>{for(let k=0;k<3;k++){pos[3*m+k]=P[3*i+k];nor[4*m+k]=Math.round(127*Nn[3*i+k])}for(let k=0;k<2;k++)uv[2*m+k]=Math.round(cl(UV[2*i+k])*65535);
 const t=[...G[weld[i]]].map((w,k)=>[w,k]).sort((a,b)=>b[0]-a[0]).slice(0,4),s=t.reduce((a,b)=>a+b[0],0);let r=255;t.forEach(([w,k],e)=>{const v=Math.min(r,Math.round(255*w/s));jo[4*m+e]=v?k:0;we[4*m+e]=v;r-=v});we[4*m]+=r});
const ibm=new Float32Array(J.flatMap(([,,x,y,z])=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1])),idx=new Uint16Array(IX);if(M>65535)throw Error('too many vertices');
const bv=[],bufs=[];let off=0;const add=(d,target)=>{d=Buffer.from(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength));bv.push({buffer:0,byteOffset:off,byteLength:d.length,...(target?{target}:{})});const pad=(4-d.length%4)%4;bufs.push(d,Buffer.alloc(pad));off+=d.length+pad;return bv.length-1};
const mm=[[9,9,9],[-9,-9,-9]];pos.forEach((v,i)=>{mm[0][i%3]=Math.min(mm[0][i%3],v);mm[1][i%3]=Math.max(mm[1][i%3],v)});const vN=add(nor,34962);bv[vN].byteStride=4;
const accs=[{bufferView:add(pos,34962),componentType:5126,count:M,type:'VEC3',min:mm[0],max:mm[1]},{bufferView:vN,componentType:5120,normalized:true,count:M,type:'VEC3'},{bufferView:add(uv,34962),componentType:5123,normalized:true,count:M,type:'VEC2'},{bufferView:add(jo,34962),componentType:5121,count:M,type:'VEC4'},{bufferView:add(we,34962),componentType:5121,normalized:true,count:M,type:'VEC4'},{bufferView:add(idx,34963),componentType:5123,count:IX.length,type:'SCALAR'},{bufferView:add(ibm),componentType:5126,count:J.length,type:'MAT4'}];
// Height map of the face over each painted eye, so the lids can follow its curve
const EYE={x:.139,y:1.292,w:.075,h:.068,n:15},lidZ=Array(EYE.n**2).fill(0);
for(let t=0;t<T;t++){const v=[0,1,2].map(k=>3*F[3*t+k]);if(v.some(i=>P[i+2]<.55||P[i]<0||Nn[i+2]<0))continue;const[a,b,c]=v,D=(P[b]-P[a])*(P[c+1]-P[a+1])-(P[c]-P[a])*(P[b+1]-P[a+1]);if(Math.abs(D)<1e-9)continue;
 for(let r=0;r<EYE.n;r++)for(let q=0;q<EYE.n;q++){const X=EYE.x+EYE.w*(2*q/(EYE.n-1)-1)-P[a],Y=EYE.y+EYE.h*(1-2*r/(EYE.n-1))-P[a+1],e=(X*(P[c+1]-P[a+1])-(P[c]-P[a])*Y)/D,g=((P[b]-P[a])*Y-X*(P[b+1]-P[a+1]))/D;
  if(e>=-.01&&g>=-.01&&e+g<=1.01){const z=P[a+2]+e*(P[b+2]-P[a+2])+g*(P[c+2]-P[a+2]);if(z>lidZ[r*EYE.n+q])lidZ[r*EYE.n+q]=+z.toFixed(4)}}}
if(lidZ.some(z=>!z))throw Error('eye surface has holes');
const nodes=J.map(([name,pa,x,y,z],i)=>{const p=pa<0?[0,0,0]:J[pa].slice(2),k=J.map((v,m)=>v[1]===i?m:-1).filter(m=>m>=0);return{name,translation:[x-p[0],y-p[1],z-p[2]],...(k.length?{children:k}:{})}});nodes[id.head].extras={eye:{...EYE,z:lidZ}};nodes.push({name:'IggyByte',mesh:0,skin:0});
const doc={asset:{version:'2.0',generator:'CyberCritters meshy-iggy'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0,nodes.length-1]}],nodes,skins:[{joints:J.map((_,i)=>i),inverseBindMatrices:6,skeleton:0}],
 meshes:[{name:'IggyByte',primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2,JOINTS_0:3,WEIGHTS_0:4},indices:5,material:0}]}],materials:[{name:'IggyCoat',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.55},normalTexture:{index:2},emissiveTexture:{index:1},emissiveFactor:[1,1,1]}],
 textures:[0,1,2].map(source=>({source,sampler:0})),samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],images:[cj,ej,nj].map(d=>({bufferView:add(d),mimeType:'image/jpeg'})),accessors:accs,bufferViews:bv,buffers:[{byteLength:off}]};
let js=Buffer.from(JSON.stringify(doc));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat(bufs),h=Buffer.alloc(20),bh=Buffer.alloc(8);
h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+bin.length,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);bh.writeUInt32LE(bin.length,0);bh.write('BIN\0',4);
fs.writeFileSync(out,Buffer.concat([h,js,bh,bin]));fs.rmSync(tmp,{recursive:true});
console.log({tris:IX.length/3,verts:M,KB:(28+js.length+bin.length)>>10,col:cj.length>>10,emi:ej.length>>10,nrm:nj.length>>10,max:mm[1],min:mm[0]});
