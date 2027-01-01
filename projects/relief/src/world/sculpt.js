import {N,mid,index,clamp,smooth,mix} from './terrain.js';

export const radius=8;
export function influence(x,z){
    return smooth(clamp((mid*.95-Math.hypot(x-mid,z-mid))/10,0,1));
}

export function sculpt(height,[cx,cz],strength){
    const r=radius;
    for(let z=Math.max(1,Math.floor(cz-r));z<=Math.min(N-1,cz+r);z++)
    for(let x=Math.max(1,Math.floor(cx-r));x<=Math.min(N-1,cx+r);x++){
        const i=index(x,z), f=1-((x-cx)**2+(z-cz)**2)/(r*r);
        if(f<=0)continue;
        const weight=influence(x,z);
        if(weight===0)continue;
        // Taper both the brush and the attainable height in the outer ring.
        const cap=mix(-8,45,weight);
        const limit=Math.max(cap,height[i]);
        height[i]=clamp(height[i]+strength*f*f*weight,-9,limit);
    }
}

export function stroke(height,from,to,sign){
    if(!from)return sculpt(height,to,2.4*sign);
    const dist=Math.hypot(to[0]-from[0],to[1]-from[1]);
    const steps=Math.ceil(dist/1.5);
    for(let i=1;i<=steps;i++){
        sculpt(height,to.map((v,k)=>mix(from[k],v,i/steps)),sign*.45*dist/steps);
    }
}
