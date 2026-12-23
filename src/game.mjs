import {cities,district,modes,plan,random,wrap,length,distance} from './network.mjs';
export const upgrades=[
 ['Travel speed',5,36,'Shorter journeys'],['Travel income',8,45,'More cash on arrival'],
 ['Experience',5,55,'More XP per trip'],['Exploration',3,75,'More roadside finds'],
 ['Travel luck',2,90,'More golden offers']
];
export const ranks=[[1,'Local'],[5,'Wanderer'],[10,'Backpacker'],[20,'Road Tripper'],[35,'Explorer'],[50,'Globetrotter'],[75,'World Traveler'],[100,'Voyager'],[150,'Legendary Explorer'],[250,'Limitless Traveler']];
export const need=level=>Math.round(28+level*7);
export const price=(i,n)=>Math.round(upgrades[i][2]*1.18**n);
export const milestones=[
 ['First Steps',s=>s.trips>=1,10],['Getting Around',s=>s.km>=100,100],
 ['Trail Guide',s=>Object.keys(s.seen).length>=10,180],['International',s=>new Set(Object.keys(s.seen).map(k=>cities[k.split('/')[0]].country)).size>1,500],
 ['Across the Sea',s=>s.log.some(l=>modes[l.vehicle].net==='sea'),1000],
 ['Globetrotter',s=>new Set(Object.keys(s.seen).map(k=>cities[k.split('/')[0]].region)).size===6,10000],
 ['Long Haul',s=>s.km>=40075,25000]
];
export function fresh(id='PDX'){
  return {version:1,pos:{id,key:'Center'},cash:0,xp:0,level:1,owned:[0],mode:0,up:[0,0,0,0,0],
    km:0,trips:0,active:null,seen:{[id+'/Center']:1},log:[],badges:[],roll:0,refresh:0};
}
export const title=({id,key})=>district(id).nodes[key].title;
export const endOf=l=>({id:l.world||l.city,key:l.to});
export const MIN_TRIP_SECONDS=120;
export function quote(s,vehicle,target,remote=false){
  const legs=plan(s.pos,vehicle,target,remote);
  if(!legs?.length)return null;
  const m=modes[vehicle],end=endOf(legs.at(-1)),node=district(end.id).nodes[end.key];
  const rng=random([s.pos.id,s.pos.key,s.roll,target,vehicle]);
  const gold=rng()<Math.min(.5,.07+s.up[4]*.02);
  let seconds=0,km=0;
  for(const leg of legs){
    // Long-haul routes use compressed time. Transfers are quicker than full walking trips.
    const base=leg.world?Math.min(720,115+leg.km*8/m.speed):leg.km*(remote?5:52)/modes[leg.vehicle].speed;
    leg.sec=Math.max(.8,base/(1+s.up[0]*.05));
    leg.start=seconds;seconds+=leg.sec;km+=leg.km;
  }
  const baseSeconds=seconds*(1+s.up[0]*.05);
  if(seconds<MIN_TRIP_SECONDS){
    const scale=MIN_TRIP_SECONDS/seconds;
    for(const leg of legs){leg.start*=scale;leg.sec*=scale}
    seconds=MIN_TRIP_SECONDS;
  }
  const bonus=!s.seen[end.id+'/'+end.key]?8:0;
  const cash=Math.round((16+Math.sqrt(km)*7+Math.min(650,baseSeconds)*.17)*m.rate*(1+.08*s.up[1])*(gold?1.5:1)+bonus);
  const xp=Math.round((12+Math.min(80,Math.sqrt(km)*5)+Math.sqrt(m.rate)*3)*(1+s.up[2]*.05));
  return {legs,km,seconds,cash,xp,gold,target,remote,vehicle,bonus,
    find:rng()<Math.min(.95,.48+s.up[3]*.03),name:remote?cities[target].name:node.title,icon:remote?m.net:node.icon};
}
export function offers(s){
  const {id,key}=s.pos,m=modes[s.mode],city=cities[id];
  const local=Object.keys(district(id).nodes).filter(k=>k!==key).map(k=>quote(s,s.mode,k)).filter(Boolean);
  const ids=m.net==='air'?Object.keys(cities):city.links.filter(l=>l.net===m.net).map(l=>l.to);
  const remote=ids.map(k=>quote(s,s.mode,k,true)).filter(Boolean);
  const rand=random([id,key,s.roll]);
  for(const pool of [local,remote]){
    pool.sort((a,b)=>a.km-b.km);
    if(s.roll)for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];
    }
  }
  if(!s.roll&&id==='PDX'&&key==='Center'&&!s.mode)return ['Grove','Village','Hill'].map(k=>quote(s,0,k));
  return [...remote,...local].slice(0,3);
}
export function start(s,item,now=Date.now()){
  if(s.active||!item||!s.owned.includes(item.vehicle))return false;
  const trip=quote(s,item.vehicle,item.target,item.remote);
  if(!trip)return false;
  s.active={...trip,time:now};return true;
}
export function progress(t,now=Date.now()){
  const seconds=Math.min(t.seconds,Math.max(0,(now-t.time)/1000));
  const leg=t.legs.find(l=>seconds<l.start+l.sec)||t.legs.at(-1);
  let km=0;
  for(const l of t.legs){
    if(l===leg)break;km+=l.km;
  }
  const frac=seconds===t.seconds?1:Math.min(1,(seconds-leg.start)/leg.sec);
  km+=frac*leg.km;
  const points=leg.points,metric=leg.world?distance:length;
  let offset=leg.km*frac/(leg.world?1:.24),point=points.at(-1);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],d=metric(a,b);
    if(offset<=d&&d){
      const p=offset/d;
      point=[a[0]+(leg.world?wrap(b[0]-a[0]):b[0]-a[0])*p,a[1]+(b[1]-a[1])*p];break;
    }
    offset-=d;
  }
  return {leg,point,km,frac,seconds,ratio:seconds/t.seconds,left:t.seconds-seconds};
}
export function resolve(s,now=Date.now(),cancel=false){
  const t=s.active;if(!t)return;
  const p=progress(t,now);
  if(p.left>0&&!cancel)return;
  const done=p.left===0;
  let discoveries=0;
  for(const leg of t.legs){
    if(!done&&(leg.world||leg.start+leg.sec>p.seconds))break;
    s.pos=endOf(leg);
    const k=s.pos.id+'/'+s.pos.key;
    if(!s.seen[k])discoveries++;
    s.seen[k]=(s.seen[k]||0)+1;
  }
  // Cancel returns to the last stop physically reached, never the next terminal.
  s.km+=p.km;s.active=null;
  if(!done)return {cancelled:true};
  s.roll++;s.trips++;s.cash+=t.cash;s.xp+=t.xp;
  s.log.unshift({from:t.legs[0].city,to:s.pos.id,name:t.name,vehicle:t.vehicle,km:t.km});
  s.log.length=Math.min(40,s.log.length);
  const badges=[];
  let cash=t.cash;
  milestones.forEach(([name,test,amount],i)=>{
    if(!s.badges.includes(i)&&test(s)){
      s.badges.push(i);badges.push(name);cash+=amount;s.cash+=amount;
    }
  });
  const before=s.level;
  while(s.xp>=need(s.level)){s.xp-=need(s.level);s.level++}
  return {name:t.name,cash,xp:t.xp,discoveries,badges,level:s.level>before?s.level:0};
}
export function buy(s,id){
  const m=modes[id];
  if(!m||s.owned.includes(id)||s.cash<m.cost||s.level<m.level||s.active)return false;
  s.cash-=m.cost;s.owned.push(id);s.mode=id;return true;
}
export function upgrade(s,i,count){
  while(count-->0&&s.up[i]<100){
    const c=price(i,s.up[i]);if(s.cash<c)break;
    s.up[i]++;s.cash-=c;
  }
}
export function demo(vehicle){
  const id=modes[vehicle].net==='sea'?'SEA':'PDX',s=fresh(id);
  s.owned=[0,vehicle];s.mode=vehicle;
  const dest=['Grove','Village','Village','SEA','SEA','SEA','YYJ','YYJ','SEA','TYO','SYD','PAR'][vehicle];
  start(s,quote(s,vehicle,dest,!!cities[dest]));
  const t=s.active;
  let time=0;
  for(const leg of t.legs){
    leg.start=time;leg.sec=leg.world?10:leg.km*1.2;time+=leg.sec;
  }
  t.seconds=time;return s;
}

