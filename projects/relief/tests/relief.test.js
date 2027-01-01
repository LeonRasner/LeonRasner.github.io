import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,mid,index,S,size} from '../src/world/terrain.js';
import {influence,sculpt,stroke} from '../src/world/sculpt.js';
import {camera,home} from '../src/render/camera.js';
import {meshBuilder} from '../src/render/mesh.js';
import {controls} from '../src/controls.js';

test('seeded generation is deterministic and varies by seed',()=>{
    const world=createWorld(7284);
    assert.deepEqual(world.height,createWorld(7284).height);
    assert.notDeepEqual(world.height,createWorld(7563).height);
    assert.equal(world.surroundings,'ocean');
});

test('islands have land and a submerged outer ring across 30 seeds',()=>{
    for(let n=1000;n<1030;n++){
        const {height}=createWorld(n);
        assert.equal(height.length,size);
        assert.ok(height.some(y=>y>1));
        for(let i=0;i<size;i++){
            assert.ok(Number.isFinite(height[i]));
            if(influence(i%S,Math.floor(i/S))===0)assert.equal(height[i],-8);
        }
    }
});

test('sculpting tapers and cannot expose the edge, even after repeated passes',()=>{
    const {height,initial}=createWorld(25);
    for(let i=0;i<80;i++)sculpt(height,[mid,4],10);
    assert.equal(height[index(mid,3)],-8);
    assert.ok(influence(mid,8)<influence(mid,14));
    assert.ok(height[index(mid,10)]>initial[index(mid,10)]);
    assert.equal(height[index(mid,mid)],initial[index(mid,mid)]);
});

test('a sparse drag remains continuous and can be reversed',()=>{
    const grid=new Float32Array(size);
    stroke(grid,[50,50],[100,50],1);
    for(let i=50;i<=100;i++)assert.ok(grid[index(i,50)]>0);
    stroke(grid,[50,50],[100,50],-1);
    assert.ok(grid.every(y=>Math.abs(y)<1e-5));
});

test('both cameras pick projected ground at desktop and mobile sizes',()=>{
    const grid=new Float32Array(size);
    for(const [w,h] of [[1363,936],[390,844],[844,390]]){
        for(const top of [true,false]){
            const cam=camera({...home(),top},w,h);
            for(const [x,z] of [[0,0],[24,-18],[-30,15]]){
                const [u,v]=cam.project(x,0,z);
                const [a,b]=cam.pick(u,v,grid);
                assert.ok(Math.hypot(a-mid-x,b-mid-z)<.4);
            }
            assert.equal(cam.pick(0,0,grid),null);
        }
    }
});

test('mesh is finite, repeatable and fades out before the storage boundary',()=>{
    const mesh=meshBuilder(),world=createWorld(7284),a=mesh(world).slice();
    assert.deepEqual(a,mesh(world));
    assert.equal(a.length%21,0);
    assert.ok(a.length>0&&a.every(Number.isFinite));
    for(let j=0;j<a.length;j+=7)assert.ok(Math.hypot(a[j],a[j+2])<mid);
});

test('a second finger cancels the tentative brush stroke before pinch zoom',()=>{
    const el={style:{},setPointerCapture(){}};
    const log=[];
    const busy=controls(el,{
        tool:()=> 'raise',begin:()=>[1],cancel:()=>log.push('cancel'),
        zoom:f=>log.push(f),rotate:(_,__,pinch)=>log.push(pinch),hover:()=>{}
    });
    const finger=(pointerId,clientX)=>({pointerId,clientX,clientY:100});
    el.onpointerdown(finger(1,50));
    el.onpointerdown(finger(2,150));
    el.onpointermove(finger(2,200));
    el.onpointerup(finger(2,200));
    el.onpointermove(finger(1,70));
    el.onpointerup(finger(1,70));
    assert.equal(busy(),false);
    assert.deepEqual(log,['cancel',1.5,true]);
});
