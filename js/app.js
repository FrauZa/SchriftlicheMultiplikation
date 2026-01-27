/**
 * Main Application Script - Updated (Removed Carry Logic)
 */

const state = {
    screen: 'start', // 'start', 'game', 'result'
    mode: '3x2',
    score: 0,
    startTime: null,
    timerInterval: null,
    timeLeft: 600, // 10 minutes in seconds
    currentTask: null,
    tasksSolved: 0,
    history: [],
    selectedKey: null, // For click-based input
    colorSupport: false,
};

// UI Elements
const els = {
    screens: {
        start: document.getElementById('start-screen'),
        game: document.getElementById('game-screen'),
        result: document.getElementById('result-screen')
    },
    diffBtns: document.querySelectorAll('.diff-btn'),
    startBtn: document.getElementById('start-game-btn'),
    backBtn: document.getElementById('back-btn'),
    timerDisplay: document.getElementById('timer-display'),
    scoreDisplay: document.getElementById('score-display'),
    gridContainer: document.getElementById('math-grid-container'),
    keyboard: document.getElementById('digital-keyboard'),
    toast: document.getElementById('feedback-toast'),
    activeCarry: document.getElementById('active-carry'),
    colorSupportToggle: document.getElementById('color-support-toggle'),
    app: document.getElementById('app'),
    // Result elements


    finalScore: document.getElementById('final-score'),
    finalTasks: document.getElementById('final-tasks'),
    starsDisplay: document.getElementById('stars-display'),
    motivationMsg: document.getElementById('motivation-msg'),
    retryBtn: document.getElementById('retry-btn'),
    backToMenuBtn: document.getElementById('back-to-menu-btn'),
    historyLog: document.getElementById('session-history')
};

// Initialization
function init() {
    setupEventListeners();
    renderKeyboard();
    showScreen('start');
}

function setupEventListeners() {
    // Difficulty selection
    els.diffBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            els.diffBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            state.mode = btn.dataset.mode;
        });
    });

    // Start Game
    els.startBtn.addEventListener('click', startGame);

    // Back button
    els.backBtn.addEventListener('click', () => {
        if (state.timerInterval) clearInterval(state.timerInterval);
        showScreen('start');
    });

    // Result buttons
    els.retryBtn.addEventListener('click', startGame);
    els.backToMenuBtn.addEventListener('click', () => showScreen('start'));

    // Carry Box interaction
    els.activeCarry.addEventListener('click', () => {
        if (state.selectedKey !== null) {
            els.activeCarry.textContent = state.selectedKey;
        }
    });
    els.activeCarry.addEventListener('dragover', (e) => e.preventDefault());
    els.activeCarry.addEventListener('drop', (e) => {
        e.preventDefault();
        const val = e.dataTransfer.getData('text/plain');
        if (val !== '') els.activeCarry.textContent = val;
    });

    // Color Support Toggle
    els.colorSupportToggle.addEventListener('click', () => {
        state.colorSupport = !state.colorSupport;
        els.colorSupportToggle.dataset.enabled = state.colorSupport;
        els.app.classList.toggle('color-support', state.colorSupport);
    });
}

function showScreen(screenName) {
    state.screen = screenName;
    Object.keys(els.screens).forEach(key => {
        els.screens[key].classList.toggle('active', key === screenName);
    });
}

function startGame() {
    state.score = 0;
    state.tasksSolved = 0;
    state.timeLeft = 600;
    state.history = [];
    state.startTime = Date.now();

    updateScoreUI();
    showScreen('game');
    nextTask();

    // Reset carry box
    els.activeCarry.textContent = '';

    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(updateTimer, 1000);
}

