import {randomStream,clamp} from '../world/terrain.js';

// Procedural skybox. Project the sky and sea at infinity into a background
// canvas so both renderers share the same horizon, fog and sun.
export function environment(ctx,cam,surroundings){
    if(surroundings!=='ocean')throw Error('Missing environment: '+surroundings);
    const {w,h,horizon,yaw,focal}=cam;
    const line=Math.max(-h,horizon);
    const sunX=w*.5+Math.tan(clamp(yaw-.82-Math.round((yaw-.82)/(2*Math.PI))*Math.PI*2,-1.45,1.45))*focal;
    const sunY=line-focal*.087;
    function gradient(y,end,stops){
        const grad=ctx.createLinearGradient(0,y,0,end);
        for(const [at,color] of stops)grad.addColorStop(at,color);
        ctx.fillStyle=grad;
        ctx.fillRect(0,y,w,end-y+1);
    }
    if(line>0){
        gradient(line-Math.max(line,h*.32),line,[[0,'#548bad'],[.53,'#a1cbd9'],[.9,'#f1e4cb'],[1,'#eee8d8']]);
        const r=Math.min(w,h)*.039;
        const glow=ctx.createRadialGradient(sunX,sunY,0,sunX,sunY,r*7);
        glow.addColorStop(0,'#fff9cf');glow.addColorStop(.28,'#ffe7b991');glow.addColorStop(1,'#ffecbd00');
        ctx.fillStyle=glow;ctx.fillRect(0,0,w,line);
        ctx.fillStyle='#fffee9';ctx.beginPath();ctx.arc(sunX,sunY,r,0,Math.PI*2);ctx.fill();
        // Distant, translucent banks of cloud.
        const rand=randomStream(138);
        for(let i=0;i<24;i++){
            const angle=rand()*Math.PI*2+yaw;
            const x=w/2+Math.sin(angle)*focal, y=line-focal*(.018+rand()*.19);
            const size=focal*(.028+rand()*.075);
            if(Math.cos(angle)<0 || y<0)continue;
            ctx.fillStyle='rgba(255,255,242,.23)';
            ctx.beginPath();
            ctx.moveTo(x-size,y);
            ctx.bezierCurveTo(x-size*.6,y-size*.01,x-size*.53,y-size*.19,x-size*.3,y-size*.12);
            ctx.bezierCurveTo(x,y-size*.4,x+size*.1,y-size*.13,x+size*.3,y-size*.09);
            ctx.quadraticCurveTo(x+size*.57,y-size*.11,x+size,y);
            ctx.fill();
        }
    }
    gradient(line,h,[[0,'#ede7d7'],[.04,'#c7d9d4'],[.14,'#89b7bc'],[.39,'#568f9c'],[.72,'#3b7989'],[1,'#316477']]);
    const rand=randomStream(47);
    for(let i=0;i<1900;i++){
        const d=rand(), y=line+d*(h-line),x=rand()*w;
        if(y<0)continue;
        const glint=rand()<.8&&Math.abs(x-sunX)<w*(.025+rand()*.13)*(.5+d)&&line>0;
        ctx.fillStyle=glint?'#fff5cd85':i%3?'#d7f0e229':'#15445a19';
        const len=(3+rand()*19)*(.35+d);
        ctx.beginPath();ctx.moveTo(x-len,y);ctx.lineTo(x,y-(.4+d*1.4));ctx.lineTo(x+len*.6,y);ctx.fill();
    }
}
