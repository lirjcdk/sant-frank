import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b8d8);
scene.fog = new THREE.Fog(0x87b8d8, 180, 650);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 1000);
const clock = new THREE.Clock();

scene.add(new THREE.HemisphereLight(0xcbe7ff, 0x4c5a35, 2));
const sun = new THREE.DirectionalLight(0xfff1c6, 3);
sun.position.set(-120, 180, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -260;
sun.shadow.camera.right = sun.shadow.camera.top = 260;
scene.add(sun);

const world = new THREE.Group();
scene.add(world);

const materials = {
  road: new THREE.MeshLambertMaterial({ color: 0x3a3c3d }),
  sidewalk: new THREE.MeshLambertMaterial({ color: 0xaaa99f }),
  grass: new THREE.MeshLambertMaterial({ color: 0x66864c }),
  building: new THREE.MeshLambertMaterial({ color: 0xd7c49f }),
  buildingDark: new THREE.MeshLambertMaterial({ color: 0x9e9b91 }),
  glass: new THREE.MeshLambertMaterial({ color: 0x4e8196 }),
};

// A 520 × 520 metre open city, with major boulevards and four main districts.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), materials.grass);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);

function road(x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), materials.road);
  mesh.position.set(x, 0.07, z); mesh.receiveShadow = true; world.add(mesh);
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe8dca1 });
  if (w > d) {
    for (let i = -w/2 + 8; i < w/2; i += 16) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(5, 0.02, 0.15), stripeMat);
      s.position.set(x+i, 0.15, z); world.add(s);
    }
  } else {
    for (let i = -d/2 + 8; i < d/2; i += 16) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 5), stripeMat);
      s.position.set(x, 0.15, z+i); world.add(s);
    }
  }
}

[-180,-120,-60,0,60,120,180].forEach(v => road(v, 0, 18, 520));
[-180,-120,-60,0,60,120,180].forEach(v => road(0, v, 520, 18));

// Central park
const park = new THREE.Mesh(new THREE.BoxGeometry(104, 0.16, 104), new THREE.MeshLambertMaterial({color:0x86a85d}));
park.position.set(0, 0.09, 0); park.receiveShadow = true; world.add(park);
for (let i=0;i<18;i++) {
  const x=(i%6-2.5)*15, z=(Math.floor(i/6)-1)*32;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(1,1.4,7,7),new THREE.MeshLambertMaterial({color:0x665039}));
  trunk.position.set(x,3.5,z); trunk.castShadow=true;
  const crown=new THREE.Mesh(new THREE.ConeGeometry(5,12,8),new THREE.MeshLambertMaterial({color: i%2?0x4c762e:0x3d6828}));
  crown.position.set(x,11,z); crown.castShadow=true; world.add(trunk,crown);
}

// Procedural buildings in all non-road blocks.
const buildings=[];
const rng = n => (Math.sin(n*12.9898)*43758.5453)%1;
for (let gx=-220; gx<=220; gx+=60) {
  for (let gz=-220; gz<=220; gz+=60) {
    if (Math.abs(gx)<70 && Math.abs(gz)<70) continue;
    if (Math.abs(gx)>210 && Math.abs(gz)>210) continue;
    const seed=gx*31+gz*17;
    const colors=[0xcbb78f,0xadb7a3,0xe2d7b9,0x8f9da3,0xc6ae8d];
    const mat=new THREE.MeshLambertMaterial({color:colors[Math.abs(Math.floor(rng(seed)*colors.length))%colors.length]});
    const w=30+(Math.abs(rng(seed+2))*14), d=30+(Math.abs(rng(seed+3))*14);
    const h=12+Math.abs(rng(seed+4))*38;
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    b.position.set(gx+(rng(seed+5)*12),h/2,gz+(rng(seed+6)*12)); b.castShadow=b.receiveShadow=true;
    world.add(b); buildings.push(b);

    for(let y=5;y<h-3;y+=7){
      for(let x=-w/2+4;x<w/2;x+=7){
        const win=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2.8),materials.glass);
        win.position.set(b.position.x+x,y,b.position.z+d/2+0.02); world.add(win);
      }
    }
  }
}

