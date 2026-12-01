import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b8d8);
scene.fog = new THREE.Fog(0x87b8d8, 180, 650);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 1000);
const clock = new THREE.Clock();

scene.add(new THREE.HemisphereLight(0xdbeeff, 0x52633d, 2.2));
const sun = new THREE.DirectionalLight(0xfff1c6, 3);
sun.position.set(-120, 180, 80); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -260;
sun.shadow.camera.right = sun.shadow.camera.top = 260;
scene.add(sun);

const world = new THREE.Group(); scene.add(world);
const mats = {
  road:new THREE.MeshLambertMaterial({color:0x3a3c3d}), grass:new THREE.MeshLambertMaterial({color:0x66864c}),
  sidewalk:new THREE.MeshLambertMaterial({color:0xaaa99f}), glass:new THREE.MeshLambertMaterial({color:0x4e8196}),
};

const ground = new THREE.Mesh(new THREE.PlaneGeometry(520,520),mats.grass);
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; world.add(ground);

function road(x,z,w,d){
  const r=new THREE.Mesh(new THREE.BoxGeometry(w,.12,d),mats.road); r.position.set(x,.07,z); r.receiveShadow=true; world.add(r);
  const stripe=new THREE.MeshBasicMaterial({color:0xe8dca1});
  if(w>d){for(let i=-w/2+8;i<w/2;i+=16){const s=new THREE.Mesh(new THREE.BoxGeometry(5,.02,.15),stripe);s.position.set(x+i,.15,z);world.add(s)}}
  else{for(let i=-d/2+8;i<d/2;i+=16){const s=new THREE.Mesh(new THREE.BoxGeometry(.15,.02,5),stripe);s.position.set(x,.15,z+i);world.add(s)}}
}
[-180,-120,-60,0,60,120,180].forEach(v=>road(v,0,18,520));
[-180,-120,-60,0,60,120,180].forEach(v=>road(0,v,520,18));

const park=new THREE.Mesh(new THREE.BoxGeometry(104,.16,104),new THREE.MeshLambertMaterial({color:0x86a85d}));
park.position.set(0,.09,0); park.receiveShadow=true; world.add(park);
for(let i=0;i<18;i++){const x=(i%6-2.5)*15,z=(Math.floor(i/6)-1)*32;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(1,1.4,7,7),new THREE.MeshLambertMaterial({color:0x665039}));trunk.position.set(x,3.5,z);trunk.castShadow=true;
  const crown=new THREE.Mesh(new THREE.ConeGeometry(5,12,8),new THREE.MeshLambertMaterial({color:i%2?0x4c762e:0x3d6828}));crown.position.set(x,11,z);crown.castShadow=true;world.add(trunk,crown)}

const rng=n=>(Math.sin(n*12.9898)*43758.5453)%1;
for(let gx=-220;gx<=220;gx+=60)for(let gz=-220;gz<=220;gz+=60){
  if(Math.abs(gx)<70&&Math.abs(gz)<70)continue;
  const seed=gx*31+gz*17, colors=[0xcbb78f,0xadb7a3,0xe2d7b9,0x8f9da3,0xc6ae8d];
  const mat=new THREE.MeshLambertMaterial({color:colors[Math.abs(Math.floor(rng(seed)*colors.length))%colors.length]});
  const w=30+Math.abs(rng(seed+2))*14,d=30+Math.abs(rng(seed+3))*14,h=12+Math.abs(rng(seed+4))*38;
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);b.position.set(gx+rng(seed+5)*12,h/2,gz+rng(seed+6)*12);b.castShadow=b.receiveShadow=true;world.add(b);
  for(let y=5;y<h-3;y+=7)for(let x=-w/2+4;x<w/2;x+=7){const win=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2.8),mats.glass);win.position.set(b.position.x+x,y,b.position.z+d/2+.02);world.add(win)}
}

