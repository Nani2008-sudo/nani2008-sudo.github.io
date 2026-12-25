// Находим все кнопки запуска на странице
const buttons = document.querySelectorAll('.play-btn');
const allAudios = document.querySelectorAll('audio');

buttons.forEach(button => {
    button.addEventListener('click', () => {
        // Узнаем, к какому аудио привязана кнопка (audio1 или audio2)
        const audioId = button.getAttribute('data-audio');
        const currentAudio = document.getElementById(audioId);
        const progressBar = document.getElementById('prog-' + audioId);

        // Если трек сейчас на паузе — запускаем его
        if (currentAudio.paused) {
            // Сначала ставим на паузу все остальные треки и сбрасываем иконки
            allAudios.forEach(audio => audio.pause());
            buttons.forEach(btn => btn.textContent = '▶');

            // Включаем выбранный трек
            currentAudio.play();
            button.textContent = '⏸';
        } else {
            // Если уже играет — ставим на паузу
            currentAudio.pause();
            button.textContent = '▶';
        }

        // Обновляем полоску прогресса каждую долю секунды
        currentAudio.ontimeupdate = () => {
            const percent = (currentAudio.currentTime / currentAudio.duration) * 100;
            progressBar.style.width = percent + '%';
        };

        // Когда трек закончился, возвращаем кнопку в исходное состояние
        currentAudio.onended = () => {
            button.textContent = '▶';
            progressBar.style.width = '0%';
        };
    });
});
