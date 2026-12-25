const buttons = document.querySelectorAll('.play-btn');
const allAudios = document.querySelectorAll('audio');

buttons.forEach(button => {
    button.addEventListener('click', () => {
        const audioId = button.getAttribute('data-audio');
        const currentAudio = document.getElementById(audioId);
        const progressBar = document.getElementById('prog-' + audioId);

        if (currentAudio.paused) {
            allAudios.forEach(audio => audio.pause());
            buttons.forEach(btn => btn.textContent = '▶');

            currentAudio.play();
            button.textContent = '⏸';
        } else {
            currentAudio.pause();
            button.textContent = '▶';
        }

        currentAudio.ontimeupdate = () => {
            const percent = (currentAudio.currentTime / currentAudio.duration) * 100;
            progressBar.style.width = percent + '%';
        };

        currentAudio.onended = () => {
            button.textContent = '▶';
            progressBar.style.width = '0%';
        };
    });
});

// Копирование тега при клике
const tag = document.getElementById('authorTag');

tag.addEventListener('click', () => {
    navigator.clipboard.writeText('@NaniAgent');
    tag.textContent = 'Скопировано!';
    setTimeout(() => {
        tag.textContent = '@NaniAgent';
    }, 1500);
});


const loopBtn = document.getElementById('loopBtn');
let isLooping = false;

loopBtn.addEventListener('click', () => {
    isLooping = !isLooping; // Меняем состояние с false на true и обратно
    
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
