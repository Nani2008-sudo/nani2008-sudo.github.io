const tracks = document.querySelectorAll('.track');
const buttons = document.querySelectorAll('.play-btn');
const allAudios = document.querySelectorAll('audio');

// Функция перевода секунд в красивый формат 0:00
function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

tracks.forEach(track => {
    const button = track.querySelector('.play-btn');
    const audio = track.querySelector('audio');
    const progressBar = track.querySelector('.progress-bar');
    const progress = track.querySelector('.progress');
    const trackInfo = track.querySelector('.track-info');

    // Автоматически создаем строчку со временем под полоской
    const timeRow = document.createElement('div');
    timeRow.className = 'time-row';
    timeRow.innerHTML = `<span class="current-time">0:00</span><span class="total-time">0:00</span>`;
    trackInfo.appendChild(timeRow);

    const currentTimeEl = timeRow.querySelector('.current-time');
    const totalTimeEl = timeRow.querySelector('.total-time');

    // Когда песня загрузилась, показываем её полную длительность справа
    audio.addEventListener('loadedmetadata', () => {
        totalTimeEl.textContent = formatTime(audio.duration);
    });
    if (audio.readyState >= 1) {
        totalTimeEl.textContent = formatTime(audio.duration);
    }

    // Запуск и пауза
    button.addEventListener('click', () => {
        if (audio.paused) {
            allAudios.forEach(a => a.pause());
            buttons.forEach(btn => btn.textContent = '▶');
            audio.play();
            button.textContent = '⏸';
        } else {
            audio.pause();
            button.textContent = '▶';
        }
    });

    // Обновление полоски и секунд во время игры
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

    // Сброс при окончании трека (если повтор выключен)
    audio.addEventListener('ended', () => {
        button.textContent = '▶';
        progress.style.width = '0%';
        currentTimeEl.textContent = '0:00';
    });
});

// Кнопка повтора
const loopBtn = document.getElementById('loopBtn');
let isLooping = false;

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
