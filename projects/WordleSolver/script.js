const rows = [...document.querySelectorAll('#inputContainer .row')];
const keyboard = document.getElementById('keyboardContainer');
const autofill = document.getElementById('autofillSwitch');
const ranked = document.getElementById('tryhardSwitch');
const another = document.getElementById('btnAnother');
const hint = document.getElementById('hint');
const output = document.getElementById('output');
const blurb = document.getElementById('recBlurb');
const colors = ['clickableResultNo', 'clickableResultAlmost', 'clickableResultYes'];
const descriptions = ['absent', 'wrong position', 'correct'];

let candidates = words;
let rowIndex = 0;
let column = 0;
let phase = 'typing';
let clues = [];
let suggestion;

function activeCells() {
    return [...rows[rowIndex].querySelectorAll('.cell')];
}

function suggest(skipCurrent = false) {
    if (ranked.checked) {
        const next = skipCurrent ? candidates.indexOf(suggestion) + 1 : 0;
        suggestion = candidates[next % candidates.length];
    } else {
        const choices = skipCurrent ? candidates.filter(word => word !== suggestion) : candidates;
        suggestion = choices[Math.floor(Math.random() * choices.length)];
    }
    output.textContent = suggestion;
    const percent = Math.round(100000 / candidates.length) / 1000;
    blurb.textContent = ranked.checked && rowIndex === 0
        ? "I'm sure you should try" : "I'm " + percent + "% sure you should try";
    if (autofill.checked) fillSuggestion();
}

function fillSuggestion() {
    activeCells().forEach((cell, i) => { cell.textContent = suggestion[i].toUpperCase(); });
    column = 4;
}

function renderRow() {
    const cells = activeCells();
    const typing = phase === 'typing';
    const ready = typing ? cells.every(cell => cell.textContent) : !clues.includes(-1);
    const enter = rows[rowIndex].querySelector('.btnRow');
    enter.disabled = !ready;
    enter.className = 'btnRow';
    if (typing && ready) enter.classList.add('btnClickable');
    if (!typing) enter.classList.add(ready ? 'btnClickableNext' : 'btnWait');

    cells.forEach((cell, i) => {
        const color = clues[i];
        cell.disabled = false;
        cell.className = 'cell clickable';
        cell.classList.toggle('selected', typing && i === column);
        if (!typing && color >= 0) cell.classList.add(colors[color]);
        const label = cell.textContent || 'empty';
        cell.setAttribute('aria-label', 'Row ' + (rowIndex + 1) + ', letter ' + (i + 1) + ', ' + label +
            (typing ? '' : ', ' + (descriptions[color] || 'choose color')));
    });
    another.disabled = !typing || candidates.length < 2;
    if (typing) {
        hint.textContent = ready ? 'Press Enter to mark the colors.' : 'Enter your guess or use the suggestion below.';
    } else {
        hint.textContent = ready ? 'Press Enter to confirm. Backspace edits the word.'
            : 'Tap each letter to cycle through gray, yellow and green.';
    }
}

function confirmRow() {
    const cells = activeCells();
    if (phase === 'typing') {
        if (cells.some(cell => !cell.textContent)) return;
        phase = 'marking';
        clues = Array(5).fill(-1);
        renderRow();
        return;
    }
    if (clues.includes(-1)) return;

    const guess = cells.map(cell => cell.textContent).join('').toLowerCase();
    const solved = clues.every(color => color === 2);
    const matches = candidates.filter(word => matchesClues(word, guess, clues));
    if (!solved && !matches.length) {
        hint.textContent = 'No match. Adjust the colors or use Backspace to edit the word.';
        return;
    }

    for (const cell of cells) {
        cell.disabled = true;
        cell.classList.remove('clickable');
    }
    rows[rowIndex].querySelector('.btnRow').className = 'btnRow';
    if (solved || rowIndex === rows.length - 1) {
        phase = 'finished';
        hint.textContent = solved ? 'Solved!' : 'All six guesses used.';
        blurb.textContent = solved ? 'You found the word' : 'One possible answer';
        output.textContent = solved ? guess : matches[0];
        another.disabled = false;
        another.textContent = 'Start over';
        keyboard.querySelectorAll('button').forEach(button => { button.disabled = true; });
        autofill.disabled = ranked.disabled = true;
        return;
    }

    candidates = matches;
    rowIndex++;
    column = 0;
    phase = 'typing';
    suggest();
    renderRow();
}

function handleKey(key) {
    if (phase === 'finished') return;
    if (key === 'Enter') return confirmRow();
    const cells = activeCells();
    if (key === 'Backspace') {
        if (phase === 'marking') {
            phase = 'typing';
            column = 4;
        } else {
            if (!cells[column].textContent) column = Math.max(0, column - 1);
            cells[column].textContent = '';
        }
    } else if (phase === 'typing' && /^[a-z]$/i.test(key)) {
        cells[column].textContent = key.toUpperCase();
        column = Math.min(4, column + 1);
    } else return;
    renderRow();
}

rows.forEach((row, i) => {
    row.querySelector('.btnRow').addEventListener('click', confirmRow);
    row.querySelectorAll('.cell').forEach((cell, index) => {
        cell.setAttribute('aria-label', 'Row ' + (i + 1) + ', letter ' + (index + 1) + ', empty');
        cell.addEventListener('click', () => {
            if (phase === 'typing') column = index;
            else clues[index] = (clues[index] + 1) % 3;
            renderRow();
        });
    });
});

// A pointer click must not redirect the next physical Enter to that same
// key or tile. Keep normal activation for buttons reached with Tab.
document.querySelector('.content').addEventListener('click', event => {
    if (event.detail > 0) event.target.closest('button')?.blur();
});

document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing || phase === 'finished') return;
    if (event.key === 'Enter' && event.target.matches('a, button')) return;
    if (!/^[a-z]$/i.test(event.key) && !['Enter', 'Backspace'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat || event.key === 'Backspace') handleKey(event.key);
});
keyboard.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => handleKey(button.dataset.key));
});
autofill.addEventListener('change', () => {
    if (phase === 'typing' && autofill.checked) {
        fillSuggestion();
        renderRow();
    }
});
ranked.addEventListener('change', () => {
    if (phase === 'typing') {
        suggest();
        renderRow();
    }
});
another.addEventListener('click', () => {
    if (phase === 'finished') return location.reload();
    suggest(true);
    renderRow();
});

suggest();
renderRow();
