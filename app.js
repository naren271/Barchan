import * as THREE from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {DRACOLoader} from './lib/DRACOLoader.js';
import {OrbitControls} from './lib/OrbitControls.js';
import {skyMaterial,dressSand,surroundings} from './env.js';
import {mirrorLake} from './lake.js';
const $=s=>document.querySelector(s),body=document.body,D=await (await fetch('data.json')).json();
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,small=()=>innerWidth<701;
const V=(x,y,z)=>new THREE.Vector3(x,z,-y); // Blender metres to three.js
const HOME='4',Z4=D.floors[4].z,zOf=k=>D.floors.find(f=>f.id===k).z,FULL='1234';
// which parts of the finished home stand on each floor; from = where the south home starts, metres
const ALL=['W','Wp','S','M','D','H','B3','GB','B2','Core'],PLAN={1:{from:-99,set:ALL},2:{from:-99,set:ALL},3:{from:-99,set:ALL},4:{from:-99,set:[...ALL,'Sh']},
 5:{from:3.6,set:['W','Wp','M','D','H','GB','B2','Core','U5']},6:{from:7.25,set:['W','D','H','B2','Core','U6']},7:{from:13.25,set:['W','H','Core','U7']}};
// at = where D5's camera stood, az = compass direction of the middle of the picture; both read from the D5 project
const PANO={living:{at:[8.508,10.654],az:-38.459},bedroom:{at:[3.95,2.40],az:35},bedroom2:{at:[14.10,10.20],az:-40},bedroom3:{at:[11.65,6.05],az:125},dressing:{at:[9.6,1.9],az:90},bath:{at:[11.9,1.75],az:120},bath2:{at:[14.85,8.5],az:-85},bath3:{at:[11.5,8.5],az:81},hall:{at:[9.75,13.6],az:180},loggia:{at:[1.75,11.8],az:-170},lobby:{at:[10.5,24.4],az:-66},majlis2:{at:[6.6,9.7],az:-38.459},dining2:{at:[6.4,14.8],az:-38.459},kitchen2:{at:[4.7606,14.8743],az:-38.459},hall2:{at:[9.9,6.6],az:180},bedroom4:{at:[7.2,2.5],az:35},lobby2:{at:[8.4,23.4],az:-66}},MORE={majlis2:'majlis',dining2:'dining',kitchen2:'dining',hall2:'hall',bedroom4:'bedroom',lobby2:'lobby'},
// standing places joined by clear floor (checked against the furniture); the third entry is a corner on the way
 GLIDES=[['living','majlis2'],['living','hall'],['living','dining2'],['hall','dining2'],['dining2','kitchen2'],['hall','hall2'],['bedroom','bedroom4'],['bedroom4','dressing',[[8,1.95]]],['dressing','bath'],['lobby','lobby2']],
 PANO_ROOMS={majlis:'living',dining:'living',bedroom:'bedroom',bedroom2:'bedroom2',bedroom3:'bedroom3',dressing:'dressing',bath:'bath',bath2:'bath2',bath3:'bath3',hall:'hall',loggia:'loggia'},panoOf=k=>k==='1-loggia'?null:ROOMS[k]?.pano||PANO_ROOMS[baseId(k)]; // level 1 has a planter where the loggia picture was taken
// rooms to step into: label point, eye point (z above the floor), direction. Rooms with a D5 picture use its exact camera.
const ROOMS={};{const add=(k,id,name,at,eye,yaw,o={})=>ROOMS[(k===HOME?'':k+'-')+id]={name,floor:k,at,pos:[eye[0],eye[1],zOf(k)+(eye[2]||1.55)],yaw,...o};
 const pics={bedroom:[5.7,3.4],majlis:[5.4,9.7],dining:[5.8,13.4],bedroom2:[14.1,12.3],bedroom3:[13.9,6.2]};
 for(const k of FULL){for(const id in pics){const v=D.views[id];add(k,id,v.name,pics[id],[v.pos[0],v.pos[1],v.pos[2]-Z4],v.yaw,{pic:id,hfov:v.hfov,eye:v.eye,stand:id==='dining'?[8.5,10.62]:null})}
  add(k,'dressing','Dressing room',[9.5,1.9],[9.6,1.9],169,{quiet:1});add(k,'bath','Main bath',[13.2,1.9],[11.9,1.75],109,{quiet:1});add(k,'hall','Hall',[9.85,8],[9.75,13.6],205,{quiet:1});
  add(k,'bath3','Bath, bedroom 3',[11.8,8.4],[11.5,8.5],31,{quiet:1});add(k,'bath2','Bath, bedroom 2',[14.4,8.4],[14.85,8.5],-42,{quiet:1});add(k,'pantry','Pantry',[4.7,17],[6.4,16.9],275,{quiet:1});add(k,'loggia','Loggia',[1.4,8],...(k==='1'?[[1.5,6.1],-15]:[[1.75,11.8],-145]),{quiet:1})}
 // floors 5-7 repeat the finished home where a terrace has not changed the room: same picture, or its mirror image in the north home
 const reuse=(k,pre,ids,loud,mir=false,more='')=>ids.forEach(id=>{const q=ROOMS[id],p=PANO_ROOMS[id],e=PANO[p].at,y=n=>mir?36-n:n;add(k,pre+id,q.name+more,[q.at[0],y(q.at[1])],[e[0],y(e[1]),q.pos[2]-Z4],mir?180-q.yaw:q.yaw,{pano:p,mir,quiet:!loud.includes(id)})}),every=Object.keys(PANO_ROOMS);
 reuse('5','',['majlis','dining','bedroom2','bath2'],['majlis','dining','bedroom2']);reuse('6','',['bedroom2'],['bedroom2']);
 // level 6 has a planter where the loggia picture was taken
 for(const k of '56')reuse(k,'north-',k==='6'?every.filter(id=>id!=='loggia'):every,['majlis','bedroom'],true,', north home');
 reuse('7','',every,['majlis','dining','bedroom','bedroom2','bedroom3'],true);
 add('G','lobby','Lobby lounge',[6.6,26.2],[10.5,24.4],-66,{pano:'lobby'});
 const unfinished=false; // rooms of their own, not made in D5 yet: true brings them back as the plain 3D model
 if(unfinished){add('5','library','Library',[5.4,5],[8.4,5.2],-105);add('5','bedroom3','Bedroom 3',[13.2,5.6],[11.6,4.4],50);
  add('6','living','Living room',[6.4,9.1],[3.6,11.2],125);add('6','dining','Dining and kitchen',[5.8,13.4],[8.5,10.62],-38.459);add('6','bath','Bath',[12.8,8.4],[11.5,8.55],100);
  add('7','lounge','Garden lounge',[5.6,14.6],[6.9,15.25],-105);
  add('G','cafe','Cafe',[8,7],[12.6,2.9],-55);add('G','gym','Gym',[8,32.5],[8.6,29.7],-40,{cube:[8,32.2]});add('G','reception','Reception',[12,20.7],[12.75,23.2],-164)}
 const c=D.views.court;for(const [id,name] of Object.entries({hero:'Residence',lake:'Lake',entrance:'Entrance',court:'Pool court',east:'East side'}))ROOMS[id]={...c,name,floor:null,at:[33,4],pic:id,exterior:true}}
const say=f=>({G:'The lobby lounge and reception',5:'One three-bedroom home and one two-bedroom home',6:'One three-bedroom home and one one-bedroom home',7:'One penthouse'})[f.id]||'Two three-bedroom homes';
const title=f=>f.id==='G'?'Ground floor':'Level '+['one','two','three','four','five','six','seven'][f.id-1];

