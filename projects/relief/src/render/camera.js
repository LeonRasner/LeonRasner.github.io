import {mid,index,S,defaultArea} from '../world/terrain.js';

export const home=()=>({yaw:.57,pitch:.196,zoom:1,top:false});

export function camera(state,w,h,area=defaultArea){
    const {zoom,top}=state;
    const yaw=top?0:state.yaw;
    const dist=area*1.24;
    const base=Math.min(w*1.1,h*1.48);
    const pitch=top?Math.PI/2:Math.min(1.48,state.pitch+Math.max(0,.67-w/h)*.98);
    const c=Math.cos(yaw),s=Math.sin(yaw),p=Math.sin(pitch),q=Math.cos(pitch);
    const cy=h*(top ? .48 : .561);
    const focal=zoom*(top?Math.min(w*1.12,h*.86):base);
    const horizon=top?-Infinity:cy-focal*p/q;

    function project(x,y,z){
        const v=s*x+c*z, depth=v*q+y*p, k=focal/(top?dist:dist-depth);
        return [w/2+k*(x*c-z*s),cy+k*(p*v-q*y),depth];
    }
    // Invert the projection along a ray in camera space. The first hit wins,
    // including mountains that rise above the horizon at a low camera angle.
    function pick(px,py,height){
        const dx=(px-w/2)/focal, dy=(py-cy)/focal;
        const half=area/2;
        const extent=Math.ceil(Math.hypot(half,half,45));
        for(let depth=extent;depth>=-extent;depth-=.25){
            const k=top?dist:dist-depth;
            const y=depth*p-dy*k*q;
            if(y>45)continue;
            const u=dx*k,v=depth*q+dy*k*p;

            const x=mid+c*u+s*v, z=mid-s*u+c*v;
            if(Math.max(Math.abs(x-mid),Math.abs(z-mid))>half)continue;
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
    function seaPoint(px,py) {
        const t=(py-cy)/focal;
        if(!top && p+t*q<=0)return null;
        const v=top?t*dist:t*dist/(p+t*q);
        const u=(px-w/2)*(top?dist:dist-v*q)/focal;
        return [mid+c*u+s*v,mid-s*u+c*v];
    }
    return {w,h,cy,focal,horizon,yaw,pitch,top,c,s,p,q,dist,project,pick,seaPoint};
}
