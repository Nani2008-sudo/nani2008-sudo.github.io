const CDN = ['https:/', 'cdn.jsdelivr.net', 'npm', ''].join('/');
const THREE = await import(CDN + 'three@0.170.0/+esm');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b2636);
scene.fog = new THREE.FogExp2(0x1b2636, 0.0042);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.15, 420);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x74a9cf, 0x2c3e50, 0.95));
const sun = new THREE.DirectionalLight(0xffbe76, 1.8);
sun.position.set(90, 120, 75);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -140;
sun.shadow.camera.right = 140;
sun.shadow.camera.top = 140;
sun.shadow.camera.bottom = -140;
scene.add(sun);

function makeBuildingTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b434e';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#2a3038';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let y = 14; y < 490; y += 64) {
    for (let x = 22; x < 230; x += 56) {
      ctx.fillStyle = Math.sin(x * 19 + y * 11) > 0.12 ? '#ffeaa7' : '#171e26';
      ctx.fillRect(x, y, 32, 38);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
const CITY_SIZE = 560;
const STEP = 84;
const buildings = new Array();

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(CITY_SIZE + 160, CITY_SIZE + 160),
  new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.82 });
const dashMat = new THREE.MeshBasicMaterial({ color: 0xf1c40f });
for (let i = -252; i <= 252; i += STEP) {
  const rx = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SIZE, 16), roadMat);
  rx.rotation.x = -Math.PI / 2;
  rx.position.set(0, 0.02, i);
  rx.receiveShadow = true;

  const rz = new THREE.Mesh(new THREE.PlaneGeometry(16, CITY_SIZE), roadMat);
  rz.rotation.x = -Math.PI / 2;
  rz.position.set(i, 0.02, 0);
  rz.receiveShadow = true;
  scene.add(rx, rz);

  for (let d = -260; d <= 260; d += 12) {
    const d1 = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.32), dashMat);
    d1.rotation.x = -Math.PI / 2;
    d1.position.set(d, 0.03, i);

    const d2 = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 4.5), dashMat);
    d2.rotation.x = -Math.PI / 2;
    d2.position.set(i, 0.03, d);
    scene.add(d1, d2);
  }
}

const bTex = makeBuildingTex();
const curbMat = new THREE.MeshStandardMaterial({ color: 0x636e72, roughness: 0.75 });
for (let bx = -210; bx <= 210; bx += STEP) {
  for (let bz = -210; bz <= 210; bz += STEP) {
    if (Math.abs(bx) < 60 && Math.abs(bz) < 60) continue;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(62, 0.24, 62), curbMat);
    walk.position.set(bx, 0.12, bz);
    walk.receiveShadow = true;
    scene.add(walk);

    const w = 38, d = 38, h = 22 + ((Math.abs(bx * 3 + bz) % 4) * 11);
    const tc = bTex.clone();
    tc.needsUpdate = true;
    tc.repeat.set(2, Math.round(h / 12));
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tc }));
    bMesh.position.set(bx, h / 2 + 0.24, bz);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    scene.add(bMesh);
    buildings.push({ x: bx, z: bz, w, d });
  }
}

const cones = new Array();
const coneGeo = new THREE.ConeGeometry(0.38, 0.95, 12);
const coneMat = new THREE.MeshStandardMaterial({ color: 0xff4757 });
[[-12, -14], [12, -14], [-14, 14], [14, 14], [-22, -22], [22, -22]].forEach(([cx, cz]) => {
  const m = new THREE.Mesh(coneGeo, coneMat);
  m.position.set(cx, 0.48, cz);
  m.castShadow = true;
  scene.add(m);
  cones.push({ mesh: m, vx: 0, vz: 0 });
});
const carColors = [0xa81414, 0xf5f6fa, 0x1e272e, 0x0984e3, 0xfbc531, 0x44bd32];
let colorIdx = 0;
const paintMat = new THREE.MeshStandardMaterial({ color: carColors.at(0), roughness: 0.22, metalness: 0.35 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0xff1111, emissive: 0xd60000, emissiveIntensity: 1.4 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.08, metalness: 0.9 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xecf0f1, roughness: 0.15, metalness: 0.95 });
const blackMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 });
const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4b8, emissiveIntensity: 2.2 });

const carGroup = new THREE.Group();
const carBody = new THREE.Group();
carGroup.add(carBody);

const lower = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.52, 4.18), paintMat);
lower.position.y = 0.44;
lower.castShadow = true;
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.48, 2.02), paintMat);
cabin.position.set(0, 0.92, -0.15);
cabin.castShadow = true;
const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.13, 0.22), blackMat);
spoiler.position.set(0, 0.77, -1.98);
spoiler.rotation.x = 0.28;
const grille = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.06), chromeMat);
grille.position.set(0, 0.46, 2.10);
const fBumper = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.13, 0.16), blackMat);
fBumper.position.set(0, 0.26, 2.14);
const rBumper = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.13, 0.16), blackMat);
rBumper.position.set(0, 0.26, -2.14);
carBody.add(lower, cabin, spoiler, grille, fBumper, rBumper);

const fGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.44), glassMat);
fGlass.position.set(0, 0.93, 0.87);
fGlass.rotation.x = -0.22;
const rGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.43), glassMat);
rGlass.position.set(0, 0.93, -1.17);
rGlass.rotation.y = Math.PI;
rGlass.rotation.x = -0.2;
carBody.add(fGlass, rGlass);

const beamGeo = new THREE.ConeGeometry(2.4, 14, 16, 1, true);
beamGeo.translate(0, -7, 0);
beamGeo.rotateX(-Math.PI / 2);
const beamMat = new THREE.MeshBasicMaterial({
  color: 0xfff6cc, transparent: true, opacity: 0.11, side: THREE.DoubleSide,
  depthWrite: false, blending: THREE.AdditiveBlending
});