// ---------- drawing used as the menu: section of the building, then plan of the open home ----------
const el=(t,a={},p)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)n.setAttribute(k,a[k]);p?.append(n);return n};
const press=(n,label,fn,hov)=>{n.setAttribute('tabindex',0);n.setAttribute('role','button');n.setAttribute('aria-label',label);n.onclick=fn;n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}};n.onpointerenter=n.onfocus=()=>hov(true);n.onpointerleave=n.onblur=()=>hov(false)};
const section=el('svg',{viewBox:'-3.4 -32.4 57.4 33',role:'group','aria-label':'Section of the building'}),plan=el('svg',{class:'plan',viewBox:'-.3 -18.4 16.8 18.8',role:'group','aria-label':'Plan of the home'});
const X=y=>D.north-y,rows={},cells={};
for(const f of D.floors){const g=el('g',{class:'f'+(f.id===HOME?' home':'')},section);el('rect',{x:0,y:-f.z-f.h,width:D.north-f.south,height:f.h},g);el('text',{x:-.9,y:-f.z-f.h/2+.7},g).textContent=f.id;press(g,`${title(f)}: ${f.use}`,()=>go('level-'+f.id),on=>hover(on?f.id:null));rows[f.id]=g}
el('path',{class:'ground',d:'M-3 0H53.8'},section);
el('path',{class:'curve',d:'M'+D.curve.map(([a,b])=>`${a} ${-b}`).join('L')},section);
const roomView=n=>({'Main bedroom':'bedroom','Bedroom 2':'bedroom2','Bedroom 3':'bedroom3',Loggia:'loggia',Dressing:'dressing','Main bath':'bath',Hall:'hall',Bath:'bath3','Bath 2':'bath2',Pantry:'pantry'})[n];
const here=id=>state.floor===HOME?id:state.floor+'-'+(ROOMS[state.room]?.mir?'north-':'')+id;
const baseId=id=>id&&id.replace(/^\d-(north-)?/,'');
const cell=(key,name,[a,b,c,d])=>{const g=el('g',{class:'r go'},plan);el('rect',{x:a,y:-d,width:c-a,height:d-b},g);if(ROOMS[key].quiet)g.classList.add('quiet');press(g,name,()=>go(here(key)),on=>over(here(key),on));cells[key]=g};
for(const r of D.rooms){const k=roomView(r.name);if(r.name.startsWith('Majlis')){cell('majlis','Majlis',[r.rect[0],r.rect[1],r.rect[2],10.6]);cell('dining','Dining and kitchen',[r.rect[0],10.6,r.rect[2],r.rect[3]])}else if(k)cell(k,ROOMS[k].name,r.rect)}
for(const [a,b,c,d] of D.walls)el('rect',{class:'w',x:a,y:-d,width:c-a,height:d-b},plan);
for(const [x,y,w,h] of [[0,0,16,.3],[0,0,.3,18],[15.7,0,.3,18]])el('rect',{class:'w',x,y:-y-h,width:w,height:h},plan);
for(const [a,b,c,d] of D.openings)el('path',{class:'o',d:c-a>d-b?`M${a} ${-(b+d)/2}H${c}`:`M${(a+c)/2} ${-b}V${-d}`},plan);
const cone=el('g',{class:'cone',visibility:'hidden'},plan);el('path',{d:'M0 0L-1.5 -2.6A3 3 0 0 1 1.5 -2.6Z'},cone);el('circle',{r:.42},cone);
$('#map').innerHTML='<p id="where"></p><div id="draw"></div>';
const levels=document.createElement('div');levels.id='levels';
for(const f of D.floors){const b=document.createElement('button');b.textContent=f.id;b.setAttribute('aria-label',title(f));b.onclick=()=>go('level-'+f.id);levels.append(b)}
// name over the drawing: what the pointer is on, else where the visitor is
const where=t=>$('#where').textContent=t||(state.room&&state.floor?title(D.floors.find(f=>f.id===state.floor)):state.floor?'Floors':'Eight floors');

// ---------- scene ----------
const r=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
r.setPixelRatio(Math.min(devicePixelRatio,small()?1.5:2));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;r.localClippingEnabled=true;
r.toneMapping=THREE.NeutralToneMapping;$('#stage').append(r.domElement);
r.domElement.setAttribute('role','img');r.domElement.setAttribute('aria-label','3D model of the building');
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.05,3000),orbit=new OrbitControls(cam,r.domElement);
Object.assign(orbit,{enablePan:false,enableDamping:!still,dampingFactor:.07,rotateSpeed:.55,zoomSpeed:.7});
const SKY={
 day:{top:'#1f66b4',low:'#dbe9f2',ground:'#c79a63',sun:'#ffe9cb',si:3.65,az:192,al:29,hs:'#c8ddf5',hg:'#c99a62',hi:.58,exp:1.02,glow:0,env:.48,cloud:'#ffffff',amount:.85,night:0},
 sunset:{top:'#5b82bd',low:'#f8d3ab',ground:'#c39a6c',sun:'#ffbd85',si:3.3,az:236,al:13,hs:'#bcc6ea',hg:'#c69468',hi:.85,exp:.95,glow:.45,env:.42,cloud:'#ffc9a6',amount:.95,night:.0},
 night:{top:'#101b3a',low:'#4a5d8c',ground:'#3a3d50',sun:'#a9bdec',si:1.1,az:215,al:42,hs:'#6f86bd',hg:'#5b5360',hi:.95,exp:1.1,glow:1,env:.4,cloud:'#33426b',amount:.5,night:1}};
const C=c=>new THREE.Color(c),now={};
for(const k in SKY.day)now[k]=typeof SKY.day[k]==='string'?C(SKY.day[k]):SKY.day[k];
const dome=new THREE.Mesh(new THREE.SphereGeometry(2600,48,32),skyMaterial(now));
scene.add(dome);scene.fog=new THREE.Fog('#fff',260,2300);
const hemi=new THREE.HemisphereLight(),sun=new THREE.DirectionalLight();scene.add(hemi,sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.setScalar(small()?2048:4096);sun.shadow.bias=-.00009;sun.shadow.normalBias=small()?.035:.018;sun.target.position.set(14,10,-16);
Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:100,far:240});
const lamps=Array.from({length:8},()=>{const l=new THREE.PointLight('#ffbe7d',0,13,1.6);scene.add(l);return l});
// after dark the same eight lights serve the open floor, or the court when the building is whole
function placeLamps(k){const f=D.floors.find(f=>f.id===k);(f?[[5.6,2.6],[5.6,8.3],[5.6,13.8],[13,3],[13,9],[5.6,27.7],[5.6,22.2],[5.6,33.4]].map(([x,y])=>[x,f.id===HOME?y:Math.max(y,f.south+2),f.z+2.3]):[[3,-3,3],[9,-4,3],[14,-3,3],[20,5,3],[20,13,3],[20,22,3],[41,4,2.4],[41,10,2.4]]).forEach((p,i)=>lamps[i].position.copy(V(...p)));dirty=2}
const pm=new THREE.PMREMGenerator(r),envScene=new THREE.Scene(),envDome=dome.clone();envDome.material=dome.material;envDome.scale.setScalar(.02);envScene.add(envDome);let env=null;
function light(){hemi.color.copy(now.hs);hemi.groundColor.copy(now.hg);hemi.intensity=now.hi;sun.color.copy(now.sun);sun.intensity=now.si;scene.fog.color.copy(now.low);r.toneMappingExposure=now.exp;
 const a=now.az*Math.PI/180,e=now.al*Math.PI/180;sun.position.copy(sun.target.position).add(V(Math.sin(a)*Math.cos(e),Math.cos(a)*Math.cos(e),Math.sin(e)).multiplyScalar(170));
 dome.material.uniforms.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();dome.material.uniforms.amount.value=now.amount;dome.material.uniforms.night.value=now.night;
 for(const m of glows)m.emissiveIntensity=m.userData.base+now.glow*m.userData.k;scene.environmentIntensity=now.env;lampLevel();r.shadowMap.needsUpdate=true;dirty=2}
