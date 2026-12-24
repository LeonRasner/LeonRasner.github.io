// Older pages still use these fragments until their navigation moves into HTML.
async function loadComponent(target) {
    const name = target.dataset.component;
    const response = await fetch(`/components/${name}.html`);
    if (!response.ok) throw new Error(`Could not load ${name} (HTTP ${response.status})`);
    target.innerHTML = await response.text();

    if (name === 'header') {
        const path = location.pathname.replace(/index\.html$/, '');
        for (const link of target.querySelectorAll('nav a')) {
            if (link.pathname === path) link.setAttribute('aria-current', 'page');
            else if (link.pathname === '/projects/' && path.startsWith('/projects/')) {
                link.setAttribute('aria-current', 'location');
            }
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    for (const target of document.querySelectorAll('[data-component]')) {
        loadComponent(target).catch(console.error);
    }
});
