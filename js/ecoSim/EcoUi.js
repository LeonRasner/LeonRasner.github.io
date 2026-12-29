//Initialize UI
const gameSpeedSlider = document.getElementById('gameSpeed');
const pauseButton = document.getElementById('pauseButton');
const resetButton = document.getElementById('resetButton');
const speciesButton = document.getElementById('speciesButton');
const speciesContainer = document.getElementById('speciesContainer');
const openSpeciesButton = document.getElementById('openSpeciesButton');
const spawnNumberInput = document.getElementById('spawnNumberInput');
const validationMessageCreateSpecies = document.getElementById('validationMessageCreateSpecies');
const validationMessageSpeciesSpawn = document.getElementById('validationMessageSpeciesSpawn');

//Listen for UI
//Speed
gameSpeedSlider.addEventListener('input', (e) => {
  gameSpeed = parseFloat(e.target.value);
});
//Pause
pauseButton.addEventListener('click', () => {
  pauseUnpause();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') cancelPlacement();
  if (event.code === 'Space' && event.target === document.body) {
    event.preventDefault();
    if (!event.repeat) pauseUnpause();
  }
});
//Reset
resetButton.addEventListener('click', () => {
  restartGame();
});
//Create Species
openSpeciesButton.addEventListener('click', () => {
  const collapsed = speciesContainer.classList.toggle('hidden');
  openSpeciesButton.setAttribute('aria-expanded', String(!collapsed));
  openSpeciesButton.textContent = collapsed ? 'Create New Species +' : 'Create New Species −';
});

speciesButton.addEventListener('click', () => {
  const name = document.getElementById('SpeciesName').value.trim();
  const color = document.getElementById('SpeciesColor').value;
  if (!name || speciesList.some(s => s.displayName === name)) {
    validationMessageCreateSpecies.textContent = name ? 'Name already exists' : 'Enter a species name.';
    return;
  }
  if (speciesList.some(s => s.displayColor === color)) {
    validationMessageCreateSpecies.textContent = 'Color already exists';
    return;
  }

  const speed = document.getElementById('SpeciesSpeed').valueAsNumber;
  const direction = document.getElementById('SpeciesDirection').valueAsNumber;
  const aggression = document.getElementById('SpeciesAgression').valueAsNumber;
  speciesList.push(createSpecies(name, color, speed, direction, aggression, speciesList.length));
  validationMessageCreateSpecies.textContent = '';
  updateSpeciesList();
  randomizeColor();
});

function requestSpawn(species, pattern) {
  cancelPlacement();
  const number = spawnNumberInput.valueAsNumber;
  if (!spawnNumberInput.validity.valid || !Number.isInteger(number)) {
    validationMessageSpeciesSpawn.textContent = 'Enter a whole number from 1 to 1000.';
    spawnNumberInput.focus();
    return;
  }
  validationMessageSpeciesSpawn.textContent = '';
  if (pattern === 'ClickSpawn') {
    pendingSpawn = { species, number };
    canvas.classList.add('clickable');
    document.getElementById('placement').textContent = 'Tap the simulation to place ' + species.displayName;
    canvas.parentElement.scrollIntoView({ block: 'nearest' });
  } else {
    spawnCreatures(species, number, pattern);
  }
}

//Fill Species List
function updateSpeciesList() {
  const speciesListContainer = document.getElementById('speciesListContainer');
  speciesListContainer.innerHTML = ''; // Clear the container
  const markup = document.createElement('div');
  markup.style.width = '100%';
  speciesList.forEach(species => {
    const div = document.createElement('div');
    const innerDiv = document.createElement('div');
    innerDiv.classList.add("speciesInnerDiv");
    div.appendChild(innerDiv);
    div.classList.add("speciesContainer");
    const buttonsDiv = document.createElement('div');
    buttonsDiv.className = 'spawnButtons';
    for (const [pattern, label] of [
      ['ClickSpawn', 'Place 👉'],
      ['randomSpawn', 'Random 🎲'],
      ['ClusterSpawn', 'Cluster ⭕']
    ]) {
      const button = document.createElement('button');
      button.className = 'btnSpawn';
      button.textContent = label;
      button.setAttribute('aria-label', label + ' ' + species.displayName);
      button.addEventListener('click', () => requestSpawn(species, pattern));
      buttonsDiv.appendChild(button);
    }

    div.appendChild(buttonsDiv);
  
    const colorDiv = document.createElement('div');
    colorDiv.style.width = '40px';
    colorDiv.style.height = '40px';
    colorDiv.style.margin = '0 8px';
    colorDiv.style.backgroundColor = species.displayColor;
    colorDiv.style.border = '1px solid lightgrey';
  
    //🏃💪↩
    const infoDiv = document.createElement('div');
    infoDiv.innerHTML = `
      <strong></strong>
      ${bar(species.displaySpeed, 1, 5, "⚡")}
      ${bar(species.displayRandomness, 0.001, 0.1, "🔀")}
      ${bar(species.displayAgression, 1, 10, "⚔️")}
    `;
  
    infoDiv.querySelector('strong').textContent = species.displayName;
    innerDiv.appendChild(colorDiv);
    innerDiv.appendChild(infoDiv);
    markup.appendChild(div);
  });
  

  speciesListContainer.appendChild(markup);
}
//Helper species list bars:
const bar = (value, min, max, icon, color) => {
  const pct = Math.min(1, (value - min) / (max - min)) * 100;
  const alpha = 0.5 + (pct / 100) * 0.5; // 0.2 -> 1.0
  return `
    <div style="display:flex; align-items:center; gap:0px; width:100%; margin:0px 0;">
      <span>${icon}</span>
      <div style="flex:1; height:10px; background:#333; border-radius:999px; overflow:hidden;">
        <div style="width:${pct}%; height:100%; background:rgba(155,155,155,${alpha});"></div>
      </div>
    </div>
  `;
};


//randomize color picker
function randomizeColor () {
  document.getElementById('SpeciesColor').value = '#'+ Math.floor(Math.random()*16777216).toString(16).padStart(6, '0');
}
document.addEventListener("DOMContentLoaded", function(event) { 
  randomizeColor();
  updateSpeciesList();
});