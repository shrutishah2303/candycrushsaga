// =============================================
//  CANDY CRUSH GAME - game.js
// =============================================

const GRID = 8;
const CANDIES = [
  { emoji: '🍬', name: 'Pink Candy' },
  { emoji: '🍭', name: 'Lollipop' },
  { emoji: '🍫', name: 'Chocolate' },
  { emoji: '🍊', name: 'Orange' },
  { emoji: '🍋', name: 'Lemon' },
  { emoji: '🍇', name: 'Grape' },
  { emoji: '🍓', name: 'Strawberry' },
];

let board = [];
let selectedCell = null;
let score = 0;
let moves = 30;
let level = 1;
let targetScore = 1000;
let isAnimating = false;
let hintTimeout = null;

// ---- INIT ----
function initBoard() {
  board = [];
  for (let r = 0; r < GRID; r++) {
    board[r] = [];
    for (let c = 0; c < GRID; c++) {
      board[r][c] = randomCandy(r, c);
    }
  }
  // Ensure no initial matches
  while (findMatches().length > 0) {
    for (let r = 0; r < GRID; r++)
      for (let c = 0; c < GRID; c++)
        board[r][c] = randomCandy(r, c);
  }
  renderBoard();
  buildLegend();
  scheduleHint();
}

function randomCandy(r, c) {
  let options = CANDIES.map((_, i) => i);
  // Avoid immediate matches during generation
  if (r >= 2) {
    if (board[r-1][c] === board[r-2][c]) {
      options = options.filter(i => i !== board[r-1][c]);
    }
  }
  if (c >= 2) {
    if (board[r][c-1] === board[r][c-2]) {
      options = options.filter(i => i !== board[r][c-1]);
    }
  }
  if (options.length === 0) options = CANDIES.map((_, i) => i);
  return options[Math.floor(Math.random() * options.length)];
}

// ---- RENDER ----
function renderBoard() {
  const boardEl = document.getElementById('board');
  boardEl.innerHTML = '';
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.r = r;
      cell.dataset.c = c;
      cell.textContent = CANDIES[board[r][c]].emoji;
      cell.addEventListener('click', () => onCellClick(r, c));
      boardEl.appendChild(cell);
    }
  }
  updateStats();
}

function getCellEl(r, c) {
  return document.querySelector(`[data-r="${r}"][data-c="${c}"]`);
}

function updateCellDisplay(r, c) {
  const el = getCellEl(r, c);
  if (el) el.textContent = board[r][c] !== null ? CANDIES[board[r][c]].emoji : '';
}

function updateStats() {
  document.getElementById('score').textContent = score;
  document.getElementById('moves').textContent = moves;
  document.getElementById('level').textContent = level;
  document.getElementById('target-score').textContent = targetScore;
}

function buildLegend() {
  const list = document.getElementById('candy-legend');
  list.innerHTML = '';
  CANDIES.forEach(c => {
    const item = document.createElement('div');
    item.className = 'candy-item';
    item.innerHTML = `<span>${c.emoji}</span><span>${c.name}</span>`;
    list.appendChild(item);
  });
}

// ---- CLICK LOGIC ----
function onCellClick(r, c) {
  if (isAnimating) return;
  clearHint();

  if (selectedCell === null) {
    selectedCell = { r, c };
    getCellEl(r, c).classList.add('selected');
  } else {
    const { r: sr, c: sc } = selectedCell;
    getCellEl(sr, sc).classList.remove('selected');

    if (sr === r && sc === c) {
      selectedCell = null;
      scheduleHint();
      return;
    }

    if (isAdjacent(sr, sc, r, c)) {
      selectedCell = null;
      trySwap(sr, sc, r, c);
    } else {
      // Reselect
      selectedCell = { r, c };
      getCellEl(r, c).classList.add('selected');
    }
  }
}

function isAdjacent(r1, c1, r2, c2) {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

// ---- SWAP ----
function trySwap(r1, c1, r2, c2) {
  swap(r1, c1, r2, c2);
  const matches = findMatches();

  if (matches.length === 0) {
    // Invalid swap — shake and revert
    swap(r1, c1, r2, c2);
    [getCellEl(r1, c1), getCellEl(r2, c2)].forEach(el => {
      el.classList.add('shake');
      el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
    });
    scheduleHint();
    return;
  }

  moves--;
  updateStats();
  isAnimating = true;
  updateCellDisplay(r1, c1);
  updateCellDisplay(r2, c2);
  processMatches(matches);
}

function swap(r1, c1, r2, c2) {
  [board[r1][c1], board[r2][c2]] = [board[r2][c2], board[r1][c1]];
}

// ---- MATCH FINDING ----
function findMatches() {
  const matched = new Set();

  // Horizontal
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID - 2; c++) {
      const v = board[r][c];
      if (v !== null && v === board[r][c+1] && v === board[r][c+2]) {
        let end = c + 2;
        while (end + 1 < GRID && board[r][end+1] === v) end++;
        for (let k = c; k <= end; k++) matched.add(`${r},${k}`);
      }
    }
  }

  // Vertical
  for (let c = 0; c < GRID; c++) {
    for (let r = 0; r < GRID - 2; r++) {
      const v = board[r][c];
      if (v !== null && v === board[r+1][c] && v === board[r+2][c]) {
        let end = r + 2;
        while (end + 1 < GRID && board[end+1][c] === v) end++;
        for (let k = r; k <= end; k++) matched.add(`${k},${c}`);
      }
    }
  }

  return [...matched].map(s => {
    const [r, c] = s.split(',').map(Number);
    return { r, c };
  });
}