[-0.58, 0.58].forEach((x) => {
  const fl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.05), headMat);
  fl.position.set(x, 0.48, 2.09);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(x, 0.44, 2.12);
  beam.rotation.x = 0.06;
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.05), tailMat);
  tl.position.set(x, 0.50, -2.09);
  carBody.add(fl, beam, tl);
});

const wheelMeshes = new Array();
const wheelPivots = new Array();
[
  [-0.84, 0.34,  1.32], [0.84, 0.34,  1.32],
  [-0.84, 0.34, -1.32], [0.84, 0.34, -1.32]
].forEach(([wx, wy, wz]) => {
  const pivot = new THREE.Group();
  pivot.position.set(wx, wy, wz);
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 20), blackMat);
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.23, 14), chromeMat);
  rim.rotation.z = Math.PI / 2;
  const wMesh = new THREE.Group();
  wMesh.add(tire, rim);
  pivot.add(wMesh);
  carGroup.add(pivot);
  wheelPivots.push(pivot);
  wheelMeshes.push(wMesh);
});
scene.add(carGroup);
const playerGroup = new THREE.Group();
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.3), new THREE.MeshStandardMaterial({ color: 0x0984e3 }));
torso.position.y = 1.05;
torso.castShadow = true;
const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), new THREE.MeshStandardMaterial({ color: 0xffeaa7 }));
head.position.y = 1.7;
head.castShadow = true;
const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.28), blackMat);
legs.position.y = 0.32;
legs.castShadow = true;
playerGroup.add(torso, head, legs);
playerGroup.visible = false;
scene.add(playerGroup);

const smokes = new Array();
const smokeGeo = new THREE.SphereGeometry(0.35, 8, 8);
const skids = new Array();
const skidGeo = new THREE.PlaneGeometry(0.24, 0.75);
skidGeo.rotateX(-Math.PI / 2);
const skidMat = new THREE.MeshBasicMaterial({ color: 0x090909, transparent: true, opacity: 0.5 });

const car = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, angVel: 0, steer: 0 };
const player = { x: 0, z: 0, yaw: 0, inCar: true };
const keys = {};
let totalDrift = 0, activeDrift = 0, camYaw = 0, mouseDown = false;

window.addEventListener('mousedown', () => (mouseDown = true));
window.addEventListener('mouseup', () => (mouseDown = false));
window.addEventListener('mousemove', (e) => {
  if (mouseDown) camYaw -= e.movementX * 0.006;
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyC' && player.inCar) {
    colorIdx = (colorIdx + 1) % carColors.length;
    paintMat.color.setHex(carColors.at(colorIdx));
  }
  if (e.code === 'KeyF') {
    if (player.inCar) {
      player.inCar = false;
      player.x = car.x - Math.cos(car.yaw) * 1.9;
      player.z = car.z + Math.sin(car.yaw) * 1.9;
      player.yaw = car.yaw;
      playerGroup.visible = true;
      document.getElementById('mode-text').textContent = 'Режим: Пешком';
      document.getElementById('controls-info').innerHTML =
        '<b>W / S</b> — идти &nbsp;|&nbsp; <b>A / D</b> — поворот &nbsp;|&nbsp; <b>F</b> — сесть в авто';
    } else if (Math.hypot(player.x - car.x, player.z - car.z) < 4.5) {
      player.inCar = true;
      playerGroup.visible = false;
      document.getElementById('hint').style.display = 'none';
      document.getElementById('mode-text').textContent = 'Режим: За рулём';
      document.getElementById('controls-info').innerHTML =
        '<b>W / S</b> — газ / тормоз &nbsp;|&nbsp; <b>A / D</b> — руль &nbsp;|&nbsp; <b>Мышь</b> — обзор<br><b>Пробел</b> — ручник (дрифт) &nbsp;|&nbsp; <b>F</b> — выйти &nbsp;|&nbsp; <b>C</b> — цвет';
    }
  }
});
window.addEventListener('keyup', (e) => (keys[e.code] = false));
const mCtx = document.getElementById('minimap').getContext('2d');
let lastTime = performance.now();
let frame = 0;

