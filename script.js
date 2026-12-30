const tracks = Array.from(document.querySelectorAll('.track'));
const buttons = document.querySelectorAll('.play-btn');
const allAudios = document.querySelectorAll('audio');

let currentIndex = -1;
let isLooping = false;

// Перевод секунд в формат 0:00
function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Управление плеером из шторки уведомлений телефона
function updateMediaSession(index) {
    if ('mediaSession' in navigator) {
        const track = tracks[index];
        const title = track.querySelector('.track-name').textContent;

        navigator.mediaSession.metadata = new MediaMetadata({
            title: title,
            artist: '@NaniAgent',
            artwork: [
                { src: 'tree.jpg', sizes: '512x512', type: 'image/jpeg' }
            ]
        });

        navigator.mediaSession.setActionHandler('play', () => playTrack(index));
        navigator.mediaSession.setActionHandler('pause', () => {
            track.querySelector('audio').pause();
            track.querySelector('.play-btn').textContent = '▶';
        });
        navigator.mediaSession.setActionHandler('previoustrack', () => {
            const prevIndex = (index - 1 + tracks.length) % tracks.length;
            playTrack(prevIndex);
        });
        navigator.mediaSession.setActionHandler('nexttrack', () => {
            const nextIndex = (index + 1) % tracks.length;
            playTrack(nextIndex);
        });
    }
}

// Запуск нужного трека по номеру
function playTrack(index) {
    currentIndex = index;
    const track = tracks[index];
    const audio = track.querySelector('audio');
    const button = track.querySelector('.play-btn');

    allAudios.forEach((a, i) => {
        if (i !== index) {
            a.pause();
            buttons[i].textContent = '▶';
        }
    });

    allVideos.forEach(v => v.pause());
    document.querySelectorAll('.video-play-btn').forEach(b => b.textContent = '▶');


    audio.play();
    button.textContent = '⏸';
    updateMediaSession(index);
}

// Настройка всех 14 треков
tracks.forEach((track, index) => {
    const button = track.querySelector('.play-btn');
    const audio = track.querySelector('audio');
    const progressBar = track.querySelector('.progress-bar');
    const progress = track.querySelector('.progress');
    const trackInfo = track.querySelector('.track-info');

    const timeRow = document.createElement('div');
    timeRow.className = 'time-row';
    timeRow.innerHTML = `<span class="current-time">0:00</span><span class="total-time">0:00</span>`;
    trackInfo.appendChild(timeRow);

    const currentTimeEl = timeRow.querySelector('.current-time');
    const totalTimeEl = timeRow.querySelector('.total-time');

    audio.addEventListener('loadedmetadata', () => {
        totalTimeEl.textContent = formatTime(audio.duration);
    });
    if (audio.readyState >= 1) {
        totalTimeEl.textContent = formatTime(audio.duration);
    }

    button.addEventListener('click', () => {
        if (audio.paused) {
            playTrack(index);
        } else {
            audio.pause();
            button.textContent = '▶';
        }
    });

    audio.addEventListener('timeupdate', () => {
        if (audio.duration) {
            const percent = (audio.currentTime / audio.duration) * 100;
            progress.style.width = percent + '%';
            currentTimeEl.textContent = formatTime(audio.currentTime);
        }
    });

    progressBar.addEventListener('click', (e) => {
        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (audio.duration) {
            audio.currentTime = (clickX / rect.width) * audio.duration;
        }
    });

    audio.addEventListener('ended', () => {
        button.textContent = '▶';
        progress.style.width = '0%';
        currentTimeEl.textContent = '0:00';

        if (!isLooping) {
            const nextIndex = (index + 1) % tracks.length;
            playTrack(nextIndex);
        }
    });
});

// Кнопка повтора для музыки
const loopBtn = document.getElementById('loopBtn');

if (loopBtn) {
    loopBtn.addEventListener('click', () => {
        isLooping = !isLooping;
        allAudios.forEach(audio => audio.loop = isLooping);

        if (isLooping) {
            loopBtn.textContent = '🔁 Повтор: Вкл';
            loopBtn.classList.add('active');
        } else {
            loopBtn.textContent = '🔁 Повтор: Выкл';
            loopBtn.classList.remove('active');
        }
    });
}

