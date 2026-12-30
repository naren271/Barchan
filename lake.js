// Mirror water: draws the scene once more from below the surface, only while the lake is on screen.
import * as THREE from 'three';
export function mirrorLake(mesh,r,scene,light,skip){const y=-.18,rt=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:4}),eye=new THREE.PerspectiveCamera(),mat=new THREE.Matrix4(),S=new THREE.Vector2(),up=new THREE.Vector3(),f=new THREE.Vector3(),pl=new THREE.Plane(),c=new THREE.Vector4(),q=new THREE.Vector4(),fr=new THREE.Frustum(),pm=new THREE.Matrix4();
 mesh.geometry.computeBoundingSphere();
 const m=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},M:{value:mat},deep:{value:new THREE.Color('#0d3a40')},lum:{value:1},fogC:{value:scene.fog.color}},
  vertexShader:'uniform mat4 M;varying vec4 u;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=M*p;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D t;uniform vec3 deep,fogC;uniform float lum;varying vec4 u;varying vec3 w;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec3 v=cameraPosition-w;float d=length(v);v/=d;vec2 p=w.xz*vec2(.55,1.5);
   vec2 g=vec2(n(p*1.7+3.)+.5*n(p*4.1)-.75,n(p*1.3+19.)+.5*n(p*3.7+7.)-.75);          // long wind ripples
   vec2 s=u.xy/u.w+g*vec2(.012,.045)*smoothstep(0.,25.,d)/(1.+d*.006);
   vec3 c=texture2D(t,s).rgb*.93;float k=.09+.91*pow(1.-clamp(v.y+g.x*.05,0.,1.),4.);
   gl_FragColor=vec4(mix(mix(deep*lum,c,clamp(k,0.,1.)),fogC,smoothstep(260.,2300.,d)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 return{mat:m,draw(cam){if(cam.position.y<y+.1)return;fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));if(!fr.intersectsObject(mesh))return;
  r.getDrawingBufferSize(S).multiplyScalar(.6).floor();if(rt.width!==S.x||rt.height!==S.y)rt.setSize(S.x,S.y);
  eye.position.copy(cam.position);eye.position.y=2*y-cam.position.y;cam.getWorldDirection(f);f.y*=-1;up.set(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1;eye.up.copy(up);eye.lookAt(f.add(eye.position));eye.updateMatrixWorld();eye.projectionMatrix.copy(cam.projectionMatrix);
  mat.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  pl.set(up.set(0,1,0),-y).applyMatrix4(eye.matrixWorldInverse);c.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=eye.projectionMatrix.elements;   // near plane laid on the water, so the lake bed is cut away
  q.set((Math.sign(c.x)+P[8])/P[0],(Math.sign(c.y)+P[9])/P[5],-1,(1+P[10])/P[14]);c.multiplyScalar(2/c.dot(q));P[2]=c.x;P[6]=c.y;P[10]=c.z+1;P[14]=c.w;
  m.uniforms.lum.value=light();const hid=skip().filter(o=>o.visible);hid.push(mesh);for(const o of hid)o.visible=false;r.setRenderTarget(rt);r.clear();r.render(scene,eye);r.setRenderTarget(null);for(const o of hid)o.visible=true}}}
