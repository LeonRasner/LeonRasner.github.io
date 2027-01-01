import {palette,plantingSites} from '../world/vegetation.js';
import {drawTrees} from './trees.js';
import {randomStream,clamp,mix,smooth,mid,S,N,index,size} from '../world/terrain.js';

// Interleaved position, RGB, opacity. Reuse storage between sculpt updates.
export function meshBuilder(){
    let cachedWorld, sites;
    let vertices=new Float32Array(0);
    let used=0, opacity=1;
    function vertex(x,y,z,color,light){
        vertices[used++]=x-mid;vertices[used++]=y;vertices[used++]=z-mid;
        vertices[used++]=color[0]*light;vertices[used++]=color[1]*light;vertices[used++]=color[2]*light;vertices[used++]=opacity;
    }
    const rgbMix=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t,0,1)));

    return function mesh(world){
        const {height, seed, climate, area}=world;
        if(cachedWorld!==world){
            cachedWorld=world;
            sites=plantingSites(world);
            // At most two triangles per cell and thirteen per candidate tree.
            vertices=new Float32Array(7*(6*area*area+39*sites.length));
        }
        const [meadow,upland]=palette[climate];
        const start=mid-area/2, end=mid+area/2;
        const snowLine=area*(climate==='Summer'?.125:.099);
        const rockLine=area*.073;
        used=0;
        const roll=randomStream(seed+71), shade=new Float32Array(size), surface=height.map(h=>Math.max(0,h));
        for(let z=start;z<=end;z++)for(let x=start;x<=end;x++){
            const i=index(x,z), h=surface[i];
            if(!h){shade[i]=1;continue}
            let block=0;
            for(let d=1;d<=42&&d<=x&&z+d*.5<N;d++){
                block=Math.max(block,surface[index(x-d,z+Math.round(.5*d))]-h-d*.92);
            }
            shade[i]=1-.26*clamp(block*.32,0,1);
        }
        function face(i,j,k){
            const h=(height[i]+height[j]+height[k])/3;
            const tint=roll();
            if(h<=-6)return;
            let dx=surface[j]-surface[i], dz=surface[k]-surface[i];
            if(j<i){dx=-dx;dz=-dz}
            const slope=Math.hypot(dx,dz), sun=(1+.85*dx-.45*dz)/Math.sqrt(1+slope*slope);
            let light=(.70+.34*sun)*(shade[i]+shade[j]+shade[k])/3;
            let color;

            opacity=h<0?smooth(clamp(1+h/6,0,1)):1;
            if(h<0){
                color=h<-.48?rgbMix([104,175,169],[52,125,137],(-h-.48)/4):rgbMix([104,175,169],[218,231,207],1+h/.48);
                light=.975+tint*.05;
            }else if(h<.84)color=[222,201,158];
            else if(h>snowLine+tint*1.6+slope*1.3)color=[244,246,242];
            else if(h>rockLine+tint*2||slope>1.1+tint*.16){
                color=rgbMix([123,117,99],[158,156,150],h/23);
                if(h>18)color=rgbMix(color,[190,198,200],(h-18)/6);
            }else{
                const meadowLine=rockLine*.54;
                color=h<meadowLine?rgbMix(meadow,upland,h/meadowLine):rgbMix(upland,[153,157,106],(h-meadowLine)/meadowLine);
            }
            // Keep cool ambient light in the shadowed faces.
            if(h>=0)color=rgbMix(color,[123,146,170],(.94-light)*.48);
            for(const m of [i,j,k])vertex(m%S,surface[m],Math.floor(m/S),color,light);
        }
        for(let z=start;z<end;z++)for(let x=start;x<end;x++){
            const i=index(x,z);
            face(i,i+1,i+S);face(i+S+1,i+S,i+1);
        }

        opacity=1;
        drawTrees(world,sites,shade,vertex);
        return vertices.subarray(0,used);
    };
}
