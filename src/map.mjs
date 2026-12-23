import {cities,district,modes,wrap,length,random} from './network.mjs';
import {stamp} from './art.mjs';

const mint='#77ffbe',gold='#ffd263',ink='#08191e';
function decode(s){
  let x=0,y=0,i=0;const out=[];
  function read(){
    let d=0,shift=0,n;
    do{n=s.charCodeAt(i++)-63;d|=(n&31)<<shift;shift+=5}while(n>=32);
    return (d&1)?~(d>>1):d>>1;
  }
  while(i<s.length){x+=read();y+=read();out.push([x/100,y/100])}
  return out;
}
const earth=[];
fetch(new URL('./earth.json',import.meta.url)).then(r=>r.json()).then(rows=>{
  for(const [,rings] of rows) for(const ring of rings)earth.push(decode(ring));
});
const hash=(x,y)=>{let n=Math.imul(x,92837111)^Math.imul(y,689287499);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
function line(c,points,color,width,dash=[],offset=0){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.lineDashOffset=offset;
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();c.setLineDash([]);
}
function tag(c,text,x,y,color,bg=ink){
  c.font='bold 12px monospace';c.textAlign='center';c.textBaseline='middle';
  const w=Math.ceil(c.measureText(text).width/2)+5;
  c.fillStyle=bg;c.fillRect(Math.round(x)-w,Math.round(y)-9,w*2,18);
  c.fillStyle=color;c.fillText(text,Math.round(x),Math.round(y)+1);
}
function pine(c,x,y,z,f){
  c.fillStyle='#0a2529';c.fillRect(x-4*z,y+3*z,9*z,2*z);
  c.fillStyle='#0f3934';c.fillRect(x-z,y+2*z,3*z,4*z);
  for(let i=0;i<8;i++){
    const w=[0,1,2,1,2,3,2,4][i];
    c.fillStyle=f?'#256552':'#1b5146';c.fillRect(x-w*z,y+(i-5)*z,(2*w+1)*z,z);
    c.fillStyle=f?'#3a9068':'#28745d';c.fillRect(x-w*z,y+(i-5)*z,(w+1)*z,z);
  }
}
function terrain(c,d,w,h,xy,scale){
  const seed=random(d.city.id)()*50;
  const sand=['CAI','ALY'].includes(d.city.id);
  const size=Math.max(9,Math.min(20,scale*.82));
  const o=xy([0,0]),s=Math.round(size),nx=Math.floor(-o[0]/s),ny=Math.floor(-o[1]/s);
  c.fillStyle=sand?'#4b4134':'#173932';c.fillRect(0,0,w,h);
  c.font='bold '+Math.round(s*.75)+'px monospace';c.textAlign='center';c.textBaseline='middle';
  for(let j=ny-1;j<=ny+h/s+2;j++)for(let i=nx-1;i<=nx+w/s+2;i++){
    const x=Math.round(o[0]+i*s),y=Math.round(o[1]+j*s);
    const r=hash(i,j),f=Math.sin(i*.34+seed)+Math.sin(j*.44)+Math.sin(i*.58+j*.45+seed);
    c.fillStyle=sand?(f>0?'#584833':'#514434'):f>1?'#1a4239':f<-.7?'#132f2e':'#173932';
    c.fillRect(x-s/2,y-s/2,s+1,s+1);
    if(f<-.35&&r>.29&&!sand)pine(c,x,y,s>15&&r>.74?2:1,r>.75);
    else if(f>1.74&&r>.58&&!sand){
      c.fillStyle='#508075';c.fillText('Λ',x,y);
      if(r>.91){c.globalAlpha=.56;stamp(c,'mountain',x,y,s>14?2:1);c.globalAlpha=1}
    }else{
      c.fillStyle=sand?'#a29063':r>.93?'#76a762':'#376753';
      c.fillText(r>.93?'+':r>.79?'"':r>.5?'·':'.',x,y);
    }
  }
  // Continuous river channel, with road decks and trail bridges drawn above it.
  const port=d.nodes.Port;
  for(let row=-1;row<h+6;row+=5){
    const v=(row-o[1])/scale;
    const x=o[0]+scale*d.flip*(4.8+Math.sin(v*.45)*1.4+Math.sin(v*.17+seed)*1.5);
    const half=Math.round(scale*(.68+.17*Math.sin(v*.7)));
    function water(a,b){
      a=Math.round(a/5)*5;b=Math.round(b/5)*5;
      c.fillStyle='#47796a';c.fillRect(a-4,row,b-a+8,5);
      c.fillStyle='#134362';c.fillRect(a,row,b-a,5);
      c.fillStyle='#18506c';c.fillRect(a+3,row,Math.max(0,b-a-6),5);
      for(let k=a+5;k<b-6;k+=16)if(hash(k,Math.floor(row-o[1]))>.81){
        c.fillStyle='#34809a';c.fillRect(k,row,7,2);c.fillRect(k+6,row-2,4,2);
      }
    }
    water(x-half,x+half);
    if(port){
      const edge=xy(port.p)[0]-d.flip*scale*(.25+1-Math.cos((v-port.p[1])*.5));
      if(d.flip===1&&edge>0)water(0,edge);
      if(d.flip===-1&&edge<w)water(edge,w);
    }
  }
  const station=d.nodes.Station;
  if(station){
    const a=xy(station.p),pts=[[-10,a[1]-scale*3],[a[0]-scale*5,a[1]],a,[a[0]+scale*6,a[1]],[w+10,a[1]+scale*3]];
    line(c,pts,'#101e24',7);line(c,pts,'#93a1a1',8,[2,5]);line(c,pts,'#14272b',4);
  }
  for(const e of d.edges){
    const p=e.points.map(xy);
    if(e.kind==='road'){
      line(c,p,'#11232a',8);line(c,p,'#7a806d',5);line(c,p,'#c9b991',1,[4,5]);
    }else{line(c,p,'#1a2928',4);line(c,p,'#c9af7e',2,[3,5])}
  }
}
export function createMap(canvas,onView){
  const c=canvas.getContext('2d'),bg=document.createElement('canvas'),b=bg.getContext('2d');
  let w,h,dpr,world=false,zoom=1,center=null,key='',prev='',last='',scale,focus,drag=null;
  const fingers=new Map();
  function change(v){
    world=v;center=null;zoom=1;onView(v);
  }
  function magnify(f){zoom=Math.min(5,Math.max(.46,zoom*f))}
  canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))};
  const pair=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);
    drag=fingers.size===2?pair():null;
  };
  canvas.onpointermove=e=>{
    const old=fingers.get(e.pointerId);if(!old)return;
    fingers.set(e.pointerId,e);
    if(fingers.size===2){const n=pair();if(drag)magnify(n/drag);drag=n;return}
    if(!scale||!focus)return;
    center=[focus[0]-(e.x-old.x)/scale,focus[1]-(e.y-old.y)/scale*(world?-1:1)];
    if(world){center[0]=wrap(center[0]);center[1]=Math.max(-85,Math.min(85,center[1]))}
    else center=center.map(x=>Math.min(28,Math.max(-28,x)));
    focus=center;
  };
  canvas.onlostpointercapture=e=>{fingers.delete(e.pointerId);drag=null};
  function draw(s,t,p,time){
    const active=!!s.active,local=district(s.pos.id),worldLeg=t?.legs.find(l=>l.world);
    const phase=[s.pos.id,active?t.time:'',p?.leg.world||'',active?'':t?.target].join('|');
    if(phase!==prev){
      if(active||last!==s.pos.id)change(!!(p?.leg.world||(!active&&worldLeg)));
      else if(t?.remote&&!active)change(true);
      else if(!active)change(false);
      prev=phase;last=s.pos.id;
    }
    const rect=canvas.getBoundingClientRect();
    w=Math.round(rect.width);h=Math.round(rect.height);dpr=Math.min(2,devicePixelRatio);
    if(!w||!h)return;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      for(const a of [canvas,bg]){a.width=Math.round(w*dpr);a.height=Math.round(h*dpr)}
      for(const ctx of [c,b])ctx.setTransform(dpr,0,0,dpr,0,0);key='';
    }
    const origin=local.nodes[s.pos.key].p;
    let pts=[origin];
    if(t)for(const l of t.legs)if(!l.world)pts.push(...l.points);
    if(!active&&s.pos.key==='Center'&&!t?.remote)pts.push([-10,-6],[10,8]);
    if(world){
      if(worldLeg){
        const base=worldLeg.points[0][0];
        pts=worldLeg.points.map(([x,y])=>[base+wrap(x-base),y]);
      }else pts=[[-175,-60],[175,80]];
    }
    const ranges=[0,1].map(i=>[Math.min(...pts.map(q=>q[i])),Math.max(...pts.map(q=>q[i]))]);
    const span=ranges.map(([a,b])=>b-a);
    const inset=w<600?44:24;
    scale=zoom*Math.min((w-inset-(world?104:100))/Math.max(world?3.6:15,span[0]),(h-(world?138:132))/Math.max(world?2.5:11,span[1]),world?65:34);
    scale=Math.max(world?w/360:.25,scale);
    focus=center||(world&&!worldLeg?[0,8]:null)||ranges.map(([a,b],i)=>(a+b)/2+(i?0:inset/(2*scale)));
    if(!center&&active&&zoom>1.1&&!!p.leg.world===world)focus=p.point;
    const xy=([x,y])=>[w/2+(world?wrap(x-focus[0]):x-focus[0])*scale,h/2+6+(y-focus[1])*scale*(world?-1:1)];
    const newKey=[w,h,world,scale,...focus,s.pos.id,earth.length,s.trips].join();
    if(key!==newKey){
      key=newKey;b.fillStyle='#0d293d';b.fillRect(0,0,w,h);
      if(!world)terrain(b,local,w,h,xy,scale);
      else{
        for(let u=0;u<w;u+=16)for(let v=0;v<h;v+=14){
          b.fillStyle='#1b4457';b.fillRect(u,v,hash(u,v)>.85?6:2,2);
        }
        const x0=w/2-focus[0]*scale,y0=h/2+6+focus[1]*scale;
        for(let n=-1;n<=1;n++){
          b.fillStyle='#205043';b.strokeStyle='#498271';b.lineWidth=.8;
          for(const ring of earth){
            b.beginPath();for(const [x,y] of ring)b.lineTo(x0+(x+360*n)*scale,y0-y*scale);
            b.closePath();b.fill();b.stroke();
          }
        }
        // At this scale small bays and islands drop out of the coastline data.
        // Show navigable channels for ferry approaches on the regional chart.
        if(scale>5)for(const city of Object.values(cities)){
          for(const link of city.links){
            if(link.net!=='sea'||city.id>link.to)continue;
            const pts=link.points.map(xy);
            for(let i=1;i<pts.length;i++){
              if(Math.abs(pts[i][0]-pts[i-1][0])<180*scale)
                line(b,[pts[i-1],pts[i]],'#0d293d',Math.min(20,scale*.42));
            }
          }
        }
        for(const l of s.log)if(l.from!==l.to){
          const a=xy(cities[l.from].xy),z=xy(cities[l.to].xy);
          if(Math.abs(z[0]-a[0])<180*scale)line(b,[a,z],'#569c88',1,[2,4]);
        }
        for(const city of Object.values(cities)){
          const [x,y]=xy(city.xy);
          b.fillStyle=Object.keys(s.seen).some(k=>k.startsWith(city.id+'/'))?mint:'#bbcab9';
          b.fillRect(x-2,y-2,4,4);
        }
      }
    }
    c.drawImage(bg,0,0,w,h);
    if(t)for(const l of t.legs)if(!!l.world===world){
      const points=l.points.map(xy);
      const parts=[[]];
      for(const pt of points){
        if(world&&parts.at(-1).length&&Math.abs(pt[0]-parts.at(-1).at(-1)[0])>180*scale)parts.push([]);
        parts.at(-1).push(pt);
      }
      for(const part of parts){
        line(c,part,'#16251e',8);
        if(l.kind==='road'&&world){line(c,part,'#9a937b',7);line(c,part,ink,4)}
        if(l.kind==='rail'){line(c,part,'#c7bca2',10,[2,6]);line(c,part,ink,6)}
        line(c,part,gold,3.5,[7,6],-time/120);
      }
    }
    const player=world?(p?.leg.world?p.point:local.city.xy):(p&&!p.leg.world?p.point:origin);
    const [px,py]=xy(player);
    const labels=[];
    const label=(txt,x,y,selected=false,me=false)=>{
      const r=txt.length*3.65+5;
      if(!selected&&!me&&(x<r||x>w-r||y<20||y>h-15||labels.some(([a,b,q])=>Math.abs(x-a)<r+q+4&&Math.abs(y-b)<24)))return;
      labels.push([x,y,r]);tag(c,txt,x,y,selected?ink:me?mint:'#e0e4cb',selected?gold:ink);
    };
    const target=world?worldLeg?.world:t?.remote?worldLeg.from:t?.target;
    const list=world?Object.values(cities).map(city=>({key:city.id,title:city.name,p:city.xy})):Object.values(local.nodes);
    const home=world?s.pos.id:s.pos.key;
    const sorted=list.sort((a,b)=>Number(b.key===target)-Number(a.key===target)||Number(b.key===home)-Number(a.key===home));
    for(const n of sorted){
      const [x,y]=xy(n.p),sel=n.key===target,me=n.key===home;
      if(!world&&!me&&!sel&&scale>7){
        c.fillStyle=ink;c.fillRect(x-8,y-8,16,16);stamp(c,n.icon,x,y,1);
      }
      if(sel){
        c.fillStyle=ink;c.fillRect(x-4,y-22,6,25);
        c.fillStyle=gold;c.fillRect(x-2,y-22,2,24);c.fillRect(x,y-22,16,10);c.fillRect(x-4,y-2,8,5);
      }
      if(sel||me||scale>(world?9:8)){
        if(world&&!sel&&!me&&worldLeg&&worldLeg.points.some(q=>length(xy(q),[x,y])<65))continue;
        const pad=n.title.length*3.65+6;
        const lx=x>0&&x<w?Math.min(w-pad-(y<222?49:0),Math.max(pad,x)):x;
        const ly=y+(sel?(y<91&&x<185?23:-35):me?26:19);
        label(n.title,lx,ly,sel,me);
      }
    }
    if(!p?.leg.world||world){
      const size=16+2*Math.sin(time/400);
      c.fillStyle='#7affb933';c.fillRect(px-size,py-size,size*2,size*2);
      c.fillStyle=ink;c.fillRect(px-14,py-14,28,28);
      c.strokeStyle=mint;c.lineWidth=2;c.strokeRect(px-13,py-13,26,26);
      const vehicle=p?.leg.vehicle;
      if(vehicle)stamp(c,modes[vehicle].net,px,py,2);
      else{c.fillStyle=mint;c.textAlign='center';c.textBaseline='middle';c.font='bold 22px monospace';c.fillText('@',px,py)}
    }
    if(!world&&s.trips%5===3&&time)for(let i=0;i<70;i++){
      const x=hash(i,9)*w,y=(hash(9,i)*h+time*.18)%h;line(c,[[x,y],[x-2,y+6]],'#84c9e160',1);
    }
  }
  return {draw,magnify,toggle:()=>change(!world),reset:()=>{center=null;zoom=1}};
}

