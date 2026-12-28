// Tested starting point for the hero in three.js 0.188. It gives design/hero-live-start.png.
// It is a proof, not finished code: rewrite it cleanly in src/scene/, then improve the lighting until it matches hero-preview.png.
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
const r=new T.WebGLRenderer({antialias:true});r.setSize(1100,619);r.toneMapping=T.AgXToneMapping;r.toneMappingExposure=1.15;document.body.append(r.domElement);
const E=new T.Scene();E.background=new T.Color('#050506');
for(const [p,w,h,i,col] of [[[-5,6.5,6],5,3,13,'#fff'],[[7,4.5,-1.5],1.6,6,26,'#fff'],[[-4,4,-5],7,1.4,20,'#fff'],[[1.5,-.5,8],7,1.2,3.5,'#fff'],[[6,-1,-5],.6,5,14,'#D4FF3F']]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(i),side:2}));m.position.set(...p);m.lookAt(0,0,0);E.add(m)}
const s=new T.Scene();
s.environment=new T.PMREMGenerator(r).fromScene(E,0,.1,50).texture;
const l=new T.DirectionalLight('#fff',1.1);l.position.set(-5,6.5,6);
s.add(l);
const c=new T.PerspectiveCamera(23,1100/619,.1,60);c.position.set(.15,3.2,13.6);c.lookAt(-.35,.05,0);
const g=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const [a,b]=(await Promise.all(['core','k27'].map(n=>g.loadAsync('/3d/'+n+'.glb')))).map(x=>x.scene);
const R=T.MathUtils.degToRad;a.position.set(2.35,-1.72,-1);a.rotation.y=R(33);a.scale.setScalar(.86);b.position.set(-.35,.25,2.6);b.rotation.set(R(4),R(17),R(7));b.scale.setScalar(.86);
s.add(a,b);
const root=a.children[0],P={};[...root.children].forEach(o=>{const w=new T.Group();w.name='pivot_'+o.name;root.add(w);w.add(o);P[o.name]=w});
for(let i=1;i<6;i++)P[Object.keys(P).find(n=>n.startsWith('core_'+i))].position.y=.42*(i-1);P.core_0_rods.scale.y=1.76;
s.traverse(o=>{if(!o.isMesh)return;
const m=o.material;if(m.name==='lime_light')o.material=new T.MeshBasicMaterial({color:'#D4FF3F',toneMapped:false});if(m.transmission>0){m.transmission=0;m.transparent=true;m.opacity=.22;m.roughness=.05;m.envMapIntensity=1.6;m.depthWrite=false}});
r.setClearColor('#141416');r.render(s,c);