const lampLevel=()=>{const day=1-now.glow;for(const l of lamps){l.intensity=Math.max(now.glow*now.glow*26,under?4:0);l.color.set('#ffbe7d');if(under)l.color.lerp(C('#fff3e4'),day)}
 if(under){hemi.color.lerp(C('#fffaf2'),.75*day);hemi.groundColor.lerp(C('#f3eadc'),.85*day);hemi.intensity=now.hi*(1+.75*day);r.toneMappingExposure=now.exp*(1+.12*day)}
 for(const m of panes){m.opacity=under?.07:m.userData.op;m.roughness=under?.6:.06}};
function bakeEnv(){
 env?.dispose();
 env=pm.fromScene(envScene,0,.1,200);
 scene.environment=env.texture;
 // Give the glazing its own reflection strength, independent of the diffuse sky fill.
 for(const glass of [mats.tGlass,mats.tRail])glass.envMap=env.texture;
 dirty=2;
}

// ---------- models ----------
const glows=[],mats={},clay=new THREE.MeshStandardMaterial({color:'#cfcac2',roughness:1}),floors={},parts=[],sandMeshes=[],panes=new Set();let grey=false,dirty=2,under=false;
const LOOK={Rail:{color:'#a9c4ca',roughness:.05,metalness:0,opacity:.22},Glass:{color:'#8fb2bd',roughness:.06,metalness:0,opacity:.32},Sheer:{opacity:.5},Reed:{opacity:.4},Smoke:{opacity:.5},Mirror:{metalness:1,roughness:.08,color:'#d9dcdc'}};
const GLOW={Glow:2.6,Lamp:3,Cove:2.2,GlowS:2.2,Glass:.62,ShadeStone:1.6,Alabaster:1.4,RoomLight:3,OnyxHoney:.7,OnyxArchHoney:1.1,OnyxArch:1.1};
function dress(o,set){const k=o.material.name.replace(/^(BX|BH|PR) /,'').replace(/\.\d+$/,'').split(' ')[0],id=set+k;let m=mats[id];
 if(!m){m=mats[id]=o.material.clone();m.envMapIntensity=1;const q=LOOK[k];if(q){if(q.color)m.color.set(q.color);for(const p of ['roughness','metalness'])if(p in q)m[p]=q[p];if(k==='Mirror')m.userData.mirror=true;if(k==='Glass'||k==='Rail'){m.userData.op=q.opacity;panes.add(m)}if(q.opacity){m.transparent=true;m.opacity=q.opacity;m.depthWrite=false}}
  if(m.map)m.map.anisotropy=8;if(set==='t'&&k==='Floor'){m.roughness=.75;m.envMapIntensity=.45}if(set==='t'&&/^Stone(?!D)/.test(k))m.color.multiply(new THREE.Color().setRGB(1.3,1.5,1.85)); // paler, as in the D5 pictures
  if(/Grass/.test(k))m.side=THREE.DoubleSide;if(k==='Mulch2')m.color.set('#7a5a41');
  if(k in GLOW&&!(set==='home'&&k==='Glass')){m.emissive=C(k==='Glass'?'#ffb765':'#ffc27a');m.userData={...m.userData,k:GLOW[k],base:k==='Glass'?0:.25};glows.push(m)}}
 o.material=m;o.userData.m=m;o.userData.glass=/Glass|Rail|Sheer|Reed|Smoke/.test(k);o.castShadow=!o.userData.glass&&!/Sand|Road|Water/.test(k);o.receiveShadow=true;parts.push(o)}
const floorOf=n=>{const g=n.split('__')[0];return /^L[G\d][ic]?$/.test(g)?g.slice(1):g==='Roof'?'Roof':g==='Sweep'?'Sweep':null};
const loader=new GLTFLoader(),draco=new DRACOLoader().setDecoderPath('lib/draco/');loader.setDRACOLoader(draco);
const got={};const load=(n,size)=>loader.loadAsync(`models/${n}.glb`,e=>{got[n]=Math.min(1,e.loaded/size);const p=(got.tower||0)*.72+(got.home||0)*.28;$('#intro').style.setProperty('--p',p)});
let tower,home;
try{[tower,home]=(await Promise.all([load('tower',5284348),load('home',3201584)])).map(g=>g.scene)}
catch(e){$('#lead').textContent='The model did not load. Check your connection and reload the page.';throw e}
tower.traverse(o=>{if(!o.isMesh)return;const f=floorOf(o.name);dress(o,'t');if(f){o.userData.f=f;(floors[f]??=[]).push(o)}});
// The compact GLB retains the original UVs but omits the façade relief maps.
const facadeLoader=new THREE.TextureLoader();
function facadeTexture(name,color=false){
 const tex=facadeLoader.load('tex/'+name+'.webp',()=>dirty=2);
 tex.flipY=false;
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.anisotropy=8;
 if(color)tex.colorSpace=THREE.SRGBColorSpace;
 return tex;
}
const stoneRelief=facadeTexture('stone_plain_normal');
for(const [key,file] of [['StonePlain'],['StoneWall','stone_wall'],['Plaster','plaster']]){
 const m=mats['t'+key];
 if(file){
  m.map=facadeTexture(file+'_color',true);
  m.color.set(0xffffff);
 }
 m.normalMap=file?facadeTexture(file+'_normal'):stoneRelief;
 m.normalScale.setScalar(key==='Plaster'?.65:1.4);
 m.roughness=key==='Plaster'?.8:.66;
}
mats.tBronze.roughness=.31;
for(const glass of [mats.tGlass,mats.tRail]){
 glass.envMapIntensity=1.65;
 glass.userData.op=glass===mats.tGlass ? .43 : .28;
}
for(const o of parts)if(o.userData.f==null&&/^Ground__Sand/.test(o.name)){sandMeshes.push(o)}
dressSand(sandMeshes[0].userData.m,()=>dirty=2);sandMeshes.forEach(o=>o.material=o.userData.m=sandMeshes[0].userData.m);
// the finished home, twice: south one can be cut off where a terrace starts, north one is its mirror image
const homes=new THREE.Group(),cut=new THREE.Plane(new THREE.Vector3(0,0,-1),999),south=[],north=[],group=o=>o.name.split('__')[0],cutMats=new Map();
const clayCut=clay.clone();clayCut.clippingPlanes=[cut];clayCut.clipShadows=true;
home.traverse(o=>{if(o.isMesh)dress(o,'home')});const twin=home.clone();
{const ground=[];home.traverse(o=>{if(!o.isMesh)return;if(group(o)==='GF'){ground.push(o);return}let m=cutMats.get(o.material);if(!m){m=o.material.clone();m.userData=o.material.userData;m.clippingPlanes=[cut];m.clipShadows=true;if(glows.includes(o.material))glows.push(m);if(panes.has(o.material))panes.add(m);cutMats.set(o.material,m)}o.material=o.userData.m=m;o.userData.cut=true;south.push(o)});
 for(const o of ground){o.removeFromParent();scene.add(o);o.userData.f='G';(floors.G??=[]).push(o)}
 const drop=[];twin.traverse(o=>{if(!o.isMesh)return;if(group(o)==='GF')return drop.push(o);parts.push(o);o.userData.glass=o.material.transparent;o.userData.m=o.material;north.push(o)});drop.forEach(o=>o.removeFromParent())}