// --- Объёмная 3D-стела «DRIFT» с сердечком и флагами (как на фото) ---
function createCitySign(posX = 18, posZ = -18, rotY = -Math.PI / 4) {
    const signGroup = new THREE.Group();

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: 0.9 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.95 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, roughness: 0.35 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2196f3, roughness: 0.35 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xd0d7de, metalness: 0.6, roughness: 0.3 });

    // Зелёный холмик и бетонный постамент
    const grass = new THREE.Mesh(new THREE.BoxGeometry(19, 0.4, 5.5), grassMat);
    grass.position.y = 0.2;
    signGroup.add(grass);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.9, 2.2), baseMat);
    plinth.position.y = 0.85;
    signGroup.add(plinth);

    // Вспомогательная функция для сборки объёмных букв из блоков
    const depth = 1.1;
    function addPart(w, h, x, y, mat = whiteMat) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), mat);
        mesh.position.set(x, 1.3 + y, 0);
        mesh.castShadow = true;
        signGroup.add(mesh);
    }

    // Буква D (центр x = -6.2)
    addPart(0.7, 3.2, -7.1, 1.6);
    addPart(1.4, 0.65, -6.2, 2.87);
    addPart(1.4, 0.65, -6.2, 0.33);
    addPart(0.7, 2.2, -5.3, 1.6);

    // Буква R (центр x = -3.1)
    addPart(0.7, 3.2, -4.0, 1.6);
    addPart(1.5, 0.65, -3.1, 2.87);
    addPart(1.5, 0.6, -3.1, 1.7);
    addPart(0.7, 1.3, -2.2, 2.3);
    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, depth), whiteMat);
    rLeg.position.set(-2.5, 1.3 + 0.8, 0);
    rLeg.rotation.z = 0.42;
    signGroup.add(rLeg);

    // Буква I (центр x = -0.5)
    addPart(0.85, 2.5, -0.5, 1.25);

    // Сердечко над буквой I (белый низ + синий верх, как на фото)
    const heartGroup = new THREE.Group();
    heartGroup.position.set(-0.5, 1.3 + 3.45, 0);
    const hShape = new THREE.Shape();
    hShape.moveTo(0, -0.55);
    hShape.bezierCurveTo(-0.85, 0.05, -0.75, 0.85, 0, 0.4);
    hShape.bezierCurveTo(0.75, 0.85, 0.85, 0.05, 0, -0.55);
    const heartGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.7, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 });
    heartGeo.center();
    const heartMesh = new THREE.Mesh(heartGeo, blueMat);
    heartGroup.add(heartMesh);
    // Белая нижняя полоса на сердце
    const heartBottom = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.86), whiteMat);
    heartBottom.position.y = -0.32;
    heartGroup.add(heartBottom);
    signGroup.add(heartGroup);

    // Буква F (центр x = 2.1)
    addPart(0.7, 3.2, 1.3, 1.6);
    addPart(1.8, 0.65, 2.2, 2.87);
    addPart(1.4, 0.6, 2.0, 1.75);

    // Буква T (центр x = 5.3)
    addPart(2.4, 0.65, 5.3, 2.87);
    addPart(0.75, 3.2, 5.3, 1.6);

    // Три флагштока с бело-голубыми флагами позади стелы
    [-3.2, -1.4, 0.4].forEach(fx => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 8.5, 8), poleMat);
        pole.position.set(fx, 4.25, -1.8);
        signGroup.add(pole);

        const flagBlue = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.05), blueMat);
        flagBlue.position.set(fx + 0.25, 6.7, -1.8);
        signGroup.add(flagBlue);

        const flagWhite = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.05), whiteMat);
        flagWhite.position.set(fx + 0.7, 6.7, -1.8);
        signGroup.add(flagWhite);
    });

    signGroup.position.set(posX, 0, posZ);
    signGroup.rotation.y = rotY;
    scene.add(signGroup);
}

createCitySign(18, -18, -Math.PI / 4);

// --- Пасхалка: 3D-щит «WANTED» с фото друга, 5 звёздами и штампом «В РОЗЫСКЕ» ---
function createWantedPoster(posX = -16, posZ = -18, rotY = Math.PI / 5) {
    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 512;
    posterCanvas.height = 680;
    const ctx = posterCanvas.getContext('2d');

    const texture = new THREE.CanvasTexture(posterCanvas);

    // Функция отрисовки звезды (как в GTA)
    function drawStar(cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        // Тень звезды
        ctx.save();
        ctx.translate(4, 3);
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;
            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fill();
        ctx.restore();

        // Сама жёлтая звезда
        rot = Math.PI / 2 * 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;
            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        ctx.closePath();
        ctx.fillStyle = '#f5c518';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#1a1a1a';
        ctx.stroke();
    }

    function renderPoster(img) {
        // 1. Фон состаренного пергамента WANTED
        const grad = ctx.createRadialGradient(256, 340, 50, 256, 340, 420);
        grad.addColorStop(0, '#f3e2b8');
        grad.addColorStop(0.7, '#d9bc82');
        grad.addColorStop(1, '#a68346');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 680);

        // Тёмная рамка по краям плаката
        ctx.strokeStyle = '#5c3c16';
        ctx.lineWidth = 14;
        ctx.strokeRect(14, 14, 484, 652);

        // 2. Заголовок WANTED сверху
        ctx.fillStyle = '#3b1c0a';
        ctx.font = 'bold 84px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('WANTED', 256, 105);

        // 3. Фотография друга по центру (обрезаем лишние края скриншота, оставляя портрет)
                const boxX = 56, boxY = 128, boxW = 400, boxH = 350;
        ctx.fillStyle = '#1b2230';
        ctx.fillRect(boxX, boxY, boxW, boxH);

        if (img) {
            const cropW = img.width * 0.48;
            const cropH = img.height * 0.85;
            const cropX = (img.width - cropW) / 2;
            const cropY = img.height * 0.15;
            ctx.drawImage(img, cropX, cropY, cropW, cropH, boxX, boxY, boxW, boxH);
        }

        ctx.strokeStyle = '#3b1c0a';
        ctx.lineWidth = 6;
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        // Имя и фамилия под фотографией
        ctx.fillStyle = '#3b1c0a';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('Михаил Берегов', 256, 524);

        for (let i = 0; i < 5; i++) {
            drawStar(86 + i * 85, 595, 5, 34, 15);
        }


        // 5. Красный диагональный штамп «В РОЗЫСКЕ» по всей табличке
        ctx.save();
        ctx.translate(256, 355);
        ctx.rotate(-0.42); // Наклон по диагонали
        ctx.strokeStyle = 'rgba(215, 25, 25, 0.88)';
        ctx.lineWidth = 10;
        ctx.strokeRect(-235, -52, 470, 104);

        ctx.fillStyle = 'rgba(215, 25, 25, 0.88)';
        ctx.font = 'bold 64px Impact, Arial Black, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('В РОЗЫСКЕ', 0, 4);
        ctx.restore();

        texture.needsUpdate = true;
    }

    // Сначала рисуем плакат без фото, потом подгружаем friend.jpg
    renderPoster(null);
    const friendImg = new Image();
    friendImg.src = './friend.jpg'; // Если файл PNG — поменяй на './friend.png'
    friendImg.onload = () => renderPoster(friendImg);

    // Собираем 3D-стенд на двух столбах
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 });
    const posterMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6 });

    // Левый и правый столбы
    [-1.75, 1.75].forEach(px => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), woodMat);
        post.position.set(px, 3.1, 0);
        group.add(post);
    });

    // Деревянная подложка щита
    const backing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.9, 0.18), woodMat);
    backing.position.set(0, 3.8, 0);
    group.add(backing);

    // Лицевая сторона с плакатом WANTED
    const front = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.7), posterMat);
    front.position.set(0, 3.8, 0.1);
    group.add(front);

    // Обратная сторона с тем же плакатом (чтобы читалось с обеих сторон дороги)
    const back = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.7), posterMat);
    back.position.set(0, 3.8, -0.1);
    back.rotation.y = Math.PI;
    group.add(back);

    group.position.set(posX, 0, posZ);
    group.rotation.y = rotY;
    scene.add(group);
}

