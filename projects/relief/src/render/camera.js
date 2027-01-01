import {mid,index,S} from '../world/terrain.js';

export const home=()=>({yaw:.57,pitch:.224,zoom:1,top:false});

export function camera(state,w,h){
    const {yaw,zoom,top}=state;
    const dist=148;
    const base=Math.min(w*.915,h*1.27);
    const pitch=top?Math.PI/2:Math.min(1.48,state.pitch+Math.max(0,.67-w/h)*.98);
    const c=Math.cos(yaw),s=Math.sin(yaw),p=Math.sin(pitch),q=Math.cos(pitch);
    const cy=h*(top ? .48 : .555);
    const focal=zoom*(top?Math.min(w*.99,h*.88):base);
    const horizon=top?-Infinity:cy-focal*p/q;

    function project(x,y,z){
        const v=s*x+c*z, depth=v*q+y*p, k=focal/(top?dist:dist-depth);
        return [w/2+k*(x*c-z*s),cy+k*(p*v-q*y),depth];
    }
    // Invert the projection along a ray in camera space. The first hit wins,
    // including mountains that rise above the horizon at a low camera angle.
    function pick(px,py,height){
        const dx=(px-w/2)/focal, dy=(py-cy)/focal;
        const radius=.95*mid;
        for(let depth=86;depth>=-70;depth-=.25){
            const k=top?dist:dist-depth;
            const y=depth*p-dy*k*q;
            if(y>45)continue;
            const u=dx*k,v=depth*q+dy*k*p;
            if(u*u+v*v>radius*radius)continue;
            const x=mid+c*u+s*v, z=mid-s*u+c*v;
            const a=Math.floor(x),b=Math.floor(z),i=index(a,b);
            const fx=x-a, fz=z-b;
            // Match the diagonal and sea clamp in mesh.js.
            const h00=Math.max(0,height[i]), h10=Math.max(0,height[i+1]);
            const h01=Math.max(0,height[i+S]), h11=Math.max(0,height[i+S+1]);
            const surface=fx+fz<=1
                ? h00*(1-fx-fz)+h10*fx+h01*fz
                : h11*(fx+fz-1)+h01*(1-fx)+h10*(1-fz);
            if(y<=surface){
                if(y<-.3)return null;
                return [x,z];
            }
        }
        return null;
    }
    return {w,h,cy,focal,horizon,yaw,pitch,top,c,s,p,q,dist,project,pick};
}