twin.scale.z=-1;twin.position.z=-36;homes.add(home,twin);homes.visible=false;scene.add(tower,homes);
const outside_=surroundings(scene,V,D.trees,sandMeshes[0].material,sandMeshes,await (await fetch('plants.json')).json(),small()?.5:1);for(const o of outside_.parts){o.userData.m=o.material;o.userData.glass=false;parts.push(o)}
outside_.city.emissive=C('#ffcf96');outside_.city.userData={k:.16,base:0};glows.push(outside_.city);
// villas, park and lake arrive after the building; their sand replaces the first, simpler one
let lake=null;const area=loader.loadAsync('models/area.glb').then(g=>{const sand=sandMeshes[0],old=[...sandMeshes];g.scene.traverse(o=>{if(!o.isMesh)return;dress(o,'t');o.castShadow&&=!/Park/.test(o.name);if(/__Sand/.test(o.name)){o.material=o.userData.m=sand.userData.m;sandMeshes.push(o)}if(/GD__Water/.test(o.name)){o.material=o.userData.m=new THREE.MeshStandardMaterial({color:'#22352f',roughness:.08,envMapIntensity:.8});o.castShadow=false}else if(/__Water/.test(o.name)){lake=mirrorLake(o,r,scene,()=>.25+.75*Math.min(1,now.si*now.hi/2.6)*(1-now.night*.8),()=>small()?outside_.parts.filter(q=>q.isInstancedMesh):[]);lake.mesh=o;o.material=o.userData.m=lake.mat;o.castShadow=false}if(grey)o.material=clay});
 for(const o of old){o.removeFromParent();parts.splice(parts.indexOf(o),1);sandMeshes.splice(sandMeshes.indexOf(o),1)}scene.add(g.scene);light();r.shadowMap.needsUpdate=true;dirty=3}).catch(()=>{});
const order=D.floors.map(f=>f.id),above=k=>[...order.slice(order.indexOf(k)+1).flatMap(f=>[f,f+'i']),'Roof','Sweep',...(k==='G'?['Gc']:[])];

// ---------- camera: one frustum for orbiting and for matching a picture ----------
const lens={l:0,r:0,t:0,b:0};
const free=(fov=innerWidth<innerHeight?56:36)=>{const t=Math.tan(fov*Math.PI/360),a=innerWidth/innerHeight;return{l:-t*a,r:t*a,t,b:-t}};
let look=0; // sideways drag of a picture, -1 to 1
function match(v){const w=Math.tan(v.hfov*Math.PI/360),h=w*9/16,a=innerWidth/innerHeight,top=2*h*v.eye,bot=top-2*h;let k=Math.min(1,a/(16/9));
 if(k<1){const s=(1-k)*w*look;return{l:-w*k+s,r:w*k+s,t:top,b:bot}} const H=2*w/a,m=(top+bot)/2;return{l:-w,r:w,t:m+H/2,b:m-H/2}}
function setLens(q){Object.assign(lens,q);const n=cam.near;cam.projectionMatrix.makePerspective(q.l*n,q.r*n,q.t*n,q.b*n,n,cam.far);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
const pose=v=>{const a=v.yaw*Math.PI/180,p=V(...v.pos),m=new THREE.Matrix4().lookAt(p,p.clone().add(V(Math.sin(a),Math.cos(a),0)),new THREE.Vector3(0,1,0));return{p,q:new THREE.Quaternion().setFromRotationMatrix(m)}};
const aim=(p,t)=>({p,t,q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p,t,new THREE.Vector3(0,1,0)))});
const back=k=>innerWidth<innerHeight?k:1;
function outside(){
 // Orbit around the middle of the tower so the far end stays in frame as it turns.
 const t=V(8,16,12.8);
 const radius=Math.max(82,115*innerHeight/innerWidth);
 return aim(V(-43,-54,5).setLength(radius).add(t),t);
}
function dolls(k){
 const f=D.floors[order.indexOf(k)],z=f.z,wide=k==='G',split=k==='5'||k==='6';
 const y=wide?21.5:k==='7'?25.5:split?(36+f.south)/2:8.6;
 const t=V(8.3,y,z);
 const scale=split?Math.max(1.25,1.65*innerHeight/innerWidth):wide?back(1.35):small()?1.45:1;
 return aim(V(wide?-19:-1.5,y-(wide?10.5:15.1),z+(wide?27:19.5)).sub(t).multiplyScalar(scale).add(t),t);
}

// ---------- moves ----------
let run=null;const ease=x=>x<.5?4*x**3:1-(-2*x+2)**3/2;
function tween(ms,fn,e=ease){run?.();if(still)ms=1;return new Promise(ok=>{const t0=performance.now();let live=true;run=()=>{live=false;ok(false)};(function step(t){if(!live)return;const k=Math.min(1,Math.max(0,(t-t0)/ms));fn(e(k),k);dirty=2;if(k<1)requestAnimationFrame(step);else{live=false;run=null;ok(true)}})(t0)})}
function fly(to,q,ms,e,extra){const a=cam.position.clone(),b=cam.quaternion.clone(),l={...lens},d=a.distanceTo(to.p);orbit.enabled=false;
 return tween(ms,(s,k)=>{cam.position.lerpVectors(a,to.p,s);cam.quaternion.slerpQuaternions(b,to.q,s);setLens(Object.fromEntries(Object.keys(l).map(i=>[i,l[i]+(q[i]-l[i])*s])));extra?.(s,k)},e)}
function settle(to,near,far){orbit.target.copy(to.t);orbit.minDistance=near;orbit.maxDistance=far;orbit.maxPolarAngle=1.52;orbit.enabled=true;orbit.update()}

let state={v:'load',floor:null,room:null},lift=0,lifted=null;
function raise(k,s){lift=s;if(k)lifted=k;const up=lifted?above(lifted):[],plan=PLAN[lifted],open=plan&&s>.5;
 for(const f in floors){const on=up.includes(f),y=on&&!under?s*46:0,seen=under||!(on&&s>.985);for(const o of floors[f]){o.position.y=y;o.visible=seen&&!(open&&(f===lifted+'i'||(f===HOME&&lifted===HOME)))}}
 homes.visible=!!open;if(plan){homes.position.y=zOf(lifted)-Z4+(lifted===HOME?0:.013);cut.constant=-plan.from-.22;   // stop inside the facade wall, so no inner wall sits behind its windows
 
  for(const o of south){const g=group(o);o.visible=g==='Ceiling'?under:g==='Cp'?under&&lifted!=='6':g==='U'+lifted+'c'?under:plan.set.includes(g)}
  for(const o of north){const g=group(o);o.visible=g==='Ceiling'||g==='Cp'?under:ALL.includes(g)||(g==='Sh'&&lifted===HOME)}}
 r.shadowMap.needsUpdate=true;dirty=2}
// eye below the ceiling of the open floor: ceilings and the floors above come back
function indoors(){const z=lifted&&zOf(lifted),y=cam.position.y,n=!!lifted&&lift>.5&&y>z-.5&&y<z+(lifted==='G'?4.2:2.85);if(n!==under){under=n;raise(lifted,lift);light()}}

