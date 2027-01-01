// World coordinates use grid units. Zero elevation is sea level.
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const N=240, S=N+1, mid=N/2, size=S*S, index=(x,z)=>z*S+x;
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

export const areas = [144, 192, 232];
export const defaultArea = 192;
export const profiles = ['Alpine', 'Caldera', 'Archipelago', 'Highlands', 'Twin peaks'];

// Mix adjacent seeds before choosing the dominant shape, orientation and climate.
export function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return (n ^ (n >>> 16)) >>> 0;
}

export function identity(seed) {
    const roll = randomStream(hash(seed));
    const pick = list => list[Math.floor(roll() * list.length)];
    const profile = pick(profiles);
    const climate = pick(['Evergreen', 'Autumn', 'Spring', 'Summer']);
    const first = pick(['Fern','Amber','Silver','Oak','Raven','Moss','Pine','Cloud','Rose','Birch','Fox','Ember','Mist','Alder','Ash','Ivy','Willow','Sun']);
    const last = pick(['haven','wick','mere','fall','reach','holm','ford','water','wood','vale','crest','cliff']);
    return { profile, climate, name: first + last };
}

export const terrains = {
    island: {generate: island, surroundings:'ocean'}
};

export function createWorld(seed, type='island', area=defaultArea) {
    if (!areas.includes(area) || !Number.isInteger(seed) || seed<1 || seed>999999)
        throw new RangeError('Check seed and area');
    const terrain = terrains[type];
    const info = identity(seed);
    const height = terrain.generate(seed, area, info.profile);
    return {seed, type, area, ...info, surroundings:terrain.surroundings, height, initial:height.slice()};
}

// Each field returns signed coastal elevation and a separate relief weight.
// The latter governs how much of the ridged detail reaches the surface.
function landform(profile, random) {
    const bend = random() * 6.28;
    const spread = .91 + .14 * random();
    const aspect = .65 + .22 * random();
    const bumps = Array.from({length:7}, (_,i) => {
        const angle = i * 2.4 + bend, d = i ? .42 + random()*.31 : 0;
        return [d*Math.cos(angle), d*Math.sin(angle), i ? .18+random()*.2 : .38];
    });
    switch (profile) {
        case 'Caldera':
            return (x,z) => {
                const r = Math.hypot(x,z*1.09);
                const wall = Math.abs(r - .54*spread);
                const breach = Math.max(0, x-.19) * Math.max(0,1-Math.abs(z)*3);
                const weight = Math.max(0,1-wall*4.8) * (.64-.55*x);
                return [10-36*wall-50*breach, weight];
            };
        case 'Archipelago':
            return (x,z) => {
                let peak = -2;
                for (const [a,b,r] of bumps) {
                    const d = Math.hypot(x-a,(z-b)*1.23);
                    peak = Math.max(peak,r-d);
                }
                return [peak*31,Math.max(0,peak-.03)*2.5];
            };
        case 'Twin peaks':
            return (x,z) => {
                const d = Math.hypot(Math.abs(x)-.38*spread, (z+.12*Math.sin(5*x))*1.12);
                return [11-22*d,Math.max(0,1.15-d*2.9)];
            };
        case 'Highlands':
            return (x,z) => {
                const d = Math.hypot(x*.94,(z-.12*Math.sin(4*x+bend))/aspect);
                return [10-15*d,.45*Math.max(0,1-d)];
            };
        default:
            return (x,z) => {
                const d = Math.hypot(x*.95,z*1.14);
                const spine = Math.abs(z+.13*Math.sin(6*x+bend));
                return [11-16*d, Math.max(0,1.2-spine*2.6-Math.abs(x)*1.36)];
            };
    }
}

function island(seed, area, profile) {
    const height = new Float32Array(size).fill(-8);
    const random = randomStream(hash(seed+79)), noise = noiseField(hash(seed+3));
    const theta = random()*Math.PI*2, c=Math.cos(theta), s=Math.sin(theta);
    const shape = landform(profile,random);
    const half = area/2;
    const scale = area/192;
    const strength = 21+random()*11;
    const warp = .105+.085*random();
    for(let z=mid-half; z<=mid+half; z++) {
        for(let x=mid-half; x<=mid+half; x++) {
            const u=(x-mid)/half, v=(z-mid)/half;
            const a=u*c-v*s+warp*noise(u*2.6+9,v*2.6)+.045*noise(u*8,v*8);
            const b=v*c+u*s+warp*noise(u*2.6,v*2.6+9)+.045*noise(u*8+9,v*8);
            const [base,ridge]=shape(a,b);
            const low=noise(a*3+40,b*3);
            const detail=noise(a*7,b*7)+.42*noise(a*15,b*15)+.18*noise(a*34,b*34);
            const crags=1-Math.abs(noise(a*5+19,b*5+.6*low));
            const value=base+4.4*low+2.35*detail+ridge*strength*(.21+.79*crags*crags);
            const fade=smooth(clamp((Math.hypot(u,v)-.76)/.215,0,1));
            const elevation=clamp(value*(value>0?scale:1),-8,45);
            height[index(x,z)]=mix(elevation,-8,fade);
        }
    }
    return height;
}
