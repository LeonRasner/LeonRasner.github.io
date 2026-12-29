//Leon's Sand Box
//TODO: improvements - remove onclick functions
//TODO: Ideas - "Merge" multiple images, Reverse Gravity, Apply diffrent Sticky-Modes to individual grains, multiple "levels", Load diffrent random welcome screens

//INITIAL SETUP ----------------------------------------------------------------------------------------------------------

//Initialise Canvas
let canvas = document.getElementById('sandCanvas');
let ctx;
//Initialise Grid
let sandbox;
let grainSize = 6; //Determins "resolution" of sand box. 5 - 30 should work well. Anything below 5 can lead to significant performance losses, over 50 to crashes.
let grainNum = parseInt(canvas.width / grainSize);
let grainNumV = parseInt(canvas.height / grainSize);
//Game variables
let isrunning = false;
let gameSpeed = 120;
//Physics variables
let ZeroGMode = false; //Disables physics (blocks stay in place) 
let stickyMode = false; //Grains will only stack verticall and not settle sideways
let veryStickyMode = false; //Grains will stick together horizontally (up to stabillity limit)
let MagnetismMode = false; //Magnetic sand (currently not working right)
let stabillity = 30; //How many grains from a settled piece pieces will stick vertically
let magnetism = 2; //How many grains from a settled piece pieces will move towards (Only works with MagnetismMode)
//Help (help.js)
defineHelpBox('helpBox');
//User-Interaction Variables
let activePointer = null;
let imageRequest = 0;
let mouseX;
let mouseY;
//Bucket / Eraser Variables
let spawnAmount = 6; //How much sand is spawned (or erased) by clicking
let eraserMode = false;
//Color Variables
let colorBackground = '#000' //Color of empty space
let colorH = 40; // Hue component of color
let colorS = 81; // Saturation Component
let colorL = 62; // Lightness Component
let colorMode = 2; // 0 = static, 1 = random, 2 = gradient

//Grain object represents 1 cell in sandbox
function Grain(colorH, colorS, colorL, settled, changed) {
    this.colorH = colorH; //Hue component of the Grains color
    this.colorS = colorS; //Saturation
    this.colorL = colorL; //Lightness
    this.settled = settled; //0 -> directly above a grain with settled = 0 or the floor, 1 -> 1 grain away (only horicontal!!) ...
    this.changed = changed; //true -> will be redrawn
}

// Adjust canvas size on document load
document.addEventListener('DOMContentLoaded', prepGame);

function prepGame() {
    resizeCanvas();
    //Start Game by showing initial screen
    loadingAnimation();
}
//Set Canvas size based on screen. Limit to 1200px w/h
function resizeCanvas() {
    let container = canvas.parentNode;

    let maxWidth = 1200;
    let maxHeight = 1200;
    // Aspect ratio
    let ratio = Math.min(maxWidth / container.clientWidth, maxHeight / container.clientHeight);

    let width = container.clientWidth * ratio;
    let height = container.clientHeight * ratio;

    width = Math.min(width, maxWidth);
    height = Math.min(height, maxHeight);

    canvas.width = width;
    canvas.height = height;
}

//START GAME ------------------------------------------------------------------------------------------------------------------------

//Prep initial screen with physics-based Logo
function loadingAnimation() {
    prepCanvas();
    loadInitialImage(false);
    setPickerColor(colorH,colorS,colorL);
    setTimeout(() => {
        //Show help for inactive user
        if (!isrunning && controlls.classList.contains("hidden")) centerHelpBox("Press and hold to pour sand");
    }, 6000);
}

// Starting from the canvas keeps the welcome image still while choosing tools.
function startGame() {
    isrunning = true;
    hideHelpBox();
    if (controlls.classList.contains('hidden')) {
        moveHelpBox("menuBtn", "Open the tools to change the sand");
        setTimeout(() => hideHelpBox(), 6000);
    }
    gameLoop();
    requestAnimationFrame(renderLoop);
}

