const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const ui = {
  hearts: document.getElementById("hearts"),
  lives: document.getElementById("lives"),
  coins: document.getElementById("coins"),
  crystals: document.getElementById("crystals"),
  crystalTotal: document.getElementById("crystalTotal"),
  message: document.getElementById("message"),
  panel: document.getElementById("panel"),
  startBtn: document.getElementById("startBtn")
};

const W = canvas.width;
const H = canvas.height;
const keys = {};
let running = false;
let lastTime = 0;
let cameraX = 0;

const world = {
  width: 2600,
  gravity: 0.75,
  platforms: [
    {x:0,y:490,w:550,h:50},
    {x:610,y:455,w:250,h:35},
    {x:920,y:410,w:210,h:30},
    {x:1190,y:465,w:360,h:40},
    {x:1600,y:395,w:210,h:30},
    {x:1870,y:455,w:260,h:35},
    {x:2190,y:365,w:180,h:30},
    {x:2410,y:490,w:190,h:50},
    {x:250,y:370,w:160,h:24},
    {x:720,y:305,w:150,h:24},
    {x:1320,y:320,w:170,h:24},
    {x:1740,y:255,w:150,h:24},
    {x:2080,y:245,w:170,h:24}
  ],
  coins: [],
  crystals: [],
  zombies: [],
  portal: {x:2500,y:420,w:56,h:70}
};

const player = {
  x:80, y:400, w:38, h:56,
  vx:0, vy:0,
  speed:5.4,
  jump:14.5,
  onGround:false,
  facing:1,
  attacking:false,
  attackTimer:0,
  invincible:0,
  health:6,
  lives:3,
  coins:0,
  crystals:0,
  spawnX:80,
  spawnY:400
};

function resetLevel(fullReset = false) {
  player.x = player.spawnX;
  player.y = player.spawnY;
  player.vx = 0;
  player.vy = 0;
  player.health = 6;
  player.invincible = 0;
  player.attacking = false;

  if (fullReset) {
    player.lives = 3;
    player.coins = 0;
    player.crystals = 0;

    world.coins = [
      [180,440],[310,320],[465,440],[675,405],[770,255],[990,360],
      [1080,360],[1260,415],[1390,270],[1510,415],[1660,345],[1800,205],
      [1940,405],[2070,405],[2150,195],[2260,315],[2460,440]
    ].map(([x,y]) => ({x,y,r:10,collected:false}));

    world.crystals = [
      {x:365,y:320,w:22,h:32,collected:false},
      {x:815,y:255,w:22,h:32,collected:false},
      {x:1435,y:270,w:22,h:32,collected:false},
      {x:1830,y:205,w:22,h:32,collected:false},
      {x:2290,y:315,w:22,h:32,collected:false}
    ];

    world.zombies = [
      makeZombie(690,397,620,840),
      makeZombie(1010,352,930,1120),
      makeZombie(1280,407,1200,1530),
      makeZombie(1670,337,1610,1800),
      makeZombie(1960,397,1880,2120),
      makeZombie(2220,307,2195,2350)
    ];
  }
  updateUI();
}

function makeZombie(x,y,minX,maxX) {
  return {
    x,y,w:42,h:58,
    vx:1.15,
    minX,maxX,
    hp:2,
    alive:true,
    hitFlash:0
  };
}

function rectsOverlap(a,b) {
  return a.x < b.x+b.w &&
         a.x+a.w > b.x &&
         a.y < b.y+b.h &&
         a.y+a.h > b.y;
}

function updateUI() {
  let hearts = "";
  for (let i = 0; i < 3; i++) {
    const units = player.health - i*2;
    hearts += units >= 2 ? "❤️" : units === 1 ? "💔" : "🖤";
  }
  ui.hearts.textContent = hearts;
  ui.lives.textContent = player.lives;
  ui.coins.textContent = player.coins;
  ui.crystals.textContent = player.crystals;
  ui.crystalTotal.textContent = world.crystals.length;
}

function damagePlayer() {
  if (player.invincible > 0) return;
  player.health -= 1;
  player.invincible = 75;
  player.vy = -8;
  player.vx = -player.facing * 6;
  updateUI();

  if (player.health <= 0) {
    player.lives--;
    if (player.lives <= 0) {
      gameOver();
    } else {
      resetLevel(false);
    }
  }
}

function gameOver() {
  running = false;
  ui.panel.innerHTML = `
    <h1>Игра окончена</h1>
    <p>Монеты: <b>${player.coins}</b><br>Кристаллы: <b>${player.crystals}</b></p>
    <button onclick="restartGame()">Начать заново</button>
  `;
  ui.message.classList.add("show");
}