const water=new THREE.Mesh(new THREE.PlaneGeometry(520,180),new THREE.MeshPhongMaterial({color:0x247da0,transparent:true,opacity:.9,shininess:60}));water.rotation.x=-Math.PI/2;water.position.set(0,-.05,-350);world.add(water);
const pier=new THREE.Mesh(new THREE.BoxGeometry(220,1,24),new THREE.MeshLambertMaterial({color:0x725d43}));pier.position.set(0,0,-255);pier.receiveShadow=true;world.add(pier);

const player=new THREE.Group();
const body=new THREE.Mesh(new THREE.CapsuleGeometry(1.5,4,5,8),new THREE.MeshLambertMaterial({color:0x244d73}));body.position.y=3.5;body.castShadow=true;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(1.35,12,8),new THREE.MeshLambertMaterial({color:0xb98764}));head.position.y=7.4;head.castShadow=true;player.add(head);
player.position.set(0,0,70);world.add(player);

const marker=new THREE.Mesh(new THREE.RingGeometry(4,5,24),new THREE.MeshBasicMaterial({color:0xffd84d,side:THREE.DoubleSide}));marker.rotation.x=-Math.PI/2;marker.position.set(120,.25,120);world.add(marker);

const keys={}, enemies=[];
addEventListener('keydown',e=>keys[e.code]=true);addEventListener('keyup',e=>keys[e.code]=false);
let yaw=0,pitch=-.38,dragging=false;
addEventListener('mousedown',e=>{dragging=true;if(e.button===0)shoot()});addEventListener('mouseup',()=>dragging=false);
addEventListener('mousemove',e=>{if(dragging){yaw-=e.movementX*.003;pitch-=e.movementY*.002;pitch=Math.max(-1.1,Math.min(.15,pitch))}});

let currentCar=null,heat=0,ammo=24,money=2500,health=100;
function makeCar(x,z,color=0x8f3b35){
  const car=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(8,2.4,14),new THREE.MeshLambertMaterial({color}));base.position.y=2;base.castShadow=true;car.add(base);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(6.5,2,7),new THREE.MeshLambertMaterial({color:0x313d47}));roof.position.set(0,4,-.5);roof.castShadow=true;car.add(roof);
  car.position.set(x,.1,z);car.userData.speed=0;world.add(car);return car;
}
const cars=[makeCar(-105,70,0x8f3b35),makeCar(60,-120,0x3c7257),makeCar(180,60,0xd2b24c),makeCar(-180,-60,0x4b5f82)];
function makeEnemy(x,z){const e=new THREE.Group();const m=new THREE.Mesh(new THREE.CapsuleGeometry(1.4,4,5,8),new THREE.MeshLambertMaterial({color:0x9d3434}));m.position.y=3.5;m.castShadow=true;e.add(m);e.position.set(x,0,z);e.userData.health=50;world.add(e);enemies.push(e)}
makeEnemy(145,120);makeEnemy(150,130);makeEnemy(-140,75);makeEnemy(205,-70);

function shoot(){if(ammo<=0)return;ammo--;const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);const hits=ray.intersectObjects(enemies.map(e=>e.children[0]),true);if(hits.length){const enemy=enemies.find(e=>e.children[0]===hits[0].object);if(enemy){enemy.userData.health-=25;heat=Math.min(5,heat+1);if(enemy.userData.health<=0){world.remove(enemy);enemies.splice(enemies.indexOf(enemy),1);money+=250}}}updateHUD()}