//Set canvas variables
function prepCanvas() {
    grainNum = parseInt(canvas.width / grainSize);
    grainNumV = parseInt(canvas.height / grainSize);
    ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true  });
    sandbox = new Array(grainNumV).fill(null).map(() => new Array(grainNum).fill(1));

    clearScreen();
    emptySandbox();
}

//Advances Logical state of sandbox repeatedly
function gameLoop() {
    checkClick();
    physics();
    if (isrunning) setTimeout(gameLoop, 1000 / gameSpeed);
}

//Renders Current Sandbox to Canvas based on browser framerate
function renderLoop() {
    drawSandbox();
    if (isrunning) {
        requestAnimationFrame(renderLoop);
    } 
}


//USER INTERACTION --------------------------------------------------------------------------

// Capture the active pointer so a release outside the canvas also stops pouring.
function updatePointer(event) {
    const pos = getMousePos(canvas, event);
    mouseX = pos.x;
    mouseY = pos.y;
}

canvas.addEventListener('pointerdown', event => {
    if (activePointer !== null || event.button !== 0) return;
    activePointer = event.pointerId;
    canvas.setPointerCapture(activePointer);
    updatePointer(event);
    if (!isrunning) startGame();
    else checkClick(); // A quick tap can finish between two physics ticks.
});

canvas.addEventListener('pointermove', event => {
    if (event.pointerId === activePointer) updatePointer(event);
});
function endStroke(event) {
    if (event.pointerId === activePointer) activePointer = null;
}
canvas.addEventListener('pointerup', endStroke);
canvas.addEventListener('pointercancel', endStroke);
canvas.addEventListener('lostpointercapture', endStroke);
window.addEventListener('blur', () => { activePointer = null; });

//Calculate position on canvas
function getMousePos(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
        x: (evt.clientX - rect.left) * scaleX,
        y: (evt.clientY - rect.top) * scaleY
    };
}
//Calculate index in sandbox array
function getArrayIndexForMouse(x, y) {
    return {
        x: Math.floor(x / grainSize),
        y: Math.floor(y / grainSize)
    };
}
//Every frame trigger interaction if mouse is clicked / touched
function checkClick() {
    if (activePointer !== null) {
        const mouseIndex = getArrayIndexForMouse(mouseY, mouseX);
        eraserMode ? deleteSand(mouseIndex.x, mouseIndex.y) : spawnSand(mouseIndex.x, mouseIndex.y, chooseColor());
        setPickerColor(colorH, colorS, colorL);
    }
}
//Spawn sand at position
function spawnSand(x, y, color) {
    let startX = x - Math.floor(spawnAmount / 2);
    let startY = y - Math.floor(spawnAmount / 2);

    for (let i = 0; i < spawnAmount; i++) {
        // Randomize position within spawnAmount
        let nx = startX + Math.floor(Math.random() * spawnAmount);
        let ny = startY + Math.floor(Math.random() * spawnAmount);

        // Check if within array
        if (nx >= 0 && nx < sandbox.length && ny >= 0 && ny < sandbox[nx].length) {
            sandbox[nx][ny] = new Grain(color, colorS, colorL, null, true); //Fill cell with grain
        }
    }
}
//Delete sand at position
function deleteSand(x, y) {
    let startX = x - Math.floor(spawnAmount / 2);
    let startY = y - Math.floor(spawnAmount / 2);
    for (let i = 0; i < spawnAmount; i++) {
        // Randomize position within spawnAmount
        let nx = startX + Math.floor(Math.random() * spawnAmount);
        let ny = startY + Math.floor(Math.random() * spawnAmount);

        // Check if coordinates are within array
        if (nx >= 0 && nx < sandbox.length && ny >= 0 && ny < sandbox[nx].length) {
            sandbox[nx][ny] = 1; //Empty cell
        }
    }
}
//MENU ELEMENTS ----------------------------------------------------------------------------------------------

// Bucket Size
const sizeRange = document.getElementById("sizeRange");
sizeRange.value = spawnAmount;
sizeRange.addEventListener("input", () => spawnAmount = parseInt(sizeRange.value));