function updateTimer() {
    state.timeLeft--;
    if (state.timeLeft <= 0) {
        endGame();
        return;
    }

    const mins = Math.floor(state.timeLeft / 60);
    const secs = state.timeLeft % 60;
    els.timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function nextTask() {
    const raw = GameLogic.generateTask(state.mode);
    state.currentTask = GameLogic.calculateSolution(raw.num1, raw.num2);
    renderGrid();
}

/**
 * Renders the Multiplication Grid
 */
function renderGrid() {
    const task = state.currentTask;
    const num1Str = String(task.num1);
    const num2Str = String(task.num2);
    const taskRowContentString = `${num1Str}×${num2Str}`;
    const totalWidth = Math.max(task.totalLength, taskRowContentString.length) + 1;


    els.gridContainer.innerHTML = '';
    const gridEl = document.createElement('div');
    gridEl.className = 'multiplication-grid';
    gridEl.style.gridTemplateColumns = `repeat(${totalWidth}, var(--grid-cell-size))`;

    // 1. Task Row
    const taskPadding = totalWidth - taskRowContentString.length;


    for (let i = 0; i < taskPadding; i++) {
        gridEl.appendChild(createCell('', 'borderless'));
    }

    // num1×num2
    const num1Chars = num1Str.split('');
    num1Chars.forEach(char => gridEl.appendChild(createCell(char, 'constant')));
    gridEl.appendChild(createCell('×', 'constant'));

    const num2Chars = num2Str.split('');
    num2Chars.forEach((char, idx) => {
        const powerIdx = num2Chars.length - 1 - idx;
        let posClass = '';
        if (powerIdx === 0) posClass = 'digit-ones';
        else if (powerIdx === 1) posClass = 'digit-tens';
        else if (powerIdx === 2) posClass = 'digit-hundreds';

        gridEl.appendChild(createCell(char, `constant ${posClass}`));
    });


    // Line 1
    const line1 = document.createElement('div');
    line1.className = 'math-line';
    gridEl.appendChild(line1);

    // 2. Intermediate Step Rows
    task.steps.forEach((step, stepIndex) => {
        const valStr = String(step.value);
        let rowClass = '';
        if (step.powerOfTen === 0) rowClass = 'ones-highlight';
        else if (step.powerOfTen === 1) rowClass = 'tens-highlight';
        else if (step.powerOfTen === 2) rowClass = 'hundreds-highlight';

        // Product row
        const productPadding = totalWidth - valStr.length;
        for (let i = 0; i < totalWidth; i++) {
            if (i < productPadding) {
                gridEl.appendChild(createCell('', 'borderless'));
            } else {
                const digitIdx = i - productPadding;
                const digit = valStr[digitIdx];

                // Check if this is a trailing zero that should be a "gap" (Lücke)
                const isTrailingZero = (digitIdx >= valStr.length - step.powerOfTen);

                if (isTrailingZero) {
                    gridEl.appendChild(createCell('', 'borderless'));
                } else {
                    gridEl.appendChild(createCell('', `empty ${rowClass}`, {
                        type: 'step',
                        expected: digit
                    }));
                }
            }
        }
    });



    // Line 2 (Sum line)
    const line2 = document.createElement('div');
    line2.className = 'math-line';
    gridEl.appendChild(line2);

    // 3. Final Sum Row
    const sumStr = String(task.finalResult);
    const sumPadding = totalWidth - sumStr.length;
    for (let i = 0; i < totalWidth; i++) {
        if (i < sumPadding) {
            gridEl.appendChild(createCell('', 'borderless'));
        } else {
            gridEl.appendChild(createCell('', 'empty', {
                type: 'final',
                expected: sumStr[i - sumPadding]
            }));
        }
    }

    els.gridContainer.appendChild(gridEl);
}

function createCell(content, className, data = null) {
    const div = document.createElement('div');
    div.className = `grid-cell ${className}`;
    div.textContent = content;

    if (data) {
        div.dataset.expected = data.expected;
        div.addEventListener('click', () => handleCellClick(div));
        div.addEventListener('dragover', (e) => e.preventDefault());
        div.addEventListener('drop', (e) => handleDrop(div, e));
    }

    return div;
}

function renderKeyboard() {
    els.keyboard.innerHTML = '';
    for (let i = 0; i <= 9; i++) {
        const btn = document.createElement('div');
        btn.className = 'key-btn';
        btn.textContent = i;
        btn.draggable = true;

        btn.addEventListener('click', () => {
            document.querySelectorAll('.key-btn').forEach(k => k.classList.remove('selected'));
            btn.classList.add('selected');
            state.selectedKey = i;
        });

        btn.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', i);
            btn.classList.add('dragging');
        });

        btn.addEventListener('dragend', () => {
            btn.classList.remove('dragging');
        });

        els.keyboard.appendChild(btn);
    }
}