createWantedPoster(-16, -18, Math.PI / 5);

// --- Советский «УНИВЕРСАМ» с красной стелой (в стороне от центра) ---
function createUniversam(posX = 85, posZ = -75, rotY = -Math.PI / 2) {
    const shopGroup = new THREE.Group();

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.85 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x3c4043, roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({
        color: 0x64b5f6,
        emissive: 0x1a3a5c,
        emissiveIntensity: 0.5,
        roughness: 0.15,
        metalness: 0.2
    });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.4 });

    // 1. Бетонный стилобат (фундамент со ступенькой)
    const base = new THREE.Mesh(new THREE.BoxGeometry(28, 0.6, 18), darkMat);
    base.position.y = 0.3;
    shopGroup.add(base);

    // 2. Первый этаж со стеклянными витринами и внутренним светом
    const glassBox = new THREE.Mesh(new THREE.BoxGeometry(25.2, 4.2, 15.2), glassMat);
    glassBox.position.set(0, 2.7, 0);
    shopGroup.add(glassBox);

    // Задняя глухая бетонная стена и боковые простенки
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, 4.4, 1.2), concreteMat);
    backWall.position.set(0, 2.8, -7.2);
    shopGroup.add(backWall);

    // Колонны по периметру витрин (как на фото)
    [-12.6, -6.3, 0, 6.3, 12.6].forEach(cx => {
        const colFront = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.4, 0.65), concreteMat);
        colFront.position.set(cx, 2.8, 7.6);
        shopGroup.add(colFront);
    });

    // Входная группа (двери слева)
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.3), darkMat);
    doorFrame.position.set(-9.4, 2.2, 7.65);
    shopGroup.add(doorFrame);

    // 3. Широкий бетонный козырёк-фриз второго яруса
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(26.8, 3.2, 16.6), concreteMat);
    frieze.position.set(0, 6.4, 0);
    shopGroup.add(frieze);

    // 4. Вывеска «УНИВЕРСАМ» и два треугольных знака «У» на фасаде (через Canvas)
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    signCanvas.height = 160;
    const sCtx = signCanvas.getContext('2d');

    // Два чёрных треугольника со знаком «У» слева
    [130, 270].forEach(tx => {
        sCtx.beginPath();
        sCtx.moveTo(tx - 48, 22);
        sCtx.lineTo(tx + 48, 22);
        sCtx.lineTo(tx, 136);
        sCtx.closePath();
        sCtx.fillStyle = '#1f2328';
        sCtx.fill();

        sCtx.strokeStyle = '#e8eaed';
        sCtx.lineWidth = 6;
        sCtx.stroke();

        sCtx.fillStyle = '#e8eaed';
        sCtx.font = 'bold 54px Arial, sans-serif';
        sCtx.textAlign = 'center';
        sCtx.fillText('У', tx, 82);
    });

    // Объёмная тёмная надпись «УНИВЕРСАМ» справа
    sCtx.fillStyle = '#181a1f';
    sCtx.font = 'bold 68px Arial, sans-serif';
    sCtx.textAlign = 'left';
    sCtx.fillText('УНИВЕРСАМ', 390, 105);

    const signTex = new THREE.CanvasTexture(signCanvas);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
    const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(25.5, 3.0), signMat);
    signPlane.position.set(0, 6.4, 8.35);
    shopGroup.add(signPlane);

    // 5. Высокая красная стела с цифрой «60» на металлической ферме справа перед зданием
    const towerX = 9.5;
    const towerZ = 10.5;

    // 4 красные опоры ферменной башни
    [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([ox, oz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 8.5, 8), redMat);
        leg.position.set(towerX + ox, 4.25, towerZ + oz);
        shopGroup.add(leg);
    });

    // Горизонтальные перемычки фермы
    [2.2, 4.4, 6.6].forEach(hy => {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 2.4), redMat);
        ring.position.set(towerX, hy, towerZ);
        shopGroup.add(ring);
    });

    // Красное цилиндрическое основание и верхний куб стелы
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 2.2, 16), redMat);
    drum.position.set(towerX, 9.4, towerZ);
    shopGroup.add(drum);

    const topCube = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 3.8), redMat);
    topCube.position.set(towerX, 12.3, towerZ);
    shopGroup.add(topCube);

    // Текстура «60» на гранях верхнего куба
    const numCanvas = document.createElement('canvas');
    numCanvas.width = 256;
    numCanvas.height = 256;
    const nCtx = numCanvas.getContext('2d');
    nCtx.fillStyle = '#c62828';
    nCtx.fillRect(0, 0, 256, 256);
    nCtx.fillStyle = '#f5f5f5';
    nCtx.font = 'bold 145px Impact, Arial Black, sans-serif';
    nCtx.textAlign = 'center';
    nCtx.textBaseline = 'middle';
    nCtx.fillText('60', 128, 136);

    const numTex = new THREE.CanvasTexture(numCanvas);
    const numMat = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.4 });
    const badgeFront = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), numMat);
    badgeFront.position.set(towerX, 12.3, towerZ + 1.92);
    shopGroup.add(badgeFront);

    const badgeSide = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), numMat);
    badgeSide.position.set(towerX - 1.92, 12.3, towerZ);
    badgeSide.rotation.y = -Math.PI / 2;
    shopGroup.add(badgeSide);

    shopGroup.position.set(posX, 0, posZ);
    shopGroup.rotation.y = rotY;
    scene.add(shopGroup);
}

