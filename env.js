// Surroundings, all made in code: sky with clouds and stars, large dunes, trees, distant city.
import * as THREE from 'three';
import {TREES} from './trees.js';
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();
const hash=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)},mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};

export const skyMaterial=now=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
 uniforms:{top:{value:now.top},low:{value:now.low},ground:{value:now.ground},cloud:{value:now.cloud},sunCol:{value:now.sun},sunDir:{value:new THREE.Vector3()},amount:{value:.6},night:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 top,low,ground,cloud,sunCol,sunDir;uniform float amount,night;varying vec3 d;
 float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float h=v.y;vec3 c=h>0.?mix(low,top,pow(clamp(h*1.35,0.,1.),.8)):mix(low,ground,clamp(-h*8.,0.,1.));
  float s=max(dot(v,sunDir),0.);c+=sunCol*(pow(s,900.)*6.*(1.-night)+pow(s,40.)*.22+pow(s,5.)*.12)*(1.-night*.85);
  if(h>.01){vec2 p=v.xz/(h+.16);vec2 q=mat2(.8,.6,-.6,.8)*p;                       // high wind-drawn cloud
   float w=fbm(q*vec2(.55,1.9)+fbm(q*1.3)*1.1+3.),f=fbm(q*vec2(1.6,5.)+w*2.);
   float a=smoothstep(.47,.86,w*.78+f*.3)*amount*smoothstep(.01,.2,h);
   c=mix(c,cloud+sunCol*pow(s,6.)*.35,a);
   vec2 g=v.xz/(h+.35)*95.;float st=h2(floor(g));vec2 o=fract(g)-.5;c+=night*(1.-a)*smoothstep(.985,1.,st)*smoothstep(.22,.0,length(o))*(.4+st)*smoothstep(.02,.3,h);}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});

// ripples close by, slow colour change far away, so the sand never looks like one repeated tile
export function dressSand(m,redraw){m.normalMap=new THREE.TextureLoader().load('tex/sand_n.webp',redraw);m.normalMap.wrapS=m.normalMap.wrapT=THREE.RepeatWrapping;m.normalMap.anisotropy=8;m.normalScale.setScalar(1.3);
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;').replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;vMapUv=vNormalMapUv=wp.xz*vec2(.125,-.125);   // same sand scale on every piece');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float sh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+1.),f.x),f.y);}`)
  .replace('#include <map_fragment>',`#include <map_fragment>
