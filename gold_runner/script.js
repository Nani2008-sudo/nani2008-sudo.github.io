const CDN = ['https:/', 'cdn.jsdelivr.net', 'npm', ''].join('/');
const THREE = await import(CDN + 'three@0.170.0/+esm');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x81d4fa);
scene.fog = new THREE.Fog(0xb3e5fc, 55, 165);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 190);
camera.position.set(0, 5.6, 9.4);
camera.lookAt(0, 1.8, -12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x90a4ae, 1.25));
const sunLight = new THREE.DirectionalLight(0xfffde7, 1.7);
sunLight.position.set(20, 38, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
scene.add(sunLight);

const LANES = [-3.2, 0, 3.2];

// 1. Трёхполосная асфальтовая дорога и светлые плиточные тротуары по бокам
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(11.4, 260),
  new THREE.MeshStandardMaterial({ color: 0x454d59, roughness: 0.85 })
);
road.rotation.x = -Math.PI / 2;
road.position.z = -90;
road.receiveShadow = true;
scene.add(road);

// Белые тротуары и бордюры слева и справа (как на скриншоте)
const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xeceff1, roughness: 0.7 });
const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
[-11.5, 11.5].forEach(sx => {
  const walk = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.35, 260), sidewalkMat);
  walk.position.set(sx, 0.17, -90);
  walk.receiveShadow = true;
  scene.add(walk);
});

// Белая прерывистая разметка между 3 полосами
const roadLines = [];
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (let z = 12; z > -190; z -= 6) {
  [-1.6, 1.6].forEach(lx => {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.8), lineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(lx, 0.02, z);
    scene.add(dash);
    roadLines.push(dash);
  });
}

// 2. Оранжевые арочные мосты, уличные фонари, скамейки и сугробы вдоль дороги
const scenery = [];
const archMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.55 });
const poleMat = new THREE.MeshStandardMaterial({ color: 0x78909c, metalness: 0.5 });
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff9c4 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x43a047 });

for (let z = 10; z > -190; z -= 24) {
  const section = new THREE.Group();

  // Фонарные столбы, скамейки и зелёные деревья на тротуарах
  [-1, 1].forEach(side => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 8), poleMat);
    pole.position.set(side * 6.4, 2.7, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), bulbMat);
    bulb.position.set(side * 6.0, 5.2, 0);
    section.add(pole, bulb);

    // Сугробы вдоль бордюра
    const snow = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), snowMat);
    snow.scale.set(1.3, 0.55, 2.2);
    snow.position.set(side * 6.1, 0.35, -6);
    section.add(snow);

    // Зелёные кусты/деревья на заднем плане
    const tree = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), leafMat);
    tree.position.set(side * 10.5, 2.4, -10);
    section.add(tree);
  });

  // Каждые 48 единиц ставим большой оранжевый арочный мост через всю дорогу (как на фото!)
  if (Math.abs(z) % 48 === 10) {
    [-6.6, -2.2, 2.2, 6.6].forEach(px => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 1.4), archMat);
      pillar.position.set(px, 3.75, -12);
      pillar.castShadow = true;
      section.add(pillar);
    });
    const topBridge = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.2, 1.6), archMat);
    topBridge.position.set(0, 8.2, -12);
    topBridge.castShadow = true;
    section.add(topBridge);
  }

  section.position.z = z;
  scene.add(section);
  scenery.push(section);
}