// Ставим в стороне от центра (x = 85, z = -75)
createUniversam(85, -75, -Math.PI / 2);

// --- Пасхалка: 3D-билборд «Мечта каждого игрока в MadOut2» ---
function createMadOutBillboard(posX = 0, posZ = -34, rotY = 0) {
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 1024;
    boardCanvas.height = 680;
    const ctx = boardCanvas.getContext('2d');
    const texture = new THREE.CanvasTexture(boardCanvas);

    function renderBoard(img) {
        // 1. Тёмно-изумрудный фон в стиле интерфейса MadOut2
        const bgGrad = ctx.createLinearGradient(0, 0, 0, 680);
        bgGrad.addColorStop(0, '#121b22');
        bgGrad.addColorStop(1, '#090e12');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, 1024, 680);

        // 2. Картинка (обрезаем лишнюю кнопку «Закрыть» снизу и зелёную точку сверху)
        const imgX = 24, imgY = 24, imgW = 976, imgH = 515;
        ctx.fillStyle = '#0d1419';
        ctx.fillRect(imgX, imgY, imgW, imgH);

        if (img) {
            const cropX = img.width * 0.08;
            const cropY = img.height * 0.12;
            const cropW = img.width * 0.84;
            const cropH = img.height * 0.72;
            ctx.drawImage(img, cropX, cropY, cropW, cropH, imgX, imgY, imgW, imgH);
        }

        // Светящаяся зелёная рамка вокруг картинки
        ctx.strokeStyle = '#4caf50';
        ctx.lineWidth = 6;
        ctx.strokeRect(imgX, imgY, imgW, imgH);

        // 3. Плашка с текстом снизу
        ctx.fillStyle = 'rgba(20, 32, 26, 0.95)';
        ctx.fillRect(24, 555, 976, 100);
        ctx.strokeStyle = '#66bb6a';
        ctx.lineWidth = 3;
        ctx.strokeRect(24, 555, 976, 100);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 42px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Мечта каждого игрока в MadOut2', 512, 606);

        texture.needsUpdate = true;
    }

    renderBoard(null);
    const dreamImg = new Image();
    dreamImg.src = './dream.jpg'; // Если файл PNG — поменяй на './dream.png'
    dreamImg.onload = () => renderBoard(dreamImg);

    // Собираем 3D-билборд на металлической опоре
    const group = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.6, roughness: 0.4 });
    // MeshBasicMaterial, чтобы экран билборда ярко светился даже в темноте
    const screenMat = new THREE.MeshBasicMaterial({ map: texture });

    // Центральная массивная опора
        // Центральная массивная опора (заканчивается ровно под щитом на высоте 3.65)
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 3.65, 12), metalMat);
    pillar.position.set(0, 1.825, 0);
    group.add(pillar);

    // Рама билборда
    const frame = new THREE.Mesh(new THREE.BoxGeometry(8.4, 5.6, 0.3), metalMat);
    frame.position.set(0, 6.4, 0);
    group.add(frame);

    // Лицевой и обратный экраны вынесены вперёд на 0.22, чтобы рама не перекрывала картинку
    const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 5.2), screenMat);
    frontScreen.position.set(0, 6.4, 0.22);
    group.add(frontScreen);

    const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 5.2), screenMat);
    backScreen.position.set(0, 6.4, -0.22);
    backScreen.rotation.y = Math.PI;
    group.add(backScreen);

    group.position.set(posX, 0, posZ);
    group.rotation.y = rotY;
    scene.add(group);
}

// Ставим на обочину/газон у дальнего квартала (не на проезжей части)
createMadOutBillboard(-72, 68, Math.PI / 4);

// --- Бесплатный P2P Онлайн-режим по коду комнаты ---
const isOnlineMode = new URLSearchParams(window.location.search).get('mode') === 'online';
const remotePlayers = {};

function createRemoteCarMesh(nick, colorHex) {
    const group = new THREE.Group();
    const rPaint = new THREE.MeshStandardMaterial({ color: colorHex || 0x0984e3, roughness: 0.22, metalness: 0.35 });

    const rLower = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.52, 4.18), rPaint);
    rLower.position.y = 0.44;
    const rCabin = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.48, 2.02), rPaint);
    rCabin.position.set(0, 0.92, -0.15);
    const rSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.13, 0.22), blackMat);
    rSpoiler.position.set(0, 0.77, -1.98);
    rSpoiler.rotation.x = 0.28;
    const rGlassF = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.44), glassMat);
    rGlassF.position.set(0, 0.93, 0.87);
    rGlassF.rotation.x = -0.22;
    group.add(rLower, rCabin, rSpoiler, rGlassF);

    [[-0.84, 0.34, 1.32], [0.84, 0.34, 1.32], [-0.84, 0.34, -1.32], [0.84, 0.34, -1.32]].forEach(([wx, wy, wz]) => {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16), blackMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, wy, wz);
        group.add(tire);
    });

    const nCanvas = document.createElement('canvas');
    nCanvas.width = 256;
    nCanvas.height = 64;
    const nCtx = nCanvas.getContext('2d');
    nCtx.fillStyle = 'rgba(15, 20, 30, 0.75)';
    nCtx.fillRect(10, 10, 236, 44);
    nCtx.fillStyle = '#ffffff';
    nCtx.font = 'bold 26px Arial';
    nCtx.textAlign = 'center';
    nCtx.textBaseline = 'middle';
    nCtx.fillText(nick || 'Игрок', 128, 33);

    const nTex = new THREE.CanvasTexture(nCanvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: nTex }));
    sprite.position.set(0, 2.0, 0);
    sprite.scale.set(2.8, 0.7, 1);
    group.add(sprite);

    scene.add(group);
    return { group, rPaint };
}