// ---------- pictures ----------
const box=$('#picture'),img=box.querySelector('img'),ready={};
const fetchPic=k=>ready[k]??=(async()=>{const i=new Image();i.src=`rooms/${k}.webp`;try{await i.decode();return i.src}catch(e){delete ready[k];throw e}})();
let exteriorLoad=0;
async function showExterior(){
 const me=++exteriorLoad,id=state.room,t=body.dataset.time;
 const key=`exterior/${id}_${t}${small()?'_s':''}`;
 box.setAttribute('aria-busy','true');
 $('#lead').textContent='Loading view…';
 try{
  const src=await fetchPic(key);
  if(me!==exteriorLoad||state.room!==id||body.dataset.time!==t)return;
  img.src=src;
  img.alt=ROOMS[id].name+', '+t;
  box.hidden=false;
  place();
  box.classList.add('on');
  $('#lead').textContent=small()?'Drag to see the whole picture.':'';
 }catch(e){
  if(me===exteriorLoad&&state.room===id)$('#lead').textContent='This view could not load. Choose another time or view.';
 }finally{
  if(me===exteriorLoad)box.setAttribute('aria-busy','false');
 }
}
function place(){const W=innerWidth,H=innerHeight,w=Math.max(W,H*16/9),h=w*9/16;img.style.width=w+'px';img.style.height=h+'px';img.style.left=(W-w)/2*(1+look)+'px';img.style.top=(H-h)/2+'px'}
let grab=null;box.onpointerdown=e=>{grab=[e.clientX,look];box.setPointerCapture(e.pointerId)};box.onpointermove=e=>{if(!grab)return;const spare=(Math.max(innerWidth,innerHeight*16/9)-innerWidth)/2;if(spare<=60){if(ROOMS[state.room]?.exterior)return;if(Math.abs(e.clientX-grab[0])>8){grab=null;openLook();last=[e.clientX,e.clientY];held=true;cv.setPointerCapture?.(e.pointerId)}return}if(spare>1){look=Math.max(-1,Math.min(1,grab[1]-(e.clientX-grab[0])/spare));place()}};box.onpointerup=box.onpointercancel=()=>grab=null;

// ---------- routes: the address holds the state, so the browser's Back button works ----------
const go=h=>{if(location.hash.slice(1)===h)return;location.hash=h};
function parse(){const h=decodeURIComponent(location.hash.slice(1));if(Object.hasOwn(ROOMS,h))return{v:'room',room:h,floor:ROOMS[h].floor};const m=h.match(/^(?:level-)?([G1-7])(-|$)/);return m?{v:'floor',floor:m[1],room:null}:{v:'whole',floor:null,room:null}}
let turn=0;
const passage=$('#passage');
// Between rooms the last view stays on screen and melts into the next one, so the screen never goes black.
function snap(){
 paint();passage.width=cv.width;passage.height=cv.height;
 const c=passage.getContext('2d');c.drawImage(cv,0,0);
 if(box.classList.contains('on')&&img.naturalWidth){const b=img.getBoundingClientRect(),k=cv.width/innerWidth;c.drawImage(img,b.left*k,b.top*k,b.width*k,b.height*k)}
}
async function shade(to,push){
 if(to)snap();
 const from=Number(getComputedStyle(passage).opacity);
 passage.getAnimations().forEach(a=>a.cancel());
 passage.style.opacity=to;
 if(to||still||from===to)return;
 await passage.animate([{opacity:1,transform:'none'},{opacity:0,transform:push?'scale(1.07)':'none'}],{duration:push?650:420,easing:'ease-in-out'}).finished.catch(()=>{});
}
async function route(forcePicture){const me=++turn,was=state,next=parse(),fine=()=>me===turn,destination=ROOMS[next.room],key=panoOf(next.room);if(key)shade(1);walk?.reset();state=next;hover(null);
 if(key){
  run?.();run=null;orbit.enabled=false;releaseLook();
  $('#pins').classList.add('off');
  const direct=destination.pic&&(forcePicture===true||forcePicture!==false&&!looking&&!walkPreview);
  const picture=direct?fetchPic(destination.pic).catch(()=>null):fetchPano(key);
  const late=setTimeout(()=>$('#lead').textContent=`Opening ${destination.name}\u2026`,500),src=await picture;clearTimeout(late);
  if(!fine())return;
  if(!src){state=was;orbit.enabled=was.v!=='room';$('#pins').classList.remove('off');$('#lead').textContent='Room unavailable. Try again.';shade(0);return}
  body.dataset.view='room';body.dataset.exterior='false';exteriorLoad++;views();
  words();draw();look=0;placeLamps(next.floor);raise(next.floor,1);
  if(direct){
   stopLook();const view=pose(destination);cam.position.copy(view.p);cam.quaternion.copy(view.q);setLens(match(destination));
   yaw=-destination.yaw*Math.PI/180;updateCone();
   img.src=src;img.alt=destination.name;box.hidden=false;place();box.classList.add('on');
   $('#look').hidden=false;$('#look').textContent='Look around';fetchPano(key);
  }else{
   box.classList.remove('on');cam.position.copy(spot(key));setLens(eyeLens());
   startLook(destination);facePano(key,src);ball.material.opacity=1;spots();walk?.ready();
  }
  dirty=2;
  await new Promise(requestAnimationFrame);
  if(fine())shade(0,true);
  return;
 }
 shade(0);
 $('#pins').classList.add('off');const free_=looking;stopLook();box.classList.remove('on');
 if(was.v==='room'&&!free_){const v=ROOMS[was.room];const p=pose(v);cam.position.copy(p.p);cam.quaternion.copy(p.q);setLens(match(v));dirty=2}
 body.dataset.view=next.v;body.dataset.exterior=!!ROOMS[next.room]?.exterior;exteriorLoad++;words();draw();views();
 if(ROOMS[next.room]?.exterior){run?.();run=null;orbit.enabled=false;look=0;$('#look').hidden=true;clearPins();await showExterior();return}
 const want=next.floor;
 if(lifted&&lift>0&&lifted!==want){const s0=lift;placeLamps(want);if(want){lift=0;raise(want,0)}else tweenLift(s0,0)}
 if(next.v==='whole'){const to=outside();if(await fly(to,free(),1700)&&fine()){raise(null,0);lifted=null;settle(to,34,120);pins()}}
 if(next.v==='floor'){placeLamps(want);const to=dolls(want);if(await fly(to,free(),1800,ease,s=>{if(lift<1)raise(want,Math.max(lift,s))})&&fine()){raise(want,1);settle(to,want==='G'?16:9,want==='G'?80:52);pins()}}
 if(next.v==='room'){
  const v=ROOMS[next.room];
  if(await fly(pose(v),eyeLens(),1500,ease,s=>raise(want,s))&&fine()){
   raise(want,1);startLook(v);turn_();
  }
 }
}

// ---------- 360 pictures from D5: drawn over the 3D room while the visitor stands on the spot they were made from ----------
const ball=new THREE.Mesh(new THREE.SphereGeometry(1,128,64).scale(-1,1,1),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false})),panoScene=new THREE.Scene().add(ball);ball.frustumCulled=false;
const wide=innerWidth>=701&&r.capabilities.maxTextureSize>=8192&&!matchMedia('(pointer:coarse)').matches;
const panoFile=k=>`rooms/${k}_360${wide?'':'_s'}.webp`,panos={},fetchPano=k=>{const kept=panos[k];if(kept){delete panos[k];return panos[k]=kept}return panos[k]=new THREE.TextureLoader().loadAsync(panoFile(k)).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;r.initTexture(t);const old=Object.keys(panos).filter(q=>q!==k);for(const q of old.slice(0,-2))panos[q].then(o=>{if(o&&o!==ball.material.map){o.dispose();delete panos[q]}});return t}).catch(()=>{delete panos[k];return null})};
// doorways to the next rooms, as they are seen in each 360 picture: metres in the plan
const LINKS={living:{hall:[9.75,13.6],bedroom2:[10.65,10.25],loggia:[2.55,11]},hall:{majlis:[5.5,8.6],dining:[5.9,12.5],bedroom:[9.05,5.05],bedroom3:[10.65,6.35],bedroom2:[10.65,10.25]},
 bedroom:{loggia:[2.55,3.2],hall:[9.05,5.05],dressing:[8.35,1.7]},dressing:{bedroom:[8.35,1.7],bath:[10.65,1.65]},bath:{dressing:[10.65,1.65]},bedroom2:{bath2:[15,9.55],hall:[10.65,10.25]},bath2:{bedroom2:[15,9.55]},
 bedroom3:{hall:[10.65,6.35],bath3:[10.65,6.7]},bath3:{hall:[10.65,8.3],bedroom3:[10.65,8]},loggia:{majlis:[2.55,9.4],dining:[2.55,12.6],bedroom:[2.55,3.2]}};
