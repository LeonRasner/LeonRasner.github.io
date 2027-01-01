// Render the actual terrain with the software path. Write a small RGBA PNG.
import {createWorld} from '../src/world/terrain.js';
import {meshBuilder} from '../src/render/mesh.js';
import {renderer} from '../src/render/renderer.js';
import {camera,home} from '../src/render/camera.js';
import {writeFileSync} from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';

const width=320, height=176;
const world=createWorld(17);
const view=camera({...home(),pitch:.29,zoom:1.26},width,height);
const surface={
    width,height,
    getContext(type){return type==='webgl'?null:this},
    createImageData(){return {data:new Uint8ClampedArray(width*height*4)}},
    putImageData({data}){
        const pixels=Buffer.alloc(height*(1+4*width));
        for(let y=0;y<height;y++) {
            pixels.set(data.subarray(y*width*4,(y+1)*width*4),1+y*(1+width*4));
        }
        const bytes=Buffer.concat([
            Buffer.from('89504e470d0a1a0a','hex'),
            chunk('IHDR',Buffer.concat([int(width),int(height),Buffer.from([8,6,0,0,0])])),
            chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))
        ]);
        writeFileSync(new URL('../assets/thumbnail.png',import.meta.url),bytes);
    }
};
function int(n){const data=Buffer.alloc(4);data.writeUInt32BE(n);return data}
function chunk(type,data) {
    const body=Buffer.concat([Buffer.from(type),data]);
    return Buffer.concat([int(data.length),body,int(crc32(body))]);
}
renderer(surface)(view,meshBuilder()(world));