//choose single sand color
const colorPicker = document.getElementById("sandColor");
const c0Btn = document.getElementById("c0Btn");
colorPicker.addEventListener("input", () => {
    setHslColorFromHex(colorPicker.value);
    c0Btn.style.background = colorPicker.value;
});

//Upload / download Image
document.getElementById('imageInput').addEventListener('change', function (e) {loadCustomImage(e)});
document.getElementById('downloadCanvas').addEventListener('click', x => saveCanvasAsPNG());

//Initialize choice buttons butotons
let choiceBtns = document.getElementsByClassName("btnChoice");
for (var i = 0; i < choiceBtns.length; i++) {
    choiceBtns[i].addEventListener('click', x => choiceBtnClick(x), false);
}

//Handle keyboard inputs
window.addEventListener("keydown", (e) => {

    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'm' || (e.key === 'Escape' && !controlls.classList.contains('hidden'))) {
        toggleControllVisibility();
        menuBtn.focus();
    }
});

const controlls = document.getElementById("controlls");
const menuBtn = document.getElementById("menuBtn");

//Open / close menu
function toggleControllVisibility() {
    hideHelpBox();
    const hidden = controlls.classList.toggle('hidden');
    menuBtn.setAttribute('aria-expanded', String(!hidden));
    menuBtn.textContent = hidden ? '🛠️' : '❌';
}

//Return Hue component of HSL color depending on current colorMode
function chooseColor() {
    switch (colorMode) {
        case 0:
            return colorH;
        case 1:
            return Math.floor(Math.random() * 361); //Random number between 0 and 360
        case 2:
            return shiftGradient();
        default:
            return colorH;
    }
}

function setColorMode(c) {
    colorMode = c;
}
function setHslColorFromHex(hexColor) {
    let [r, g, b] = hexToRgb(hexColor);
    let [h, s, l] = rgbToHsl(r, g, b);
    colorH = h;
    colorS = s;
    colorL = l;
}
//Change Color picker based on hsl colors
function setPickerColor(h, s, l) {
    let rgb = hslToRgb(h, s, l)
    let hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    colorPicker.value = hex;
    c0Btn.style.background = hex;

}


//Toggle options based on onclick events ------------
//Magnetism on/off
function toogleMagnetism() {
    MagnetismMode = !MagnetismMode;
}
//ZeroG on/off
function toggleZeroG() {
    ZeroGMode = !ZeroGMode;
    const button = document.getElementById('zeroGBtn');
    button.classList.toggle('active', ZeroGMode);
    button.setAttribute('aria-pressed', String(ZeroGMode));
}
//Choice Buttons (color-modes / eraser) - only one can be active
function choiceBtnClick(x) {
    let targetBtn = x.currentTarget
    //Remove active style from all buttons and add it to click-target.
    let toggleEraser = false;
        for (var i = 0; i < choiceBtns.length; i++) {
            if (choiceBtns[i].classList.contains("active")) {
                choiceBtns[i].classList.remove("active");
                //Change color mode based on click-target
                switch (targetBtn.id) {
                    case "c0Btn":
                        colorMode = 0;
                        eraserMode = false;
                        break;
                    case "c1Btn":
                        colorMode = 1;
                        eraserMode = false;
                        break;
                    case "c2Btn":
                        colorMode = 2;
                        eraserMode = false;
                        break;
                    case "erBtn":
                        if (eraserMode) {
                            toggleEraser = true;
                        } else {
                            eraserMode = true;
                        }
                        break;
                    default:
                        break
                }
            }
        }
        if (toggleEraser) {
            choiceBtns[colorMode].classList.add("active");
            eraserMode = false;
        } else {
            targetBtn.classList.add("active");
        }

}

//Initialize resolution buttons
let resBtns = document.getElementsByClassName("resBtn");
for (var i = 0; i < resBtns.length; i++) {
    resBtns[i].addEventListener('click', x => resolutionBtnClick(x), false);
}

