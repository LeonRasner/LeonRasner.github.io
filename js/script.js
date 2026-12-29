// A short chain of circles. At rest the smaller ones fit inside the first.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const dots = Array.from(document.querySelectorAll('.trail span'), element => ({ element }));
let x, y, frame, lastTime;

function draw(time) {
    // Smooth by elapsed time so the trail feels the same on fast displays.
    const blend = 1 - Math.exp(-Math.max(1, time - lastTime) / 46);
    lastTime = time;
    let moving = false;
    let targetX = x;
    let targetY = y;

    for (const dot of dots) {
        const dx = targetX - dot.x;
        const dy = targetY - dot.y;
        if (Math.hypot(dx, dy) > 0.5) {
            dot.x += dx * blend;
            dot.y += dy * blend;
            moving = true;
        } else {
            dot.x = targetX;
            dot.y = targetY;
        }
        dot.element.style.transform = 'translate(' + dot.x + 'px, ' + dot.y + 'px)';
        targetX = dot.x;
        targetY = dot.y;
    }
    frame = moving ? requestAnimationFrame(draw) : null;
}

function follow(event) {
    if (motion.matches || !event.isPrimary) return;
    if (event.type === 'pointermove' && event.pointerType === 'touch') return;
    if (event.type === 'pointermove' && event.clientX === x && event.clientY === y) return;

    x = event.clientX;
    y = event.clientY;
    if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(draw);
    }
    if (event.type === 'pointerdown') {
        dots[0].element.animate([
            { outline: '3px solid #3aad46', outlineOffset: '0' },
            { outline: '1px solid transparent', outlineOffset: '20px' }
        ], 430);
    }
}

function resetTrail() {
    cancelAnimationFrame(frame);
    frame = null;
    x = y = 0;
    for (const dot of dots) {
        dot.element.style.removeProperty('transform');
        const rect = dot.element.getBoundingClientRect();
        dot.x = rect.left + rect.width / 2;
        dot.y = rect.top + rect.height / 2;
    }
}

resetTrail();
window.addEventListener('resize', resetTrail);
motion.addEventListener('change', resetTrail);
document.addEventListener('pointermove', follow);
document.addEventListener('pointerdown', follow);