// 3. Розовый котик с синей повязкой в белый горошек (игрок) и вор-енот с мешком
function makePolkaBandanaTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#283593';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#ffffff';
  for (let x = 14; x < 128; x += 28) {
    for (let y = 14; y < 64; y += 26) {
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return new THREE.CanvasTexture(c);
}

function createRunnerChar(isThief = false) {
  const char = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: isThief ? 0x37474f : 0xf48fb1, roughness: 0.55 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: isThief ? 0x263238 : 0xf8bbd0, roughness: 0.6 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0xffffff });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.55, 8, 12), furMat);
  body.position.y = 1.15;
  body.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 14), furMat);
  head.position.y = 1.98;
  head.castShadow = true;

  // Кошачьи ушки
  [-0.3, 0.3].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 4), furMat);
    ear.position.set(ex, 2.48, 0);
    ear.rotation.z = -ex * 0.4;
    char.add(ear);
  });

  // Хвостик сзади
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.75, 8), furMat);
  tail.position.set(0, 0.95, 0.45);
  tail.rotation.x = 0.7;
  char.add(body, head, tail);

  if (isThief) {
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.95), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    mask.position.y = 2.02;
    const bag = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.58, 1),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffa000, emissiveIntensity: 0.4 })
    );
    bag.position.set(0, 1.35, 0.46);
    char.add(mask, bag);
  } else {
    // Синяя повязка в белый горошек (как на твоём фото!)
    const bandana = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.26, 16),
      new THREE.MeshStandardMaterial({ map: makePolkaBandanaTex() })
    );
    bandana.position.y = 2.15;
    bandana.rotation.z = 0.15;
    char.add(bandana);
  }

  const armL = new THREE.Group();
  armL.position.set(-0.5, 1.48, 0);
  const aL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 6, 8), furMat);
  aL.position.y = -0.25;
  const gL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), gloveMat);
  gL.position.y = -0.52;
  armL.add(aL, gL);

  const armR = new THREE.Group();
  armR.position.set(0.5, 1.48, 0);
  const aR = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 6, 8), furMat);
  aR.position.y = -0.25;
  const gR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), gloveMat);
  gR.position.y = -0.52;
  armR.add(aR, gR);

  const legL = new THREE.Group();
  legL.position.set(-0.22, 0.72, 0);
  const lL = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 8), bellyMat);
  lL.position.y = -0.28;
  const sL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.42), gloveMat);
  sL.position.set(0, -0.58, -0.06);
  legL.add(lL, sL);

  const legR = new THREE.Group();
  legR.position.set(0.22, 0.72, 0);
  const lR = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 8), bellyMat);
  lR.position.y = -0.28;
  const sR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.42), gloveMat);
  sR.position.set(0, -0.58, -0.06);
  legR.add(lR, sR);

  char.add(armL, armR, legL, legR);
  scene.add(char);
  return { group: char, armL, armR, legL, legR };
}

const playerObj = createRunnerChar(false);
const thiefObj = createRunnerChar(true);
thiefObj.group.position.set(0, 0, -14);

// 4. Красивая 3D-геометрия золотого слитка со скошенными гранями (как на фото!)
function createGoldIngotGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.42, -0.22);
  shape.lineTo(0.42, -0.22);
  shape.lineTo(0.28, 0.22);
  shape.lineTo(-0.28, 0.22);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.04
  });
  geo.center();
  return geo;
}

const goldGeo = createGoldIngotGeo();
const goldMat = new THREE.MeshStandardMaterial({
  color: 0xffd700,
  emissive: 0xff9800,
  emissiveIntensity: 0.45,
  metalness: 0.85,
  roughness: 0.15
});

let currentLane = 1;
let thiefLane = 1;
let vy = 0;
let isJumping = false;
let slideTimer = 0;
let speed = 26;
let score = 0;
let gold = 0;
let bestScore = Number(localStorage.getItem('goldRunnerBest') || 0);
let isPlaying = false;
let spawnTimer = 0;

const obstacles = [];
const coins = [];

document.getElementById('bestText').textContent = 'Рекорд: ' + bestScore;