function resolutionBtnClick(x) {
    let targetBtn = x.currentTarget
    //Remove active style from all buttons and add it to click-target.
        for (var i = 0; i < resBtns.length; i++) {
            if (resBtns[i].classList.contains("active")) {
                resBtns[i].classList.remove("active");
            }
        }
        changeGrainSize(targetBtn.getAttribute("data-size"));
        targetBtn.classList.add("active");
        
}


// Change stability mode
// 0 -> "Normal Sand" ; 1 -> "Sticky Sand" ; 2 -> "Very Sticky Sand"; (Only one can be active at once)
function toggleStability(a) {
    if (a == 0) {
            document.getElementById("stickyBtn").classList.remove("active");
            document.getElementById("veryStickyBtn").classList.remove("active");
            document.getElementById("normalBtn").classList.add("active");
            stickyMode = false
            veryStickyMode = false;
    } else if (a == 1) {
        if (veryStickyMode || !stickyMode) {
            document.getElementById("stickyBtn").classList.add("active");
            document.getElementById("veryStickyBtn").classList.remove("active");
            document.getElementById("normalBtn").classList.remove("active");
            stickyMode = true;
            veryStickyMode = false;
        } else if (stickyMode) {
            document.getElementById("stickyBtn").classList.remove("active");
            document.getElementById("veryStickyBtn").classList.remove("active");
            document.getElementById("normalBtn").classList.add("active");
            stickyMode = false
            veryStickyMode = false;
        }
    } else {
        if (veryStickyMode) {
            document.getElementById("veryStickyBtn").classList.remove("active");
            document.getElementById("stickyBtn").classList.remove("active");
            document.getElementById("normalBtn").classList.add("active");
            veryStickyMode = false;
            stickyMode = false;
        } else{
            document.getElementById("veryStickyBtn").classList.add("active");
            document.getElementById("stickyBtn").classList.remove("active");
            document.getElementById("normalBtn").classList.remove("active");
            veryStickyMode = true;
            stickyMode = true;
        }
    }
}

//RENDERING -----------------------------------------------------------------------------------------------------------------------

//Clear canvas (paint it black)
function clearScreen() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function clearSandbox() {
    imageRequest++;
    document.getElementById("imageError").textContent = "";
    emptySandbox();
    drawSandbox();
}

// Mark every cell as empty and due for a redraw.
function emptySandbox() {
    for (let i = grainNumV - 1; i >= 0; i--) {
        for (let j = grainNum - 1; j >= 0; j--) {
            sandbox[i][j] = 1
        }
    }
}

// Render sandbox to canvas. 1 and 0 -> colorBackground ; Grain -> hsl color of grain
// 1 or Grain.changed -> Will be drawn; Otherwise no change, so won't be drawn again
function drawSandbox() {
    ctx.beginPath();
    for (let i = sandbox.length - 1; i >= 0; i--) {
        for (let j = sandbox[i].length - 1; j >= 0; j--) {
            if (sandbox[i][j] == 1) {
                ctx.fillStyle = colorBackground;
                ctx.fillRect(j * grainSize, i * grainSize, grainSize, grainSize);
                sandbox[i][j] = 0;
            } else if (sandbox[i][j] != 0 && sandbox[i][j].changed == true) {
                ctx.fillStyle = "hsl(" + sandbox[i][j].colorH + "," + sandbox[i][j].colorS + "%," + sandbox[i][j].colorL + "%)";
                ctx.fillRect(j * grainSize, i * grainSize, grainSize, grainSize);
                sandbox[i][j].changed = false;
            }
        }
    }
}

// Resample the displayed image synchronously. Keep the existing game loop and gravity mode.
function changeGrainSize(size) {
    size = Number(size);
    if (grainSize === size) return;
    drawSandbox();
    const snapshot = document.createElement('canvas');
    snapshot.width = canvas.width;
    snapshot.height = canvas.height;
    const tempCtx = snapshot.getContext('2d');
    tempCtx.filter = 'blur(' + Math.floor(grainSize / size) + 'px)';
    tempCtx.drawImage(canvas, 0, 0);
    grainSize = size;
    resizeCanvas();
    prepCanvas();
    prepImage(snapshot, true);
}