const mirY=y=>ROOMS[state.room].mir?36-y:y,spot=k=>V(PANO[k].at[0],mirY(PANO[k].at[1]),ROOMS[state.room].pos[2]);
function spots(){
 clearPins();
 const own=panoOf(state.room),pre=state.room.match(/^\d-(north-)?/)?.[0]||'';
 for(const id in LINKS[own]){
  let to=pre+id;
  if(!ROOMS[to]&&id==='hall')to=pre+'majlis';
  const k=panoOf(to);
  if(!ROOMS[to]||!k||k===own)continue;
  const [x,y]=LINKS[own][id];
  addPin(to,V(x,mirY(y),zOf(state.floor)+1.25));
  if(!panos[k])fetch(panoFile(k)).catch(()=>{});
 }
 turn_();
 $('#lead').textContent=matchMedia('(pointer:coarse)').matches?'Drag to look around.'+(walk?.rings?' Tap a ring to walk.':''):'Drag to look around. '+(walk?.rings?'Walk with W, A, S and D, or click a ring.':'Turn to a door and press W to walk through.');
 if(ROOMS[state.room].pic)$('#look').textContent='Still view';
 $('#pins').classList.remove('off');dirty=2;
}
function panoOff(){ball.material.opacity=0;dirty=2}
// sharp 16K pieces over the base picture: only those in view are loaded, the longest unused leave graphics memory first
const TILED=new Set(['living','lobby','bedroom','hall','bedroom2','bedroom3','loggia','dressing','bath','bath2','bath3']),sharp=new Map(),sharpMax=wide?64:28;let sharpOf=null,sharpBusy=0;
const sharpClear=k=>{sharpOf=k;for(const m of sharp.values()){ball.remove(m);m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}sharp.clear()};
function sharpTick(){const on=ball.material.opacity===1&&!held;for(const m of sharp.values())m.visible=on&&m.userData.ok===true;if(!on||!TILED.has(sharpOf)||sharpBusy>5)return;
 const f=cam.getWorldDirection(new THREE.Vector3()),half=Math.atan(Math.tan(cam.fov*Math.PI/360)*Math.hypot(1,cam.aspect))+.28,want=[];ball.updateMatrixWorld();
 for(let j=0;j<8;j++)for(let i=0;i<16;i++){const u=(i+.5)/8*Math.PI,v=(j+.5)/8*Math.PI,a=f.angleTo(new THREE.Vector3(Math.cos(u)*Math.sin(v),Math.cos(v),Math.sin(u)*Math.sin(v)).transformDirection(ball.matrixWorld));if(a<half)want.push([a,i,j])}
 want.sort((a,b)=>a[0]-b[0]);for(const [,i,j] of want.slice(0,sharpMax)){const id=i+'_'+j,had=sharp.get(id);if(had){sharp.delete(id);sharp.set(id,had);continue}if(sharpBusy>5)continue;
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,8,8,i/8*Math.PI,Math.PI/8,j/8*Math.PI,Math.PI/8).scale(-1,1,1),new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));m.renderOrder=.5;m.frustumCulled=m.visible=false;sharp.set(id,m);ball.add(m);const k=sharpOf;sharpBusy++;
  new THREE.TextureLoader().loadAsync(`rooms/t/${k}/${id}.webp`).then(t=>{if(sharp.get(id)!==m)return t.dispose();t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;m.material.map=t;m.material.needsUpdate=true;m.userData.ok=true}).catch(()=>{if(sharp.get(id)===m){m.geometry.dispose();m.material.dispose();ball.remove(m);sharp.delete(id)}}).finally(()=>{sharpBusy--;dirty=2})}
 for(const [id,m] of sharp){if(sharp.size<=sharpMax)break;ball.remove(m);m.geometry.dispose();m.material.map?.dispose();m.material.dispose();sharp.delete(id)}}
const panoTurn=k=>{const a=PANO[k].az*Math.PI/180,m=ROOMS[state.room].mir?-1:1;return[m*Math.atan2(-Math.cos(a),-Math.sin(a)),m]};
function facePano(k,t){if(sharpOf!==k)sharpClear(k);[ball.rotation.y,ball.scale.z]=panoTurn(k);if(ball.material.map!==t){ball.material.map=t;ball.material.needsUpdate=true}}

// ---------- looking around inside: drag to turn, WASD to move
let looking=false,yaw=0,pitch=0;const eyeLens=()=>free(innerWidth<innerHeight?74:62);
function turn_(){cam.quaternion.setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));updateCone();dirty=2}
// mirrors show the room as seen from the place the visitor arrives at
const cube=new THREE.CubeCamera(.1,900,new THREE.WebGLCubeRenderTarget(512,{type:THREE.HalfFloatType}));
function mirrors(at){indoors();const M=new Set(parts.map(o=>o.userData.m).filter(m=>m.userData.mirror));if(!under&&state.floor!=='G')return;for(const m of M)m.envMap=null;cube.position.copy(cam.position);if(at)cube.position.copy(V(...at,cam.position.y));cube.update(r,scene);cube.renderTarget.texture.needsPMREMUpdate=true;for(const m of M){m.envMap=cube.renderTarget.texture;m.needsUpdate=true}}
function startLook(v){looking=true;if(!panoOf(state.room))mirrors(v.cube);orbit.enabled=false;yaw=-v.yaw*Math.PI/180;pitch=0;$('#look').hidden=!v.pic;$('#look').textContent='See the finished picture';$('#lead').textContent='Drag to look around.'}
function stopLook(){looking=false;panoOff();$('#look').hidden=true}
function openLook(){return route(false)}
$('#look').onclick=()=>route(looking&&!!ROOMS[state.room].pic&&!walk.moving);
const walkRay=new THREE.Raycaster();
function step(dir,dist){const flat=dir.clone().setY(0).normalize(),solid=[...south,...north,...Object.values(floors).flat(),...parts.filter(o=>o.userData.f==null)].filter(o=>o.visible&&(o.parent!==home&&o.parent!==twin||homes.visible)&&!o.isInstancedMesh&&group(o)!=='Ground');
 const floor=state.floor?zOf(state.floor):0;let d=Math.min(dist,7);for(const h of[.3,.95,1.5]){walkRay.set(cam.position.clone().setY(floor+h),flat);walkRay.far=d+.45;const hit=walkRay.intersectObjects(solid,false).find(q=>!q.object.userData.cut||cut.distanceToPoint(q.point)>0);if(hit)d=Math.min(d,Math.max(0,hit.distance-.45))}
 if(d<.05)return;$('#pins').classList.add('off');const a=cam.position.clone(),b=a.clone().addScaledVector(flat,d);return tween(260+d*230,s=>cam.position.lerpVectors(a,b,s))}