// Генерация автобусов, машин, барьеров и красивых золотых слитков
const busColors = [0x8e24aa, 0x1e88e5, 0xfb8c00, 0xe53935];
function spawnRow() {
  const zPos = -140;
  const freeLane = Math.floor(Math.random() * 3);
  thiefLane = freeLane;

  for (let lane = 0; lane < 3; lane++) {
    if (lane === freeLane) {
      for (let c = 0; c < 5; c++) {
        const ingot = new THREE.Mesh(goldGeo, goldMat);
        ingot.position.set(LANES[lane], 0.9, zPos - c * 2.3);
        ingot.rotation.x = 0.25;
        ingot.castShadow = true;
        scene.add(ingot);
        coins.push(ingot);
      }
      continue;
    }

    if (Math.random() < 0.25) continue;

    const typeRoll = Math.random();
    if (typeRoll < 0.52) {
      // Яркий городской автобус / фургон (как фиолетовый и синий на твоём фото)
      const bGroup = new THREE.Group();
      const bColor = busColors[Math.floor(Math.random() * busColors.length)];
      const bMat = new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.25, metalness: 0.15 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.55, 8.2), bMat);
      body.position.y = 1.5;
      body.castShadow = true;

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, 0.95, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x81d4fa })
      );
      glass.position.set(0, 1.95, 4.11);

      [-0.75, 0.75].forEach(hx => {
        const lamp = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.1, 12),
          new THREE.MeshBasicMaterial({ color: 0xfff59d })
        );
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(hx, 0.85, 4.11);
        bGroup.add(lamp);
      });

      bGroup.add(body, glass);
      bGroup.position.set(LANES[lane], 0, zPos);
      scene.add(bGroup);
      obstacles.push({ mesh: bGroup, lane, kind: 'bus', halfLen: 4.1 });
    } else if (typeRoll < 0.78) {
      // Низкий дорожный барьер (перепрыгивать)
      const barGroup = new THREE.Group();
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.55, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xff5722 })
      );
      board.position.y = 0.72;
      board.castShadow = true;
      [-0.9, 0.9].forEach(px => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.25), poleMat);
        leg.position.set(px, 0.48, 0);
        barGroup.add(leg);
      });
      barGroup.add(board);
      barGroup.position.set(LANES[lane], 0, zPos);
      scene.add(barGroup);
      obstacles.push({ mesh: barGroup, lane, kind: 'low', halfLen: 0.35 });
    } else {
      // Высокий дорожный знак (проскальзывать снизу)
      const highGroup = new THREE.Group();
      const topBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 1.4, 0.4),
        new THREE.MeshStandardMaterial({ color: 0xffca28 })
      );
      topBoard.position.y = 2.05;
      topBoard.castShadow = true;
      [-1.05, 1.05].forEach(px => {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.75, 0.25), poleMat);
        pole.position.set(px, 1.38, 0);
        highGroup.add(pole);
      });
      highGroup.add(topBoard);
      highGroup.position.set(LANES[lane], 0, zPos);
      scene.add(highGroup);
      obstacles.push({ mesh: highGroup, lane, kind: 'high', halfLen: 0.35 });
    }
  }
}

function moveLeft() { if (isPlaying && currentLane > 0) currentLane--; }
function moveRight() { if (isPlaying && currentLane < 2) currentLane++; }

function jump() {
  if (!isPlaying || isJumping) return;
  slideTimer = 0;
  isJumping = true;
  vy = 13.8;
}

function slide() {
  if (!isPlaying) return;
  if (isJumping) vy = -19;
  slideTimer = 0.65;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveLeft();
  if (e.code === 'ArrowRight' || e.code === 'KeyD') moveRight();
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') jump();
  if (e.code === 'ArrowDown' || e.code === 'KeyS') slide();
});

let touchStartX = 0;
let touchStartY = 0;

window.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

window.addEventListener('touchend', (e) => {
  if (!isPlaying) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    dx > 0 ? moveRight() : moveLeft();
  } else {
    dy < 0 ? jump() : slide();
  }
}, { passive: true });

function startGame() {
  obstacles.forEach(o => scene.remove(o.mesh));
  obstacles.length = 0;
  coins.forEach(c => scene.remove(c));
  coins.length = 0;

  currentLane = 1;
  thiefLane = 1;
  playerObj.group.position.set(0, 0, 0);
  playerObj.group.scale.set(1, 1, 1);
  thiefObj.group.position.set(0, 0, -14);
  vy = 0;
  isJumping = false;
  slideTimer = 0;
  speed = 26;
  score = 0;
  gold = 0;
  spawnTimer = 0;
  isPlaying = true;
  document.getElementById('overlay').style.display = 'none';
}

