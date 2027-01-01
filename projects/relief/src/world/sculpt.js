import {N,mid,index,clamp,smooth,mix,defaultArea} from './terrain.js';

export const radius=9;
export const edgeDistance=(x,z,area)=>area/2-Math.max(Math.abs(x-mid),Math.abs(z-mid));
export const influence=(x,z,area=defaultArea)=>smooth(clamp(edgeDistance(x,z,area)/8,0,1));

export function sculpt(height,[cx,cz],strength,area=defaultArea) {
    for(let z=Math.max(1,Math.floor(cz-radius));z<=Math.min(N-1,cz+radius);z++)
    for(let x=Math.max(1,Math.floor(cx-radius));x<=Math.min(N-1,cx+radius);x++) {
        const i=index(x,z), f=1-((x-cx)**2+(z-cz)**2)/(radius*radius);
        if(f<=0)continue;
        const weight=influence(x,z,area);
        if(!weight)continue;
        const cap=mix(-8,45,weight);
        height[i]=clamp(height[i]+strength*f*f*weight,-9,Math.max(cap,height[i]));
    }
}

export function stroke(height,from,to,sign,area=defaultArea) {
    if(!from)return sculpt(height,to,2.7*sign,area);
    const dist=Math.hypot(to[0]-from[0],to[1]-from[1]);
    const steps=Math.ceil(dist/1.5);
    for(let i=1;i<=steps;i++){
        sculpt(height,to.map((v,k)=>mix(from[k],v,i/steps)),sign*.52*dist/steps,area);
    }
}
