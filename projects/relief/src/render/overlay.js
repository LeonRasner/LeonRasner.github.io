import {clamp, mid, N, index, smooth} from '../world/terrain.js';
import {edgeDistance, radius} from '../world/sculpt.js';

// Keep the guide separate from world geometry. It appears only near a side,
// including a short distance outside so it won't blink off on exit.
export function boundaryOpacity(point,area) {
    if(!point)return 0;
    const d=edgeDistance(...point,area);
    return .78*smooth(clamp(1-Math.abs(d)/(d<0?10:radius*2.7),0,1));
}

export function paintOverlay(ctx,cam,world,hover,point) {
    const {area,height}=world;
    ctx.clearRect(0,0,cam.w,cam.h);
    const alpha=boundaryOpacity(hover || (point && cam.seaPoint(...point)),area);
    if(alpha){
        const half=area/2;
        ctx.save();
        ctx.beginPath();
        for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
            const [u,v]=cam.project(x*half,0,z*half);
            ctx.lineTo(u,v);
        }
        ctx.closePath();
        ctx.globalAlpha=alpha;
        ctx.lineWidth=1.6;
        ctx.strokeStyle='#fff9d6';
        ctx.shadowColor='#12434e';
        ctx.shadowBlur=3;
        ctx.setLineDash([6,6]);
        ctx.stroke();
        ctx.restore();
    }
    if(!hover)return;
    ctx.beginPath();
    for(let i=0;i<=64;i++){
        const angle=i*Math.PI/32,x=hover[0]+radius*Math.cos(angle),z=hover[1]+radius*Math.sin(angle);
        const y=x<0||x>N||z<0||z>N?0:Math.max(0,height[index(Math.round(x),Math.round(z))]);
        const [u,v]=cam.project(x-mid,y,z-mid);
        ctx.lineTo(u,v);
    }
    ctx.strokeStyle='#153e3880';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='#fffbe7';ctx.lineWidth=1.8;ctx.stroke();
}