// --- Мини-видеопроигрыватель «Мейхана» old ---
// --- Универсальные видеопроигрыватели (Мейхана и Автошкалар) ---
const videoToggleBtns = document.querySelectorAll('.video-toggle-btn');
const videoBoxes = Array.from(document.querySelectorAll('.video-box'));
const allVideos = document.querySelectorAll('.video-box video');
const pcVideoSlot = document.getElementById('pcVideoSlot');
const leftCol = document.querySelector('.left-col');
const tracksList = document.querySelector('.tracks-list');

// Переносим оба видеоплеера в правую колонку на ПК и возвращаем в левую на телефоне
const infoNotice = document.getElementById('infoNotice');
const closeNoticeBtn = document.getElementById('closeNoticeBtn');
const tagRow = document.querySelector('.tag-row');

function adaptVideoLayout() {
    if (!pcVideoSlot || !leftCol || !tracksList) return;
    videoBoxes.forEach(box => {
        if (window.innerWidth >= 850) {
            pcVideoSlot.appendChild(box);
        } else {
            leftCol.insertBefore(box, tracksList);
        }
    });

    // Переносим предупреждение в правую пустую колонку на ПК и к тегу на телефоне
    if (infoNotice && tagRow) {
        if (window.innerWidth >= 850) {
            pcVideoSlot.appendChild(infoNotice);
        } else {
            tagRow.appendChild(infoNotice);
        }
    }
}


window.addEventListener('resize', adaptVideoLayout);
adaptVideoLayout();

// Открытие и закрытие нужного видео по кнопке
videoToggleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const targetBox = document.getElementById(targetId);
        if (!targetBox) return;

        targetBox.classList.toggle('hidden');
        btn.classList.toggle('active');

        if (targetBox.classList.contains('hidden')) {
            const vid = targetBox.querySelector('video');
            const pBtn = targetBox.querySelector('.video-play-btn');
            vid.pause();
            pBtn.textContent = '▶';
        }
    });
});

// Настройка управления для каждого видеоплеера
videoBoxes.forEach(box => {
    const video = box.querySelector('video');
    const playBtn = box.querySelector('.video-play-btn');
    const progressBar = box.querySelector('.video-progress-bar');
    const progress = box.querySelector('.video-progress');
    const currentTimeEl = box.querySelector('.video-current-time');
    const totalTimeEl = box.querySelector('.video-total-time');
    const loopBtn = box.querySelector('.video-loop-btn');
    const fullBtn = box.querySelector('.video-full-btn');

    video.addEventListener('loadedmetadata', () => {
        totalTimeEl.textContent = formatTime(video.duration);
    });

    function togglePlay() {
        if (video.paused) {
            // Ставим на паузу всю музыку и другие видео
            allAudios.forEach(a => a.pause());
            buttons.forEach(b => b.textContent = '▶');
            videoBoxes.forEach(otherBox => {
                if (otherBox !== box) {
                    otherBox.querySelector('video').pause();
                    otherBox.querySelector('.video-play-btn').textContent = '▶';
                }
            });

            video.play();
            playBtn.textContent = '⏸';
        } else {
            video.pause();
            playBtn.textContent = '▶';
        }
    }

    playBtn.addEventListener('click', togglePlay);
    video.addEventListener('click', togglePlay);

    video.addEventListener('timeupdate', () => {
        if (video.duration) {
            const percent = (video.currentTime / video.duration) * 100;
            progress.style.width = percent + '%';
            currentTimeEl.textContent = formatTime(video.currentTime);
        }
    });

    progressBar.addEventListener('click', (e) => {
        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (video.duration) {
            video.currentTime = (clickX / rect.width) * video.duration;
        }
    });

    loopBtn.addEventListener('click', () => {
        video.loop = !video.loop;
        loopBtn.classList.toggle('active', video.loop);
    });

        function toggleFullscreen() {
        const isFull = box.classList.toggle('fullscreen-mode');
        let topCloseBtn = box.querySelector('.fs-close-top-btn');

        if (isFull) {
            if (!topCloseBtn) {
                topCloseBtn = document.createElement('button');
                topCloseBtn.className = 'fs-close-top-btn';
                topCloseBtn.textContent = '✕';
                topCloseBtn.title = 'Закрыть';
                topCloseBtn.addEventListener('click', toggleFullscreen);
                box.appendChild(topCloseBtn);
            }
            document.body.appendChild(box);
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
            adaptVideoLayout();
        }
        fullBtn.textContent = isFull ? '✕' : '⛶';
        fullBtn.title = isFull ? 'Выйти из полноэкранного режима' : 'На весь экран';
    }


    fullBtn.addEventListener('click', toggleFullscreen);

    video.addEventListener('ended', () => {
        playBtn.textContent = '▶';
        progress.style.width = '0%';
        currentTimeEl.textContent = '0:00';
    });
});

