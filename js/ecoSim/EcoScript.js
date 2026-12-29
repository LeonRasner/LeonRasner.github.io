//Initialize Canvas
const canvas = document.getElementById('evoCanvas');
const ctx = canvas.getContext('2d');

let gameSpeed = document.getElementById('gameSpeed').valueAsNumber;
let loopTimer;
let pendingSpawn = null;
let gamePaused = false;


//Initialize Enteties
let entities = new Array();
let misc = new Array();

//Initialize grid
const gridSize = 50;
let grid = {};

//Initialize Creatures
let speciesList = new Array();

// Default Species
speciesList.push(createSpecies("SadGreens", "#006400", 2, 0.01, 1,0));
speciesList.push(createSpecies("QuickYellows", "#ffff00", 6, 0.03, 3,1));
speciesList.push(createSpecies("HungryBlues", "#00ffff", 3, 0.01, 5,2));

//TODO: Ideas:
//Zoom & Pan Function
//Multiplication (eating food)
//Death => new Food
//Statistics / Conter
//Dynamic Interface (Tabs or such)
//Kill Likelyhood andor HP

//Start Game
spawnCreatures(speciesList[0], 100, "randomSpawn");
spawnCreatures(speciesList[0], 100, "ClusterSpawn");
spawnCreatures(speciesList[1], 50, "ClusterSpawn");
spawnCreatures(speciesList[2], 30, "ClusterSpawn");

gameLoop();

function gameLoop() {
  if (gamePaused) return;

  clearScreen();
  drawMisc();

  rebuildGrid();
  updateEnteties();
  purgeDeadEntities();

  recordSpeciesHistory();

  loopTimer = setTimeout(gameLoop, 1000 / gameSpeed); //update screen "gameSpeed" times a second
}

function clearScreen() {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function updateEnteties() {
  entities.forEach(entity => {
    entity.update();
    entity.draw();
  })
}

function drawMisc() {
  misc.forEach(obj => {
    obj.draw();
  })
}

function getGridCoordinates(posX, posY, gridSize) {
  return {
    x: Math.floor(posX / gridSize),
    y: Math.floor(posY / gridSize),
  };
}


function rebuildGrid() {
    grid = {};

    for (const entity of entities) {
        if (entity.isDead) continue;

        const { x, y } = getGridCoordinates(entity.posX, entity.posY, gridSize);

        if (!grid[x]) grid[x] = {};
        if (!grid[x][y]) grid[x][y] = [];

        grid[x][y].push(entity);
        entity.currentGrid = { x, y };
    }
}

function pauseUnpause() {
  clearTimeout(loopTimer);
  gamePaused = !gamePaused;
  pauseButton.textContent = gamePaused ? 'Resume' : 'Pause';
  if (!gamePaused) {
    gameLoop();
  }
}

function restartGame() {
  clearTimeout(loopTimer);
  cancelPlacement();
  entities = [];
  misc = [];
  grid = {};
  speciesHistory.length = 0;
  tick = 0;
  clearScreen();
  drawSpeciesChart();
  gameLoop();
}

function spawnCreatures(species, number, pattern, x, y) {
  number = number < 1000 ? number : 1000; //limit number to 1k
  //Randomly spawn all over canvas
  if (pattern == 'randomSpawn') {
    for (let i = 0; i < number; i++) {
      entities.push(new species(Math.floor(Math.random() * canvas.width), Math.floor(Math.random() * canvas.height)));
    }
  }
  // Cluster around a random center, or the user's chosen position.
  else if (pattern === 'ClusterSpawn' || pattern === 'ClickSpawn') {
    const radius = canvas.width / 20;
    const randomCenter = () => radius + Math.floor(Math.random() * (canvas.width - 2 * radius));
    const offset = () => Math.floor(Math.random() * 2 * radius) - radius;
    const centerX = x ?? randomCenter();
    const centerY = y ?? randomCenter();
    for (let i = 0; i < number; i++) {
      entities.push(new species(centerX + offset(), centerY + offset()));
    }
  }

  if (gamePaused) {
    // Show new creatures immediately without advancing the simulation.
    entities.slice(-number).forEach(entity => entity.draw());
  }
}

// Only the latest Place request should respond to the next click or tap.
function cancelPlacement() {
  pendingSpawn = null;
  canvas.classList.remove('clickable');
  document.getElementById('placement').textContent = '';
}

canvas.addEventListener('click', event => {
  if (!pendingSpawn) return;
  const { species, number } = pendingSpawn;
  cancelPlacement();
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  spawnCreatures(species, number, 'ClickSpawn', x, y);
});
