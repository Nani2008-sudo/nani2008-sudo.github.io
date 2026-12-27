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

    // Если играло видео — ставим его на паузу
    if (video && !video.paused) {
        video.pause();
        if (videoPlayBtn) videoPlayBtn.textContent = '▶';
    }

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

// --- Мини-видеопроигрыватель «Мейхана» ---
const toggleVideoBtn = document.getElementById('toggleVideoBtn');
const videoBox = document.getElementById('videoBox');
const video = document.getElementById('meyhanaVideo');
const videoPlayBtn = document.getElementById('videoPlayBtn');
const videoProgressBar = document.getElementById('videoProgressBar');
const videoProgress = document.getElementById('videoProgress');
const videoCurrentTime = document.getElementById('videoCurrentTime');
const videoTotalTime = document.getElementById('videoTotalTime');
const videoLoopBtn = document.getElementById('videoLoopBtn');
const videoFullBtn = document.getElementById('videoFullBtn');
const pcVideoSlot = document.getElementById('pcVideoSlot');
const leftCol = document.querySelector('.left-col');
const tracksList = document.querySelector('.tracks-list');

// Перенос видео в правую колонку на ПК
function adaptVideoLayout() {
    if (!videoBox || !pcVideoSlot || !leftCol || !tracksList) return;
    if (window.innerWidth >= 850) {
        pcVideoSlot.appendChild(videoBox);
    } else {
        leftCol.insertBefore(videoBox, tracksList);
    }
}

window.addEventListener('resize', adaptVideoLayout);
adaptVideoLayout();

if (toggleVideoBtn && videoBox && video) {
    toggleVideoBtn.addEventListener('click', () => {
        videoBox.classList.toggle('hidden');
        toggleVideoBtn.classList.toggle('active');

        if (videoBox.classList.contains('hidden')) {
            video.pause();
            videoPlayBtn.textContent = '▶';
        }
    });

    video.addEventListener('loadedmetadata', () => {
        videoTotalTime.textContent = formatTime(video.duration);
    });

    function toggleVideoPlay() {
        if (video.paused) {
            allAudios.forEach(a => a.pause());
            buttons.forEach(btn => btn.textContent = '▶');
            video.play();
            videoPlayBtn.textContent = '⏸';
        } else {
            video.pause();
            videoPlayBtn.textContent = '▶';
        }
    }

    videoPlayBtn.addEventListener('click', toggleVideoPlay);
    video.addEventListener('click', toggleVideoPlay);

    video.addEventListener('timeupdate', () => {
        if (video.duration) {
            const percent = (video.currentTime / video.duration) * 100;
            videoProgress.style.width = percent + '%';
            videoCurrentTime.textContent = formatTime(video.currentTime);
        }
    });

    videoProgressBar.addEventListener('click', (e) => {
        const rect = videoProgressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (video.duration) {
            video.currentTime = (clickX / rect.width) * video.duration;
        }
    });

    videoLoopBtn.addEventListener('click', () => {
        video.loop = !video.loop;
        videoLoopBtn.classList.toggle('active', video.loop);
    });

    // Переключение полноэкранного режима (работает и локально, и на сайте)
    function toggleVideoFullscreen() {
        if (videoBox.classList.contains('hidden')) {
            videoBox.classList.remove('hidden');
            toggleVideoBtn.classList.add('active');
        }
        const isFull = videoBox.classList.toggle('fullscreen-mode');
        if (videoFullBtn) {
            videoFullBtn.textContent = isFull ? '✕' : '⛶';
            videoFullBtn.title = isFull ? 'Выйти из полноэкранного режима' : 'На весь экран';
        }
    }

    if (videoFullBtn) {
        videoFullBtn.addEventListener('click', toggleVideoFullscreen);
    }

    // F11 разворачивает/сворачивает плеер, Esc закрывает полноэкранный режим
    document.addEventListener('keydown', (e) => {
        if (e.key === 'F11' && window.innerWidth >= 850) {
            e.preventDefault();
            toggleVideoFullscreen();
        }
        if (e.key === 'Escape' && videoBox.classList.contains('fullscreen-mode')) {
            toggleVideoFullscreen();
        }
    });


    video.addEventListener('ended', () => {
        videoPlayBtn.textContent = '▶';
        videoProgress.style.width = '0%';
        videoCurrentTime.textContent = '0:00';
    });
}