// Клавиша F11 разворачивает активное/открытое видео, Esc закрывает
document.addEventListener('keydown', (e) => {
    if (e.key === 'F11' && window.innerWidth >= 850) {
        e.preventDefault();
        const fullBox = videoBoxes.find(b => b.classList.contains('fullscreen-mode'));
        if (fullBox) {
            fullBox.querySelector('.video-full-btn').click();
            return;
        }
        const activeBox = videoBoxes.find(b => !b.querySelector('video').paused) || videoBoxes.find(b => !b.classList.contains('hidden'));
        if (activeBox) {
            activeBox.querySelector('.video-full-btn').click();
        }
    }
    if (e.key === 'Escape') {
        const fullBox = videoBoxes.find(b => b.classList.contains('fullscreen-mode'));
        if (fullBox) {
            fullBox.querySelector('.video-full-btn').click();
        }
    }
});

if (infoNotice && closeNoticeBtn) {
    closeNoticeBtn.addEventListener('click', () => {
        infoNotice.classList.add('hidden');
    });
}

// --- Нижнее меню (3 точки) и выдвижной калькулятор ---
const bottomDotsBtn = document.getElementById('bottomDotsBtn');
const bottomDrawer = document.getElementById('bottomDrawer');
const calcAccordionBtn = document.getElementById('calcAccordionBtn');
const miniCalcBox = document.getElementById('miniCalcBox');
const calcArrow = document.getElementById('calcArrow');

if (bottomDotsBtn && bottomDrawer) {
    bottomDotsBtn.addEventListener('click', () => {
        bottomDrawer.classList.toggle('hidden');
        bottomDotsBtn.classList.toggle('active');
    });
}

if (calcAccordionBtn && miniCalcBox && calcArrow) {
    calcAccordionBtn.addEventListener('click', () => {
        miniCalcBox.classList.toggle('hidden');
        calcArrow.classList.toggle('open');
    });
}

const calcOpBtns = document.querySelectorAll('.mini-calc-ops button');
const calcResultEl = document.getElementById('calcResult');

calcOpBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const a = Number(document.getElementById('calcNum1').value);
        const b = Number(document.getElementById('calcNum2').value);
        const op = btn.getAttribute('data-op');

        if (op === '+') calcResultEl.textContent = a + b;
        if (op === '-') calcResultEl.textContent = a - b;
        if (op === '*') calcResultEl.textContent = a * b;
        if (op === '/') {
            calcResultEl.textContent = b === 0 ? 'На 0 нельзя!' : Number((a / b).toFixed(4));
        }
    });
});

// --- Мини-игра по типу Angry Birds (музыка/видео продолжают играть) ---
const gameAccordionBtn = document.getElementById('gameAccordionBtn');
const miniGameBox = document.getElementById('miniGameBox');
const gameArrow = document.getElementById('gameArrow');
const canvas = document.getElementById('angryCanvas');
const gameScoreEl = document.getElementById('gameScore');
const gameShotsEl = document.getElementById('gameShots');
const gameResetBtn = document.getElementById('gameResetBtn');
const gameFullBtn = document.getElementById('gameFullBtn');