// the door in this direction, if there is one
function ahead(to){let b=.6,id=null;for(const [,p,k] of pinned){const a=Math.atan2(p.x-cam.position.x,p.z-cam.position.z)-Math.atan2(to.x,to.z),d=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(d<b){b=d;id=k}}return id}
function walkTo(e){walkRay.far=1e4;walkRay.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);const o=walkRay.ray;if(ball.material.opacity===1){if(walk.tap(o.origin,o.direction))return;const id=ahead(o.direction);if(id)go(id);return}const z=state.floor?zOf(state.floor):0;if(o.direction.y>-.03)return;step(o.direction,(cam.position.y-z)/-o.direction.y*Math.hypot(o.direction.x,o.direction.z))}
addEventListener('keydown',e=>{if(!looking||run||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='KeyQ')yaw+=.16;else if(e.code==='KeyE')yaw-=.16;else return;e.preventDefault();turn_()});
function tweenLift(a,b){const t0=performance.now(),me=turn;(function f(t){if(me!==turn)return;const k=Math.min(1,Math.max(0,(t-t0)/1300));raise(null,a+(b-a)*ease(k));dirty=2;if(k<1&&!still)requestAnimationFrame(f);else raise(null,b)})(t0)}
const views=()=>document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===state.room));
function words(){const h=$('h1'),p=$('#lead'),b=$('#back');b.hidden=state.v==='whole';
 if(state.v==='whole'){h.textContent='Barchan';p.textContent='A residence at the edge of the Dubai desert. Choose a floor to open it.'}
 if(state.v==='floor'){const f=D.floors[order.indexOf(state.floor)];h.textContent=title(f);p.textContent=f.id==='G'?'Choose the lobby to step inside.':f.id==='7'?'The penthouse. Choose a room to step inside.':'Choose a room to step inside.';b.textContent='Back to the building'}
 if(state.v==='room'){const v=ROOMS[state.room];h.textContent=v.name.replace(', north home','');p.textContent=v.mir?'North home':!v.pic?'':innerWidth/innerHeight<1.5?'Drag to see the whole picture.':'Drag to look around.';b.textContent=v.floor?'Back to '+title(D.floors.find(f=>f.id===v.floor)).replace(/^./,c=>c.toLowerCase()):'Back to the building'}
 document.title=(state.v==='whole'?'Barchan, a residence at the edge of the Dubai desert':h.textContent+', Barchan')}
$('#back').onclick=()=>go(state.v==='room'&&state.floor?'level-'+state.floor:'');
addEventListener('keydown',e=>{if(e.key==='Escape'&&state.v!=='whole')$('#back').click()});
function draw(){
 const v=ROOMS[state.room],inside=FULL.includes(state.floor)||!!v?.mir;
 where();$('#draw').replaceChildren(...inside?[plan,levels]:[section]);
 for(const b of levels.children)b.setAttribute('aria-current',b.textContent===state.floor);
 for(const k in rows)rows[k].classList.toggle('over',k===state.floor);
 if(!inside)return;
 plan.style.transform=v?.mir?'scaleY(-1)':'';
 for(const k in cells){
  cells[k].style.display=ROOMS[here(k)]?'':'none';
  cells[k].classList.toggle('now',k===baseId(state.room));
 }
 cone.setAttribute('visibility',v?'visible':'hidden');
 if(v)updateCone();
}
function updateCone(){
 const mirror=ROOMS[state.room]?.mir;
 const y=mirror?36+cam.position.z:-cam.position.z;
 const angle=mirror?180+yaw*180/Math.PI:-yaw*180/Math.PI;
 cone.setAttribute('transform',`translate(${cam.position.x} ${-y}) rotate(${angle})`);
}

// ---------- pins ----------
let pinned=[];
const clearPins=()=>{$('#pins').replaceChildren();pinned=[]};
function addPin(k,p){const b=document.createElement('button');b.className='pin';b.append(document.createElement('span'),document.createElement('i'));b.firstChild.textContent=looking?ROOMS[k].name.replace(', north home',''):ROOMS[k].name;b.onpointerdown=e=>{down=[e.clientX,e.clientY];if(looking){held=true;last=down}};b.onclick=e=>{if(!e.detail||Math.hypot(e.clientX-down[0],e.clientY-down[1])<7)go(k)};b.onpointerenter=b.onfocus=()=>over(k,true);b.onpointerleave=b.onblur=()=>over(k,false);$('#pins').append(b);pinned.push([b,p,k,b.offsetWidth/2+8]);const q=ROOMS[k].exterior?null:ROOMS[k].pic;if(q&&!looking)fetchPic(q).catch(()=>{delete ready[q]})}
function pins(){
 clearPins();
 if(state.v==='whole')addPin('court',V(33,4,3));
 if(state.floor)for(const k in ROOMS){
  const q=ROOMS[k];
  if(q.floor!==state.floor||q.quiet)continue;
  const at=q.mir&&k.endsWith('bedroom')?[5.7,34.3]:q.at;
  addPin(k,V(...at,zOf(q.floor)+.25));
 }
 $('#pins').classList.remove('off');dirty=2;
}
function over(k,on){where(on&&ROOMS[k]?.name.replace(', north home',''));cells[baseId(k)]?.classList.toggle('over',on);pinned.find(p=>p[2]===k)?.[0].classList.toggle('over',on)}
const v3=new THREE.Vector3(),ray=new THREE.Raycaster();
function pinTick(){
 const header=$('header').getBoundingClientRect(),map=$('#map').getBoundingClientRect(),tools=$('#tools').getBoundingClientRect();
 const done=[],dots=pinned.map(([,p])=>{v3.copy(p).project(cam);return[(v3.x+1)*innerWidth/2,(1-v3.y)*innerHeight/2]});
 for(const [button,point,,half] of pinned){
  v3.copy(point).project(cam);
  let side='';
  if(looking&&(Math.abs(v3.x)>1||v3.z>1)){
   const a=Math.atan2(cam.position.x-point.x,cam.position.z-point.z)-yaw;
   side=Math.sin(a)>0?'left':'right';
  }
  button.dataset.side=side;
  const margin=half+(side?18:0),x=Math.min(innerWidth-margin,Math.max(margin,side?(side==='left'?0:innerWidth):(v3.x+1)*innerWidth/2));
  const spotX=(v3.x+1)*innerWidth/2,spotY=(1-v3.y)*innerHeight/2,anchor=side?spotY:spotY-44;
  const views_=$('#views').getBoundingClientRect(),top=x-half<header.right+8?header.bottom+26:views_.top<200&&x+half>views_.left-8?views_.bottom+26:30;
  const bottom=Math.min(innerHeight-26,x-half<map.right+8?map.top-26:Infinity,tools.height&&x+half>tools.left-8?tools.top-26:Infinity);
  const covers=t=>dots.some(([u,v])=>Math.abs(u-x)<half+2&&Math.abs(v-t)<24&&Math.hypot(u-spotX,v-spotY)>2);
  const near=done.filter(([u,,w])=>Math.abs(u-x)<w+half);
  const candidates=[Math.min(bottom,Math.max(top,anchor)),...near.flatMap(([,y])=>[y-40,y+40]),...dots.flatMap(([u,v])=>Math.abs(u-x)<half+2?[v-26,v+26]:[])];
  const y=candidates.filter(t=>t>=top&&t<=bottom&&near.every(([,v])=>Math.abs(t-v)>=40)).sort((a,b)=>covers(a)-covers(b)||Math.abs(a-anchor)-Math.abs(b-anchor))[0];
  button.style.visibility=y===undefined||(!side&&v3.z>1)?'hidden':'';
  if(y===undefined)continue;
  done.push([x,y,half]);
  button.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;
  const stem=button.lastChild,up=spotY<y,long=Math.abs(spotY-y)-17;
  stem.hidden=!!side||long<4||Math.abs(spotX-x)>half-12;stem.className=up?'up':'';
  stem.style.cssText=`left:${half-8+spotX-x}px;height:${long}px;${up?'bottom':'top'}:34px`;
 }
}

