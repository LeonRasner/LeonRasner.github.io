import {identity} from './terrain.js';

export function nextSeed(current, random=Math.random) {
    const last=current && identity(current);
    let seed;
    for(let i=0;i<32;i++) {
        seed=1+Math.floor(random()*999999);
        const choice=identity(seed);
        if(!last || (choice.profile!==last.profile && choice.climate!==last.climate))return seed;
    }
    return seed===current ? current%999999+1 : seed;
}
