import {hash, randomStream, noiseField, index, S, mid} from './terrain.js';

// Meadow, upland, broadleaf and pine colours in sRGB.
export const palette = {
    Evergreen: [[161,180,99],[87,138,88],[[116,161,70],[80,139,73],[167,183,74]],[29,93,76]],
    Summer:    [[187,192,101],[108,148,72],[[77,143,69],[124,162,65],[176,188,82]],[34,100,77]],
    Autumn:    [[194,166,92],[140,137,77],[[200,78,43],[225,131,39],[245,188,58]],[47,100,79]],
    Spring:    [[171,197,101],[89,154,88],[[229,143,147],[251,197,187],[116,171,74]],[34,112,89]]
};

// The seed fixes every possible site before checking the local terrain.
// An edit can remove a grove without moving any of the other trees.
export function plantingSites({seed, area, climate}) {
    const rand = randomStream(hash(seed+315)), forest = noiseField(hash(seed+51));
    const sites=[];
    const spacing=2.06, half=area/2;
    const density=rand()*.28-.16;
    for(let b=mid-half+1; b<mid+half-1; b+=spacing){
        for(let a=mid-half+1; a<mid+half-1; a+=spacing){
            const x=Math.round(a+rand()*1.4),z=Math.round(b+rand()*1.4);
            const patch=forest(x/14,z/14)+.46*forest(x/5,z/5);
            if(patch+density < rand()*.6-.27)continue;
            const conifer=forest(x/23+4,z/23+2)+rand()*.45 < (climate==='Evergreen'?.59:.04);
            sites.push({
                x,z,i:index(x,z),conifer,
                size:2.1+rand()*2.9,
                species:Math.floor(rand()*3),
                light:.82+rand()*.32,
                tolerance:.47+rand()*.43
            });
        }
    }
    return sites;
}

export function treeAt({height,area},site) {
    const i=site.i, y=height[i];
    if(y<1.1 || y>area*.083)return null;
    const slope=Math.max(Math.abs(height[i+1]-height[i-1]),Math.abs(height[i+S]-height[i-S]))/2;
    if(slope>site.tolerance)return null;
    return site.conifer || y>area*.045 ? 'pine' : 'broadleaf';
}