// ---------- pointing at the tower ----------
let hot=null;const glowMat=new THREE.MeshBasicMaterial({color:'#f5b14c',transparent:true,opacity:.42,depthWrite:false}),bands={};
for(const f of D.floors){const m=new THREE.Mesh(new THREE.BoxGeometry(17.4,f.h-.1,D.north-f.south+.3),glowMat);m.position.copy(V(8,(D.north+f.south)/2,f.z+f.h/2));m.visible=false;scene.add(m);bands[f.id]=m}
function hover(k){if(k===hot)return;if(hot){bands[hot].visible=false;if(hot!==state.floor)rows[hot].classList.remove('over')}hot=state.v==='whole'?k:null;where(hot&&title(D.floors[order.indexOf(hot)]));if(hot){bands[hot].visible=true;rows[hot].classList.add('over');const f=D.floors[order.indexOf(hot)];$('#lead').textContent=`${title(f)}. ${say(f)}.`}else if(state.v==='whole')words();dirty=2}
const boxes=D.floors.map(f=>({id:f.id,b:new THREE.Box3().setFromObject(bands[f.id])}));
function pick(e){ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);let best=null,bd=1e9;for(const {id,b} of boxes){const h=ray.ray.intersectBox(b,v3);if(h){const d=h.distanceTo(cam.position);if(d<bd){bd=d;best=id}}}return best}
let down=null,last=null,held=false;const cv=r.domElement;
cv.addEventListener('pointerdown',e=>{if(looking){held=true;last=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)}});
addEventListener('pointermove',e=>{if(!looking||!held||!last)return;const k=2*(lens.t-lens.b)/2/innerHeight;yaw+=(e.clientX-last[0])*k;pitch=Math.max(-1.1,Math.min(1.1,pitch+(e.clientY-last[1])*k));last=[e.clientX,e.clientY];turn_()});
const releaseLook=()=>{held=false;last=null;dirty=2};
addEventListener('pointerup',releaseLook);addEventListener('pointercancel',releaseLook);addEventListener('blur',releaseLook);
cv.addEventListener('pointermove',e=>{if(state.v==='whole'&&!run&&!e.buttons&&e.pointerType==='mouse'){const k=pick(e);hover(k);cv.style.cursor=k?'pointer':''}});
cv.addEventListener('pointerleave',()=>hover(null));
cv.addEventListener('pointerdown',e=>{
 down=[e.clientX,e.clientY];
 if(state.v==='whole')hover(null);
});
cv.addEventListener('pointerup',e=>{if(looking&&!run&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<7)return void walkTo(e);if(state.v==='whole'&&!run&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<7){const k=pick(e);if(k)go('level-'+k)}});

// ---------- time of day and grey model ----------
let timeRun=0;
function time(t,quick){body.dataset.time=t;document.querySelectorAll('#times button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));const from={},to=SKY[t],me=++timeRun,t0=performance.now();for(const k in now)from[k]=now[k].isColor?now[k].clone():now[k];
 (function f(n){if(me!==timeRun)return;const s=quick||still?1:ease(Math.min(1,Math.max(0,(n-t0)/1800)));for(const k in now)if(now[k].isColor)now[k].lerpColors(from[k],C(to[k]),s);else now[k]=from[k]+(to[k]-from[k])*s;light();if(s<1)requestAnimationFrame(f);else bakeEnv()})(t0)}
document.querySelectorAll('#times button').forEach(b=>b.onclick=()=>{time(b.dataset.t);if(ROOMS[state.room]?.exterior)showExterior()});
document.querySelectorAll('#views button').forEach(b=>b.onclick=()=>go(b.dataset.v===state.room?'':b.dataset.v));
$('#clay').onclick=e=>{grey=!grey;e.target.setAttribute('aria-pressed',grey);for(const o of parts){o.material=grey&&!o.userData.glass?(o.userData.cut?clayCut:clay):o.userData.m}dirty=2};

// ---------- start ----------
function size(){r.setSize(innerWidth,innerHeight);if(ROOMS[state.room]?.exterior){place();showExterior()}else if(state.v==='room'&&!run){const v=ROOMS[state.room];if(looking||!v.pic)setLens(eyeLens());else{setLens(match(v));place()}}else if(!run)setLens(free());dirty=2}
addEventListener('resize',size);orbit.addEventListener('change',()=>dirty=2);addEventListener('hashchange',route);
const walkPreview=new URLSearchParams(location.search).has('walk');
const walk=(await import('./walk.js')).createWalk({
 cam,renderer:r,ball,rooms:ROOMS,spot,panoOf,more:MORE,links:GLIDES,place:(x,y)=>V(x,mirY(y),ROOMS[state.room].pos[2]),fetchPano,facePano,update:turn_,step,
 door:to=>{const id=ahead(to);if(id)go(id)},
 axes:k=>{const [y,m]=panoTurn(k);return new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(y).scale(V(1,1,1).set(1,1,m)).invert())},
 active:()=>looking&&!run&&(ball.material.opacity===1||!panoOf(state.room)),
 onMove:()=>{
  $('#pins').classList.add('off');
  $('#look').hidden=false;
  $('#look').textContent='Return to viewpoint';
 },
 room:()=>state.room,
 arrive:(id,between)=>{
  state.room=id;
  $('#pins').classList.remove('off');
  history.replaceState(null,'','#'+id);
  words();draw();spots();
  $('#look').hidden=!between&&!ROOMS[id].pic;
  $('#look').textContent=between?'Return to viewpoint':'Still view';
 }
});
const pendingWalk=new Set();
addEventListener('keyup',e=>pendingWalk.delete(e.code));
addEventListener('blur',()=>pendingWalk.clear());
addEventListener('keydown',async e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!/^Key[WASD]$/.test(e.code)||!box.classList.contains('on')||!panoOf(state.room))return;
 e.preventDefault();
 pendingWalk.add(e.code);
 await openLook();
 if(pendingWalk.has(e.code))walk.keydown(e);
});
function paint(){if(walk?.draw())return;const k=ball.material.opacity;ball.position.copy(cam.position);if(k<1){if(lake&&!grey&&!under)lake.draw(cam);r.render(scene,cam)}if(k>0){r.autoClear=k===1;r.render(panoScene,cam);r.autoClear=true}walk?.marks()}
const middle=V(9,14,14);r.setAnimationLoop(now=>{if(orbit.enabled)orbit.update();walk?.tick(now);if(!dirty||box.classList.contains('on')&&!run)return;dirty--;indoors();dome.position.copy(cam.position);dome.updateMatrixWorld();{const n=cam.position.distanceTo(middle)>38?1:.05;if(cam.near!==n){cam.near=n;setLens(lens)}}pinTick();if(walk?.moving){paint();return}sharpTick();   // near plane further out from afar, or thin layers flicker
 paint()});
placeLamps(null);time('day',true);r.setSize(innerWidth,innerHeight);
{const s=aim(V(-112,-170,2.6),V(8,14,13));cam.position.copy(s.p);cam.quaternion.copy(s.q);setLens(free())}
r.compile(scene,cam);
window.barchan={sharp,walk,get lake(){return lake},ROOMS,PLAN,cam,D,match,pose,setLens,raise,parts,homes,south,north,scene,r,V,place,get state(){return{...state,pano:ball.material.opacity,lift,lifted,looking,under,moving:!!run}},redraw(){dirty=2},info:r.info};
if(still||location.hash)route();else{body.dataset.view='whole';state=parse();draw();words();$('#back').hidden=true;await Promise.race([area,new Promise(d=>setTimeout(d,6000))]);const to=outside();if(!turn&&await fly(to,free(),7000)){settle(to,34,120);pins()}}