function handleCellClick(cell) {
    if (state.selectedKey !== null) {
        validateInput(cell, state.selectedKey);
    }
}

function handleDrop(cell, e) {
    e.preventDefault();
    const val = e.dataTransfer.getData('text/plain');
    if (val !== '') {
        validateInput(cell, parseInt(val));
    }
}

function validateInput(cell, value) {
    if (cell.classList.contains('correct')) return;

    const expected = cell.dataset.expected;
    const isFirstAttempt = !cell.classList.contains('wrong');

    if (value == expected) {
        cell.textContent = value;
        cell.classList.remove('wrong');
        cell.classList.add('correct');

        // Auto-clear carry box on correct digit
        els.activeCarry.textContent = '';

        let points = isFirstAttempt ? 1 : 0;
        state.score += points;
        updateScoreUI();

        checkTaskCompletion();
    } else {
        cell.classList.add('wrong');
        cell.textContent = value;
    }
}

function checkTaskCompletion() {
    const allEmptyCells = els.gridContainer.querySelectorAll('.empty');
    if (allEmptyCells.length > 0 && Array.from(allEmptyCells).every(c => c.classList.contains('correct'))) {
        // Task completed!
        state.score += 10;
        state.tasksSolved++;
        updateScoreUI();

        // Celebration!
        showToast('Super gemacht! +10 Punkte');
        try {
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#4a90e2', '#67c23a', '#f1c40f', '#e74c3c']
            });
        } catch (e) {
            console.log('Confetti failed', e);
        }

        state.history.push(`${state.currentTask.num1} × ${state.currentTask.num2} = ${state.currentTask.finalResult}`);

        // Wait bit longer for the celebration before next task
        setTimeout(nextTask, 2000);
    }
}

function updateScoreUI() {
    els.scoreDisplay.textContent = state.score;
}

function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('visible');
    // Ensure "Super gemacht!" is central and big
    if (msg.includes('Super')) {
        els.toast.style.fontSize = '2rem';
        els.toast.style.padding = '1.5rem 3rem';
    } else {
        els.toast.style.fontSize = '';
        els.toast.style.padding = '';
    }
    setTimeout(() => els.toast.classList.remove('visible'), 2500);
}


function endGame() {
    if (state.timerInterval) clearInterval(state.timerInterval);

    els.finalScore.textContent = state.score;
    els.finalTasks.textContent = state.tasksSolved;

    let stars = 1;
    if (state.score >= 100) stars = 3;
    else if (state.score >= 50) stars = 2;

    els.starsDisplay.innerHTML = '';
    for (let i = 1; i <= 3; i++) {
        const star = document.createElement('span');
        star.className = `star ${i <= stars ? 'active' : ''}`;
        star.textContent = '★';
        els.starsDisplay.appendChild(star);
    }

    let msg = "Guter Start – übe noch ein bisschen, dann wirst du sicherer!";
    if (stars === 2) msg = "Super, du bist schon richtig sicher im schriftlichen Multiplizieren!";
    if (stars === 3) msg = "Wow, du bist ein echtes Multiplikations-Ass!";
    els.motivationMsg.textContent = msg;

    els.historyLog.innerHTML = state.history.map(h => `<li>${h}</li>`).join('');
    showScreen('result');
}

init();
