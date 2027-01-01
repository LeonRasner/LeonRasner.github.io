export function renderer(scene){
    const gl=scene.getContext('webgl',{antialias:true,alpha:true});
    if(!gl)return (cam,data)=>software(scene,cam,data);
    const program=gl.createProgram();
    function shader(type,source){
        const sh=gl.createShader(type);
        gl.shaderSource(sh,source);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(program,sh);
    }
    shader(gl.VERTEX_SHADER,`
        attribute vec3 pos;
        attribute vec4 color;
        uniform vec2 lens;
        varying lowp vec4 tint;
        uniform vec4 view;
        uniform vec3 screen;
        void main(){
            float x=pos.x*view.x-pos.z*view.y;
            float z=pos.x*view.y+pos.z*view.x;
            float y=pos.y*view.w-z*view.z;
            float depth=z*view.w+pos.y*view.z;
            float w=lens.x-depth*lens.y;
            gl_Position=vec4(x*screen.x,y*screen.y+screen.z*w,-depth*.25,w);
            tint=vec4(color.rgb/255.,color.a);
        }`);
    shader(gl.FRAGMENT_SHADER,`
        varying lowp vec4 tint;
        void main(){gl_FragColor=vec4(tint.rgb*tint.a,tint.a);}`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    for(const [name,offset] of [['pos',0],['color',12]]){
        const loc=gl.getAttribLocation(program,name);
        gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,offset?4:3,gl.FLOAT,false,28,offset);
    }
    const view=gl.getUniformLocation(program,'view'),screen=gl.getUniformLocation(program,'screen');
    const lens=gl.getUniformLocation(program,'lens');
    return ({c,s,p,q,focal,w,h,cy,top,dist},data,changed)=>{
        gl.uniform2f(lens,dist,top?0:1);
        gl.viewport(0,0,scene.width,scene.height);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        if(changed)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
        gl.uniform4f(view,c,s,p,q);
        gl.uniform3f(screen,2*focal/w,2*focal/h,1-2*cy/h);
        gl.drawArrays(gl.TRIANGLES,0,data.length/7);
    };
}
// Simple depth-buffered fallback for browsers with hardware acceleration disabled.
function software(scene,{project,w:width,top,dist},vertices){
    const ratio=scene.width/width;
    const ctx=scene.getContext('2d'), w=scene.width,h=scene.height,frame=ctx.createImageData(w,h);
    const buf=frame.data,depth=new Float32Array(w*h).fill(-Infinity), v=vertices;
    function pt(i){
        const x=v[i],y=v[i+1],z=v[i+2], [u,t,d]=project(x,y,z);
        return [u*ratio,t*ratio,top?d:d/(dist-d)];
    }
    for(let i=0;i<v.length;i+=21){
        const [ax,ay,az]=pt(i),[bx,by,bz]=pt(i+7),[cx,cy,cz]=pt(i+14);
        const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
        if(Math.abs(area)<.00001)continue;
        const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.max(ax,bx,cx));
        const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.max(ay,by,cy));
        for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
            const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/area;
            const t=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/area;
            if(u<-.00001||t<-.00001||u+t>1.00001)continue;
            const d=az+(bz-az)*u+(cz-az)*t,j=y*w+x;
            if(depth[j]>=d)continue;
            depth[j]=d;
            buf[j*4]=v[i+3];buf[j*4+1]=v[i+4];buf[j*4+2]=v[i+5];buf[j*4+3]=255*v[i+6];
        }
    }
    ctx.putImageData(frame,0,0);
}