let gradientCnt = 0
//Slowly shift color for Gradient mode
function shiftGradient() {
    if (gradientCnt == 2) {
        colorH = (colorH + 1) % 360;
        gradientCnt = 0;
    }
    gradientCnt++;
    return colorH;
}

//COLOR Conversion (AI generated) ------------------------------------------------------------------------------------------------
function hslToRgb(h, s, l) {
    s /= 100;
    l /= 100;
    let c = (1 - Math.abs(2 * l - 1)) * s;
    let x = c * (1 - Math.abs((h / 60) % 2 - 1));
    let m = l - c / 2;
    let r = 0;
    let g = 0;
    let b = 0;

    if (0 <= h && h < 60) {
        r = c; g = x; b = 0;
    } else if (60 <= h && h < 120) {
        r = x; g = c; b = 0;
    } else if (120 <= h && h < 180) {
        r = 0; g = c; b = x;
    } else if (180 <= h && h < 240) {
        r = 0; g = x; b = c;
    } else if (240 <= h && h < 300) {
        r = x; g = 0; b = c;
    } else if (300 <= h && h < 360) {
        r = c; g = 0; b = x;
    }
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return [r, g, b];
}
function rgbToHex(r, g, b) {
    r = r.toString(16).padStart(2, '0');
    g = g.toString(16).padStart(2, '0');
    b = b.toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
}
function hexToRgb(hex) {
    // Remove the hash at the start if it's there
    hex = hex.replace(/^\s*#|\s*$/g, '');

    // Parse the hex into RGB
    let r = parseInt(hex.substr(0, 2), 16);
    let g = parseInt(hex.substr(2, 2), 16);
    let b = parseInt(hex.substr(4, 2), 16);

    return [r, g, b];
}
function rgbToHsl(r, g, b) {
    r /= 255, g /= 255, b /= 255;
    let max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max == min) {
        h = s = 0;
    } else {
        let d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }

    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}


// IMAGE PROCESSING --------------------------------------------------------------------------------------------------------------

//Determin image scaling and draw it to canvas
function prepImage(image, keepAspect) {
    //Empty sandbox and canvas
    emptySandbox();
    drawSandbox();
    //Draw Image
    if (!keepAspect) {
        //Draw in a 1-1- ratio
        let a = Math.min(canvas.width, canvas.height)
        let offx = (canvas.width - a) / 2;
        let offy = (canvas.height - a) / 2;
        ctx.drawImage(image, offx, offy, a, a);
    } else {
        //Draw in real image ratio
        let canvasWidth = canvas.width;
        let canvasHeight = canvas.height;
        let canvasRatio = canvasWidth / canvasHeight;
        
        let width = image.naturalWidth || image.width;
        let height = image.naturalHeight || image.height;
        let imageRatio = width / height;
        
        let drawWidth, drawHeight, offsetX, offsetY;
        
        // Determine image scale
        if (imageRatio < canvasRatio) {
            // Fit to height and adjust width
            drawHeight = canvasHeight;
            drawWidth = canvasHeight * imageRatio;
            offsetX = (canvasWidth - drawWidth) / 2;  // Center horizontally
            offsetY = 0;  // Align top
        } else {
            // Fit to width and adjust height
            drawWidth = canvasWidth;
            drawHeight = canvasWidth / imageRatio;
            offsetX = 0;  // Align left
            offsetY = (canvasHeight - drawHeight) / 2;  // Center vertically
        }

        // Draw the image scaled within the canvas and centered
        ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
        
    }
    processImage(canvas.width, canvas.height);
}