if (isOnlineMode) {
    const panel = document.getElementById('online-panel');
    const statusEl = document.getElementById('online-status');
    const nickInput = document.getElementById('playerNick');
    const hostBtn = document.getElementById('hostRoomBtn');
    const joinBtn = document.getElementById('joinRoomBtn');
    const codeInput = document.getElementById('joinCodeInput');

    if (panel) panel.style.display = 'block';

    let peer = null;
    const connections = [];

    function setupConnection(conn) {
        connections.push(conn);
        conn.on('data', (data) => {
            if (!data || !data.id) return;
            connections.forEach(c => {
                if (c !== conn && c.open) c.send(data);
            });

            if (!remotePlayers[data.id]) {
                const created = createRemoteCarMesh(data.nick, data.color);
                remotePlayers[data.id] = {
                    ...created,
                    targetX: data.x,
                    targetZ: data.z,
                    targetYaw: data.yaw
                };
                statusEl.textContent = `В сети игроков: ${Object.keys(remotePlayers).length + 1}`;
            }
            const rp = remotePlayers[data.id];
            rp.targetX = data.x;
            rp.targetZ = data.z;
            rp.targetYaw = data.yaw;
            if (data.color) rp.rPaint.color.setHex(data.color);
        });

        conn.on('close', () => {
            statusEl.textContent = 'Один из игроков вышел';
        });
    }

            const stunPrefix = ['stun:', 'stun.l.', 'google', '.com:19302'].join('');
    const peerConfig = {
        debug: 1,
        config: {
            iceServers: [{ urls: stunPrefix }]
        }
    };

    hostBtn.addEventListener('click', () => {
        if (typeof Peer === 'undefined') {
            statusEl.textContent = 'Библиотека ещё грузится, нажми через 2 сек';
            return;
        }
        const roomCode = String(Math.floor(1000 + Math.random() * 9000));
        statusEl.textContent = 'Создание комнаты...';
        peer = new Peer('nani-drift-' + roomCode, peerConfig);
        peer.on('open', () => {
            statusEl.innerHTML = `Комната создана! Код: <b style="color:#2ecc71; font-size:15px;">${roomCode}</b>`;
        });
        peer.on('connection', setupConnection);
        peer.on('error', (err) => {
            statusEl.textContent = 'Ошибка: ' + (err.type || 'нет связи с сервером');
        });
    });

    joinBtn.addEventListener('click', () => {
        if (typeof Peer === 'undefined') {
            statusEl.textContent = 'Библиотека ещё грузится, нажми через 2 сек';
            return;
        }
        const code = codeInput.value.trim();
        if (!code) return;
        statusEl.textContent = 'Подключение...';
        peer = new Peer(peerConfig);
        peer.on('open', () => {
            const conn = peer.connect('nani-drift-' + code);
            conn.on('open', () => {
                statusEl.innerHTML = `Подключено к комнате <b style="color:#2ecc71;">${code}</b>!`;
                setupConnection(conn);
            });
            conn.on('error', () => {
                statusEl.textContent = 'Не удалось найти комнату ' + code;
            });
        });
        peer.on('error', (err) => {
            statusEl.textContent = 'Ошибка: ' + (err.type || 'нет связи с сервером');
        });
    });


    setInterval(() => {
        if (!peer || !peer.id || connections.length === 0) return;
        const payload = {
            id: peer.id,
            nick: (nickInput.value.trim() || 'Дрифтер'),
            x: car.x,
            z: car.z,
            yaw: car.yaw,
            color: carColors[colorIdx]
        };
        connections.forEach(c => {
            if (c.open) c.send(payload);
        });
    }, 50);
}

