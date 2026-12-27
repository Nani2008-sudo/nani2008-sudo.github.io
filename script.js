const tracks = Array.from(document.querySelectorAll('.track'));
const buttons = document.querySelectorAll('.play-btn');
const allAudios = document.querySelectorAll('audio');

let currentIndex = -1; // Запоминаем номер играющего сейчас трека
let isLooping = false;

// Функция перевода секунд в красивый формат 0:00
function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Настройка панели в шторке уведомлений телефона (Media Session API)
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

        // Кнопка Play в уведомлениях
        navigator.mediaSession.setActionHandler('play', () => {
            playTrack(index);
        });

        // Кнопка Пауза в уведомлениях
        navigator.mediaSession.setActionHandler('pause', () => {
            const audio = track.querySelector('audio');
            const button = track.querySelector('.play-btn');
            audio.pause();
            button.textContent = '▶';
        });

        // Кнопка «Предыдущий трек» в уведомлениях
        navigator.mediaSession.setActionHandler('previoustrack', () => {
            const prevIndex = (index - 1 + tracks.length) % tracks.length;
            playTrack(prevIndex);
        });

        // Кнопка «Следующий трек» в уведомлениях
        navigator.mediaSession.setActionHandler('nexttrack', () => {
            const nextIndex = (index + 1) % tracks.length;
            playTrack(nextIndex);
        });
    }
}

// Универсальная функция запуска нужного трека по его номеру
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

    audio.play();
    button.textContent = '⏸';
    updateMediaSession(index);
}

tracks.forEach((track, index) => {
    const button = track.querySelector('.play-btn');
    const audio = track.querySelector('audio');
    const progressBar = track.querySelector('.progress-bar');
    const progress = track.querySelector('.progress');
    const trackInfo = track.querySelector('.track-info');

    // Создаем строчку со временем под полоской
    const timeRow = document.createElement('div');
    timeRow.className = 'time-row';
    timeRow.innerHTML = `<span class="current-time">0:00</span><span class="total-time">0:00</span>`;
    trackInfo.appendChild(timeRow);

    const currentTimeEl = timeRow.querySelector('.current-time');
    const totalTimeEl = timeRow.querySelector('.total-time');

    // Показываем общую длительность трека
    audio.addEventListener('loadedmetadata', () => {
        totalTimeEl.textContent = formatTime(audio.duration);
    });
    if (audio.readyState >= 1) {
        totalTimeEl.textContent = formatTime(audio.duration);
    }

    // Запуск и пауза по клику на сайте
    button.addEventListener('click', () => {
        if (audio.paused) {
            playTrack(index);
        } else {
            audio.pause();
            button.textContent = '▶';
        }
    });

    // Обновление полоски и секунд
    audio.addEventListener('timeupdate', () => {
        if (audio.duration) {
            const percent = (audio.currentTime / audio.duration) * 100;
            progress.style.width = percent + '%';
            currentTimeEl.textContent = formatTime(audio.currentTime);
        }
    });

    // Перемотка по клику в любое место полоски
    progressBar.addEventListener('click', (e) => {
        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const percent = clickX / rect.width;
        if (audio.duration) {
            audio.currentTime = percent * audio.duration;
        }
    });

    // Когда песня закончилась (если повтор выключен — включаем следующую)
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

// Кнопка повтора
const loopBtn = document.getElementById('loopBtn');

if (loopBtn) {
    loopBtn.addEventListener('click', () => {
        isLooping = !isLooping;
        allAudios.forEach(audio => {
            audio.loop = isLooping;
        });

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

if (toggleVideoBtn && videoBox && video) {
    // Открытие и закрытие блока с видео
    toggleVideoBtn.addEventListener('click', () => {
        videoBox.classList.toggle('hidden');
        toggleVideoBtn.classList.toggle('active');

        // Если закрыли плеер — ставим видео на паузу
        if (videoBox.classList.contains('hidden')) {
            video.pause();
            videoPlayBtn.textContent = '▶';
        }
    });

    // Общая длительность видео
    video.addEventListener('loadedmetadata', () => {
        videoTotalTime.textContent = formatTime(video.duration);
    });

    // Play / Pause видео (и ставим музыку на паузу, чтобы не играли вместе)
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
    video.addEventListener('click', toggleVideoPlay); // Клик по самому видео тоже ставит паузу

    // Обновление шкалы и времени видео
    video.addEventListener('timeupdate', () => {
        if (video.duration) {
            const percent = (video.currentTime / video.duration) * 100;
            videoProgress.style.width = percent + '%';
            videoCurrentTime.textContent = formatTime(video.currentTime);
        }
    });

    // Перемотка видео по клику на полоску
    videoProgressBar.addEventListener('click', (e) => {
        const rect = videoProgressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const percent = clickX / rect.width;
        if (video.duration) {
            video.currentTime = percent * video.duration;
        }
    });

    // Кнопка повтора для видео
    videoLoopBtn.addEventListener('click', () => {
        video.loop = !video.loop;
        videoLoopBtn.classList.toggle('active', video.loop);
    });

    // Сброс иконки при окончании видео (если повтор выключен)
    video.addEventListener('ended', () => {
        videoPlayBtn.textContent = '▶';
        videoProgress.style.width = '0%';
        videoCurrentTime.textContent = '0:00';
    });
}
