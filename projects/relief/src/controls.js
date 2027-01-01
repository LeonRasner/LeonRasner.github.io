import {clamp} from './world/terrain.js';

// Switch to camera gestures on a second pointer. Roll back the provisional
// stroke so starting a pinch while sculpting doesn't leave a crater.
export function controls(el,app){
    const points=new Map();
    let mode=null, before=null, last=null;
    const pair=()=>{
        const [[x,y],[u,v]]=[...points.values()];
        return {x:(x+u)/2,y:(y+v)/2,d:Math.max(1,Math.hypot(x-u,y-v))};
    };
    function local(e) {
        const rect=el.getBoundingClientRect();
        return [e.clientX-rect.left,e.clientY-rect.top];
    }
    el.oncontextmenu=e=>e.preventDefault();
    el.onpointerdown=e=>{
        if(points.size>=2)return;
        el.setPointerCapture(e.pointerId);
        const point=local(e);
        points.set(e.pointerId,point);
        if(points.size===2){
            if(before)app.cancel(before);
            mode='pair';last=pair();before=null;return;
        }
        last=point;
        mode=e.button===2||e.shiftKey?'orbit':app.tool();
        if(mode==='orbit')el.style.cursor='grabbing';
        else before=app.begin(point);
    };
    el.onpointermove=e=>{
        const point=local(e);
        if(!points.has(e.pointerId)){
            if(!points.size)app.hover(point);
            return;
        }
        points.set(e.pointerId,point);
        if(mode==='pair'){
            const next=pair();
            app.zoom(next.d/last.d);
            app.rotate(next.x-last.x,next.y-last.y,true);
            last=next;
        }else if(mode==='orbit'){
            app.rotate(point[0]-last[0],point[1]-last[1]);
            last=point;
        }else if(before)app.edit(point);
    };
    el.onpointerup=el.onlostpointercapture=el.onpointercancel=e=>{
        if(!points.delete(e.pointerId))return;
        if(before){
            if(e.type==='pointercancel')app.cancel(before);
            else app.commit(before);
        }
        before=null;mode=null;app.hover(null);
        el.style.cursor=app.tool()==='orbit'?'grab':'crosshair';
    };
    el.onpointerleave=()=>app.hover(null);
    el.onwheel=e=>{
        e.preventDefault();
        app.zoom(Math.exp(-clamp(e.deltaY,-240,240)*.0015));
    };
    return ()=>points.size>0;
}