if (gameAccordionBtn && miniGameBox && gameArrow && canvas) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const GROUND_Y = 175;
    const SLING_X = 65;
    const SLING_Y = 135;
    const GRAVITY = 0.35;

    let level = 1;
    let score = 0;
    let shots = 5;
    let isDragging = false;
    let gameRunning = false;

    let bird = { x: SLING_X, y: SLING_Y, r: 10, vx: 0, vy: 0, launched: false };
    let blocks = [];
    let targets = [];

    function initLevel(keepScore = false) {
        if (!keepScore) {
            level = 1;
            score = 0;
        }
        shots = 5;
        gameScoreEl.textContent = score;
        gameShotsEl.textContent = shots;
        resetBird();

        if (level === 1) {
            blocks = [
                { x: 215, y: GROUND_Y - 45, w: 12, h: 45, hp: 2 },
                { x: 265, y: GROUND_Y - 45, w: 12, h: 45, hp: 2 },
                { x: 210, y: GROUND_Y - 57, w: 72, h: 12, hp: 2 },
                { x: 238, y: GROUND_Y - 97, w: 16, h: 40, hp: 2 }
            ];
            targets = [
                { x: 246, y: GROUND_Y - 12, r: 11, alive: true },
                { x: 246, y: GROUND_Y - 69, r: 11, alive: true }
            ];
        } else if (level === 2) {
            blocks = [
                { x: 195, y: GROUND_Y - 50, w: 12, h: 50, hp: 2 },
                { x: 235, y: GROUND_Y - 50, w: 12, h: 50, hp: 2 },
                { x: 275, y: GROUND_Y - 50, w: 12, h: 50, hp: 2 },
                { x: 190, y: GROUND_Y - 62, w: 102, h: 12, hp: 2 },
                { x: 232, y: GROUND_Y - 102, w: 18, h: 40, hp: 2 }
            ];
            targets = [
                { x: 221, y: GROUND_Y - 12, r: 11, alive: true },
                { x: 261, y: GROUND_Y - 12, r: 11, alive: true },
                { x: 241, y: GROUND_Y - 74, r: 11, alive: true }
            ];
        } else {
            blocks = [
                { x: 185, y: GROUND_Y - 60, w: 14, h: 60, hp: 3 },
                { x: 225, y: GROUND_Y - 40, w: 12, h: 40, hp: 2 },
                { x: 265, y: GROUND_Y - 40, w: 12, h: 40, hp: 2 },
                { x: 220, y: GROUND_Y - 52, w: 62, h: 12, hp: 2 },
                { x: 242, y: GROUND_Y - 95, w: 16, h: 43, hp: 2 }
            ];
            targets = [
                { x: 208, y: GROUND_Y - 12, r: 11, alive: true },
                { x: 251, y: GROUND_Y - 12, r: 11, alive: true },
                { x: 251, y: GROUND_Y - 64, r: 11, alive: true }
            ];
        }
    }

    function resetBird() {
        bird.x = SLING_X;
        bird.y = SLING_Y;
        bird.vx = 0;
        bird.vy = 0;
        bird.launched = false;
        isDragging = false;
    }

    function getPointerPos(e) {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: (clientX - rect.left) * (W / rect.width),
            y: (clientY - rect.top) * (H / rect.height)
        };
    }

    function onDown(e) {
        if (bird.launched || shots <= 0) return;
        const pos = getPointerPos(e);
        // Широкий радиус захвата (60px) — удобно тянуть и пальцем, и мышкой
        if (Math.hypot(pos.x - bird.x, pos.y - bird.y) <= 60) {
            isDragging = true;
        }
    }

    function onMove(e) {
        if (!isDragging) return;
        e.preventDefault();
        const pos = getPointerPos(e);
        const dx = pos.x - SLING_X;
        const dy = pos.y - SLING_Y;
        const maxPull = 50;
        const dist = Math.hypot(dx, dy);

        if (dist > maxPull) {
            bird.x = SLING_X + (dx / dist) * maxPull;
            bird.y = SLING_Y + (dy / dist) * maxPull;
        } else {
            bird.x = pos.x;
            bird.y = pos.y;
        }
    }

    function onUp() {
        if (!isDragging) return;
        isDragging = false;
        const dx = SLING_X - bird.x;
        const dy = SLING_Y - bird.y;
        if (Math.hypot(dx, dy) > 8) {
            bird.vx = dx * 0.25;
            bird.vy = dy * 0.25;
            bird.launched = true;
            shots--;
            gameShotsEl.textContent = shots;
        } else {
            resetBird();
        }
    }

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    canvas.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);

    function updatePhysics() {
        if (!bird.launched) return;

        bird.vy += GRAVITY;
        bird.x += bird.vx;
        bird.y += bird.vy;

        if (bird.y + bird.r >= GROUND_Y) {
            bird.y = GROUND_Y - bird.r;
            bird.vy *= -0.45;
            bird.vx *= 0.75;
        }

        blocks.forEach(b => {
            if (b.hp <= 0) return;
            if (bird.x + bird.r > b.x && bird.x - bird.r < b.x + b.w &&
                bird.y + bird.r > b.y && bird.y - bird.r < b.y + b.h) {
                b.hp--;
                bird.vx *= 0.65;
                score += 50;
                gameScoreEl.textContent = score;
            }
        });

        targets.forEach(t => {
            if (!t.alive) return;
            if (Math.hypot(bird.x - t.x, bird.y - t.y) < bird.r + t.r) {
                t.alive = false;
                score += 200;
                gameScoreEl.textContent = score;
            }
        });

        const speed = Math.hypot(bird.vx, bird.vy);
        if (bird.x > W + 20 || bird.x < -20 || (bird.y + bird.r >= GROUND_Y - 1 && speed < 0.8)) {
            if (targets.every(t => !t.alive)) {
                bird.launched = false;
                setTimeout(() => {
                    level = level >= 3 ? 1 : level + 1;
                    initLevel(true);
                }, 900);
            } else if (shots > 0) {
                resetBird();
            } else {
                bird.launched = false;
            }
        }
    }

    function drawGame() {
        ctx.clearRect(0, 0, W, H);

        // Номер уровня в углу
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '11px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(`Уровень ${level}/3`, 10, 18);

        // Земля
        ctx.fillStyle = '#1e4630';
        ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(0, GROUND_Y, W, 3);

        // Рогатка
        ctx.strokeStyle = '#8d6e63';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X, GROUND_Y);
        ctx.lineTo(SLING_X, SLING_Y + 6);
        ctx.lineTo(SLING_X - 7, SLING_Y - 6);
        ctx.moveTo(SLING_X, SLING_Y + 6);
        ctx.lineTo(SLING_X + 7, SLING_Y - 6);
        ctx.stroke();

        // Резинка и пунктирная траектория прицела при натяжении
        if (isDragging) {
            ctx.strokeStyle = '#64b5f6';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(SLING_X - 6, SLING_Y - 4);
            ctx.lineTo(bird.x, bird.y);
            ctx.lineTo(SLING_X + 6, SLING_Y - 4);
            ctx.stroke();

            const simVx = (SLING_X - bird.x) * 0.25;
            const simVy = (SLING_Y - bird.y) * 0.25;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            for (let t = 2; t <= 22; t += 3) {
                const px = bird.x + simVx * t;
                const py = bird.y + simVy * t + 0.5 * GRAVITY * t * t;
                if (py >= GROUND_Y) break;
                ctx.beginPath();
                ctx.arc(px, py, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Стеклянные блоки башни
        blocks.forEach(b => {
            if (b.hp <= 0) return;
            ctx.fillStyle = b.hp >= 2 ? 'rgba(130, 195, 255, 0.55)' : 'rgba(130, 195, 255, 0.28)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.lineWidth = 1;
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.strokeRect(b.x, b.y, b.w, b.h);
        });

        // Цели
        targets.forEach(t => {
            if (!t.alive) return;
            ctx.fillStyle = '#2ecc71';
            ctx.beginPath();
            ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        });

        // Синий шар-птица
        ctx.fillStyle = '#2196f3';
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, bird.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Сообщение о победе или конце попыток
        const allDead = targets.every(t => !t.alive);
        if (allDead || (shots === 0 && !bird.launched)) {
            ctx.fillStyle = 'rgba(10, 16, 30, 0.8)';
            ctx.fillRect(45, 55, W - 90, 55);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(allDead ? `Уровень ${level} пройден! 🎉` : 'Попытки кончились', W / 2, 79);
            ctx.font = '12px Arial';
            ctx.fillStyle = '#4da6ff';
            ctx.fillText(allDead ? 'Переход дальше...' : 'Нажми «Заново»', W / 2, 97);
        }
}
function gameLoop() {
if (!gameRunning) return;
updatePhysics();
drawGame();
requestAnimationFrame(gameLoop);
}
gameAccordionBtn.addEventListener('click', () => {
const isHidden = miniGameBox.classList.toggle('hidden');
gameArrow.classList.toggle('open');
if (!isHidden && !gameRunning) {
gameRunning = true;
gameLoop();
} else if (isHidden) {
gameRunning = false;
}
});
gameResetBtn.addEventListener('click', () => initLevel(false));
gameFullBtn.addEventListener('click', () => {
const isFull = miniGameBox.classList.toggle('game-fullscreen');
if (isFull) {
document.body.appendChild(miniGameBox);
gameFullBtn.textContent = '✕';
} else {
bottomDrawer.appendChild(miniGameBox);
gameFullBtn.textContent = '⛶';
}
});
initLevel(false);
}