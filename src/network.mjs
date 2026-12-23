// All local coordinates use the same scale. Intercity coordinates are [longitude, latitude].
export const SEED = 47155;
export const kmPerUnit = .24;
export const length = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
export function random(seed) {
  let n = SEED;
  for (const c of String(seed)) n = Math.imul(n ^ c.charCodeAt(0),16777619);
  return () => ((n = Math.imul(n,1664525)+1013904223 >>> 0) / 4294967296);
}
export const modes = [
  // title, network, level, price, speed, earnings factor
  ['Walking','foot',1,0,1,1],['Bicycle','bike',3,160,3,2],
  ['Motor scooter','road',6,440,6,3],['Car','road',10,1400,12,6],
  ['Sports car','road',18,4800,20,9],['Train','rail',25,9800,35,15],
  ['Ferry','sea',30,15500,15,18],['Cruise ship','sea',40,31000,25,25],
  ['High-speed train','rail',50,48000,65,32],['Airplane','air',60,82000,120,50],
  ['Private jet','air',85,220000,180,80],['Supersonic jet','air',120,560000,300,120]
].map(([name,net,level,cost,speed,rate],id)=>({id,name,net,level,cost,speed,rate}));
export const gates = {air:'Airport',rail:'Station',sea:'Port',road:'Center'};
export const cities = {};
for(const [region,rows] of Object.entries({
  'North America':[
    ['YYJ','Victoria','Canada',-123.37,48.43],['PDX','Portland','USA',-122.68,45.52],['SEA','Seattle','USA',-122.33,47.61],
    ['YVR','Vancouver','Canada',-123.12,49.28],['SFO','San Francisco','USA',-122.42,37.77],
    ['BOS','Boston','USA',-71.06,42.36],['NYC','New York','USA',-74,40.71],
    ['WAS','Washington','USA',-77.04,38.91],['YHZ','Halifax','Canada',-63.58,44.65]],
  'South America':[
    ['BUE','Buenos Aires','Argentina',-58.38,-34.60],['MDQ','Mar del Plata','Argentina',-57.55,-38],
    ['MVD','Montevideo','Uruguay',-56.16,-34.91],['SAO','São Paulo','Brazil',-46.63,-23.55],
    ['RIO','Rio de Janeiro','Brazil',-43.17,-22.91]],
  Europe:[
    ['HEL','Helsinki','Finland',24.94,60.17],['TMP','Tampere','Finland',23.76,61.5],
    ['TLL','Tallinn','Estonia',24.75,59.44],['TAY','Tartu','Estonia',26.73,58.38],
    ['PAR','Paris','France',2.35,48.86],['BRU','Brussels','Belgium',4.35,50.85],
    ['AMS','Amsterdam','Netherlands',4.9,52.37],['MAD','Madrid','Spain',-3.7,40.42],
    ['BCN','Barcelona','Spain',2.17,41.39],['PMI','Palma','Spain',2.65,39.57]],
  Asia:[
    ['TYO','Tokyo','Japan',139.69,35.69],['KYO','Kyoto','Japan',135.77,35.01],
    ['OSA','Osaka','Japan',135.5,34.69],['FUK','Fukuoka','Japan',130.4,33.59],
    ['PUS','Busan','South Korea',129.08,35.18],['SEL','Seoul','South Korea',126.98,37.57]],
  Africa:[
    ['CAI','Cairo','Egypt',31.24,30.04],['ALY','Alexandria','Egypt',29.92,31.2],
    ['NBO','Nairobi','Kenya',36.82,-1.29],['MBA','Mombasa','Kenya',39.67,-4.04],
    ['CPT','Cape Town','South Africa',18.42,-33.92],['JNB','Johannesburg','South Africa',28.05,-26.2]],
  Oceania:[
    ['SYD','Sydney','Australia',151.21,-33.87],['MEL','Melbourne','Australia',144.96,-37.81],
    ['AKL','Auckland','New Zealand',174.76,-36.85],['WLG','Wellington','New Zealand',174.78,-41.29]]
})) for(const [id,name,country,x,y] of rows) cities[id]={id,name,country,region,xy:[x,y],links:[]};