function winGame() {
  running = false;
  ui.panel.innerHTML = `
    <h1>Уровень пройден!</h1>
    <p>Ты собрал все кристаллы и выбрался из руин.</p>
    <p>Монеты: <b>${player.coins}</b> &nbsp; 💎 ${player.crystals}/${world.crystals.length}</p>
    <button onclick="restartGame()">Сыграть еще раз</button>
  `;
  ui.message.classList.add("show");
}

window.restartGame = function() {
  resetLevel(true);
  ui.message.classList.remove("show");
  running = true;
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function update() {
  if (!running) return;

  const left = keys.ArrowLeft || keys.KeyA;
  const right = keys.ArrowRight || keys.KeyD;
  const jump = keys.Space || keys.ArrowUp || keys.KeyW;

  if (left) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (right) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx *= 0.78;
    if (Math.abs(player.vx) < 0.15) player.vx = 0;
  }

  if (jump && player.onGround && !player.jumpLock) {
    player.vy = -player.jump;
    player.onGround = false;
    player.jumpLock = true;
  }
  if (!jump) player.jumpLock = false;

  if ((keys.KeyX || keys.KeyF) && player.attackTimer <= 0) {
    player.attacking = true;
    player.attackTimer = 18;
  }

  player.attackTimer--;
  if (player.attackTimer <= 0) player.attacking = false;
  if (player.invincible > 0) player.invincible--;

  player.vy += world.gravity;

  player.x += player.vx;
  resolveHorizontalPlatforms();

  player.y += player.vy;
  player.onGround = false;
  resolveVerticalPlatforms();

  if (player.y > H + 220) {
    player.health = 0;
    damagePlayer();
  }

  player.x = Math.max(0, Math.min(world.width - player.w, player.x));

  for (const coin of world.coins) {
    if (!coin.collected && circleRect(coin, player)) {
      coin.collected = true;
      player.coins++;
      updateUI();
    }
  }

  for (const crystal of world.crystals) {
    if (!crystal.collected && rectsOverlap(crystal, player)) {
      crystal.collected = true;
      player.crystals++;
      updateUI();
    }
  }

  for (const z of world.zombies) {
    if (!z.alive) continue;

    z.x += z.vx;
    if (z.x <= z.minX || z.x + z.w >= z.maxX) z.vx *= -1;
    if (z.hitFlash > 0) z.hitFlash--;

    if (player.attacking) {
      const attackBox = {
        x: player.facing > 0 ? player.x + player.w : player.x - 42,
        y: player.y + 12,
        w: 42,
        h: 32
      };
      if (rectsOverlap(attackBox, z) && z.hitFlash <= 0) {
        z.hp--;
        z.hitFlash = 14;
        z.vx = player.facing * 4;
        if (z.hp <= 0) {
          z.alive = false;
          player.coins += 3;
          updateUI();
        }
      }
    }

    if (z.alive && rectsOverlap(player, z)) damagePlayer();
  }

  if (rectsOverlap(player, world.portal)) {
    if (player.crystals === world.crystals.length) {
      winGame();
    }
  }

  cameraX += ((player.x - W*0.38) - cameraX) * 0.08;
  cameraX = Math.max(0, Math.min(world.width - W, cameraX));
}

function resolveHorizontalPlatforms() {
  for (const p of world.platforms) {
    if (rectsOverlap(player,p)) {
      if (player.vx > 0) player.x = p.x - player.w;
      else if (player.vx < 0) player.x = p.x + p.w;
      player.vx = 0;
    }
  }
}

function resolveVerticalPlatforms() {
  for (const p of world.platforms) {
    if (rectsOverlap(player,p)) {
      if (player.vy > 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  }
}

function circleRect(c, r) {
  const cx = Math.max(r.x, Math.min(c.x, r.x + r.w));
  const cy = Math.max(r.y, Math.min(c.y, r.y + r.h));
  const dx = c.x - cx;
  const dy = c.y - cy;
  return dx*dx + dy*dy < c.r*c.r;
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,"#121832");
  grad.addColorStop(1,"#27314f");
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,W,H);

  ctx.fillStyle = "rgba(255,255,255,.7)";
  for (let i=0;i<45;i++) {
    const x = (i*173 - cameraX*0.12) % W;
    const y = (i*97) % 280;
    ctx.fillRect(x,y,2,2);
  }

  ctx.fillStyle = "#1b2442";
  for (let i=0;i<12;i++) {
    const x = i*160 - (cameraX*0.22 % 160);
    const h = 100 + (i%4)*35;
    ctx.fillRect(x,H-h-30,110,h);
  }
}