function gameOver() {
  isPlaying = false;
  const finalScore = Math.floor(score);
  if (finalScore > bestScore) {
    bestScore = finalScore;
    localStorage.setItem('goldRunnerBest', bestScore);
  }
  document.getElementById('overTitle').textContent = '💫 Ой, авария!';
  document.getElementById('overDesc').innerHTML = `Счёт: <b>${finalScore}</b> &nbsp;|&nbsp; Слитки золота: <b>${gold}</b>`;
  document.getElementById('bestText').textContent = 'Рекорд: ' + bestScore;
  document.getElementById('startBtn').textContent = 'БЕЖАТЬ СНОВА';
  document.getElementById('overlay').style.display = 'flex';
}

document.getElementById('startBtn').addEventListener('click', startGame);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (isPlaying) {
    speed = Math.min(54, speed + dt * 0.45);
    score += speed * dt * 1.5;

    const targetX = LANES[currentLane];
    playerObj.group.position.x += (targetX - playerObj.group.position.x) * Math.min(1, dt * 16);

    const thiefTargetX = LANES[thiefLane];
    thiefObj.group.position.x += (thiefTargetX - thiefObj.group.position.x) * Math.min(1, dt * 10);
    thiefObj.group.position.y = Math.abs(Math.sin(now * 0.012)) * 0.25;

    const thiefSwing = Math.sin(now * 0.022) * 0.75;
    thiefObj.legL.rotation.x = thiefSwing;
    thiefObj.legR.rotation.x = -thiefSwing;
    thiefObj.armL.rotation.x = -thiefSwing;
    thiefObj.armR.rotation.x = thiefSwing;

    if (isJumping) {
      playerObj.group.position.y += vy * dt;
      vy -= 36 * dt;
      if (playerObj.group.position.y <= 0) {
        playerObj.group.position.y = 0;
        vy = 0;
        isJumping = false;
      }
    }

    if (slideTimer > 0) {
      slideTimer -= dt;
      playerObj.group.scale.y = 0.48;
    } else {
      playerObj.group.scale.y = 1;
      const swing = Math.sin(now * 0.02) * 0.7;
      playerObj.legL.rotation.x = swing;
      playerObj.legR.rotation.x = -swing;
      playerObj.armL.rotation.x = -swing;
      playerObj.armR.rotation.x = swing;
    }

    roadLines.forEach(d => {
      d.position.z += speed * dt;
      if (d.position.z > 14) d.position.z -= 198;
    });

    scenery.forEach(b => {
      b.position.z += speed * dt;
      if (b.position.z > 24) b.position.z -= 192;
    });

    spawnTimer -= speed * dt;
    if (spawnTimer <= 0) {
      spawnRow();
      spawnTimer = 26 + Math.random() * 7;
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.position.z += speed * dt;
      c.rotation.y += dt * 3.8;
      if (
        Math.abs(c.position.z - playerObj.group.position.z) < 1.1 &&
        Math.abs(c.position.x - playerObj.group.position.x) < 1.1 &&
        playerObj.group.position.y < 1.8
      ) {
        gold++;
        score += 25;
        scene.remove(c);
        coins.splice(i, 1);
        continue;
      }
      if (c.position.z > 14) {
        scene.remove(c);
        coins.splice(i, 1);
      }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.mesh.position.z += speed * dt;

      const sameLane = Math.abs(o.mesh.position.x - playerObj.group.position.x) < 1.05;
      const zHit = Math.abs(o.mesh.position.z - playerObj.group.position.z) < (o.halfLen + 0.35);

      if (sameLane && zHit) {
        if (o.kind === 'bus') gameOver();
        if (o.kind === 'low' && playerObj.group.position.y < 0.85) gameOver();
        if (o.kind === 'high' && slideTimer <= 0) gameOver();
      }

      if (o.mesh.position.z > 18) {
scene.remove(o.mesh);
obstacles.splice(i, 1);
}
}
document.getElementById('scoreVal').textContent = Math.floor(score);
document.getElementById('goldVal').textContent = gold;
}
renderer.render(scene, camera);
}
requestAnimationFrame(animate);