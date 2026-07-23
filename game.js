
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const W = canvas.width;
const H = canvas.height;
const keys = {};
let running = false;
let cameraX = 0;
let tick = 0;

const ui = {
  hearts: document.getElementById("hearts"),
  lives: document.getElementById("lives"),
  coins: document.getElementById("coins"),
  crystals: document.getElementById("crystals"),
  crystalTotal: document.getElementById("crystal-total"),
  overlay: document.getElementById("overlay"),
  start: document.getElementById("start")
};

const world = {
  width: 3600,
  gravity: 0.78,
  platforms: [
    {x:0,y:650,w:680,h:70,type:"floor"},
    {x:730,y:600,w:260,h:120,type:"floor"},
    {x:1040,y:545,w:280,h:175,type:"floor"},
    {x:1370,y:640,w:520,h:80,type:"floor"},
    {x:1940,y:570,w:300,h:150,type:"floor"},
    {x:2300,y:640,w:430,h:80,type:"floor"},
    {x:2790,y:530,w:270,h:190,type:"floor"},
    {x:3110,y:650,w:490,h:70,type:"floor"},
    {x:230,y:505,w:190,h:32,type:"ledge"},
    {x:530,y:410,w:170,h:32,type:"ledge"},
    {x:840,y:330,w:165,h:32,type:"ledge"},
    {x:1190,y:390,w:170,h:32,type:"ledge"},
    {x:1510,y:480,w:220,h:32,type:"ledge"},
    {x:2070,y:365,w:175,h:32,type:"ledge"},
    {x:2450,y:440,w:180,h:32,type:"ledge"},
    {x:2900,y:300,w:170,h:32,type:"ledge"},
    {x:3260,y:440,w:190,h:32,type:"ledge"}
  ],
  torches: [
    {x:160,y:330},{x:610,y:260},{x:1110,y:280},{x:1600,y:330},
    {x:2140,y:220},{x:2560,y:290},{x:2980,y:180},{x:3380,y:300}
  ],
  chains: [
    {x:360,y:0,len:210},{x:930,y:0,len:160},{x:1810,y:0,len:250},
    {x:2670,y:0,len:190},{x:3220,y:0,len:220}
  ],
  coins: [],
  crystals: [],
  pots: [],
  chests: [],
  zombies: [],
  portal: {x:3490,y:565,w:65,h:85},
  secretWall: {x:1840,y:500,w:50,h:140,broken:false}
};

const player = {
  x:90,y:560,w:50,h:80,
  vx:0,vy:0,
  speed:6.1,jump:15.6,
  facing:1,onGround:false,
  attackTimer:0,attackCooldown:0,
  invincible:0,health:6,lives:3,
  coins:0,crystals:0,
  spawnX:90,spawnY:560,
  dust:0
};

function makeZombie(x,y,minX,maxX,variant="walker") {
  return {x,y,w:50,h:76,vx:variant==="runner"?2.05:1.18,minX,maxX,hp:variant==="brute"?4:2,alive:true,hit:0,variant};
}