// --- Парк со Статуей Свободы, фонтаном, деревьями и скамейками (в стороне от центра и дорог) ---
function createLibertyPark(posX = 76, posZ = 72, rotY = -Math.PI / 4) {
    const parkGroup = new THREE.Group();

    const grassMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.95 });
    const pathMat = new THREE.MeshStandardMaterial({ color: 0x9e9e9e, roughness: 0.85 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xbdbdbd, roughness: 0.7 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x29b6f6, roughness: 0.15, metalness: 0.2 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0x4db6ac, roughness: 0.45, metalness: 0.25 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffca28 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.85 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.8 });

    // 1. Зелёная поляна парка (внутри квартала, не залезая на дороги)
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(26, 0.24, 26), grassMat);
    lawn.position.y = 0.12;
    parkGroup.add(lawn);

    // 2. Крестообразные пешеходные дорожки
    const path1 = new THREE.Mesh(new THREE.BoxGeometry(25.6, 0.28, 3.2), pathMat);
    path1.position.y = 0.14;
    parkGroup.add(path1);

    const path2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 25.6), pathMat);
    path2.position.y = 0.14;
    parkGroup.add(path2);

    // 3. Круглый фонтан перед статуей
    const fountainRim = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.65, 20), stoneMat);
    fountainRim.position.set(0, 0.45, 5.2);
    parkGroup.add(fountainRim);

    const fountainWater = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.7, 20), waterMat);
    fountainWater.position.set(0, 0.46, 5.2);
    parkGroup.add(fountainWater);

    const fountainJet = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.45, 1.8, 10), waterMat);
    fountainJet.position.set(0, 1.3, 5.2);
    parkGroup.add(fountainJet);

    // 4. Каменный постамент Статуи Свободы
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.7, 6.2), stoneMat);
    step1.position.set(0, 0.55, -2.5);
    parkGroup.add(step1);

    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.4, 4.2), stoneMat);
    pedestal.position.set(0, 3.1, -2.5);
    parkGroup.add(pedestal);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.5, 4.8), stoneMat);
    cap.position.set(0, 5.5, -2.5);
    parkGroup.add(cap);

    // 5. Статуя Свободы (окисленная бирюзовая медь)
    const statue = new THREE.Group();
    statue.position.set(0, 5.75, -2.5);

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.45, 5.6, 14), copperMat);
    robe.position.y = 2.8;
    statue.add(robe);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 14), copperMat);
    head.position.y = 6.15;
    statue.add(head);

    for (let i = -3; i <= 3; i++) {
        const angle = i * 0.36;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.75, 6), copperMat);
        spike.position.set(Math.sin(angle) * 0.65, 6.55 + Math.cos(angle) * 0.25, 0.22);
        spike.rotation.z = -angle;
        spike.rotation.x = 0.25;
        statue.add(spike);
    }

    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.0, 8), copperMat);
    leftArm.position.set(-1.0, 4.4, 0.3);
    leftArm.rotation.z = 0.45;
    leftArm.rotation.x = -0.35;
    statue.add(leftArm);

    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.22), copperMat);
    tablet.position.set(-1.25, 4.1, 0.65);
    tablet.rotation.y = 0.3;
    statue.add(tablet);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 3.2, 8), copperMat);
    rightArm.position.set(1.15, 6.4, 0.15);
    rightArm.rotation.z = -0.22;
    statue.add(rightArm);

    const torchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.9, 8), copperMat);
    torchHandle.position.set(1.5, 8.1, 0.15);
    statue.add(torchHandle);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.75, 10), flameMat);
    flame.position.set(1.5, 8.85, 0.15);
    statue.add(flame);

    parkGroup.add(statue);

    // 6. Деревья и скамейки по углам сквера
    const treeCoords = [
        [-9.2, -9.2], [9.2, -9.2], [-9.2, 9.2], [9.2, 9.2],
        [-9.2, -3.5], [9.2, -3.5], [-6.5, 9.2], [6.5, 9.2]
    ];
    treeCoords.forEach(([tx, tz]) => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 8), trunkMat);
        trunk.position.set(tx, 1.2, tz);
        parkGroup.add(trunk);

        const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 1), leafMat);
        crown1.position.set(tx, 3.2, tz);
        parkGroup.add(crown1);

        const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 1), leafMat);
        crown2.position.set(tx + 0.4, 4.4, tz - 0.3);
        parkGroup.add(crown2);
    });

    [[-4.8, 3.2, 0], [4.8, 3.2, 0], [-4.8, 7.2, Math.PI], [4.8, 7.2, Math.PI]].forEach(([bx, bz, bry]) => {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.7), woodMat);
        bench.position.set(bx, 0.45, bz);
        bench.rotation.y = bry;
        parkGroup.add(bench);
    });

    parkGroup.position.set(posX, 0, posZ);
    parkGroup.rotation.y = rotY;
    scene.add(parkGroup);
}

// Ставим парк в правом нижнем квартале (не на дороге и не в центре)
createLibertyPark(76, 72, -Math.PI / 4);


