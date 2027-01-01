import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,mid,index,S,size,profiles,identity,areas,randomStream} from '../src/world/terrain.js';
import {influence,sculpt,stroke} from '../src/world/sculpt.js';
import {camera,home} from '../src/render/camera.js';
import {meshBuilder} from '../src/render/mesh.js';
import {treeAt,plantingSites} from '../src/world/vegetation.js';
import {nextSeed} from '../src/world/seeds.js';
import {boundaryOpacity} from '../src/render/overlay.js';
import {controls} from '../src/controls.js';

test('seeded generation is deterministic and varies by seed',()=>{
    const world=createWorld(7284);
    assert.deepEqual(world.height,createWorld(7284).height);
    assert.notDeepEqual(world.height,createWorld(7563).height);
    assert.equal(world.surroundings,'ocean');
});

test('islands have land and a submerged perimeter across 30 seeds',()=>{
    for(let n=1000;n<1030;n++){
        const area=areas[n%3];
        const {height}=createWorld(n,"island",area);
        assert.equal(height.length,size);
        assert.ok(height.some(y=>y>1));
        for(let i=0;i<size;i++){
            assert.ok(Number.isFinite(height[i]));
            if(influence(i%S,Math.floor(i/S),area)===0)assert.equal(height[i],-8);
        }
    }
});

test('sculpting tapers and cannot expose the edge, even after repeated passes',()=>{
    for(const area of areas){
        const {height,initial}=createWorld(25,'island',area);
        const edge=mid-area/2;
        for(let i=0;i<80;i++)sculpt(height,[mid,edge+4],10,area);
        assert.equal(height[index(mid,edge)],-8);
        assert.ok(influence(mid,edge+3,area)<influence(mid,edge+8,area));
        assert.ok(height[index(mid,edge+10)]>initial[index(mid,edge+10)]);
        assert.equal(height[index(mid,mid)],initial[index(mid,mid)]);
    }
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
        for(const area of areas)for(const top of [true,false]){
            const cam=camera({...home(),top},w,h,area);
            for(const [x,z] of [[0,0],[24,-18],[-30,15]]){
                const [u,v]=cam.project(x,0,z);
                const [a,b]=cam.pick(u,v,grid);
                const sea=cam.seaPoint(u,v);
                assert.ok(Math.hypot(sea[0]-mid-x,sea[1]-mid-z)<.001);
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
    const el={getBoundingClientRect:()=>({left:0,top:41}),style:{},setPointerCapture(){}};
    const log=[];
    const busy=controls(el,{
        tool:()=> 'raise',begin:p=>{assert.deepEqual(p,[50,59]);return [1]},cancel:()=>log.push('cancel'),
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

test('a stream of new islands changes both profile and vegetation palette',()=>{
    const rng=randomStream(932), forms=new Set(), climates=new Set();
    let seed=nextSeed(undefined,rng);
    for(let i=0;i<100;i++){
        const a=identity(seed);
        seed=nextSeed(seed,rng);
        const b=identity(seed);
        assert.notEqual(a.profile,b.profile);
        assert.notEqual(a.climate,b.climate);
        forms.add(a.profile);
        climates.add(a.climate);
    }
    assert.deepEqual(forms,new Set(profiles));
    assert.equal(climates.size,4);
});

test('island settings accept reproducible combinations and reject invalid inputs',()=>{
    const small=createWorld(1,'island',144), large=createWorld(1,'island',232);
    assert.equal(small.name,large.name);
    assert.notDeepEqual(small.height,large.height);
    assert.throws(()=>createWorld(0), RangeError);
    assert.throws(()=>createWorld(1000000), RangeError);
    assert.throws(()=>createWorld(42,'island',260), RangeError);
});

test('the guide fades inside and outside every side of the square',()=>{
    for(const area of areas){
        const h=area/2;
        for(const [x,z] of [[-1,0],[1,0],[0,-1],[0,1],[1,1]]){
            const alpha=d=>boundaryOpacity([mid+x*d,mid+z*d],area);
            assert.equal(alpha(0),0);
            assert.ok(alpha(h)>alpha(h-10) && alpha(h-10)>0);
            assert.ok(alpha(h+5)<alpha(h));
            assert.equal(alpha(h+12),0);
        }
    }
});

test('trees obey slope, altitude and local edits without shifting distant sites',()=>{
    const w=createWorld(17), sites=plantingSites(w);
    const trees=sites.filter(s=>treeAt(w,s));
    assert.ok(trees.length>100);
    assert.deepEqual(new Set(trees.map(s=>treeAt(w,s))),new Set(['pine','broadleaf']));
    const tree=trees[0], far=trees.find(s=>s.z>tree.z+15);
    const kind=treeAt(w,far);
    w.height[tree.i+1]=45;
    assert.equal(treeAt(w,tree),null);
    w.height[tree.i+1]=w.initial[tree.i+1];
    w.height[tree.i]=0;
    assert.equal(treeAt(w,tree),null);
    w.height[tree.i]=39;
    assert.equal(treeAt(w,tree),null);
    assert.equal(treeAt(w,far),kind);
    assert.deepEqual(plantingSites(w),sites);
});

test('corner edits work in the new square without revealing its outermost row',()=>{
    const world=createWorld(6), end=mid+world.area/2;
    const corner=end-12;
    const cam=camera({...home(),top:true},800,700);
    const [u,v]=cam.project(corner-mid,0,corner-mid);
    assert.ok(cam.pick(u,v,world.height));
    for(let i=0;i<5;i++)sculpt(world.height,[corner,corner],3);
    assert.ok(world.height[index(corner,corner)]>0);
    assert.equal(world.height[index(end,end)],-8);
});