function reset(full=true) {
  player.x=player.spawnX; player.y=player.spawnY;
  player.vx=0; player.vy=0; player.health=6; player.invincible=0;
  player.attackTimer=0; player.attackCooldown=0;
  if (full) {
    player.lives=3; player.coins=0; player.crystals=0;
    world.coins = [
      [170,605],[300,455],[590,360],[860,280],[960,280],[1110,495],
      [1260,340],[1450,590],[1600,430],[1760,590],[2020,520],[2140,315],
      [2390,590],[2520,390],[2660,590],[2870,480],[2980,250],[3190,600],
      [3340,390],[3430,600]
    ].map(([x,y])=>({x,y,r:11,collected:false,phase:Math.random()*6}));
    world.crystals = [
      {x:370,y:455,w:25,h:36,collected:false},
      {x:925,y:280,w:25,h:36,collected:false},
      {x:1680,y:430,w:25,h:36,collected:false},
      {x:2180,y:315,w:25,h:36,collected:false},
      {x:3015,y:250,w:25,h:36,collected:false}
    ];
    world.pots = [
      {x:470,y:602,w:38,h:48,hp:1,alive:true},
      {x:1160,y:592,w:38,h:48,hp:1,alive:true},
      {x:1780,y:592,w:38,h:48,hp:1,alive:true},
      {x:2360,y:592,w:38,h:48,hp:1,alive:true},
      {x:3300,y:602,w:38,h:48,hp:1,alive:true}
    ];
    world.chests = [{x:1888,y:516,w:58,h:54,opened:false}];
    world.secretWall.broken=false;
    world.zombies = [
      makeZombie(760,524,735,980),
      makeZombie(1080,469,1045,1315,"runner"),
      makeZombie(1430,564,1380,1870),
      makeZombie(1990,494,1945,2235,"brute"),
      makeZombie(2340,564,2305,2720),
      makeZombie(2840,454,2795,3055,"runner"),
      makeZombie(3170,574,3120,3450,"brute")
    ];
  }
  updateUI();
}

function rects(a,b){
  return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
}
function circleRect(c,r){
  const x=Math.max(r.x,Math.min(c.x,r.x+r.w));
  const y=Math.max(r.y,Math.min(c.y,r.y+r.h));
  const dx=c.x-x, dy=c.y-y;
  return dx*dx+dy*dy < c.r*c.r;
}
function updateUI(){
  let h="";
  for(let i=0;i<3;i++){
    const u=player.health-i*2;
    h += u>=2 ? "❤️" : u===1 ? "💔" : "🖤";
  }
  ui.hearts.textContent=h;
  ui.lives.textContent=player.lives;
  ui.coins.textContent=player.coins;
  ui.crystals.textContent=player.crystals;
  ui.crystalTotal.textContent=world.crystals.length;
}
function showOverlay(title,copy,button="Играть снова"){
  running=false;
  ui.overlay.querySelector(".eyebrow").textContent="CRYSTAL RAID • v0.2.1";
  ui.overlay.querySelector("h1").textContent=title;
  ui.overlay.querySelectorAll("p")[1].textContent=copy;
  ui.start.textContent=button;
  ui.overlay.classList.add("show");
}
function damagePlayer(source){
  if(player.invincible>0) return;
  player.health--;
  player.invincible=78;
  player.vy=-9;
  player.vx = player.x < source.x ? -7 : 7;
  updateUI();
  if(player.health<=0){
    player.lives--;
    if(player.lives<=0) showOverlay("Поражение","Подземелье оказалось сильнее. Пока что.","Начать заново");
    else {
      player.x=player.spawnX; player.y=player.spawnY;
      player.health=6; player.vx=0; player.vy=0;
      updateUI();
    }
  }
}

function attackBox(){
  return {
    x: player.facing>0 ? player.x+player.w-3 : player.x-58,
    y: player.y+17,w:61,h:45
  };
}

