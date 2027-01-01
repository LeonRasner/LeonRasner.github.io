import {createWorld,clamp,mid,index} from './world/terrain.js';
import {stroke,radius} from './world/sculpt.js';
import {meshBuilder} from './render/mesh.js';
import {renderer} from './render/renderer.js';
import {environment} from './render/environment.js';
import {home,camera} from './render/camera.js';
import {controls} from './controls.js';

const $=id=>document.getElementById(id);
const scene=$('scene'),ink=$('overlay').getContext('2d'),sky=$('sky').getContext('2d');
const mesh=meshBuilder(),render=renderer(scene);
const history=[];
let world=createWorld(7284),state=home(),cam,data,tool='orbit',hover,previous;
let terrainDirty=true,viewDirty=true,frame=0;

function schedule(){
    if(!frame)frame=requestAnimationFrame(draw);
}

function draw(){
    frame=0;
    if(viewDirty){
        cam=camera(state,innerWidth,innerHeight);
        environment(sky,cam,world.surroundings);
        document.body.classList.toggle('overhead',cam.horizon<70);
        $('top').setAttribute('aria-pressed',String(state.top));
    }
    if(terrainDirty)data=mesh(world);
    if(viewDirty||terrainDirty)render(cam,data,terrainDirty);
    terrainDirty=viewDirty=false;
    ink.clearRect(0,0,cam.w,cam.h);
    if(!hover||tool==='orbit')return;
    ink.beginPath();
    for(let i=0;i<=64;i++){
        const angle=i*Math.PI/32,x=hover[0]+radius*Math.cos(angle),z=hover[1]+radius*Math.sin(angle);
        const y=Math.max(0,world.height[index(Math.round(x),Math.round(z))]||0);
        if(x<0||x>2*mid||z<0||z>2*mid)continue;
        const [u,v]=cam.project(x-mid,y,z-mid);
        ink.lineTo(u,v);
    }
    ink.strokeStyle='#153e3880';ink.lineWidth=4;ink.stroke();
    ink.strokeStyle='white';ink.lineWidth=1.8;ink.stroke();
}

function resize(){
    const ratio=Math.min(devicePixelRatio,innerWidth<750?1.5:2);
    for(const canvas of [scene,ink.canvas,sky.canvas]){
        canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio;
    }
    for(const ctx of [ink,sky])ctx.setTransform(ratio,0,0,ratio,0,0);
    viewDirty=true;schedule();
}

function changed(){
    $('undo').disabled=history.length===0;
    $('seed').textContent='SEED '+world.seed;
    terrainDirty=true;schedule();
}
function commit(before){
    history.push(before);
    if(history.length>24)history.shift();
    $('undo').disabled=false;
}
function edit(point){
    hover=cam.pick(...point,world.height);
    if(hover){
        stroke(world.height,previous,hover,tool==='raise'?1:-1);
        changed();
    }
    previous=hover;
}
function zoom(f){
    state.zoom=clamp(state.zoom*f,.65,2.5);
    viewDirty=true;schedule();
}
const busy=controls(scene,{
    tool:()=>tool,
    zoom,commit,edit,
    rotate(dx,dy,pinch=false){
        if(state.top){
            if(pinch||Math.abs(dx)+Math.abs(dy)<.01)return;
            state.top=false;
        }
        state.yaw+=dx*.009;
        state.pitch=clamp(state.pitch+dy*.006,.145,1.42);
        viewDirty=true;schedule();
    },
    begin(point){
        if(!cam.pick(...point,world.height))return null;
        const before=world.height.slice();
        previous=null;edit(point);return before;
    },
    cancel(before){world.height=before;previous=hover=null;changed()},
    hover(point){
        hover=point&&tool!=='orbit'?cam.pick(...point,world.height):null;
        schedule();
    }
});

const touch=matchMedia('(pointer:coarse)').matches;
function select(t){
    if(busy())return;
    tool=t;hover=null;
    document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t));
    const orbit=t==='orbit';
    $('hint').textContent=orbit?(touch?'Drag to rotate  ·  Pinch to zoom':'Drag to rotate  ·  Scroll to zoom'):
        (touch?'Draw with one finger  ·  Pinch to zoom':'Drag to sculpt  ·  Right-drag to rotate');
    scene.style.cursor=orbit?'grab':'crosshair';schedule();
}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>select(b.dataset.tool));
$('plus').onclick=()=>zoom(1.2);
$('minus').onclick=()=>zoom(1/1.2);
$('fit').onclick=()=>{state=home();viewDirty=true;schedule()};
$('top').onclick=()=>{state.top=!state.top;state.zoom=1;viewDirty=true;schedule()};
$('generate').onclick=()=>{
    if(busy())return;
    world=createWorld(1000+(world.seed*3343+1151)%9000,world.type);
    history.length=0;state=home();viewDirty=true;changed();
};
$('undo').onclick=()=>{if(!busy()&&history.length){world.height=history.pop();changed()}};
$('reset').onclick=()=>{if(!busy()){commit(world.height);world.height=world.initial.slice();changed()}};
window.onresize=resize;
resize();select(tool);changed();
