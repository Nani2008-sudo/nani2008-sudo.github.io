const GRID_SIZE = 8;
const boardCanvas = document.getElementById('boardCanvas');
const ctx = boardCanvas.getContext('2d');
const trayEl = document.getElementById('tray');

const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('bestScore');
const gameOverModal = document.getElementById('gameOverModal');
const placeSound = new Audio('./sounds/установления_блока_на_сетку.wav');
const clearSound = new Audio('./sounds/разрушение_блоков.wav');
const loseSound  = new Audio('./sounds/проигрыш.wav');

function playSfx(audioObj) {
  audioObj.currentTime = 0;
  audioObj.play().catch(() => {});
}


// Яркая палитра объёмных блоков как в Block Blast
const BLOCK_COLORS = [
  { main: '#3867d6', light: '#54a0ff', dark: '#1e3799' }, // Синий
  { main: '#20bf6b', light: '#55efc4', dark: '#009432' }, // Зелёный
  { main: '#f7b731', light: '#ffeaa7', dark: '#e58e26' }, // Жёлтый
  { main: '#eb3b5a', light: '#ff7675', dark: '#b33939' }, // Красный
  { main: '#8854d0', light: '#a29bfe', dark: '#5f27cd' }, // Фиолетовый
  { main: '#0fb9b1', light: '#81ecec', dark: '#006266' }, // Голубой
  { main: '#fa8231', light: '#fab1a0', dark: '#cd6133' }  // Оранжевый
];

// Набор классических фигур Block Blast
const SHAPES = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [[1, 1, 1, 1, 1]],
  [[1], [1], [1], [1], [1]],
  [[1, 1], [1, 1]],
  [[1, 1, 1], [1, 1, 1], [1, 1, 1]],
  [[1, 0], [1, 0], [1, 1]],
  [[0, 1], [0, 1], [1, 1]],
  [[1, 1, 1], [0, 0, 1]],
  [[1, 1, 1], [1, 0, 0]],
  [[1, 1], [1, 0]],
  [[1, 1], [0, 1]],
  [[1, 1, 1], [0, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]]
];

let grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
let trayPieces = [null, null, null];
let score = 0;
let bestScore = Number(localStorage.getItem('blockBlastBest') || 0);
let dragState = null;

bestScoreEl.textContent = bestScore;

// Отрисовка одного объёмного блока со скошенными гранями
function drawJewelBlock(context, x, y, size, colorObj, alpha = 1) {
  context.save();
  context.globalAlpha = alpha;
  const pad = 1.5;
  const bx = x + pad;
  const by = y + pad;
  const bs = size - pad * 2;
  const bevel = bs * 0.16;

  // Основная заливка
  context.fillStyle = colorObj.main;
  context.fillRect(bx, by, bs, bs);

  // Верхний и левый светлые блики
  context.fillStyle = colorObj.light;
  context.beginPath();
  context.moveTo(bx, by);
  context.lineTo(bx + bs, by);
  context.lineTo(bx + bs - bevel, by + bevel);
  context.lineTo(bx + bevel, by + bevel);
  context.lineTo(bx + bevel, by + bs - bevel);
  context.lineTo(bx, by + bs);
  context.closePath();
  context.fill();

  // Нижняя и правая тёмные грани
  context.fillStyle = colorObj.dark;
  context.beginPath();
  context.moveTo(bx + bs, by + bs);
  context.lineTo(bx, by + bs);
  context.lineTo(bx + bevel, by + bs - bevel);
  context.lineTo(bx + bs - bevel, by + bs - bevel);
  context.lineTo(bx + bs - bevel, by + bevel);
  context.lineTo(bx + bs, by);
  context.closePath();
  context.fill();

  context.restore();
}

function drawBoard() {
  const cell = boardCanvas.width / GRID_SIZE;
  ctx.clearRect(0, 0, boardCanvas.width, boardCanvas.height);

  // Фон пустых клеток сетки
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      ctx.fillStyle = '#223156';
      ctx.fillRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);

      if (grid[r][c]) {
        drawJewelBlock(ctx, c * cell, r * cell, cell, grid[r][c]);
      }
    }
  }

  // Полупрозрачная тень-подсказка при перетаскивании фигуры
  if (dragState && dragState.hoverRow !== null && dragState.hoverCol !== null) {
    const { piece, hoverRow, hoverCol } = dragState;
    if (canPlace(piece.matrix, hoverRow, hoverCol)) {
      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[r].length; c++) {
          if (piece.matrix[r][c]) {
            drawJewelBlock(
              ctx,
              (hoverCol + c) * cell,
              (hoverRow + r) * cell,
              cell,
              piece.color,
              0.42
            );
          }
        }
      }
    }
  }
}
function canPlace(matrix, startRow, startCol) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const nr = startRow + r;
      const nc = startCol + c;
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return false;
      if (grid[nr][nc] !== null) return false;
    }
  }
  return true;
}

function anyMovesAvailable() {
  for (const piece of trayPieces) {
    if (!piece) continue;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (canPlace(piece.matrix, r, c)) return true;
      }
    }
  }
  return false;
}

function clearCompletedLines() {
  const fullRows = [];
  const fullCols = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    if (grid[r].every(cell => cell !== null)) fullRows.push(r);
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) {
      if (grid[r][c] === null) { full = false; break; }
    }
    if (full) fullCols.push(c);
  }

  fullRows.forEach(r => {
    for (let c = 0; c < GRID_SIZE; c++) grid[r][c] = null;
  });
  fullCols.forEach(c => {
    for (let r = 0; r < GRID_SIZE; r++) grid[r][c] = null;
  });

  const totalCleared = fullRows.length + fullCols.length;
  if (totalCleared > 0) {
    score += totalCleared * 10 * totalCleared;
    playSfx(clearSound);
  }
}

