// Mesh half of meshy-bear.mjs: smooth, straighten, mirror and slim the raw sculpt.
import fs from 'fs';import {MeshoptSimplifier as MS} from 'meshoptimizer';
export async function shape(file,target=20000){
const b=fs.readFileSync(file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bn=b.subarray(28+n);
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],k={VEC3:3,SCALAR:1}[a.type],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];const o=(v.byteOffset||0)+(a.byteOffset||0);return new T(bn.buffer.slice(bn.byteOffset+o,bn.byteOffset+o+a.count*k*T.BYTES_PER_ELEMENT))};
const q=j.meshes[0].primitives[0];let P=acc(q.attributes.POSITION),F=new Uint32Array(acc(q.indices));
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const adj=(F,N)=>{const A=Array.from({length:N},()=>new Set());for(let i=0;i<F.length;i+=3)for(let k=0;k<3;k++){A[F[i+k]].add(F[i+(k+1)%3]);A[F[i+k]].add(F[i+(k+2)%3])}return A.map(s=>[...s])};
// Taubin smoothing: takes the hammered facets off without shrinking the bear
let A=adj(F,P.length/3);
const pass=l=>{const Q=new Float32Array(P);for(let i=0;i<A.length;i++){const a=A[i];if(!a.length)continue;for(let k=0;k<3;k++){let s=0;for(const v of a)s+=P[3*v+k];Q[3*i+k]+=l*(s/a.length-P[3*i+k])}}P=Q};
for(let i=0;i<34;i++){pass(.5);pass(-.53)}
// Straighten the turned, tilted head: rotate its mirror plane onto the body's
const Y=18.9*Math.PI/180,R=-9.4*Math.PI/180,nr=[Math.cos(Y)*Math.cos(R),Math.sin(R),-Math.sin(Y)*Math.cos(R)],c=[-.007,.45,.35],pv=[-.05,.08,.2];
const ax=[0,nr[2],-nr[1]],al=Math.hypot(...ax),ang=Math.acos(nr[0]);ax.forEach((_,i)=>ax[i]/=al);
const off=(c[0]-pv[0])*nr[0]+(c[1]-pv[1])*nr[1]+(c[2]-pv[2])*nr[2];
for(let i=0;i<P.length;i+=3){const d=(P[i+2]+.05)*.536+(P[i+1]-.24)*.844,w=ss(-.14,.12,d),v=[P[i]-pv[0],P[i+1]-pv[1],P[i+2]-pv[2]];
 const t=ang*w,C=Math.cos(t),Sn=Math.sin(t),D=ax[0]*v[0]+ax[1]*v[1]+ax[2]*v[2];
 const cr=[ax[1]*v[2]-ax[2]*v[1],ax[2]*v[0]-ax[0]*v[2],ax[0]*v[1]-ax[1]*v[0]];
 for(let k=0;k<3;k++)P[i+k]=pv[k]+v[k]*C+cr[k]*Sn+ax[k]*D*(1-C);P[i]+=.05-off*w;P[i+1]+=.929}
// Meshy left one cheek dented and one ear low: average every point with its mirror
const cell=.03,grid=new Map(),key=(x,y,z)=>(Math.floor(x/cell)+99)*1e6+(Math.floor(y/cell)+99)*1e3+Math.floor(z/cell)+99;
for(let i=0;i<P.length;i+=3){const k=key(P[i],P[i+1],P[i+2]);grid.has(k)?grid.get(k).push(i):grid.set(k,[i])}
{const Q=new Float32Array(P);for(let i=0;i<P.length;i+=3){const x=-P[i],y=P[i+1],z=P[i+2];let bd=9,bi=-1;for(let r=1;r<5&&bi<0;r++)for(let a=-r;a<=r;a++)for(let e=-r;e<=r;e++)for(let h=-r;h<=r;h++)for(const o of grid.get(key(x+a*cell,y+e*cell,z+h*cell))||[]){const d=(P[o]-x)**2+(P[o+1]-y)**2+(P[o+2]-z)**2;if(d<bd){bd=d;bi=o}}
 if(bi>=0){Q[i]=(P[i]-P[bi])/2;Q[i+1]=(y+P[bi+1])/2;Q[i+2]=(z+P[bi+2])/2}}P=Q}
for(let i=0;i<8;i++){pass(.5);pass(-.53)}
let lo=9;for(let i=1;i<P.length;i+=3)lo=Math.min(lo,P[i]);for(let i=1;i<P.length;i+=3)P[i]-=lo;
await MS.ready;const[I]=MS.simplify(F,P,3,target*3,.01,[]);
const m=new Map(),V=[];F=I.map(i=>{if(!m.has(i)){m.set(i,V.length/3);V.push(P[3*i],P[3*i+1],P[3*i+2])}return m.get(i)});P=new Float32Array(V);
return{P,F,A:adj(F,P.length/3),ss}}