//Read image from canvas and translate it to sandbox
function processImage(width, height) {
    //Read image
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    //Place according grains in sandbox
    for (let i = sandbox.length - 1; i >= 0; i--) {
        for (let j = sandbox[i].length - 1; j >= 0; j--) {
            //Read color data from imageDate
            const ii = Math.floor(i * grainSize * 4);
            const ij = Math.floor(j * grainSize * 4);
            const index = (ii * width + ij);
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];
            //Place grains based on data
            if (r == null || r < 50 && b < 50 && g < 50) {
                //Dark pixles become empty space
                sandbox[i][j] = 1;
            } else {
                //Grain with pixle color is placed
                const hsl = rgbToHsl(r, g, b);
                sandbox[i][j] = new Grain(hsl[0], hsl[1], hsl[2], null, true);
            }
        }
    }
    //Render sandbox
    clearScreen();
    drawSandbox();
}

// Ignore an older image if another upload or Clear finishes first.
async function loadCustomImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const request = ++imageRequest;
    const error = document.getElementById('imageError');
    error.textContent = '';
    const image = new Image();
    const url = URL.createObjectURL(file);
    try {
        image.src = url;
        await image.decode();
        if (request === imageRequest) prepImage(image, true);
    } catch {
        if (request === imageRequest) error.textContent = 'Could not open this image. Try a PNG or JPEG.';
    } finally {
        URL.revokeObjectURL(url);
    }
}

//Save current canvas state as PNG and download it to client
//Optionally append metadata string to filename (current game settings)
function saveCanvasAsPNG(metadata = "") {
    let dataURL = canvas.toDataURL('image/png');

    // Create "fake" download link for image
    let downloadLink = document.createElement('a');
    downloadLink.href = dataURL;
    downloadLink.download = 'sandbox_'+ Date.now() + metadata +'.png';

    // Trigger link click to start download
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
}

//Load Logo for game start
function loadInitialImage(keepAspect) {
    const image = new Image();
    const request = imageRequest;
    image.onload = () => {
        if (!isrunning && request === imageRequest) prepImage(image, keepAspect);
    };
    image.src = '/images/sandbox.png';
}

// SIMULATION -------------------------------------------------------------------------------------------------------------

