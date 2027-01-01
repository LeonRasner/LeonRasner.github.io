import {palette, treeAt} from '../world/vegetation.js';

const ring=Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI*.4),Math.sin(i*Math.PI*.4)]);
const sun=[.78,.98,1.14,.91,.68];
const bark=[101,75,47], shadow=[54,95,58];

export function drawTrees(world, sites, shade, vertex) {
    const [, ,leaves, pine]=palette[world.climate];
    for(const site of sites) {
        const kind=treeAt(world,site);
        if(!kind)continue;
        const {x,z,i,size,species}=site, y=world.height[i];
        const ambient=shade[i], light=ambient*site.light;
        const r=size*(kind==='pine'?.245:.34);

        // A short footprint follows the nearby ground.
        vertex(x-r,y+.05,z-r*.45,shadow,ambient);
        vertex(x,y+.05,z+r,shadow,ambient);
        vertex(x+size*.74,y+.05,z-r,shadow,ambient);
        if(kind==='pine'){
            for(let f=0;f<5;f++){
                const [u,v]=ring[f],[a,b]=ring[f+1];
                for(let tier=0;tier<2;tier++){
                    const base=y+size*(tier?.33:-.035);
                    const width=tier?r*.8:r;
                    const l=light*sun[f]*(tier?1.12:.9);
                    vertex(x,y+size*(tier?1:.72),z,pine,l);
                    vertex(x+u*width,base,z+v*width,pine,l);
                    vertex(x+a*width,base,z+b*width,pine,l);
                }
            }
        }else{
            for(let f=0;f<2;f++){
                const d=f?.18:0;
                vertex(x-d,y-.34,z-.18+d,bark,ambient);
                vertex(x+d,y-.34,z+.18-d,bark,ambient);
                vertex(x,y+size*.85,z,bark,ambient);
            }
            const color=leaves[species];
            const base=y+size*.28, belt=y+size*.56;
            for(let f=0;f<5;f++){
                const [u,v]=ring[f],[a,b]=ring[f+1];
                const l=light*sun[f];
                vertex(x+.12,y+size*.91,z,color,l*1.14);
                vertex(x+u*r,belt,z+v*r,color,l*1.14);
                vertex(x+a*r,belt,z+b*r,color,l*1.14);
                vertex(x,base,z,color,l*.79);
                vertex(x+u*r,belt,z+v*r,color,l*.79);
                vertex(x+a*r,belt,z+b*r,color,l*.79);
            }
        }
    }
}