// Fictional services on explicit corridors. Road and rail are independent edges.
// Shared corridors use the same geographical control points at world scale.
function connect(a,b,nets,...via){
  for(const net of nets.split(' ')){
    const points=[cities[a].xy,...via,cities[b].xy];
    cities[a].links.push({to:b,net,points});
    cities[b].links.push({to:a,net,points:points.slice().reverse()});
  }
}
const land=(a,b,...via)=>connect(a,b,'road rail',...via);
land('PDX','SEA',[-122.9,46.7],[-122.9,47.04],[-122.44,47.25]);
land('SEA','YVR',[-122.2,47.98],[-122.34,48.75],[-122.75,49.13]);
land('PDX','SFO',[-123.1,44],[-122.9,42.3],[-122.4,40.6],[-121.5,38.6],[-122.5,38.1]);
land('NYC','WAS',[-75.16,39.95],[-76.61,39.29]);
land('NYC','BOS',[-72.9,41.31],[-71.41,41.82]);
land('BUE','MDQ',[-58, -35.6],[-57.8,-37.2]);
land('SAO','RIO',[-45.9,-23.18],[-44.1,-22.51]);
land('TLL','TAY'); land('HEL','TMP'); land('PAR','BRU',[3.07,50.63]);
land('BRU','AMS',[4.4,51.22],[4.48,51.92]);
land('MAD','BCN',[-.89,41.65],[.62,41.62]);
land('TYO','KYO',[139.2,35.3],[138.38,35.03],[137.4,34.8],[136.9,35.18]);
land('KYO','OSA'); land('OSA','FUK',[134.69,34.84],[132.46,34.43],[131.47,34.13],[130.95,33.95]);
land('PUS','SEL',[128.6,35.87],[127.38,36.35]);
land('CAI','ALY',[30.51,30.8]); land('NBO','MBA',[38.56,-3.4]);
land('CPT','JNB',[22.6,-32.35],[24.77,-28.74]);
land('SYD','MEL',[149.6,-34.75],[146.9,-36.08]);
land('AKL','WLG',[175.28,-37.79],[175.7,-39.1],[175.4,-40.4]);
connect('SEA','YYJ','sea',[-122.52,47.68],[-122.44,47.95],[-122.68,48.14],[-123.36,48.36]);
connect('BOS','YHZ','sea',[-70.2,42.39],[-66,43.24],[-63.4,44.3]);
connect('BUE','MVD','sea',[-57.6,-34.8]);
connect('HEL','TLL','sea'); connect('BCN','PMI','sea',[2.2,39.46],[2.59,39.42]);
connect('FUK','PUS','sea',[129.9,34],[129.6,34.7]);
connect('SYD','AKL','sea',[152,-33.8],[172,-33.55],[174,-34],[175.5,-35.8],[175,-36.6]);
connect('CPT','RIO','sea',[17,-33],[-39,-25],[-43,-23.2]);
connect('ALY','BCN','sea',[24,34.1],[14,34.7],[10.8,37.75],[5,39.6]);