// ---- PROCESS MATCHES ----
function processMatches(matches) {
  const points = matches.length * 50 * level;
  score += points;
  updateStats();

  // Show score popup near center of matches
  const midMatch = matches[Math.floor(matches.length / 2)];
  showScorePopup(midMatch.r, midMatch.c, `+${points}`);

  // Animate matched cells
  matches.forEach(({ r, c }) => {
    const el = getCellEl(r, c);
    if (el) {
      el.classList.add('matched');
      el.addEventListener('animationend', () => {
        board[r][c] = null;
        el.textContent = '';
        el.classList.remove('matched');
      }, { once: true });
    }
  });

  setTimeout(() => {
    applyGravity();
    refillBoard();

    setTimeout(() => {
      const newMatches = findMatches();
      if (newMatches.length > 0) {
        processMatches(newMatches);
      } else {
        isAnimating = false;
        checkGameEnd();
        scheduleHint();
      }
    }, 400);
  }, 380);
}

// ---- GRAVITY ----
function applyGravity() {
  for (let c = 0; c < GRID; c++) {
    let empty = [];
    for (let r = GRID - 1; r >= 0; r--) {
      if (board[r][c] === null) {
        empty.push(r);
      } else if (empty.length > 0) {
        const target = empty.shift();
        board[target][c] = board[r][c];
        board[r][c] = null;
        empty.push(r);
        updateCellDisplay(target, c);
        updateCellDisplay(r, c);
        const el = getCellEl(target, c);
        if (el) {
          el.classList.add('falling');
          el.addEventListener('animationend', () => el.classList.remove('falling'), { once: true });
        }
      }
    }
  }
}

// ---- REFILL ----
function refillBoard() {
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (board[r][c] === null) {
        board[r][c] = Math.floor(Math.random() * CANDIES.length);
        updateCellDisplay(r, c);
        const el = getCellEl(r, c);
        if (el) {
          el.classList.add('falling');
          el.addEventListener('animationend', () => el.classList.remove('falling'), { once: true });
        }
      }
    }
  }
}

// ---- SCORE POPUP ----
function showScorePopup(r, c, text) {
  const el = getCellEl(r, c);
  if (!el) return;
  const popup = document.createElement('div');
  popup.className = 'score-popup';
  popup.textContent = text;
  el.style.position = 'relative';
  el.appendChild(popup);
  popup.addEventListener('animationend', () => popup.remove());
}

// ---- HINT ----
function scheduleHint() {
  clearHint();
  hintTimeout = setTimeout(showHint, 4000);
}

function clearHint() {
  if (hintTimeout) clearTimeout(hintTimeout);
  document.querySelectorAll('.cell.hint').forEach(el => el.classList.remove('hint'));
}

function showHint() {
  // Find a valid swap
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const neighbors = [[r-1,c],[r+1,c],[r,c-1],[r,c+1]];
      for (const [nr, nc] of neighbors) {
        if (nr < 0 || nr >= GRID || nc < 0 || nc >= GRID) continue;
        swap(r, c, nr, nc);
        const matches = findMatches();
        swap(r, c, nr, nc);
        if (matches.length > 0) {
          getCellEl(r, c)?.classList.add('hint');
          getCellEl(nr, nc)?.classList.add('hint');
          return;
        }
      }
    }
  }
  // No moves — shuffle
  shuffleBoard();
}

function shuffleBoard() {
  for (let r = 0; r < GRID; r++)
    for (let c = 0; c < GRID; c++)
      board[r][c] = Math.floor(Math.random() * CANDIES.length);
  while (findMatches().length > 0) {
    for (let r = 0; r < GRID; r++)
      for (let c = 0; c < GRID; c++)
        board[r][c] = Math.floor(Math.random() * CANDIES.length);
  }
  renderBoard();
}

// ---- GAME END ----
function checkGameEnd() {
  if (score >= targetScore) {
    level++;
    targetScore = Math.floor(targetScore * 1.8);
    moves += 15;
    updateStats();
    showOverlay('🎉', 'Level Complete!', `You scored ${score}! Moving to level ${level}.`);
    return;
  }
  if (moves <= 0) {
    showOverlay('😢', 'Game Over', `You needed ${targetScore} but scored ${score}. Try again!`);
  }
}

function showOverlay(icon, title, msg) {
  document.getElementById('overlay-icon').textContent = icon;
  document.getElementById('overlay-title').textContent = title;
  document.getElementById('overlay-msg').textContent = msg;
  document.getElementById('overlay').classList.remove('hidden');
}

// ---- RESTART ----
function restartGame() {
  score = 0;
  moves = 30;
  level = 1;
  targetScore = 1000;
  selectedCell = null;
  isAnimating = false;
  document.getElementById('overlay').classList.add('hidden');
  initBoard();
}

// ---- START ----
initBoard();