function update(){
  if(!running) return;
  tick++;
  const left=keys.ArrowLeft||keys.KeyA;
  const right=keys.ArrowRight||keys.KeyD;
  const jump=keys.Space||keys.ArrowUp||keys.KeyW;

  if(left){player.vx=-player.speed;player.facing=-1;}
  else if(right){player.vx=player.speed;player.facing=1;}
  else {player.vx*=.76;if(Math.abs(player.vx)<.13)player.vx=0;}

  if(jump&&player.onGround&&!player.jumpLock){
    player.vy=-player.jump;player.onGround=false;player.jumpLock=true;
  }
  if(!jump)player.jumpLock=false;

  if((keys.KeyX||keys.KeyF)&&player.attackCooldown<=0){
    player.attackTimer=20;player.attackCooldown=30;
  }
  if(player.attackTimer>0)player.attackTimer--;
  if(player.attackCooldown>0)player.attackCooldown--;
  if(player.invincible>0)player.invincible--;

  player.vy+=world.gravity;
  player.x+=player.vx;
  resolveX();
  player.y+=player.vy;
  player.onGround=false;
  resolveY();

  if(player.y>H+160){
    player.health=1;
    damagePlayer({x:player.x});
  }
  player.x=Math.max(0,Math.min(world.width-player.w,player.x));

  world.coins.forEach(c=>{
    if(!c.collected&&circleRect(c,player)){
      c.collected=true;player.coins++;updateUI();
    }
  });
  world.crystals.forEach(c=>{
    if(!c.collected&&rects(c,player)){
      c.collected=true;player.crystals++;updateUI();
    }
  });

  const hitbox=attackBox();
  if(player.attackTimer>6){
    world.zombies.forEach(z=>{
      if(z.alive&&z.hit<=0&&rects(hitbox,z)){
        z.hp--;z.hit=16;z.vx=player.facing*5.5;
        if(z.hp<=0){z.alive=false;player.coins+=4;updateUI();}
      }
    });
    world.pots.forEach(p=>{
      if(p.alive&&rects(hitbox,p)){
        p.alive=false;player.coins+=2;updateUI();
      }
    });
    if(!world.secretWall.broken&&rects(hitbox,world.secretWall)){
      world.secretWall.broken=true;
    }
  }

  world.chests.forEach(ch=>{
    if(!ch.opened&&rects(player,ch)){
      ch.opened=true;player.coins+=15;updateUI();
    }
  });

  world.zombies.forEach(z=>{
    if(!z.alive)return;
    z.x+=z.vx;
    if(z.x<=z.minX||z.x+z.w>=z.maxX)z.vx*=-1;
    if(z.hit>0)z.hit--;
    if(rects(player,z))damagePlayer(z);
  });

  if(rects(player,world.portal)&&player.crystals===world.crystals.length){
    showOverlay("Уровень пройден","Все кристаллы собраны. Тайна подземелья только начинается.","Пройти еще раз");
  }

  cameraX += ((player.x-W*.38)-cameraX)*.075;
  cameraX=Math.max(0,Math.min(world.width-W,cameraX));
}
function resolveX(){
  const solids=[...world.platforms];
  if(!world.secretWall.broken)solids.push(world.secretWall);
  solids.forEach(p=>{
    if(rects(player,p)){
      if(player.vx>0)player.x=p.x-player.w;
      else if(player.vx<0)player.x=p.x+p.w;
      player.vx=0;
    }
  });
}
function resolveY(){
  const solids=[...world.platforms];
  if(!world.secretWall.broken)solids.push(world.secretWall);
  solids.forEach(p=>{
    if(rects(player,p)){
      if(player.vy>0){
        player.y=p.y-player.h;player.vy=0;player.onGround=true;
      } else if(player.vy<0){
        player.y=p.y+p.h;player.vy=0;
      }
    }
  });
}