// Coastal harbour and pier.
const water=new THREE.Mesh(new THREE.PlaneGeometry(520,180),new THREE.MeshPhongMaterial({color:0x247da0,transparent:true,opacity:.9,shininess:60}));
water.rotation.x=-Math.PI/2; water.position.set(0, -.05, -350); world.add(water);
const pier=new THREE.Mesh(new THREE.BoxGeometry(220,1,24),new THREE.MeshLambertMaterial({color:0x725d43}));
pier.position.set(0,0,-255); pier.receiveShadow=true; world.add(pier);

// Player
const player=new THREE.Group();
const body=new THREE.Mesh(new THREE.CapsuleGeometry(1.5,4,5,8),new THREE.MeshLambertMaterial({color:0x244d73}));
body.position.y=3.5; body.castShadow=true; player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(1.35,12,8),new THREE.MeshLambertMaterial({color:0xb98764}));
head.position.y=7.4; head.castShadow=true; player.add(head);
player.position.set(0,0,70); world.add(player);

// Mission marker
const marker=new THREE.Mesh(new THREE.RingGeometry(4,5,24),new THREE.MeshBasicMaterial({color:0xffd84d,side:THREE.DoubleSide}));
marker.rotation.x=-Math.PI/2; marker.position.set(120,0.25,120); world.add(marker);

const keys={}; addEventListener('keydown',e=>keys[e.code]=true); addEventListener('keyup',e=>keys[e.code]=false);
let yaw=0, pitch=-0.38, dragging=false;
addEventListener('mousedown',()=>dragging=true); addEventListener('mouseup',()=>dragging=false);
addEventListener('mousemove',e=>{ if(dragging){yaw-=e.movementX*.003; pitch-=e.movementY*.002; pitch=Math.max(-1.1,Math.min(.15,pitch)); }});

function updatePlayer(dt){
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=new THREE.Vector3();
  if(keys.KeyW)move.add(forward); if(keys.KeyS)move.sub(forward); if(keys.KeyD)move.add(right); if(keys.KeyA)move.sub(right);
  if(move.lengthSq())move.normalize().multiplyScalar((keys.ShiftLeft?15:8)*dt);
  const next=player.position.clone().add(move);
  next.x=Math.max(-248,Math.min(248,next.x)); next.z=Math.max(-248,Math.min(248,next.z)); player.position.copy(next);
  if(move.lengthSq()){const target=Math.atan2(move.x,move.z); let diff=((target-player.rotation.y+Math.PI)% (Math.PI*2))-Math.PI; player.rotation.y+=diff*Math.min(1,dt*10);} 
}

const minimap=document.querySelector('#minimapCanvas'),mctx=minimap.getContext('2d');
function drawMinimap(){
  mctx.fillStyle='#26333d'; mctx.fillRect(0,0,220,220);
  mctx.fillStyle='#55595a';
  for(let v=-200;v<=200;v+=60){mctx.fillRect(110+(v-7)*.4,0,6,220);mctx.fillRect(0,110+(v-7)*.4,220,6);}
  mctx.fillStyle='#86a85d'; mctx.fillRect(89,89,42,42);
  mctx.fillStyle='#ffda55';mctx.beginPath();mctx.arc(110+(marker.position.x*.4),110+(marker.position.z*.4),4,0,Math.PI*2);mctx.fill();
  mctx.fillStyle='#4da3ff';mctx.beginPath();mctx.arc(110+player.position.x*.4,110+player.position.z*.4,5,0,Math.PI*2);mctx.fill();
}

function animate(){
  requestAnimationFrame(animate); const dt=Math.min(clock.getDelta(),.05); updatePlayer(dt);
  const dist=player.position.distanceTo(camera.position)*.05;
  const target=new THREE.Vector3(); player.getWorldPosition(target);
  const offset=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(18);
  camera.position.copy(target).add(offset); camera.position.y=Math.max(7,camera.position.y);
  camera.lookAt(target.clone().add(new THREE.Vector3(0,4,0)));
  marker.rotation.z+=dt*.8;
  drawMinimap(); renderer.render(scene,camera);
}

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
renderer.render(scene,camera); animate();

document.querySelector('#play').addEventListener('click',()=>{document.querySelector('#start').style.display='none';canvas.requestPointerLock?.();});
