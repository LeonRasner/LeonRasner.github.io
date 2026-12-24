// Home's pointer trail is purely decorative. CSS handles the lag between circles.
const trail = document.querySelector('.trail');
const motion = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');

function moveTrail(event) {
    trail.style.setProperty('--x', event.clientX + 'px');
    trail.style.setProperty('--y', event.clientY + 'px');
}

function updateTrail() {
    if (motion.matches) {
        document.addEventListener('pointermove', moveTrail);
    } else {
        document.removeEventListener('pointermove', moveTrail);
    }
}

if (trail) {
    for (let i = 0; i < 5; i++) {
        const circle = document.createElement('span');
        circle.style.transitionDuration = i * 0.15 + 's';
        trail.append(circle);
    }
    motion.addEventListener('change', updateTrail);
    updateTrail();
}