function drawWorld() {
  ctx.save();
  ctx.translate(-cameraX,0);

  for (const p of world.platforms) {
    ctx.fillStyle = "#5a4968";
    ctx.fillRect(p.x,p.y,p.w,p.h);
    ctx.fillStyle = "#7d6b8e";
    ctx.fillRect(p.x,p.y,p.w,7);
    for (let x=p.x+12; x<p.x+p.w; x+=35) {
      ctx.fillStyle = "rgba(20,15,30,.25)";
      ctx.fillRect(x,p.y+15,4,p.h-15);
    }
  }

  for (const coin of world.coins) {
    if (coin.collected) continue;
    ctx.beginPath();
    ctx.arc(coin.x,coin.y,coin.r,0,Math.PI*2);
    ctx.fillStyle = "#ffd84d";
    ctx.fill();
    ctx.strokeStyle = "#fff0a8";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  for (const c of world.crystals) {
    if (c.collected) continue;
    ctx.save();
    ctx.translate(c.x+c.w/2,c.y+c.h/2);
    ctx.rotate(Math.PI/4);
    ctx.fillStyle = "#7af3ff";
    ctx.fillRect(-10,-10,20,20);
    ctx.strokeStyle = "#d6fcff";
    ctx.lineWidth = 3;
    ctx.strokeRect(-10,-10,20,20);
    ctx.restore();
  }

  for (const z of world.zombies) {
    if (!z.alive) continue;
    drawZombie(z);
  }

  drawPortal();
  drawPlayer();

  ctx.restore();
}

function drawPlayer() {
  if (player.invincible > 0 && Math.floor(player.invincible/5)%2===0) return;

  ctx.save();
  ctx.translate(player.x + player.w/2, player.y);
  ctx.scale(player.facing,1);

  ctx.fillStyle = "#ffd5b5";
  ctx.fillRect(-12,2,24,22);
  ctx.fillStyle = "#3b2b55";
  ctx.fillRect(-16,0,32,8);

  ctx.fillStyle = "#7357ff";
  ctx.fillRect(-16,24,32,26);
  ctx.fillStyle = "#20243a";
  ctx.fillRect(-15,50,12,6);
  ctx.fillRect(3,50,12,6);

  ctx.fillStyle = "#181818";
  ctx.fillRect(4,10,3,3);

  if (player.attacking) {
    ctx.strokeStyle = "#dcecff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(12,30);
    ctx.lineTo(48,17);
    ctx.stroke();
    ctx.strokeStyle = "#9bb8d6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(9,27);
    ctx.lineTo(18,35);
    ctx.stroke();
  }

  ctx.restore();
}

function drawZombie(z) {
  ctx.save();
  ctx.translate(z.x+z.w/2,z.y);
  const dir = z.vx >= 0 ? 1 : -1;
  ctx.scale(dir,1);

  ctx.fillStyle = z.hitFlash > 0 ? "#ffffff" : "#79a94b";
  ctx.fillRect(-15,2,30,24);
  ctx.fillStyle = "#26301f";
  ctx.fillRect(-17,0,34,8);

  ctx.fillStyle = "#563f68";
  ctx.fillRect(-18,26,36,26);
  ctx.fillStyle = "#23252c";
  ctx.fillRect(-17,52,13,6);
  ctx.fillRect(4,52,13,6);

  ctx.fillStyle = "#e8ffb4";
  ctx.fillRect(4,10,4,4);
  ctx.fillStyle = "#1d2318";
  ctx.fillRect(6,11,2,2);

  ctx.restore();
}

function drawPortal() {
  const p = world.portal;
  const ready = player.crystals === world.crystals.length;
  ctx.fillStyle = ready ? "#8dff55" : "#7a385d";
  ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.fillStyle = "#15172a";
  ctx.fillRect(p.x+10,p.y+10,p.w-20,p.h-10);
  ctx.fillStyle = ready ? "#b8ff93" : "#b46a92";
  ctx.fillRect(p.x+24,p.y+30,8,8);
}

function drawHint() {
  ctx.fillStyle = "rgba(8,10,20,.75)";
  ctx.fillRect(W/2-210,H-54,420,36);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "16px Arial";
  const text = player.crystals === world.crystals.length
    ? "Все кристаллы собраны – найди зеленый портал!"
    : "Собери все кристаллы, чтобы открыть портал";
  ctx.fillText(text,W/2,H-30);
}

function draw() {
  drawBackground();
  drawWorld();
  drawHint();
}

function loop(t) {
  if (!running) return;
  const dt = Math.min(32,t-lastTime);
  lastTime = t;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

document.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (["ArrowLeft","ArrowRight","ArrowUp","Space"].includes(e.code)) e.preventDefault();
});
document.addEventListener("keyup", e => keys[e.code] = false);

document.querySelectorAll(".ctrl").forEach(btn => {
  const code = btn.dataset.key;
  const down = e => { e.preventDefault(); keys[code] = true; };
  const up = e => { e.preventDefault(); keys[code] = false; };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointercancel", up);
  btn.addEventListener("pointerleave", up);
});

ui.startBtn.addEventListener("click", () => {
  resetLevel(true);
  ui.message.classList.remove("show");
  running = true;
  lastTime = performance.now();
  requestAnimationFrame(loop);
});

resetLevel(true);
draw();
