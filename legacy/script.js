class ProblemGenerator {
    constructor() {
        this.level = 1;
        this.consecutiveCorrect = 0;
        this.consecutiveWrong = 0;
    }

    nextProblem() {
        let minMultiplicand, maxMultiplicand;
        switch (this.level) {
            case 1: minMultiplicand = 10; maxMultiplicand = 99; break;
            case 2: minMultiplicand = 100; maxMultiplicand = 999; break;
            case 3: minMultiplicand = 1000; maxMultiplicand = 9999; break;
            case 4: minMultiplicand = 10000; maxMultiplicand = 99999; break;
            case 5: minMultiplicand = 100000; maxMultiplicand = 999999; break;
            default: minMultiplicand = 100000; maxMultiplicand = 999999;
        }
        const multiplicand = Math.floor(Math.random() * (maxMultiplicand - minMultiplicand + 1)) + minMultiplicand;
        const multiplier = Math.floor(Math.random() * 8) + 2;
        return { multiplicand, multiplier };
    }

    recordResult(isCorrect) {
        if (isCorrect) {
            this.consecutiveCorrect++;
            this.consecutiveWrong = 0;
            if (this.consecutiveCorrect >= 3 && this.level < 5) {
                this.level++;
                this.consecutiveCorrect = 0;
            }
        } else {
            this.consecutiveWrong++;
            this.consecutiveCorrect = 0;
            if (this.consecutiveWrong >= 2 && this.level > 1) {
                this.level--;
                this.consecutiveWrong = 0;
            }
        }
    }
}

class SolutionGenerator {
    static getSteps(multiplicand, multiplier) {
        const strMultiplicand = multiplicand.toString();
        const steps = [];
        let carry = 0;
        for (let i = strMultiplicand.length - 1; i >= 0; i--) {
            const digit = parseInt(strMultiplicand[i]);
            const product = digit * multiplier + carry;
            const newDigit = product % 10;
            const newCarry = Math.floor(product / 10);
            let stepText = `${digit} · ${multiplier} = ${digit * multiplier}`;
            if (carry > 0) stepText += ` (plus ${carry} Übertrag) = ${product}`;
            stepText += `, schreibe ${newDigit}`;
            if (newCarry > 0) stepText += `, merke ${newCarry}`;
            else stepText += `.`;
            steps.push(stepText);
            carry = newCarry;
        }
        if (carry > 0) steps.push(`Der Restübertrag ist ${carry}, schreibe ${carry}.`);
        return steps;
    }
}

class AudioHelper {
    constructor() {
        this.ctx = null;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playSuccess() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1000, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.5);
    }

    playFailure() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, this.ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
    }
}

class MathTrainer {
    constructor() {
        this.generator = new ProblemGenerator();
        this.audio = new AudioHelper();
        this.currentProblem = null;
        this.state = 'WAITING';
        this.score = 0;

        // UI References
        this.gridContainer = document.getElementById('calc-grid');
        this.paletteContainer = document.getElementById('draggables-palette');
        this.submitBtn = document.getElementById('submit-btn');
        this.clearBtn = document.getElementById('clear-btn');
        this.chatArea = document.getElementById('chat-area');
        this.scoreDisplay = document.getElementById('score-value');
        this.levelDisplay = document.getElementById('level-value');

        // Bindings
        this.submitBtn.addEventListener('click', () => this.handleSubmit());
        this.clearBtn.addEventListener('click', () => this.clearSlots());
        this.initPalette();

        this.newProblem();
    }

    initPalette() {
        this.paletteContainer.innerHTML = '';
        for (let i = 0; i <= 9; i++) {
            const el = document.createElement('div');
            el.className = 'draggable-number';
            el.draggable = true;
            el.textContent = i;

            el.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', i);
                e.dataTransfer.effectAllowed = 'copy';
            });

