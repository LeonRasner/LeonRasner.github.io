// The static scene is complete on its own. Only expose controls when usable.
for (const button of document.querySelectorAll('.scene .play')) {
    const scene = button.closest('.scene');
    button.addEventListener('click', () => {
        scene.classList.toggle('alternate');
        const label = button.textContent;
        button.textContent = button.dataset.next;
        button.dataset.next = label;
    });
    button.hidden = false;
}