function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  frame++;

    Object.values(remotePlayers).forEach(rp => {
    rp.group.position.x += (rp.targetX - rp.group.position.x) * 0.25;
    rp.group.position.z += (rp.targetZ - rp.group.position.z) * 0.25;
    rp.group.rotation.y = rp.targetYaw;
  });


  const fwdX = Math.sin(car.yaw);
  const fwdZ = Math.cos(car.yaw);
  const rightX = Math.cos(car.yaw);
  const rightZ = -Math.sin(car.yaw);

  let fwdSpeed = car.vx * fwdX + car.vz * fwdZ;
  let latSpeed = car.vx * rightX + car.vz * rightZ;
  let braking = false;

  if (player.inCar) {
    if (keys['KeyW'] || keys['ArrowUp']) fwdSpeed += 26 * dt;
    if (keys['KeyS'] || keys['ArrowDown']) {
      if (fwdSpeed > 1) { fwdSpeed -= 34 * dt; braking = true; }
      else fwdSpeed -= 16 * dt;
    }
    const handbrake = keys['Space'];
    if (handbrake) { braking = true; fwdSpeed *= 0.985; }

    let targetSteer = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) targetSteer = 0.58;
    if (keys['KeyD'] || keys['ArrowRight']) targetSteer = -0.58;
    car.steer += (targetSteer - car.steer) * (targetSteer !== 0 ? 0.16 : 0.25);

    const speedFactor = Math.min(Math.abs(fwdSpeed) / 8, 1);
    const revSign = fwdSpeed >= -0.2 ? 1 : -1;
    const driftMult = handbrake ? 1.42 : 1.0;
    const targetAng = car.steer * 2.9 * speedFactor * revSign * driftMult;
    car.angVel += (targetAng - car.angVel) * 0.22;
    car.yaw += car.angVel * dt;

    const grip = handbrake ? 1.5 : (keys['KeyW'] ? 3.2 : 4.8);
    latSpeed -= latSpeed * Math.min(grip * dt, 0.95);
    fwdSpeed *= 1 - 0.45 * dt;
    fwdSpeed = Math.max(-15, Math.min(40, fwdSpeed));

    if (!mouseDown && Math.abs(fwdSpeed) > 1.5) camYaw += (0 - camYaw) * 0.06;
  } else {
    fwdSpeed *= 0.92;
    latSpeed *= 0.92;
    if (keys['KeyA'] || keys['ArrowLeft']) player.yaw += 3.2 * dt;
    if (keys['KeyD'] || keys['ArrowRight']) player.yaw -= 3.2 * dt;
    let pMove = 0;
    if (keys['KeyW'] || keys['ArrowUp']) pMove = 8.5;
    if (keys['KeyS'] || keys['ArrowDown']) pMove = -5.0;
    player.x += Math.sin(player.yaw) * pMove * dt;
    player.z += Math.cos(player.yaw) * pMove * dt;
    document.getElementById('hint').style.display = Math.hypot(player.x - car.x, player.z - car.z) < 4.5 ? 'block' : 'none';
  }

  car.vx = fwdX * fwdSpeed + rightX * latSpeed;
  car.vz = fwdZ * fwdSpeed + rightZ * latSpeed;
  car.x += car.vx * dt;
  car.z += car.vz * dt;

  buildings.forEach((b) => {
    const hw = b.w / 2 + 1.4, hd = b.d / 2 + 1.4;
    const dx = car.x - b.x, dz = car.z - b.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      if (hw - Math.abs(dx) < hd - Math.abs(dz)) {
        car.x = b.x + Math.sign(dx) * hw; car.vx *= -0.35;
      } else {
        car.z = b.z + Math.sign(dz) * hd; car.vz *= -0.35;
      }
    }
  });

  const lim = CITY_SIZE / 2 - 5;
  car.x = Math.max(-lim, Math.min(lim, car.x));
  car.z = Math.max(-lim, Math.min(lim, car.z));

  carGroup.position.set(car.x, 0, car.z);
  carGroup.rotation.y = car.yaw;
  carBody.rotation.z = THREE.MathUtils.clamp(latSpeed * 0.012, -0.1, 0.1);
  carBody.rotation.x = THREE.MathUtils.clamp(-fwdSpeed * 0.002 + (braking ? 0.03 : 0), -0.05, 0.05);
  tailMat.emissiveIntensity = braking ? 3.5 : 1.2;

  wheelPivots.at(0).rotation.y = car.steer;
  wheelPivots.at(1).rotation.y = car.steer;
  wheelMeshes.forEach((w) => (w.rotation.x += fwdSpeed * dt * 2.8));

  cones.forEach((c) => {
    if (Math.hypot(car.x - c.mesh.position.x, car.z - c.mesh.position.z) < 2.2) {
      const ang = Math.atan2(c.mesh.position.x - car.x, c.mesh.position.z - car.z);
      c.vx = Math.sin(ang) * 18; c.vz = Math.cos(ang) * 18;
    }
    c.mesh.position.x += c.vx * dt; c.mesh.position.z += c.vz * dt;
    c.vx *= 0.9; c.vz *= 0.9;
  });

  const kmh = Math.round(Math.hypot(car.vx, car.vz) * 3.6);
  document.getElementById('speed-val').innerHTML = `${kmh} <span style="font-size: 13px; color: #ccc;">км/ч</span>`;

  const isDrifting = player.inCar && kmh > 20 && (Math.abs(latSpeed) > 4.2 || keys['Space']);
  if (isDrifting) {
    activeDrift += Math.round(Math.abs(latSpeed) * 2.2);
    document.getElementById('drift-now').textContent = `+${activeDrift} ДРИФТ!`;
    if (frame % 2 === 0) {
      [-0.8, 0.8].forEach((side) => {
        const wx = car.x - fwdX * 1.32 + rightX * side;
        const wz = car.z - fwdZ * 1.32 + rightZ * side;
        const sm = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: 0xecf0f1, transparent: true, opacity: 0.45 }));
        sm.position.set(wx, 0.25, wz); scene.add(sm);
        smokes.push({ mesh: sm, life: 1.0 });

        const sk = new THREE.Mesh(skidGeo, skidMat);
        sk.position.set(wx, 0.04, wz); sk.rotation.y = car.yaw; scene.add(sk);
        skids.push(sk);
        if (skids.length > 280) scene.remove(skids.shift());
      });
    }
  } else if (activeDrift > 0) {
    totalDrift += activeDrift; activeDrift = 0;
    document.getElementById('drift-total').textContent = totalDrift;
    document.getElementById('drift-now').textContent = '';
  }

  for (let i = smokes.length - 1; i >= 0; i--) {
    const s = smokes.at(i);
    s.life -= dt * 1.5; s.mesh.position.y += dt * 0.9; s.mesh.scale.addScalar(dt * 2);
    s.mesh.material.opacity = Math.max(0, s.life * 0.4);
    if (s.life <= 0) { scene.remove(s.mesh); smokes.splice(i, 1); }
  }

  if (player.inCar) {
    const totYaw = car.yaw + camYaw;
    const targetPos = new THREE.Vector3(car.x - Math.sin(totYaw) * 6.8, 2.6, car.z - Math.cos(totYaw) * 6.8);
    camera.position.lerp(targetPos, 0.14);
    camera.lookAt(car.x, 0.8, car.z);
  } else {
    playerGroup.position.set(player.x, 0, player.z);
    playerGroup.rotation.y = player.yaw;
    const targetPos = new THREE.Vector3(player.x - Math.sin(player.yaw) * 4.5, 2.5, player.z - Math.cos(player.yaw) * 4.5);
    camera.position.lerp(targetPos, 0.15);
    camera.lookAt(player.x, 1.2, player.z);
  }

  if (frame % 3 === 0) {
    const s = 140 / (CITY_SIZE + 40), h = 70;
    mCtx.clearRect(0, 0, 140, 140);
    mCtx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let i = -252; i <= 252; i += STEP) {
      mCtx.fillRect(0, h + i * s - 2, 140, 4);
      mCtx.fillRect(h + i * s - 2, 0, 4, 140);
    }
    mCtx.fillStyle = 'rgba(130,148,166,0.55)';
    buildings.forEach((b) => mCtx.fillRect(h + (b.x - b.w / 2) * s, h + (b.z - b.d / 2) * s, b.w * s, b.d * s));
    mCtx.fillStyle = '#ff4757';
    mCtx.beginPath(); mCtx.arc(h + car.x * s, h + car.z * s, 4, 0, Math.PI * 2); mCtx.fill();
  }

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