            this.paletteContainer.appendChild(el);
        }
    }

    newProblem() {
        this.currentProblem = this.generator.nextProblem();
        this.state = 'WAITING';
        this.renderGrid(this.currentProblem.multiplicand, this.currentProblem.multiplier);

        const problemText = `Rechne schriftlich: ${this.currentProblem.multiplicand} · ${this.currentProblem.multiplier} = ?`;
        this.addMessage(problemText, 'trainer');
    }

    renderGrid(multiplicand, multiplier) {
        this.gridContainer.innerHTML = '';
        const strMultiplicand = multiplicand.toString();
        const resultLen = (multiplicand * multiplier).toString().length;
        const width = Math.max(strMultiplicand.length + 2, resultLen);

        this.gridContainer.style.gridTemplateColumns = `repeat(${width}, 1fr)`;

        // Row 1
        let startCol = width - strMultiplicand.length - 2;
        for (let i = 0; i < startCol; i++) this.addCell('&nbsp;');
        for (let char of strMultiplicand) this.addCell(char);
        this.addCell('·');
        this.addCell(multiplier);

        // Row 2
        const line = document.createElement('div');
        line.className = 'grid-line';
        this.gridContainer.appendChild(line);

        // Row 3
        for (let i = 0; i < width; i++) this.addResultSlot(i);
    }

    addCell(content) {
        const div = document.createElement('div');
        div.className = 'grid-cell';
        div.innerHTML = content;
        this.gridContainer.appendChild(div);
    }

    addResultSlot(index) {
        const slot = document.createElement('div');
        slot.className = 'result-slot';
        slot.dataset.index = index;

        slot.addEventListener('dragover', (e) => {
            e.preventDefault();
            slot.classList.add('drag-over');
        });
        slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
        slot.addEventListener('drop', (e) => {
            e.preventDefault();
            slot.classList.remove('drag-over');
            const data = e.dataTransfer.getData('text/plain');
            slot.textContent = data;
            slot.classList.add('filled');
        });
        slot.addEventListener('click', () => {
            slot.textContent = '';
            slot.classList.remove('filled');
        });

        this.gridContainer.appendChild(slot);
    }

    clearSlots() {
        document.querySelectorAll('.result-slot').forEach(s => {
            s.textContent = '';
            s.classList.remove('filled');
        });
    }

    handleSubmit() {
        const slots = document.querySelectorAll('.result-slot');
        let resultStr = '';
        slots.forEach(s => {
            if (s.textContent !== '') resultStr += s.textContent;
        });

        if (resultStr === '') return;

        const userResult = parseInt(resultStr);
        const correctResult = this.currentProblem.multiplicand * this.currentProblem.multiplier;

        this.addMessage(resultStr, 'user');

        if (userResult === correctResult) {
            this.handleSuccess();
        } else {
            this.handleFailure(userResult, correctResult);
        }
    }

    handleSuccess() {
        this.score++;
        this.generator.recordResult(true);
        this.scoreDisplay.textContent = this.score;
        this.levelDisplay.textContent = this.generator.level;
        this.audio.playSuccess();
        this.addMessage("Super, das ist richtig!", 'trainer');

        this.askNextProblem();
    }

    handleFailure(userResult, correctResult) {
        if (this.state === 'WAITING') {
            this.state = 'RETRY';
            this.audio.playFailure();
            this.addMessage("Das ist leider nicht ganz richtig. Überprüfe deine Rechnung.", 'trainer');
        } else {
            this.generator.recordResult(false);
            this.levelDisplay.textContent = this.generator.level;
            this.audio.playFailure();
            this.addMessage(`Das Endergebnis ist leider noch falsch. Richtig wäre ${correctResult}.`, 'trainer');

            this.addMessage("Hier ist der Rechenweg:", 'trainer');
            const steps = SolutionGenerator.getSteps(this.currentProblem.multiplicand, this.currentProblem.multiplier);
            steps.forEach(step => this.addMessage(step, 'trainer solution-step'));

            this.askNextProblem();
        }
    }

    askNextProblem() {
        this.submitBtn.disabled = true;
        this.clearBtn.disabled = true;

        const btn = document.createElement('button');
        btn.textContent = "Nächste Aufgabe";
        btn.className = "primary-btn";
        btn.style.marginTop = "10px";
        btn.style.alignSelf = "flex-start";

        const container = document.createElement('div');
        container.className = "message trainer-message";
        container.style.background = "transparent";
        container.style.border = "none";
        container.style.padding = "0";
        container.appendChild(btn);

        btn.addEventListener('click', () => {
            btn.parentElement.remove();
            this.submitBtn.disabled = false;
            this.clearBtn.disabled = false;
            this.newProblem();
        });

        this.chatArea.appendChild(container);
        this.chatArea.scrollTop = this.chatArea.scrollHeight;
    }

    addMessage(text, typeClass) {
        const div = document.createElement('div');
        div.className = `message ${typeClass.includes('trainer') ? 'trainer-message' : 'user-message'} ${typeClass}`;
        div.innerText = text;
        this.chatArea.appendChild(div);
        this.chatArea.scrollTop = this.chatArea.scrollHeight;
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new MathTrainer();
});
