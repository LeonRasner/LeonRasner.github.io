import {randomStream,noiseField,clamp,mix,smooth,mid,S,N,index,size} from '../world/terrain.js';

// Interleaved position, RGB, opacity. Reuse storage between sculpt updates.
export function meshBuilder(){
    const vertices=new Float32Array(7*(6*N*N+18*5500));
    let used=0, opacity=1;
    function vertex(x,y,z,color,light){
        vertices[used++]=x-mid;vertices[used++]=y;vertices[used++]=z-mid;
        vertices[used++]=color[0]*light;vertices[used++]=color[1]*light;vertices[used++]=color[2]*light;vertices[used++]=opacity;
    }
    const rgbMix=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t,0,1)));

    return function mesh({height,seed}){
        used=0;
        const roll=randomStream(seed+71), shade=new Float32Array(size), surface=height.map(h=>Math.max(0,h));
        for(let z=0;z<S;z++)for(let x=0;x<S;x++){
            const i=index(x,z), h=surface[i];
            let block=0;
            for(let d=1;d<=42&&d<=x&&z+d*.5<N;d++){
                block=Math.max(block,surface[index(x-d,z+Math.round(.5*d))]-h-d*.92);
            }
            shade[i]=1-.26*clamp(block*.32,0,1);
        }
        function face(i,j,k){
            const h=(height[i]+height[j]+height[k])/3;
            let dx=surface[j]-surface[i], dz=surface[k]-surface[i];
            if(j<i){dx=-dx;dz=-dz}
            const slope=Math.hypot(dx,dz), sun=(1+.85*dx-.45*dz)/Math.sqrt(1+slope*slope);
            let light=(.70+.34*sun)*(shade[i]+shade[j]+shade[k])/3;
            let color;
            const tint=roll();

            if(h<=-6)return;
            opacity=h<0?smooth(clamp(1+h/6,0,1)):1;
            if(h<0){
                color=h<-.48?rgbMix([104,175,169],[52,125,137],(-h-.48)/4):rgbMix([104,175,169],[218,231,207],1+h/.48);
                light=.975+tint*.05;
            }else if(h<.84)color=[222,201,158];
            else if(h>20+tint*2+slope*1.45)color=[244,246,242];
            else if(h>14+tint*2||slope>1.16){
                color=rgbMix([123,117,99],[158,156,150],h/23);
                if(h>18)color=rgbMix(color,[190,198,200],(h-18)/6);
            }else{
                color=h<7?rgbMix([169,177,106],[100,143,87],h/7):rgbMix([100,143,87],[158,157,102],(h-7)/7);
            }
            // Keep cool ambient light in the shadowed faces.
            if(h>=0)color=rgbMix(color,[123,146,170],(.94-light)*.48);
            for(const m of [i,j,k])vertex(m%S,surface[m],Math.floor(m/S),color,light);
        }
        for(let z=0;z<N;z++)for(let x=0;x<N;x++){
            const i=index(x,z);
            face(i,i+1,i+S);face(i+S+1,i+S,i+1);
        }

        opacity=1;
        const forest=noiseField(seed+50);
        for(let n=0;n<5500;n++){
            const x=1+Math.floor(roll()*(N-2)),z=1+Math.floor(roll()*(N-2)),i=index(x,z),y=height[i];
            const t=1.6+roll()*2.2,r=t*.245, color=rgbMix([30,75,63],[79,122,78],roll());
            if(y<1.7||y>11||forest(x/11,z/11)<.13||Math.abs(height[i+1]-y)>.66)continue;
            for(let j=0;j<5;j++){
                const a=j*1.256637,b=(j+1)*1.256637,light=(.88-.34*Math.cos(a+.6))*shade[i];
                vertex(x,y+t,z,color,light);
                for(const f of [a,b])vertex(x+r*Math.cos(f),y-.26,z+r*Math.sin(f),color,light);
            }
            const shadow=[59,96,60];
            vertex(x-r,y+.05,z-r,shadow,1);vertex(x,y+.05,z+r,shadow,1);vertex(x+t*.95,y+.05,z-r,shadow,1);
        }

        return vertices.subarray(0,used);
    };
}
