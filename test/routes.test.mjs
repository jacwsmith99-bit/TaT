import test from 'node:test';
import assert from 'node:assert/strict';
import {cities,district,modes,gates,plan,localPath,distance,wrap} from '../src/network.mjs';
import {fresh,quote,offers,progress,start,resolve,buy,demo} from '../src/game.mjs';

test('Only legal local edges can be used, including after a hike',()=>{
  for(const id in cities){
    const d=district(id);
    for(const key in d.nodes){
      for(const vehicle of [0,1,2,3,4]){
        const s=fresh(id);s.pos.key=key;s.mode=vehicle;
        assert.ok(offers(s).length>0);
        for(const target in d.nodes){
          const path=plan(s.pos,vehicle,target);
          if(!path)continue;
          let stop=key;
          for(const l of path){
            assert.equal(l.from,stop);
            assert.ok(d.edges.some(e=>e.kind===l.kind&&([e.a,e.b].includes(stop)&&[e.a,e.b].includes(l.to))));
            if(l.vehicle>=2)assert.equal(l.kind,'road');
            stop=l.to;
          }
          assert.equal(stop,target);
          assert.equal(path.at(-1).vehicle,vehicle);
        }
      }
    }
  }
  assert.equal(localPath('PDX','Center','Hill',3),null);
  assert.equal(plan(fresh().pos,3,'Hill'),null);
  assert.equal(plan(fresh().pos,5,'Station'),null);
  assert.equal(plan(fresh().pos,9,'Airport'),null);
});
test('Intercity travel requires the right terminals and connected services',()=>{
  for(const id in cities)for(const to in cities)for(const m of modes){
    const path=plan({id,key:'Grove'},m.id,to,true);
    const allowed=m.net==='air'?id!==to:m.id!==2&&cities[id].links.some(l=>l.to===to&&l.net===m.net);
    assert.equal(Boolean(path),allowed);
    if(!path)continue;
    const main=path.at(-1);
    assert.equal(main.kind,m.net);
    assert.equal(main.from,gates[m.net]);
    assert.equal(main.to,gates[m.net]);
    assert.equal(path.at(-2).to,main.from);
    assert.ok(district(id).nodes[main.from]&&district(to).nodes[main.to]);
    assert.ok(path.slice(0,-1).every(l=>l.vehicle===0||(l.kind==='road'&&m.net==='road')));
    assert.ok(distance(cities[to].xy,main.points.at(-1))<.01);
    assert.ok(main.km>0);
  }
});
test('120 seconds is a hard floor, even with 100 speed upgrades',()=>{
  for(const id in cities)for(const mode of modes){
    const s=fresh(id);s.mode=mode.id;s.up[0]=100;
    for(const t of offers(s)){
      assert.ok(t.seconds>=120);
      assert.ok(Math.abs(t.legs.reduce((n,l)=>n+l.sec,0)-t.seconds)<1e-6);
      const atEnd=progress({...t,time:0},t.seconds*1000+1);
      assert.equal(atEnd.left,0);assert.ok(Math.abs(atEnd.km-t.km)<.01);
    }
  }
});
test('No early payout, repeated payout or unowned flight',()=>{
  const s=fresh();assert.equal(start(s,quote(s,9,'TYO',true),0),false);
  assert.ok(start(s,offers(s)[0],0));assert.equal(start(s,offers(s)[1],1),false);
  assert.equal(resolve(s,119999),undefined);assert.equal(s.cash,0);
  const offline=JSON.parse(JSON.stringify(s));resolve(offline,1000000);
  const cash=offline.cash;assert.ok(cash>0);resolve(offline,1000001);assert.equal(offline.cash,cash);
  assert.equal(offline.trips,1);assert.equal(offline.pos.key,'Grove');
  assert.equal(buy(offline,1),false);
});
test('Flights use the short crossing over the date line and cancellation stops at the gate',()=>{
  const s=fresh();s.owned.push(9);start(s,quote(s,9,'TYO',true),0);
  const l=s.active.legs.at(-1);
  assert.ok(l.km>7600&&l.km<8000);
  assert.ok(l.points.slice(1).every((p,i)=>Math.abs(wrap(p[0]-l.points[i][0]))<4));
  resolve(s,(l.start+l.sec/2)*1000,true);
  assert.equal(s.pos.id,'PDX');assert.equal(s.pos.key,'Airport');assert.equal(s.cash,0);
});
test('All previews have a valid route, including train, plane and ferry transfers',()=>{
  for(const m of modes){
    const t=demo(m.id).active;
    assert.equal(t.legs.at(-1).vehicle,m.id);
    assert.ok(progress(t,t.time+t.seconds*500).km>0);
  }
});
