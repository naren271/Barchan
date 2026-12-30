import * as THREE from 'three';

// Walking inside the D5 360 pictures. Every picture has a map of how far each point is (rooms/<key>_depth.png),
// so it opens up into the real room, and a second one of the empty room behind the furniture. The visitor glides from one standing place
// to the next over clear floor while the two pictures blend, and always comes to rest on an untouched picture.
export function createWalk({cam,renderer,rooms,spot,axes,ball,panoOf,more,links,place,fetchPano,facePano,update,active,room,arrive,onMove,door,step}){
 const W=2048,H=1024,PART=128;
 // per picture: distances, and the empty room behind the furniture (distances + colours)
 const depths={},fetchDepth=key=>depths[key]??=Promise.all([read(key+'_depth'),read(key+'_back'),new THREE.TextureLoader().loadAsync(`rooms/${key}_back.webp`).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;return t})]).then(([near,back,paper])=>({near,back,paper})).catch(()=>(delete depths[key],null));
 async function read(name){
  const reply=await fetch(`rooms/${name}.png`);if(!reply.ok)throw Error(name);
  const bitmap=await createImageBitmap(await reply.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const canvas=new OffscreenCanvas(W,H),pen=canvas.getContext('2d',{willReadFrequently:true});pen.drawImage(bitmap,0,0);bitmap.close();
  const from=pen.getImageData(0,0,W,H).data,data=new Float32Array(W*H*2);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,o=((H-1-y)*W+x)*2;data[o]=.1*Math.pow(5000,(from[i]*256+from[i+1])/65535);data[o+1]=from[i+2]/255}
  const map=new THREE.DataTexture(data,W,H,THREE.RGFormat,THREE.FloatType);map.wrapS=THREE.RepeatWrapping;map.needsUpdate=true;
  return map;
 }
 // the sphere is cut into parts, so only the parts in view are drawn
 const parts=[],index=[];
 for(let y=0;y<PART;y++)for(let x=0;x<PART;x++){const a=y*(PART+1)+x,b=a+PART+1;index.push(a,a+1,b,b,a+1,b+1)}
 const order=new THREE.Uint16BufferAttribute(index,1);
 for(let y=0;y<H;y+=PART)for(let x=0;x<W;x+=PART){
  const cell=new Uint16Array((PART+1)*(PART+1)*2);let i=0;
  for(let v=0;v<=PART;v++)for(let u=0;u<=PART;u++){cell[i++]=x+u;cell[i++]=Math.min(H-1,y+v)}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('cell',new THREE.Uint16BufferAttribute(cell,2));geometry.setIndex(order);parts.push({x,y,geometry});
 }
 const vertexShader=`
  attribute vec2 cell;
  uniform sampler2D depth;
  uniform vec3 eye;
  uniform mat3 turn;
  varying vec2 at;
  varying float edge;
  void main(){
   vec2 d=texelFetch(depth,ivec2(mod(cell.x,2048.),cell.y),0).rg;
   at=(cell+.5)/vec2(2048.,1024.);edge=d.y;
   float t=at.x*6.2831853,p=(at.y-.5)*3.14159265;
   vec3 world=eye+turn*vec3(cos(p)*cos(t),sin(p),cos(p)*sin(t))*d.x;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;
 // WHOLE: the skin stays closed (the empty room), otherwise it is cut between two things
 const paint=(eye,turn,image,depth,whole)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader,uniforms:{eye,turn,image,depth},defines:whole?{WHOLE:1}:{},fragmentShader:`
  uniform sampler2D image,depth;
  varying vec2 at;
  varying float edge;
  float away(ivec2 q){return texelFetch(depth,ivec2(q.x&2047,clamp(q.y,0,1023)),0).r;}
  void main(){
   vec2 dx=dFdx(at),dy=dFdy(at);
   #ifndef WHOLE
    if(edge>.02){
     ivec2 q=ivec2(floor(at*vec2(2048.,1024.)-.5));
     float a=away(q),b=away(q+ivec2(1,0)),c=away(q+ivec2(0,1)),d=away(q+ivec2(1,1));
     float low=min(min(a,b),min(c,d));if(max(max(a,b),max(c,d))>low*1.05+.9)discard;
    }
   #endif
   gl_FragColor=textureGrad(image,at,dx,dy);
   gl_FragColor.a=1.;
   #include <colorspace_fragment>
  }`});
 function slot(){
  const s={key:null,image:null,eye:new THREE.Vector3(),boxes:[],scenes:{}};
  s.u={eye:{value:s.eye},turn:{value:new THREE.Matrix3()},image:{value:null},depth:{value:null},paper:{value:null},behind:{value:null}};
  for(const [name,image,depth] of [['first',s.u.image,s.u.depth],['empty',s.u.paper,s.u.behind]]){
   const material=paint(s.u.eye,s.u.turn,image,depth,name==='empty'),holder=new THREE.Scene();
   for(const p of parts){const m=new THREE.Mesh(p.geometry,material);m.frustumCulled=false;holder.add(m)}
   s.scenes[name]=holder;
  }
  return s;
 }
 const slots=[slot(),slot()];
 const frustum=new THREE.Frustum(),screen=new THREE.Matrix4();
 function show(s,name){
  s.scenes[name].children.forEach((m,i)=>m.visible=frustum.intersectsBox(s.boxes[name==='empty'?1:0][i]));
  renderer.render(s.scenes[name],cam);
 }
 // what the main picture shows; its gaps show the empty room
 function compose(i){
  const a=slots[i],auto=renderer.autoClear;
  renderer.autoClear=false;renderer.clear();
  show(a,'empty');renderer.clearDepth();
  show(a,'first');
  renderer.autoClear=auto;
 }
 const sheet=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});
 const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{map:{value:sheet.texture},amount:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D map;uniform float amount;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(map,u).rgb,amount);
  #include <colorspace_fragment>
 }`}));
 veil.frustumCulled=false;const over=new THREE.Scene();over.add(veil);
 const held=new Set();
 let extra=null,trip=null,last=0,session=0;
 const canvas=renderer.domElement,soften=px=>canvas.style.filter=px?`blur(${px.toFixed(1)}px)`:'';
 const reset=()=>{session++;soften(0);held.clear();extra=null;trip=null;last=0;for(const s of slots)s.key=s.image=null};
 // open a picture up at the place it was taken
 function fill(s,key,image,depth){
  s.key=key;s.image=image;s.eye.copy(spot(key));
  s.u.image.value=image;s.u.depth.value=depth.near;s.u.behind.value=depth.back;s.u.paper.value=depth.paper;s.u.turn.value.copy(axes(key)).transpose();
  const point=new THREE.Vector3();
  s.boxes=[depth.near,depth.back].map(map=>parts.map(p=>{
   const d=map.image.data;
   const box=new THREE.Box3();
   for(let y=p.y;y<=p.y+PART;y+=8)for(let x=p.x;x<=p.x+PART;x+=8){
    const v=Math.min(H-1,y),far=d[(v*W+x%W)*2],t=(x+.5)/W*Math.PI*2,h=((v+.5)/H-.5)*Math.PI;
    box.expandByPoint(point.set(Math.cos(h)*Math.cos(t),Math.sin(h),Math.cos(h)*Math.sin(t)).multiplyScalar(far).applyMatrix3(s.u.turn.value).add(s.eye));
   }
   return box.expandByScalar(.3);
  }));
 }
 // ---------- the places one step away: over clear floor only, checked against the furniture
 const here=()=>extra??panoOf(room());
 function ways(){
  const v=rooms[room()],at=here(),pre=room().match(/^[\dG]-(north-)?/)?.[0]||'';if(!at)return[];
  const home=key=>more[key]?[pre+more[key],more[key]].find(q=>rooms[q]?.floor===v.floor):Object.keys(rooms).find(q=>rooms[q].floor===v.floor&&!!rooms[q].mir===!!v.mir&&panoOf(q)===key);
  return links.filter(l=>l[0]===at||l[1]===at).map(([a,b,via=[]])=>{const back=b===at,key=back?a:b,path=via.map(p=>place(...p));if(back)path.reverse();return{key,id:home(key),path:[spot(at),...path,spot(key)]}}).filter(w=>w.id);
 }
 const flat=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z),apart=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 // nearby pictures are fetched ahead, so the first step starts at once
 function ready(){for(const w of ways().sort((a,b)=>a.path[0].distanceTo(a.path.at(-1))-b.path[0].distanceTo(b.path.at(-1))).slice(0,2)){fetchDepth(w.key);fetchPano(w.key)}const at=here();if(at)fetchDepth(at)}
 async function travel(way){
  const me=++session,at=here(),image=ball.material.map;trip={wait:true};
  const [a,b,t]=await Promise.all([fetchDepth(at),fetchDepth(way.key),fetchPano(way.key)]);
  if(me!==session)return;
  if(!a||!b||!t){trip=null;return}
  fill(slots[0],at,image,a);fill(slots[1],way.key,t,b);
  const legs=way.path.slice(1).map((p,i)=>p.distanceTo(way.path[i])),far=legs.reduce((x,y)=>x+y);
  trip={way,legs,far,t:0,mix:0,time:.4+far/2.1};last=0;onMove();update();
 }
 function towards(keys){
  const dir=cam.getWorldDirection(new THREE.Vector3()).setY(0).normalize(),side=new THREE.Vector3(-dir.z,0,dir.x);
  const to=dir.multiplyScalar(keys.has('KeyW')-keys.has('KeyS')).addScaledVector(side,keys.has('KeyD')-keys.has('KeyA'));
  return to.lengthSq()?to.normalize():null;
 }
 function set(fresh){
  const to=towards(held);if(!to)return;
  if(!here())return void(fresh&&step(to,.9));   // a room that only exists as a model
  const angle=Math.atan2(to.x,to.z),best=ways().map(w=>({w,a:apart(flat(cam.position,w.path[1]),angle)})).sort((a,b)=>a.a-b.a)[0];
  if(best?.a<.95)return void travel(best.w);
  if(fresh)door(to);
 }
 function keydown(e){
  if(!active()||!['KeyW','KeyA','KeyS','KeyD'].includes(e.code)||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();
  const fresh=!held.has(e.code);held.add(e.code);
  if(fresh&&!trip)set(true);
 }
 addEventListener('keydown',keydown);
 addEventListener('keyup',e=>held.delete(e.code));
 addEventListener('blur',()=>held.clear());
 function tick(now){
  if(!trip||trip.wait)return;
  const dt=last?Math.min((now-last)/1000,.05):1/60;last=now;
  trip.t=Math.min(1,trip.t+dt/trip.time);
  const e=trip.t*trip.t*(3-2*trip.t),{way,legs,far}=trip;
  let d=e*far,i=0;while(i<legs.length-1&&d>legs[i])d-=legs[i++];
  cam.position.lerpVectors(way.path[i],way.path[i+1],Math.min(1,d/legs[i]));
  const m=Math.min(1,Math.max(0,(e-.32)/.36));trip.mix=m*m*(3-2*m);
  // away from both places the pictures only guess what is behind the furniture: the view goes soft there, and sharp again on arrival
  const off=Math.min(cam.position.distanceTo(way.path[0]),cam.position.distanceTo(way.path.at(-1)));soften(off<.06?0:Math.min(9,(off-.06)*16));
  if(trip.t===1){
   soften(0);   facePano(way.key,slots[1].image);trip=null;extra=more[way.key]?way.key:null;
   arrive(way.id,!!extra);cam.position.copy(spot(way.key));ready();if(held.size)set(false);
  }
  update();
 }
 function draw(){
  if(!trip||trip.wait)return false;
  cam.updateMatrixWorld();frustum.setFromProjectionMatrix(screen.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  if(trip.mix===0||trip.mix===1){compose(trip.mix);return true}
  const size=renderer.getDrawingBufferSize(new THREE.Vector2());sheet.setSize(size.x,size.y);
  renderer.setRenderTarget(sheet);compose(1);renderer.setRenderTarget(null);
  compose(0);
  veil.material.uniforms.amount.value=trip.mix;
  const auto=renderer.autoClear;renderer.autoClear=false;renderer.render(over,cam);renderer.autoClear=auto;
  return true;
 }
 // ---------- rings on the floor show where the next standing places are
 const floor=new THREE.Scene(),ring=(a,b,color,opacity)=>new THREE.Mesh(new THREE.RingGeometry(a,b,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color,opacity,transparent:true,depthTest:false,toneMapped:false}));
 const rings=[0,1,2,3,4].map(()=>{const g=new THREE.Group();g.add(ring(.19,.3,0x1c1712,.38),ring(.215,.275,0xfff6e6,.95),ring(0,.075,0xfff6e6,.95));floor.add(g);return g});
 const ringAt=w=>w.path[1].clone().setY(w.path[1].y-1.53);
 function marks(){
  if(trip||!active()||!here())return;
  const list=ways();rings.forEach((g,i)=>{g.visible=!!list[i];if(list[i])g.position.copy(ringAt(list[i]))});
  const auto=renderer.autoClear;renderer.autoClear=false;renderer.render(floor,cam);renderer.autoClear=auto;
 }
 // a tap on a ring, or on the floor next to it
 function tap(origin,dir){
  if(trip||!here())return !!trip;
  const near=ways().map(w=>{const p=ringAt(w),k=(p.y-origin.y)/dir.y,q=origin.clone().addScaledVector(dir,k);return{w,d:dir.y<0?q.distanceTo(p)/Math.max(1,origin.distanceTo(p)/2.5):99}}).sort((a,b)=>a.d-b.d)[0];
  if(near?.d<.6){travel(near.w);return true}
  // or anywhere on the floor in that direction
  const angle=Math.atan2(dir.x,dir.z),way=dir.y<-.12&&ways().map(w=>({w,a:apart(flat(cam.position,w.path[1]),angle)})).sort((a,b)=>a.a-b.a)[0];
  if(way&&way.a<.22){travel(way.w);return true}
  return false;
 }
 return {tick,reset,keydown,draw,marks,tap,ready,ways,get rings(){return ways().length},get travelling(){return !!trip&&!trip.wait},get moving(){return !!trip||!!extra}};
}