float a1=sn(wp.xz*.013)*.6+sn(wp.xz*.045)*.4,a2=sn(wp.xz*.31);
diffuseColor.rgb*=mix(vec3(.86,.83,.8),vec3(1.14,1.13,1.1),a1)*mix(.95,1.05,a2);
diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.68)*vec3(1.25,1.21,1.09);
`)}}

const inRect=(x,y,x0,y0,x1,y1,soft)=>1-sm(cl(Math.hypot(Math.max(x0-x,0,x-x1),Math.max(y0-y,0,y-y1))/soft));
const lived=(x,y)=>Math.max(inRect(x,y,-74,58,210,136,55),inRect(x,y,46,-70,180,54,55),inRect(x,y,-150,-165,-20,-85,60),inRect(x,y,-216,-30,-60,46,50));   // villas, park and lake: no dunes on top of them
function dunes(mat){const NT=520,NR=170,P=new Float32Array((NT+1)*(NR+1)*3),U=new Float32Array((NT+1)*(NR+1)*2),I=[];
 const asym=t=>{t-=Math.floor(t);return t<.74?Math.pow(t/.74,1.6):Math.pow((1-t)/.26,1.15)};
 const H=(x,y)=>{const r=Math.hypot(x-10,y-12),road=sm(cl((Math.abs(y-53.6)-26)/110)),into=sm(cl((r-165)/170)),far=cl((r-200)/1000);
  const bend=70*noise(x*.004+9,y*.006)+26*noise(x*.013,y*.017+4),big=.25+.95*noise(x*.0045+2,y*.007+8);
  return -3+into*road*(1-lived(x,y))*((9+38*far)*big*asym((x*.86+y*.5+bend)/(110+210*far))+3*asym((x*.7+y*.72+bend*.8)/58)*big*(1-.75*far)+7*far)};
 for(let j=0,k=0;j<=NR;j++){const r=150*Math.pow(1950/150,j/NR);for(let i=0;i<=NT;i++,k++){const a=i/NT*Math.PI*2,x=10+r*Math.cos(a),y=12+r*Math.sin(a);P.set([x,H(x,y),-y],k*3);U.set([x/8,y/8],k*2);if(i<NT&&j<NR){const q=k+NT+1;I.push(k,q,k+1,k+1,q,q+1)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.userData.H=H;return m}

// ---------- plants: solid wood + small leaf blades, normals pointing out of the crown for soft light
class Bag{constructor(){this.p=[];this.n=[];this.c=[]}
 tri(a,b,c,n,col){for(const v of[a,b,c]){this.p.push(v.x,v.y,v.z);const q=n||new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).normalize();this.n.push(q.x,q.y,q.z);this.c.push(col.r,col.g,col.b)}}
 blade(o,dir,side,L,W,n,col){const m=o.clone().addScaledVector(dir,L*.45),e=o.clone().addScaledVector(dir,L);this.tri(o,m.clone().addScaledVector(side,W),e,n,col);this.tri(o,e,m.clone().addScaledVector(side,-W),n,col)}
 tube(a,b,r0,r1,col,K=7){const d=b.clone().sub(a).normalize(),u=new THREE.Vector3(1,.3,.2).cross(d).normalize(),w=d.clone().cross(u);const ring=(o,r)=>Array.from({length:K},(_,i)=>{const t=i/K*6.2832,n=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t));return[o.clone().addScaledVector(n,r),n]});const A=ring(a,r0),B=ring(b,r1);
  for(let i=0;i<K;i++){const j=(i+1)%K;this.tri(A[i][0],A[j][0],B[j][0],A[i][1],col);this.tri(A[i][0],B[j][0],B[i][0],A[i][1],col)}}
 geo(){const g=new THREE.BufferGeometry();for(const[k,a]of[['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3));return g}}
const bark=new THREE.Color('#6b543c'),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function tree(flat,dens=2.1){const b=new Bag(),tips=[];const grow=(o,d,L,r,n)=>{const e=o.clone().addScaledVector(d,L*.5).add(V3(R(-.06,.06)*L,0,R(-.06,.06)*L)),f=e.clone().addScaledVector(d,L*.5);b.tube(o,e,r,r*.85,bark,n>2?7:5);b.tube(e,f,r*.85,r*.62,bark,n>2?7:5);if(n<2)tips.push(e);if(!n){tips.push(f);return}
   const m=n>2?3:2+(rnd()<.6);for(let i=0;i<m;i++){const a=i/m*6.28+R(-.7,.7),s=flat?R(.75,1.15):R(.5,.95);grow(f,d.clone().add(V3(Math.cos(a)*s,flat?-.12:.02,Math.sin(a)*s)).normalize(),L*R(.62,.8),r*.6,n-1)}};
 const st=flat?1:2;for(let i=0;i<st;i++)grow(V3(R(-.1,.1)*st,-.3,R(-.1,.1)*st),V3(R(-.3,.3),1,R(-.3,.3)).normalize(),flat?2.4:1.7,flat?.17:.14,3);
 const box=new THREE.Box3().setFromPoints(tips),cen=box.getCenter(V3());cen.y-=flat?1.6:.6;const base=new THREE.Color(flat?'#5d6840':'#69724a');
 for(const t of tips)for(let i=0;i<26*dens;i++){const o=t.clone().add(V3(R(-1,1),flat?R(-.12,.34):R(-.75,.55),R(-1,1)).multiplyScalar(flat?.85:.75)),n=o.clone().sub(cen).normalize(),d=V3(R(-1,1),flat?R(-.2,.5):R(-1.1,.3),R(-1,1)).normalize(),s=d.clone().cross(n).normalize();b.blade(o,d,s,R(.16,.34)/Math.sqrt(dens),R(.035,.06)/dens**.4,n,base.clone().multiplyScalar(R(.65,1.3)))}
 const g=b.geo();g.computeBoundingBox();g.scale(1/g.boundingBox.max.y,1/g.boundingBox.max.y,1/g.boundingBox.max.y);return g}
function palm(){const b=new Bag(),h=7,c=new THREE.Color('#7b6248');let o=V3(0,-.2,0);for(let i=0;i<14;i++){const e=V3(.35*Math.pow((i+1)/14,2),(i+1)*h/14,0);b.tube(o,e,.21-.004*i,.175-.003*i,c.clone().multiplyScalar(i%2?1:.82),9);o=e}
 for(let k=0;k<46;k++){const a=k*2.4,up=1.15-k/46*1.75,L=R(2.3,2.9);let p=o.clone(),d=V3(Math.cos(a),up,Math.sin(a)).normalize();const col=new THREE.Color(k>40?'#8a7443':'#58663a').multiplyScalar(R(.8,1.2));
  for(let s=0;s<11;s++){const q=p.clone().addScaledVector(d,L/11),side=V3(-Math.sin(a),0,Math.cos(a)),n=V3(d.x*.2,1,d.z*.2).normalize();b.tube(p,q,.018*(1-s/12),.016*(1-s/12),col,3);
   if(s>0)for(const g of[-1,1])for(const f of[0,.5]){const l=.62*Math.sin(Math.PI*cl((s+f+1.5)/13.5))+.1;b.blade(p.clone().lerp(q,f),side.clone().multiplyScalar(g).addScaledVector(d,.75).add(V3(0,-.28,0)).normalize(),d,l,.022,n,col.clone().multiplyScalar(R(.85,1.2)))}
   p=q;d.y-=.135+.02*s;d.normalize()}}
 const g=b.geo();g.computeBoundingBox();g.scale(1/g.boundingBox.max.y,1/g.boundingBox.max.y,1/g.boundingBox.max.y);return g}

function city(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#aeb4b8',roughness:.7}),n=190,b=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),m,n),q=new THREE.Matrix4(),e=new THREE.Quaternion(),c=[];
 const at=(deg,r)=>{const a=deg*Math.PI/180;return[Math.sin(a)*r,-Math.cos(a)*r]};
 for(let i=0;i<n;i++){const u=rnd(),t=(u<.5?-1:1)*Math.pow(rnd(),1.4)*19,[x,z]=at(47+t,R(1560,1890)),h=R(34,64)+(Math.abs(t)<11?R(0,70)*rnd():0);b.setMatrixAt(i,q.compose(V3(x,-4,z),e.setFromAxisAngle(V3(0,1,0),R(0,1.5)),V3(R(8,19),h*R(.8,1.25),R(8,19))));b.setColorAt(i,new THREE.Color().setScalar(R(.75,1.1)))}
 g.add(b);const[x,z]=at(50,1760);[[17,70],[14,115],[11,155],[8,188],[5,214],[2,240],[.7,266]].forEach(([r,h],i,A)=>{const y=i?A[i-1][1]:0,k=new THREE.Mesh(new THREE.CylinderGeometry(r*.93,r,h-y,9),m);k.position.set(x,(y+h)/2-4,z);g.add(k)});return{group:g,mat:m}}

// low planting of the garden: grasses as fountains of blades, shrubs as rounded crowns of small leaves
function tuft(n,L,W,lean,colors){const b=new Bag();for(let i=0;i<n;i++){const a=R(0,6.283),l=R(.15,1)*lean,d=V3(Math.cos(a)*l,1,Math.sin(a)*l).normalize(),o=V3(Math.cos(a)*R(0,.12),-.03,Math.sin(a)*R(0,.12));b.blade(o,d,V3(-Math.sin(a),0,Math.cos(a)),L*R(.6,1),W,V3(d.x*.5,1,d.z*.5).normalize(),new THREE.Color(colors[i%colors.length]).multiplyScalar(R(.75,1.2)))}return b.geo()}
function shrub(n,rad,h,leafL,colors,bloom,share){const b=new Bag();for(let i=0;i<n;i++){const a=R(0,6.283),u=R(.02,1),r=rad*Math.sqrt(1-u*u)*R(.82,1.08),o=V3(Math.cos(a)*r,u*h*R(.85,1.08),Math.sin(a)*r),nr=V3(o.x/rad,o.y/h+.25,o.z/rad).normalize(),d=V3(R(-1,1),R(-.3,1),R(-1,1)).normalize(),f=bloom&&u>.3&&rnd()<share;b.blade(o,d,d.clone().cross(nr).normalize(),f?leafL*.7:leafL*R(.7,1.2),f?leafL*.3:leafL*.24,nr,new THREE.Color(f?bloom:colors[i%colors.length]).multiplyScalar(R(.7,1.25)*(.62+.38*u)))}return b.geo()}
const LOW=k=>({muhly:()=>tuft(60*k,.95,.012,.75,['#7c7a4c','#8d7f5c','#a98579']),stipa:()=>tuft(60*k,.7,.01,.95,['#a08c56','#b5a06a','#8c8250']),ophi:()=>tuft(34*k,.42,.016,1.5,['#44552f','#52633a']),
 thyme:()=>shrub(75*k,.5,.17,.1,['#59653c','#67704a','#4d5935'],'#8d6f8c',.16),ilex:()=>shrub(190*k,.62,.95,.13,['#3f5230','#4b5f38','#364828']),cistus:()=>shrub(150*k,.6,.7,.12,['#5d6b45','#6c7850','#525f3d'],'#d9cdbb',.07),
 ruellia:()=>shrub(150*k,.56,.62,.12,['#526241','#5f6f49'],'#a8688a',.1),spiraea:()=>shrub(150*k,.6,.66,.11,['#5b6a3c','#6b7746'],'#a65f72',.13)});
const TALL={palm:9,ghaf:6.6,olive:5};
export function surroundings(scene,V,trees,sand,ground,plants,dense){const out={parts:[]},d=dunes(sand);scene.add(d);out.parts.push(d);const H=d.userData.H,leaf=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide});
 const ray=new THREE.Raycaster(),down=V3(0,-1,0),on=(x,y)=>{ray.set(V(x,y,200),down);const h=ray.intersectObjects([...ground,d],false)[0];return h?h.point.y:0};
 const put={ghaf:[],umbrella:[],palm:[]};for(const t of trees)put[t.kind].push([t.at[0],t.at[1],t.at[2],t.height]);
 const free=(x,y)=>!(x>-66&&x<62&&y>-60&&y<45)&&!(x>-220&&x<-84&&y>-32&&y<48)&&(x<-7||x>52||y<-17||y>46)&&Math.abs(y-53.6)>7&&!(x<-18&&y<-22&&x>-66&&y>-78)&&lived(x,y)<.5;   // clear of the site, the road and the first view
 const add=(k,x,y,h)=>{if(free(x,y))put[k].push([x,y,on(x,y)-.1,h])};
 for(const[x,y,n]of[[-26,36,4],[-46,8,4],[-52,44,3],[-14,72,4],[24,74,3],[66,30,4],[84,-6,3],[62,-30,3],[8,-40,2],[-78,-8,3],[110,40,4],[96,84,3],[-60,86,4],[30,118,4],[-110,40,3],[140,-30,3]])for(let i=0;i<n;i++)add(rnd()<.72?'ghaf':'umbrella',x+R(-9,9),y+R(-9,9),R(3.2,7));
 for(const[k,x,y,z,h]of TREES)if(!(x>-216&&x<-86&&y>-28&&y<44))put[k].push([x,y,z,h]);
 for(const k in TALL)for(const[x,y,z,s]of plants[k])put[k==='olive'?'umbrella':k].push([x,y,z,s*TALL[k]]);
 const q=new THREE.Matrix4(),e=new THREE.Quaternion();
 const low=LOW(dense);
 for(const k in low){const L=plants[k],m=new THREE.InstancedMesh(low[k](),leaf,L.length);
  L.forEach(([x,y,z,s,a],i)=>{m.setMatrixAt(i,q.compose(V(x,y,z),e.setFromAxisAngle(V3(0,1,0),a*Math.PI/180),V3(s*1.12,s*R(.85,1.12),s*1.12)));m.setColorAt(i,new THREE.Color().setScalar(R(1.45,2)))});
  m.receiveShadow=true;m.castShadow=dense>=1&&k!=='thyme'&&k!=='ophi';m.frustumCulled=false;scene.add(m);out.parts.push(m)}
 for(const[k,geos]of[['ghaf',[tree(false),tree(false)]],['umbrella',[tree(true)]],['palm',[palm()]]])geos.forEach((g,j)=>{const L=put[k].filter((_,i)=>i%geos.length===j),m=new THREE.InstancedMesh(g,leaf,L.length);L.forEach(([x,y,z,h],i)=>{const s=h*R(.95,1.05);m.setMatrixAt(i,q.compose(V(x,y,z),e.setFromAxisAngle(V3(0,1,0),R(0,6.28)),V3(s,s,s)));m.setColorAt(i,new THREE.Color().setScalar(R(.85,1.12)))});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);out.parts.push(m)});
 const c=city();scene.add(c.group);out.city=c.mat;c.group.traverse(o=>{if(o.isMesh)out.parts.push(o)});return out}
