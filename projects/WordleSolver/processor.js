// Reproduce the clues a candidate would give. Exact matches consume copies
// before misplaced matches, so a grey duplicate does not exclude the letter.
function matchesClues(candidate, guess, clues) {
    const unused = candidate.split('');
    for (let i = 0; i < guess.length; i++) {
        const exact = candidate[i] === guess[i];
        if (exact !== (clues[i] === 2)) return false;
        if (exact) unused[i] = null;
    }
    for (let i = 0; i < guess.length; i++) {
        if (clues[i] === 2) continue;
        const index = unused.indexOf(guess[i]);
        if ((index >= 0) !== (clues[i] === 1)) return false;
        if (index >= 0) unused[index] = null;
    }
    return true;
}