function drawBackground(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,"#0c0a13");
  g.addColorStop(1,"#17101c");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);

  // distant masonry
  ctx.save();
  ctx.translate(-(cameraX*.16)%128,0);
  for(let y=70;y<H;y+=64){
    for(let x=-160;x<W+160;x+=128){
      const offset=((y/64)%2)*64;
      ctx.fillStyle=(x+y)%256===0?"#211929":"#1c1623";
      roundRect(x+offset,y,118,54,8,true);
      ctx.strokeStyle="rgba(114,86,135,.15)";
      ctx.lineWidth=2;roundRect(x+offset,y,118,54,8,false,true);
    }
  }
  ctx.restore();

  // mist
  for(let i=0;i<10;i++){
    const x=(i*177-cameraX*.08+tick*.12)%1450;
    const y=420+(i%3)*55;
    ctx.fillStyle="rgba(103,73,130,.035)";
    ctx.beginPath();ctx.ellipse(x,y,180,45,0,0,Math.PI*2);ctx.fill();
  }
}
function drawWorld(){
  ctx.save();ctx.translate(-cameraX,0);

  world.chains.forEach(drawChain);
  world.torches.forEach(drawTorch);
  world.platforms.forEach(drawPlatform);

  if(!world.secretWall.broken)drawSecretWall(world.secretWall);

  world.coins.forEach(drawCoin);
  world.crystals.forEach(drawCrystal);
  world.pots.forEach(drawPot);
  world.chests.forEach(drawChest);
  world.zombies.forEach(drawZombie);
  drawPortal(world.portal);
  drawPlayer();

  ctx.restore();
}
function drawPlatform(p){
  const top=p.type==="ledge"?10:14;
  ctx.fillStyle="#4d4850";
  ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.fillStyle="#817b80";
  ctx.fillRect(p.x,p.y,p.w,top);
  ctx.fillStyle="#b4afb0";
  ctx.fillRect(p.x,p.y,p.w,3);

  const cols=Math.ceil(p.w/74);
  const rows=Math.ceil(p.h/46);
  for(let ry=0;ry<rows;ry++){
    for(let rx=0;rx<cols;rx++){
      const ox=p.x+rx*74+(ry%2?24:0);
      const oy=p.y+top+ry*46;
      ctx.strokeStyle="rgba(20,17,23,.45)";
      ctx.lineWidth=3;
      ctx.strokeRect(ox,oy,68,40);
      if((rx+ry)%3===0){
        ctx.strokeStyle="rgba(202,196,200,.13)";
        ctx.beginPath();ctx.moveTo(ox+12,oy+8);ctx.lineTo(ox+32,oy+18);ctx.lineTo(ox+25,oy+31);ctx.stroke();
      }
    }
  }
}
function drawSecretWall(p){
  ctx.fillStyle="#39323e";ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.strokeStyle="#75647e";ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(p.x+7,p.y+12);ctx.lineTo(p.x+32,p.y+45);ctx.lineTo(p.x+16,p.y+79);ctx.lineTo(p.x+40,p.y+120);ctx.stroke();
}
function drawChain(c){
  ctx.strokeStyle="#7d747f";ctx.lineWidth=8;
  ctx.beginPath();ctx.moveTo(c.x,0);ctx.lineTo(c.x,c.len);ctx.stroke();
  ctx.strokeStyle="#2d2930";ctx.lineWidth=2;
  for(let y=8;y<c.len;y+=23){
    ctx.beginPath();ctx.ellipse(c.x,y,8,13,0,0,Math.PI*2);ctx.stroke();
  }
}
function drawTorch(t){
  ctx.fillStyle="#5e4c3f";ctx.fillRect(t.x-7,t.y,14,46);
  ctx.fillStyle="#9b846e";ctx.fillRect(t.x-18,t.y+38,36,10);
  const pulse=Math.sin(tick*.18+t.x)*6;
  const rg=ctx.createRadialGradient(t.x,t.y,5,t.x,t.y,95+pulse);
  rg.addColorStop(0,"rgba(255,231,124,.46)");
  rg.addColorStop(.38,"rgba(255,119,37,.16)");
  rg.addColorStop(1,"rgba(255,80,20,0)");
  ctx.fillStyle=rg;ctx.beginPath();ctx.arc(t.x,t.y,100+pulse,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#ffcf4f";ctx.beginPath();
  ctx.moveTo(t.x,t.y-42-pulse*.3);ctx.quadraticCurveTo(t.x+17,t.y-18,t.x,t.y+2);
  ctx.quadraticCurveTo(t.x-19,t.y-16,t.x,t.y-42-pulse*.3);ctx.fill();
  ctx.fillStyle="#ff6b25";ctx.beginPath();
  ctx.moveTo(t.x,t.y-27);ctx.quadraticCurveTo(t.x+9,t.y-11,t.x,t.y);
  ctx.quadraticCurveTo(t.x-9,t.y-10,t.x,t.y-27);ctx.fill();
}
function drawCoin(c){
  if(c.collected)return;
  const squash=.55+.45*Math.abs(Math.sin(tick*.08+c.phase));
  ctx.save();ctx.translate(c.x,c.y);
  ctx.scale(squash,1);
  ctx.fillStyle="#e0aa2f";ctx.beginPath();ctx.arc(0,0,c.r,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#ffe88c";ctx.lineWidth=3;ctx.stroke();
  ctx.restore();
}
function drawCrystal(c){
  if(c.collected)return;
  const bob=Math.sin(tick*.055+c.x)*5;
  ctx.save();ctx.translate(c.x+c.w/2,c.y+c.h/2+bob);ctx.rotate(Math.PI/4);
  const g=ctx.createLinearGradient(-14,-14,14,14);
  g.addColorStop(0,"#ddfbff");g.addColorStop(.45,"#63e7ff");g.addColorStop(1,"#4471db");
  ctx.fillStyle=g;ctx.fillRect(-13,-13,26,26);
  ctx.strokeStyle="#e6fdff";ctx.lineWidth=3;ctx.strokeRect(-13,-13,26,26);
  ctx.restore();
}
function drawPot(p){
  if(!p.alive)return;
  ctx.fillStyle="#d8d1cb";
  ctx.beginPath();ctx.moveTo(p.x+6,p.y+9);ctx.lineTo(p.x+32,p.y+9);ctx.lineTo(p.x+36,p.y+20);
  ctx.lineTo(p.x+31,p.y+46);ctx.lineTo(p.x+7,p.y+46);ctx.lineTo(p.x+2,p.y+20);ctx.closePath();ctx.fill();
  ctx.fillStyle="#817d82";ctx.fillRect(p.x+3,p.y+7,p.w-6,7);
  ctx.fillStyle="#9db7a5";ctx.fillRect(p.x+7,p.y+22,p.w-14,5);
}
function drawChest(c){
  ctx.fillStyle=c.opened?"#6c563c":"#8b6239";
  ctx.fillRect(c.x,c.y+15,c.w,c.h-15);
  ctx.fillStyle="#b98a46";ctx.fillRect(c.x,c.y+12,c.w,13);
  ctx.fillStyle="#2d2520";ctx.fillRect(c.x+24,c.y+27,10,14);
  if(c.opened){
    ctx.save();ctx.translate(c.x+5,c.y+12);ctx.rotate(-.42);
    ctx.fillStyle="#7b5935";ctx.fillRect(0,-14,c.w-8,15);ctx.restore();
    ctx.fillStyle="rgba(255,224,100,.22)";ctx.beginPath();ctx.arc(c.x+c.w/2,c.y,55,0,Math.PI*2);ctx.fill();
  }
}
function drawZombie(z){
  if(!z.alive)return;
  const dir=z.vx>=0?1:-1;
  ctx.save();ctx.translate(z.x+z.w/2,z.y);ctx.scale(dir,1);
  ctx.fillStyle=z.hit>0?"#fff":"#7ca45c";
  ctx.fillRect(-17,4,34,30);
  ctx.fillStyle="#30293a";ctx.fillRect(-21,0,42,11);
  ctx.fillStyle=z.variant==="brute"?"#753d45":z.variant==="runner"?"#66547d":"#574461";
  ctx.fillRect(-22,34,44,32);
  ctx.fillStyle="#242129";ctx.fillRect(-19,66,14,10);ctx.fillRect(5,66,14,10);
  ctx.fillStyle="#e8ffaf";ctx.fillRect(4,13,6,5);
  ctx.fillStyle="#1b2118";ctx.fillRect(7,14,2,2);
  if(z.variant==="brute"){
    ctx.fillStyle="#918796";ctx.fillRect(-26,28,52,9);
  }
  ctx.restore();
}
function drawPortal(p){
  const ready=player.crystals===world.crystals.length;
  const pulse=8+Math.sin(tick*.08)*4;
  ctx.fillStyle=ready?"rgba(119,255,124,.18)":"rgba(137,74,120,.12)";
  ctx.beginPath();ctx.arc(p.x+p.w/2,p.y+p.h/2,58+pulse,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=ready?"#69d96e":"#6f3d69";ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.fillStyle="#17121c";ctx.fillRect(p.x+10,p.y+10,p.w-20,p.h-10);
  ctx.fillStyle=ready?"#c9ff9c":"#ad719e";ctx.beginPath();ctx.arc(p.x+p.w/2,p.y+43,7,0,Math.PI*2);ctx.fill();
}
function drawPlayer(){
  if(player.invincible>0&&Math.floor(player.invincible/5)%2===0)return;
  const walk=Math.sin(tick*.35)*3*(Math.abs(player.vx)>.5?1:0);
  ctx.save();ctx.translate(player.x+player.w/2,player.y);ctx.scale(player.facing,1);
  // cape
  ctx.fillStyle="#6f2f49";ctx.beginPath();ctx.moveTo(-15,29);ctx.lineTo(-31,67+walk);ctx.lineTo(-4,61);ctx.closePath();ctx.fill();
  // boots and body
  ctx.fillStyle="#2c2731";ctx.fillRect(-19,66+walk,15,14);ctx.fillRect(4,66-walk,15,14);
  ctx.fillStyle="#a86d43";ctx.fillRect(-22,34,44,35);
  ctx.fillStyle="#d0b07d";ctx.fillRect(-24,36,48,9);
  // head + hood
  ctx.fillStyle="#d3a77f";ctx.fillRect(-16,8,32,27);
  ctx.fillStyle="#4a2e43";ctx.beginPath();ctx.arc(0,12,22,Math.PI,0);ctx.fill();
  ctx.fillStyle="#1b1820";ctx.fillRect(5,18,4,4);

  if(player.attackTimer>0){
    const t=(20-player.attackTimer)/20;
    ctx.save();ctx.translate(18,39);ctx.rotate(-1.2+t*2.1);
    ctx.strokeStyle="#dff7ff";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(62,0);ctx.stroke();
    ctx.strokeStyle="#9f70ff";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(62,0);ctx.stroke();
    ctx.restore();
  } else {
    ctx.strokeStyle="#dff7ff";ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(14,39);ctx.lineTo(47,22);ctx.stroke();
  }
  ctx.restore();
}
function roundRect(x,y,w,h,r,fill=false,stroke=false){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
  if(fill)ctx.fill();if(stroke)ctx.stroke();
}
function drawHint(){
  ctx.fillStyle="rgba(8,6,13,.78)";
  ctx.fillRect(W/2-265,H-58,530,38);
  ctx.fillStyle="#e9e4f1";ctx.font="18px system-ui";ctx.textAlign="center";
  const msg=player.crystals===world.crystals.length
    ?"Портал открыт – доберись до конца подземелья"
    :"Собери все кристаллы • некоторые стены можно разбить";
  ctx.fillText(msg,W/2,H-32);
}
function draw(){
  drawBackground();drawWorld();drawHint();
}
function loop(){
  if(!running)return;
  update();draw();requestAnimationFrame(loop);
}

document.addEventListener("keydown",e=>{
  keys[e.code]=true;
  if(["ArrowLeft","ArrowRight","ArrowUp","Space"].includes(e.code))e.preventDefault();
});
document.addEventListener("keyup",e=>keys[e.code]=false);

document.querySelectorAll(".control").forEach(btn=>{
  const code=btn.dataset.key;
  const down=e=>{e.preventDefault();keys[code]=true;};
  const up=e=>{e.preventDefault();keys[code]=false;};
  btn.addEventListener("pointerdown",down);
  btn.addEventListener("pointerup",up);
  btn.addEventListener("pointercancel",up);
  btn.addEventListener("pointerleave",up);
});

ui.start.addEventListener("click",()=>{
  reset(true);
  ui.overlay.classList.remove("show");
  running=true;
  requestAnimationFrame(loop);
});

reset(true);draw();
