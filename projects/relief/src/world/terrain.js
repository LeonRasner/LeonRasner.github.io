// World coordinates use grid units. Zero elevation is sea level.
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const N=144, S=N+1, mid=N/2, size=S*S, index=(x,z)=>z*S+x;
export function randomStream(seed){
    let n=seed;
    return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
export const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
export function noiseField(seed){
    const roll=randomStream(seed), a=Float32Array.from({length:65536},()=>roll()*2-1);
    const get=(x,y)=>a[(x&255)+((y&255)<<8)];
    return (x,y)=>{
        const i=Math.floor(x), j=Math.floor(y), u=smooth(x-i),v=smooth(y-j);
        return mix(mix(get(i,j),get(i+1,j),u),mix(get(i,j+1),get(i+1,j+1),u),v);
    };
}

// Terrain types supply the generator and the surroundings used by the renderer.
export const terrains = {
    island: {generate: island, surroundings:'ocean'}
};

export function createWorld(seed,type='island'){
    const terrain=terrains[type];
    const height=terrain.generate(seed);
    return {seed,type,surroundings:terrain.surroundings,height,initial:height.slice()};
}

function island(seed){
    const height=new Float32Array(size);
    const noise=noiseField(seed), roll=randomStream(seed+95);
    const theta=roll()*Math.PI, c=Math.cos(theta),s=Math.sin(theta);
    for(let z=0;z<S;z++)for(let x=0;x<S;x++){
        const u=(x-mid)/mid, v=(z-mid)/mid;
        const a=u*c-v*s+.14*noise(u*3+9,v*3), b=v*c+u*s+.14*noise(u*3,v*3+9);
        const d=Math.hypot(a*.91,b*1.1);
        let h=11-15*d+5*noise(a*3+40,b*3)+2.5*noise(a*6,b*6)+1.2*noise(a*13,b*13)+.6*noise(a*27,b*27);
        const ridge=Math.max(0,1-Math.abs(b+.11*Math.sin(7*a))*2.35-a*a*1.7);
        h+=ridge*(20+9*noise(a*5+17,b*4)+5*noise(a*10,b*10+5)+2*noise(a*23,b*23));
        const coast=smooth(clamp((Math.hypot(u,v)-.70)/.25,0,1));
        height[index(x,z)]=Math.max(-8,mix(h,-8,coast));

    }
    return height;
}
