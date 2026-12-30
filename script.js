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
