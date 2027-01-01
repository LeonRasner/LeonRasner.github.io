import {nextSeed} from './world/seeds.js';
import {paintOverlay} from './render/overlay.js';
import {createWorld,clamp} from './world/terrain.js';
import {stroke} from './world/sculpt.js';
import {meshBuilder} from './render/mesh.js';
import {renderer} from './render/renderer.js';
import {environment} from './render/environment.js';
import {home,camera} from './render/camera.js';
import {controls} from './controls.js';

const $=id=>document.getElementById(id);
// The packaged website path uses the host's shared navigation and fonts.
if(location.pathname.startsWith('/projects/relief/')){
    for(const href of ['/css/fonts.css','/css/nav.css']){
        const sheet=document.createElement('link');
        sheet.rel='stylesheet';
        sheet.href=href;
        if(href==='/css/nav.css')sheet.onload=()=>{ $('nav-style').disabled=true };
        document.head.insertBefore(sheet,$('nav-style'));
    }
    for(const link of document.querySelectorAll('.pageHeaderNav a'))link.href=link.pathname;
}
const scene=$('scene'),ink=$('overlay').getContext('2d'),sky=$('sky').getContext('2d');
const mesh=meshBuilder(),render=renderer(scene);
const history=[];
let world=createWorld(nextSeed()),state=home(),cam,data,tool='orbit',hover,previous,pointer;
let terrainDirty=true,viewDirty=true,frame=0;

function schedule(){
    if(!frame)frame=requestAnimationFrame(draw);
}

function draw(){
    frame=0;
    if(viewDirty){
        cam=camera(state,scene.clientWidth,scene.clientHeight,world.area);
        environment(sky,cam,world.surroundings);
        document.body.classList.toggle('overhead',cam.horizon<70);
        $('top').setAttribute('aria-pressed',String(state.top));
    }
    if(terrainDirty)data=mesh(world);
    if(viewDirty||terrainDirty)render(cam,data,terrainDirty);
    terrainDirty=viewDirty=false;
    paintOverlay(ink,cam,world,hover,pointer);
}

function resize(){
    const ratio=Math.min(devicePixelRatio,innerWidth<750?1.5:2);
    for(const canvas of [scene,ink.canvas,sky.canvas]){
        canvas.width=scene.clientWidth*ratio;canvas.height=scene.clientHeight*ratio;
    }
    for(const ctx of [ink,sky])ctx.setTransform(ratio,0,0,ratio,0,0);
    viewDirty=true;schedule();
}

function changed(){
    $('undo').disabled=history.length===0;
    terrainDirty=true;schedule();
}
function commit(before){
    history.push(before);
    if(history.length>24)history.shift();
    $('undo').disabled=false;
}
function edit(point){
    pointer=point;
    hover=cam.pick(...point,world.height);
    if(hover){
        stroke(world.height,previous,hover,tool==='raise'?1:-1,world.area);
        changed();
    }
    previous=hover;
}
function zoom(f){
    pointer=hover=null;
    state.zoom=clamp(state.zoom*f,.65,2.5);
    viewDirty=true;schedule();
}
let rotated=false;
const busy=controls(scene,{
    tool:()=>tool,
    zoom,commit,edit,
    rotate(dx,dy,pinch=false){
        if(state.top){
            if(pinch||Math.abs(dx)+Math.abs(dy)<.01)return;
            state.top=false;
        }
        pointer=hover=null;
        if(!rotated && tool==='orbit'){
            rotated=true;
            hint();
        }
        state.yaw+=dx*.009;
        state.pitch=clamp(state.pitch+dy*.006,.145,1.42);
        viewDirty=true;schedule();
    },
    begin(point){
        if(!cam||!cam.pick(...point,world.height))return null;
        const before=world.height.slice();
        previous=null;edit(point);return before;
    },
    cancel(before){world.height=before;previous=hover=pointer=null;changed()},
    hover(point){
        if(tool==='orbit'||!cam)return;
        pointer=point;
        hover=point?cam.pick(...point,world.height):null;
        schedule();
    }
});

const touch=matchMedia('(pointer:coarse)').matches;
function select(t){
    if(busy())return;
    tool=t;hover=pointer=null;
    document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t));
    hint();
    scene.style.cursor=t==='orbit'?'grab':'crosshair';schedule();
}
function hint(){
    const message = {
        orbit: rotated ? 'Try Lower to carve a bay in the coast' :
            touch?'Drag to rotate · Pinch to zoom':'Drag to rotate · Scroll to zoom',
        raise: touch?'Paint a hill · Two fingers to move':'Drag to raise land · Right-drag to rotate',
        lower: touch?'Carve a bay · Two fingers to move':'Drag to dig · Right-drag to rotate'
    };
    $('hint').textContent=message[tool];
}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>select(b.dataset.tool));
$('plus').onclick=()=>zoom(1.2);
$('minus').onclick=()=>zoom(1/1.2);
$('fit').onclick=()=>{state=home();viewDirty=true;schedule()};
$('top').onclick=()=>{state.top=!state.top;state.zoom=1;viewDirty=true;schedule()};
function describe(){
    $('name').textContent=world.name;
    $('seed').textContent=world.profile+' · #'+world.seed;
}
function generate(seed,area){
    if(busy())return;
    world=createWorld(seed,world.type,area);
    history.length=0;
    state=home();
    rotated=false;
    viewDirty=true;
    select('orbit');
    describe();
    changed();
}
$('generate').onclick=()=>generate(nextSeed(world.seed),world.area);
$('options').onclick=()=>{
    $('number').value=world.seed;
    $('area').value=world.area;
    $('settings').showModal();
};
$('world-form').onsubmit=e=>{
    e.preventDefault();
    generate($('number').valueAsNumber,Number($('area').value));
    $('settings').close();
};
$('help').onclick=()=>$('guide').showModal();
document.querySelectorAll('.close').forEach(button=>button.onclick=()=>button.closest('dialog').close());
$('undo').onclick=()=>{if(!busy()&&history.length){world.height=history.pop();changed()}};
$('reset').onclick=()=>{if(!busy()){commit(world.height);world.height=world.initial.slice();changed()}};
new ResizeObserver(resize).observe(scene);
describe();
resize();select(tool);changed();