function canFitAnywhere(matrix) {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (canPlace(matrix, r, c)) return true;
    }
  }
  return false;
}

function spawnTrayPieces() {
  const validShapes = SHAPES.filter(m => canFitAnywhere(m));
  const pool = validShapes.length > 0 ? validShapes : SHAPES;

  for (let i = 0; i < 3; i++) {
    // Первые две фигуры гарантированно берём из тех, что помещаются на поле
    const sourceList = (i < 2 && validShapes.length > 0) ? validShapes : pool;
    const matrix = sourceList[Math.floor(Math.random() * sourceList.length)];
    const color = BLOCK_COLORS[Math.floor(Math.random() * BLOCK_COLORS.length)];
    trayPieces[i] = { matrix, color };
  }
  renderTray();
}

function createPieceCanvas(piece, blockSize) {
  const rows = piece.matrix.length;
  const cols = piece.matrix[0].length;
  const c = document.createElement('canvas');
  c.width = cols * blockSize;
  c.height = rows * blockSize;
  const pCtx = c.getContext('2d');
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if (piece.matrix[r][col]) {
        drawJewelBlock(pCtx, col * blockSize, r * blockSize, blockSize, piece.color);
      }
    }
  }
  return c;
}

function renderTray() {
  trayEl.innerHTML = '';
  trayPieces.forEach((piece, idx) => {
    const slot = document.createElement('div');
    slot.className = 'tray-slot';
    if (piece) {
      const miniCanvas = createPieceCanvas(piece, 22);
      miniCanvas.addEventListener('pointerdown', (e) => startDrag(e, idx, miniCanvas));
      slot.appendChild(miniCanvas);
    }
    trayEl.appendChild(slot);
  });
}

function startDrag(e, idx, sourceCanvas) {
  e.preventDefault();
  const piece = trayPieces[idx];
  if (!piece) return;

  const rect = boardCanvas.getBoundingClientRect();
  const boardCell = rect.width / GRID_SIZE;
  const floatCanvas = createPieceCanvas(piece, boardCell);
  floatCanvas.className = 'drag-floating';
  document.body.appendChild(floatCanvas);
  sourceCanvas.classList.add('dragging');

  const isTouch = e.pointerType === 'touch';
  const offsetY = isTouch ? 65 : 0;

  dragState = {
    idx,
    piece,
    sourceCanvas,
    floatCanvas,
    offsetY,
    hoverRow: null,
    hoverCol: null
  };

  updateDragPosition(e.clientX, e.clientY);
}

function updateDragPosition(clientX, clientY) {
  if (!dragState) return;
  const { piece, floatCanvas, offsetY } = dragState;
  const drawX = clientX;
  const drawY = clientY - offsetY;

  floatCanvas.style.left = drawX + 'px';
  floatCanvas.style.top = drawY + 'px';

  const rect = boardCanvas.getBoundingClientRect();
  const cell = rect.width / GRID_SIZE;
  const cols = piece.matrix[0].length;
  const rows = piece.matrix.length;

  const topLeftX = drawX - (cols * cell) / 2;
  const topLeftY = drawY - (rows * cell) / 2;

  const col = Math.round((topLeftX - rect.left) / cell);
  const row = Math.round((topLeftY - rect.top) / cell);

  if (canPlace(piece.matrix, row, col)) {
    dragState.hoverRow = row;
    dragState.hoverCol = col;
  } else {
    dragState.hoverRow = null;
    dragState.hoverCol = null;
  }
  drawBoard();
}

window.addEventListener('pointermove', (e) => {
  if (dragState) updateDragPosition(e.clientX, e.clientY);
});

window.addEventListener('pointerup', () => {
  if (!dragState) return;
  const { idx, piece, sourceCanvas, floatCanvas, hoverRow, hoverCol } = dragState;

  floatCanvas.remove();
  sourceCanvas.classList.remove('dragging');
  dragState = null;

  if (hoverRow !== null && hoverCol !== null && canPlace(piece.matrix, hoverRow, hoverCol)) {
    let blocksAdded = 0;
    for (let r = 0; r < piece.matrix.length; r++) {
      for (let c = 0; c < piece.matrix[r].length; c++) {
        if (piece.matrix[r][c]) {
          grid[hoverRow + r][hoverCol + c] = piece.color;
          blocksAdded++;
        }
      }
    }
    score += blocksAdded;
    trayPieces[idx] = null;
    clearCompletedLines();
    playSfx(placeSound);


    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('blockBlastBest', bestScore);
      bestScoreEl.textContent = bestScore;
    }
    scoreEl.textContent = score;

    if (trayPieces.every(p => p === null)) {
      spawnTrayPieces();
    } else {
      renderTray();
    }

    if (!anyMovesAvailable()) {
      document.getElementById('finalScore').textContent = score;
      document.getElementById('finalBest').textContent = bestScore;
      gameOverModal.classList.remove('hidden');
      playSfx(loseSound);
    }
  }

  drawBoard();
});

function initGame() {
  grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
  score = 0;
  scoreEl.textContent = '0';
  gameOverModal.classList.add('hidden');
  spawnTrayPieces();
  drawBoard();
}

document.getElementById('restartBtn').addEventListener('click', initGame);
document.getElementById('playAgainBtn').addEventListener('click', initGame);

initGame();