function updatePlayer(dt){
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  if(keys.KeyE&&!keys.Eused){keys.Eused=true;if(!currentCar){const near=cars.find(c=>c.position.distanceTo(player.position)<12);if(near){currentCar=near;player.visible=false}}else{player.position.copy(currentCar.position).add(new THREE.Vector3(10,0,0));currentCar=null;player.visible=true}}
  if(!keys.KeyE)keys.Eused=false;
  if(currentCar){let speed=currentCar.userData.speed;if(keys.KeyW)speed+=14*dt;if(keys.KeyS)speed-=10*dt;if(!keys.KeyW&&!keys.KeyS)speed*=Math.pow(.95,dt*60);speed=Math.max(-12,Math.min(24,speed));currentCar.userData.speed=speed;if(keys.KeyA)currentCar.rotation.y+=dt*(speed>=0?1:-1)*1.8;if(keys.KeyD)currentCar.rotation.y-=dt*(speed>=0?1:-1)*1.8;const dir=new THREE.Vector3(Math.sin(currentCar.rotation.y),0,Math.cos(currentCar.rotation.y));currentCar.position.addScaledVector(dir,speed*dt);currentCar.position.x=Math.max(-248,Math.min(248,currentCar.position.x));currentCar.position.z=Math.max(-248,Math.min(248,currentCar.position.z))}
  else{const move=new THREE.Vector3();if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);if(move.lengthSq()){move.normalize().multiplyScalar((keys.ShiftLeft?15:8)*dt);const next=player.position.clone().add(move);next.x=Math.max(-248,Math.min(248,next.x));next.z=Math.max(-248,Math.min(248,next.z));player.position.copy(next);const target=Math.atan2(move.x,move.z);let diff=((target-player.rotation.y+Math.PI)%(Math.PI*2))-Math.PI;player.rotation.y+=diff*Math.min(1,dt*10)}}
}

const traffic=[];for(let i=0;i<12;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(7,2,11),new THREE.MeshLambertMaterial({color:i%2?0xeeeeee:0x5d7188}));c.position.set(-180+(i%3)*360,.1,-200+i*38);c.userData.dir=i%2?1:-1;world.add(c);traffic.push(c)}
const minimap=document.querySelector('#minimapCanvas'),mctx=minimap.getContext('2d');
function drawMinimap(){mctx.fillStyle='#26333d';mctx.fillRect(0,0,220,220);mctx.fillStyle='#55595a';for(let v=-200;v<=200;v+=60){mctx.fillRect(110+(v-7)*.4,0,6,220);mctx.fillRect(0,110+(v-7)*.4,220,6)}mctx.fillStyle='#86a85d';mctx.fillRect(89,89,42,42);mctx.fillStyle='#ffda55';mctx.beginPath();mctx.arc(110+marker.position.x*.4,110+marker.position.z*.4,4,0,Math.PI*2);mctx.fill();const p=currentCar?.position||player.position;mctx.fillStyle=heat?'#d94b4b':'#4da3ff';mctx.beginPath();mctx.arc(110+p.x*.4,110+p.z*.4,5,0,Math.PI*2);mctx.fill()}
function updateHUD(){document.querySelector('#money').textContent='$ '+money.toLocaleString('sv-SE');document.querySelector('#ammo').textContent='AMMO '+ammo;document.querySelector('#heat').textContent='EFTERLYSNING '+heat+'★';document.querySelector('#healthFill').style.width=health+'%'}

function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);updatePlayer(dt);const target=currentCar?.position.clone()||player.position.clone();const eye=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(currentCar?24:18);camera.position.copy(target).add(eye);camera.position.y=Math.max(7,camera.position.y);camera.lookAt(target.clone().add(new THREE.Vector3(0,4,0)));marker.rotation.z+=dt*.8;heat=Math.max(0,heat-dt*.06);for(const car of traffic){car.position.x+=car.userData.dir*dt*10;if(car.position.x>230)car.position.x=-230;if(car.position.x<-230)car.position.x=230}drawMinimap();updateHUD();renderer.render(scene,camera)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
addEventListener('keydown',e=>{if(e.code==='KeyR'){ammo=24;updateHUD()}});
renderer.render(scene,camera);animate();document.querySelector('#play').addEventListener('click',()=>{document.querySelector('#start').style.display='none';canvas.requestPointerLock?.()});
