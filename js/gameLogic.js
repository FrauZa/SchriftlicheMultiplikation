/**
 * Game Logic for Written Multiplication
 */

const GameLogic = {
    /**
     * Generates a random task based on the mode
     * @param {string} mode - '3x1', '3x10', '3x2' or '4x3'
     * @returns {object} - { num1, num2 }
     */
    generateTask(mode) {
        let num1, num2;
        if (mode === '3x1') {
            num1 = Math.floor(Math.random() * 900) + 100; // 100-999
            num2 = Math.floor(Math.random() * 9) + 1;     // 1-9
        } else if (mode === '3x10') {
            num1 = Math.floor(Math.random() * 900) + 100; // 100-999
            num2 = (Math.floor(Math.random() * 9) + 1) * 10; // 10, 20, ..., 90
        } else if (mode === '3x2') {
            num1 = Math.floor(Math.random() * 900) + 100; // 100-999
            num2 = Math.floor(Math.random() * 90) + 10;   // 10-99
        } else {
            num1 = Math.floor(Math.random() * 9000) + 1000; // 1000-9999
            num2 = Math.floor(Math.random() * 900) + 100;   // 100-999
        }
        return { num1, num2 };
    },

    /**
     * Calculates the full breakdown of a written multiplication
     * @param {number} num1 - Multiplicand
     * @param {number} num2 - Multiplier
     * @returns {object} - Full task data including steps
     */
    calculateSolution(num1, num2) {
        const digits2 = String(num2).split('').map(Number);
        const steps = []; // Rows of intermediate products

        // In written multiplication (German style usually), we multiply by digits from left to right
        // e.g. 123 * 45 -> first 123 * 4(0), then 123 * 5
        // But the layout often depends on convention. 
        // The prompt says: "je eine Zeile pro Stelle des Multiplikators".

        for (let i = 0; i < digits2.length; i++) {
            const digit = digits2[i];
            const powerOfTen = digits2.length - 1 - i;
            const product = num1 * digit * Math.pow(10, powerOfTen);

            // Calculate carries for num1 * digit
            const digitCarries = this.calculateSingleDigitMultiplicationCarries(num1, digit);

            steps.push({
                digit,
                powerOfTen,
                value: product,
                carries: digitCarries,
                // The digits as they appear in the row (including trailing zeros)
                rowDigits: String(product).padStart(String(num1 * num2).length, ' ').split('')
            });
        }

        const finalResult = num1 * num2;
        const sumCarries = this.calculateAdditionCarries(steps.map(s => s.value));

        return {
            num1,
            num2,
            steps,
            finalResult,
            sumCarries,
            totalLength: String(finalResult).length
        };
    },

    /**
     * Calculates carries for num1 * single digit
     */
    calculateSingleDigitMultiplicationCarries(num1, digit) {
        const d1 = String(num1).split('').reverse().map(Number);
        const carries = [];
        let currentCarry = 0;

        for (let i = 0; i < d1.length; i++) {
            const prod = d1[i] * digit + currentCarry;
            currentCarry = Math.floor(prod / 10);
            carries.push(currentCarry);
        }
        // carries[0] is after multiplying first digit, etc.
        return carries.reverse(); // Match order of num1 digits
    },

    /**
     * Calculates carries for the final addition step
     */
    calculateAdditionCarries(numbers) {
        // Find max length
        const maxLen = Math.max(...numbers.map(n => String(n).length));
        const carries = [];
        let currentCarry = 0;

        for (let i = 0; i < maxLen; i++) {
            let sum = currentCarry;
            for (const n of numbers) {
                const digit = Math.floor(n / Math.pow(10, i)) % 10;
                sum += digit;
            }
            currentCarry = Math.floor(sum / 10);
            carries.push(currentCarry);
        }
        return carries.reverse();
    }
};

// Export if in environment that supports it, or just keep global
window.GameLogic = GameLogic;