export const wrap = x=>((x+540)%360)-180;
const rad=Math.PI/180;
export function distance([x,y],[u,v]){
  const h=Math.sin((v-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((u-x)*rad/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(h)));
}
export function arc(a,b){
  const angle=distance(a,b)/6371;
  return Array.from({length:65},(_,i)=>{
    const t=i/64, f=Math.sin((1-t)*angle),g=Math.sin(t*angle);
    const [x,y,z]=[a,b].map(([lon,lat])=>[Math.cos(lat*rad)*Math.cos(lon*rad),Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad)])
      .reduce((p,q)=>p.map((v,j)=>v*f+q[j]*g));
    return [Math.atan2(y,x)/rad, Math.atan2(z,Math.hypot(x,y))/rad];
  });
}
const cache = new Map();
export function district(id){
  if(cache.has(id)) return cache.get(id);
  const city=cities[id], rng=random(id), pick=list=>list[Math.floor(rng()*list.length)];
  const nodes={},edges=[];
  const names=['Pine','Willow','Fox','Ash','Briar','Moss','Cedar','Fern','Oak','Birch','Silver','Maple'];
  const flip=rng()<.5?-1:1;
  function place(key,x,y,suffix,icon){
    const title=suffix ? names.splice(Math.floor(rng()*names.length),1)[0]+suffix : key;
    nodes[key]={key,title,icon,p:[flip*x+(x?Math.floor(rng()*3)-1:0),y+(y?Math.floor(rng()*3)-1:0)]};
  }
  place('Center',0,0,'','town'); nodes.Center.title=city.name;
  place('Grove',-9,-5,' Grove','tree');
  place('Village',10,-3,'wick','town');
  place('Hill',-5,7,' Ridge','mountain');
  place('Park',-16,4,' Park','tree');
  place('Junction',9,9,'vale','town');
  place('Airport',21,4,'','air');
  const has=net=>city.links.some(l=>l.net===net);
  if(has('rail'))place('Station',-1,-10,'','rail');
  if(has('sea'))place('Port',-20,-5,'','sea');
  function link(a,b,kind='road'){
    if(!nodes[a]||!nodes[b])return;
    const p=nodes[a].p,q=nodes[b].p;
    const mid=pick([.33,.5,.67]);
    const points=[p];
    if(Math.abs(p[0]-q[0])>Math.abs(p[1]-q[1])){
      const x=Math.round(p[0]+(q[0]-p[0])*mid);
      points.push([x,p[1]],[x,q[1]]);
    }else{
      const y=Math.round(p[1]+(q[1]-p[1])*mid);
      points.push([p[0],y],[q[0],y]);
    }
    points.push(q);
    edges.push({a,b,kind,points:points.filter((p,i)=>!i||length(p,points[i-1]))});
  }
  link('Center','Village'); link('Center','Grove'); link('Center','Hill','trail');
  link('Grove','Park','trail'); link('Park','Hill','trail');
  link('Center','Junction');link('Junction','Village');link('Village','Airport');
  link('Junction','Airport');link('Grove','Station');link('Station','Village');
  link('Port','Grove');link('Port','Park','trail');
  const d={nodes,edges,city,flip};cache.set(id,d);return d;
}
export function localPath(id,from,to,vehicle){
  const d=district(id),net=modes[vehicle]?.net;
  if(!['foot','bike','road'].includes(net)||!d.nodes[from]||!d.nodes[to])return null;
  const queue=[{at:from,legs:[],km:0}],visited=new Set();
  while(queue.length){
    queue.sort((a,b)=>a.km-b.km);
    const {at,legs,km}=queue.shift();
    if(at===to)return legs;
    if(visited.has(at))continue;
    visited.add(at);
    for(const e of d.edges){
      if(e.kind==='trail'&&net==='road')continue;
      if(e.a!==at&&e.b!==at)continue;
      const next=e.a===at?e.b:e.a,points=e.a===at?e.points:e.points.slice().reverse();
      const dist=measure(points,(a,b)=>length(a,b)*kmPerUnit);
      const leg={city:id,from:at,to:next,kind:e.kind,vehicle,points,km:dist};
      queue.push({at:next,legs:[...legs,leg],km:km+dist});
    }
  }
  return null;
}
export function measure(points,metric){
  return points.slice(1).reduce((s,p,i)=>s+metric(points[i],p),0);
}
// Build all legs here, including access to the gate. No direct travel between arbitrary pins.
export function plan(pos,vehicle,target,remote=false){
  const {id,key}=pos,city=cities[id],mode=modes[vehicle];
  if(!city||!mode||!district(id).nodes[key])return null;
  if(!remote){
    if(key===target)return null;
    const direct=localPath(id,key,target,vehicle);
    if(direct||mode.net!=='road')return direct;
    // From a hiking stop, walk back to a road before picking up the vehicle.
    const d=district(id);
    if(d.edges.some(e=>e.kind==='road'&&(e.a===key||e.b===key)))return null;
    const via=[];
    for(const v of Object.keys(d.nodes)){
      const car=localPath(id,v,target,vehicle);
      if(!car?.length)continue;
      const walk=localPath(id,key,v,0);
      if(walk&&walk.every(l=>l.kind==='trail'))via.push([...walk,...car]);
    }
    const cost=ls=>ls.reduce((n,l)=>n+l.km/modes[l.vehicle].speed,0);
    return via.sort((a,b)=>cost(a)-cost(b))[0]||null;
  }
  const net=mode.net,gate=gates[net],dest=cities[target];
  if(!gate||!dest||id===target||vehicle===2||!district(id).nodes[gate]||!district(target).nodes[gate])return null;
  const points=net==='air'?arc(city.xy,dest.xy):city.links.find(l=>l.net===net&&l.to===target)?.points;
  if(!points)return null;
  const approach=localPath(id,key,gate,net==='road'?vehicle:0)??localPath(id,key,gate,0);
  if(!approach)return null;
  return [...approach,{city:id,from:gate,to:gate,kind:net,vehicle,world:target,points,km:measure(points,distance)}];
}