// Determin logical state of all grains in sandbox (position)
function physics() {
    //Magnetism (Currently not working right)
    if (MagnetismMode) {
        for (let i = sandbox.length - 1; i >= 0; i--) {
            for (let j = sandbox[i].length - 1; j >= 0; j--) {
                if (sandbox[i][j] != 0 && sandbox[i][j] != 1 && sandbox[i][j].settled == null) {
                    //Check for every grain
                    if ((j == 0 || sandbox[i][j - 1] == 0 || sandbox[i][j - 1] == 1) && (j == sandbox[i].length - 1 || sandbox[i][j + 1] == 0 || sandbox[i][j + 1] == 1)) {
                        //Direct neighbours are empty -> can move horizontally
                        if (i < sandbox.length - 1) {
                            //Not floor row
                            if (sandbox[i + 1][j] == 0 ||sandbox[i + 1][j] == 1) {
                                //Nothing stable below
                                let minDistance = magnetism;
                                let magnetismDirection;
                                let min = j - magnetism < 0 ? 0 : j - magnetism;
                                let max = j + magnetism >= sandbox[i].length ? sandbox[i].length - 1 : j + magnetism;
                                for (let k = min; k <= max; k++) {
                                    //Chek if stable piece is nearby
                                    if ((k > j + 1 || k < j - 1) && sandbox[i][k] != 0 && sandbox[i][k] != 1 && sandbox[i][k].settled != null && sandbox[i][k].settled < stabillity) {
                                        if (sandbox[i][k].settled < stabillity) {
                                            let distance = Math.abs(k - j);
                                            if (minDistance > distance) {
                                                minDistance = distance;
                                                magnetismDirection = k - j;
                                                magnetismDirection = magnetismDirection < 0 ? magnetismDirection + 1 : magnetismDirection - 1;
                                            }
                                        }
                                    }
                                }
                                if (minDistance != magnetism) {
                                    //neares settled piece in magnetic range -> move next to it
                                    sandbox[i][j].changed = true;
                                    sandbox[i][j + magnetismDirection] = sandbox[i][j];
                                    sandbox[i][j] = 1;
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    //Gravity -----------
    let direction = false; //switch if going left to right or right to left every row
    for (let i = sandbox.length - 1; i >= 0; i--) {
        if (direction) {
            direction = false
            for (let j = sandbox[i].length - 1; j >= 0; j--) { 
                gravity(i,j);
            }
        } else {
            direction = true
            for (let j = 0 ; j < sandbox[i].length; j++) {
                gravity(i,j);
            }
        }
    }
}

//Determin direction of movement for every grain in sandbox
function gravity(i,j) {
    if (sandbox[i][j] !== 0 && sandbox[i][j] !== 1) {
        //Check for every grain
        if (i < sandbox.length - 1) {
            //Not floor row
            if (sandbox[i + 1][j] === 0 || sandbox[i + 1][j] === 1) {
                //Zero G --------------------
                if (!ZeroGMode) {
                    //Stabillity ----------------
                    if (veryStickyMode) {
                        let leftEdge = j == 0;
                        let rightEdge = j == sandbox[i].length - 1;
                        if (sandbox[i][j].settled == null || sandbox[i][j].settled > stabillity) {
                            if (!leftEdge && sandbox[i][j - 1] != 0 && sandbox[i][j - 1] != 1 && sandbox[i][j - 1].settled != null && sandbox[i][j - 1].settled < stabillity) {
                                //settled piece to left
                                sandbox[i][j].settled = sandbox[i][j - 1].settled + 1;
                            } else if (!rightEdge && sandbox[i][j + 1] != 0 && sandbox[i][j + 1] != 1 && sandbox[i][j + 1].settled != null && sandbox[i][j + 1].settled < stabillity) {
                                //settled piece to right
                                sandbox[i][j].settled = sandbox[i][j + 1].settled + 1;
                            } else {
                                //No settled piece left or right -> move down
                                sandbox[i][j].changed = true;
                                sandbox[i + 1][j] = sandbox[i][j];
                                sandbox[i][j] = 1;
                                sandbox[i][j].changed = true;
                            }
                        }

                    } else {
                        //Stabillity mode disable -> move down
                        sandbox[i][j].changed = true;
                        sandbox[i + 1][j] = sandbox[i][j];
                        sandbox[i][j] = 1;
                    }
                }
            } else {
                //sits on top of settled piece -> settled == piece below
                if (!stickyMode && !ZeroGMode) {
                    let leftFree = j > 0 && (sandbox[i+1][j-1] === 0 || sandbox[i+1][j-1] === 1);
                    let rightFree = j < sandbox[i].length - 1 && (sandbox[i+1][j+1] === 0 || sandbox[i+1][j+1] === 1);
                    if(leftFree && rightFree) {
                        //Move in random direction down
                        if (Math.random() < 0.5) {
                            sandbox[i][j].changed = true;
                            sandbox[i + 1][j + 1] = sandbox[i][j];
                            sandbox[i][j] = 1;
                        } else {
                            sandbox[i][j].changed = true;
                            sandbox[i + 1][j - 1] = sandbox[i][j];
                            sandbox[i][j] = 1;
                        }
                    } else if (leftFree) {
                        sandbox[i][j].changed = true;
                        sandbox[i + 1][j - 1] = sandbox[i][j];
                        sandbox[i][j] = 1;
                    } else if (rightFree) {
                        sandbox[i][j].changed = true;
                        sandbox[i + 1][j + 1] = sandbox[i][j];
                        sandbox[i][j] = 1;
                    } else {
                        sandbox[i][j].settled = sandbox[i + 1][j].settled;
                    }
                } else {
                    sandbox[i][j].settled = sandbox[i + 1][j].settled;
                }
            }
        } else {
            //sits on floor -> settled = 0
            sandbox[i][j].settled = 0;
            sandbox[i][j].changed = true;
        }
    }
}