import {cities,district,modes,gates,SEED} from './network.mjs';
import {offers,start,resolve,progress,price,buy,upgrade,upgrades,need,fresh,title,milestones,ranks,demo} from './game.mjs';
import {icon,art} from './art.mjs';
import {createMap} from './map.mjs';

const $=q=>document.querySelector(q),board=$('#board'),sheet=$('#sheet'),dialog=$('dialog');
const key='travel-a-trip.1', money=n=>'$'+(n>=1000000?(n/1e6).toFixed(1)+'M':n>=10000?(n/1000).toFixed(1)+'K':n.toLocaleString('en-US'));
const km=n=>n.toLocaleString('en-US',{maximumFractionDigits:1})+' km';
const clock=n=>Math.floor(Math.ceil(n)/60)+':'+String(Math.ceil(n)%60).padStart(2,'0');
const button=(id,label,body)=>'<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+body+'</button>';
const rank=level=>ranks.filter(r=>r[0]<=level).at(-1)[1];
let player=fresh(),saved=null,toastTimer,index=0,choices=[],count=1,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function notify(text,ms=3900){
  clearTimeout(toastTimer);$('#notice').textContent=text;$('#notice').hidden=false;
  toastTimer=setTimeout(()=>$('#notice').hidden=true,ms);
}
function save(){
  if(saved)return;
  try{localStorage.setItem(key,JSON.stringify(player))}
  catch{notify('Storage unavailable. Export a backup in Settings.')}
}
function restore(raw){
  const s=JSON.parse(raw);
  if(s.version!==1||!cities[s.pos.id]||!district(s.pos.id).nodes[s.pos.key]||!s.owned.includes(s.mode)||
     !s.owned.includes(0)||s.owned.some(v=>!modes[v])||!Array.isArray(s.up)||s.up.length!==5||
     ![s.cash,s.level,s.xp,s.trips,s.km,s.roll,...s.up].every(n=>Number.isFinite(n)&&n>=0)||
     !Array.isArray(s.badges)||!Array.isArray(s.log)||!s.seen||s.level<1)throw Error();
  if(!Number.isSafeInteger(s.level)||!s.up.every(n=>Number.isSafeInteger(n)&&n<=100)||
    !Number.isSafeInteger(s.mode)||!s.owned.every(Number.isSafeInteger)||s.xp>=need(s.level))throw Error();
  for(const l of s.log){
    if(!cities[l.from]||!cities[l.to]||!modes[l.vehicle]||!Number.isFinite(l.km)||
       !(l.name===cities[l.to].name||Object.values(district(l.to).nodes).some(n=>n.title===l.name)))throw Error();
  }
  for(const k of Object.keys(s.seen)){
    const [id,node]=k.split('/');if(!Object.hasOwn(cities,id)||!Object.hasOwn(district(id).nodes,node)||!Number.isSafeInteger(s.seen[k]))throw Error();
  }
  if(s.active){
    const t=s.active;s.active=null;
    if(!Number.isFinite(t.time)||!start(s,t,t.time))throw Error();
    // Upgrades are locked while traveling. Rebuild from graph data and retain collected bonuses.
    s.active.claimed=!!t.claimed;
  }
  return s;
}
try{const raw=localStorage.getItem(key);if(raw)player=restore(raw)}
catch{notify('Could not load this save. Check your backup in Settings.')}
$('#brand').innerHTML=art('logo')+'<span>TRAVEL <em>A</em> TRIP</span>';
$('#menu').innerHTML=icon('menu');$('#close').innerHTML=icon('close');
$('#tools').innerHTML=[['globe','Switch local and world maps'],['plus','Zoom in'],['minus','Zoom out'],['focus','Recenter map']].map(([id,name])=>button(id,name,icon(id))).join('');
$('nav').innerHTML=['Trips','Upgrades','Vehicles','Atlas'].map((n,i)=>'<button data-tab="'+i+'" class="'+(i?'':'current')+'">'+icon(n.toLowerCase())+n+'</button>').join('');
let globalView=false;
function location(){
  const city=cities[player.pos.id];
  $('#location').innerHTML=icon(globalView?'globe':'pin')+(globalView?'World map':city.name+'<span> / '+city.country+'</span>');
  $('#scale').innerHTML=globalView?'EARTH &nbsp; / &nbsp; '+Object.keys(cities).length+' HUBS':'<span><b></b> Road</span><span><b class="trail"></b> Trail</span><span><b class="track"></b> Rail</span>';
}
const map=createMap($('canvas'),v=>{globalView=v;$('#globe').classList.toggle('active',v);location()});
$('#globe').onclick=map.toggle;$('#plus').onclick=()=>map.magnify(1.25);$('#minus').onclick=()=>map.magnify(.8);$('#focus').onclick=map.reset;
function stats(){
  const s=player;
  $('#money').textContent=money(s.cash);
  $('#level').innerHTML='<div>LV '+s.level+' <small>'+rank(s.level)+' · '+s.xp+'/'+need(s.level)+' XP</small><div class="xp"><i style="width:'+s.xp/need(s.level)*100+'%"></i></div></div>';
  $('#menu').disabled=!!saved;
  document.querySelectorAll('nav button').forEach(b=>b.disabled=!!saved);
}
const routeInfo=t=>{
  const first=t.legs[0],last=t.legs.at(-1);
  if(t.remote){
    const gate=gates[last.kind];
    return (t.legs.length>1?(first.vehicle?'Drive':'Walk')+' to '+gate.toLowerCase()+' · ':'')+modes[t.vehicle].name+' to '+cities[last.world].name;
  }
  if(!first.vehicle&&t.vehicle)return 'Walk to the road · '+modes[t.vehicle].name+' to '+t.name;
  return (t.legs.some(l=>l.kind==='trail')?'Trail':'Road')+' from '+title(player.pos)+(t.bonus?' · First visit +$8':'');
};
function render(reset=true){
  stats();location();$('#find').hidden=true;
  const s=player,t=s.active;
  if(reset){index=0;choices=t?[]:offers(s)}
  if(t){
    board.innerHTML='<div class="bar"><h2>'+(saved?'Test ride':'In transit')+'</h2><span class="cap">'+(saved?'Preview only':money(t.cash)+' · '+t.xp+' XP')+'</span></div>'+
      '<div class="pill">'+art(t.icon)+'<strong>'+t.name+'</strong></div><div class="row"><span id="leg"></span><span id="eta"></span></div>'+
      '<div class="progress"><div></div></div><div class="row sub"><span id="moved"></span><span id="percent"></span></div>'+
      '<div id="summary">'+(saved?'Accelerated preview · No rewards':routeInfo(t)+'<br>You can leave and return to this trip.')+'</div>'+
      '<button class="mini" id="cancel">'+(saved?'Exit preview':'Cancel trip')+'</button>';
    $('#cancel').onclick=()=>{
      if(saved)return exitDemo();
      open('Cancel trip?', '<p>Return to the last stop you reached. Keep distance traveled and discoveries, and give up the arrival payout.</p><button class="mini" id="stay">Keep traveling</button><button class="mini" id="stop">End trip</button>');
      $('#stay').onclick=()=>dialog.close();
      $('#stop').onclick=()=>{dialog.close();finish(true)};
    };updateTrip(progress(t));return;
  }
  const m=modes[s.mode],item=choices[index];
  const card=(t,i)=>'<button class="offer '+(index===i?'picked':'')+'" data-offer="'+i+'" aria-pressed="'+(index===i)+'"><span class="picture">'+art(t.icon)+'</span><span><strong>'+t.name+(t.gold?' ★':'')+'</strong><small>'+km(t.km)+' · '+clock(t.seconds)+'</small></span><span class="payout">'+money(t.cash)+'<br><small>+'+t.xp+' XP</small></span></button>';
  board.innerHTML='<div class="bar"><h2>Choose a trip</h2><button class="pill" id="method">'+art(m.net)+m.name+icon('chev')+'</button>'+button('refresh','Refresh offers',icon('refresh'))+'</div>'+
    (item?'<div class="offers">'+choices.map(card).join('')+'</div><div id="summary">'+routeInfo(item)+'</div>':
      '<p>No '+m.name.toLowerCase()+' service from '+cities[s.pos.id].name+'. '+(m.net==='sea'?'Try a port city such as Seattle or Helsinki.':'Choose another mode in Vehicles.')+'</p>')+
    '<button id="start" class="primary">'+(item?'START TRIP':'SWITCH VEHICLE')+icon('arrow')+'</button>';
  $('#method').onclick=vehicles;
  $('#refresh').onclick=()=>{
    const now=Date.now();if(s.refresh>now)return notify('New offers in '+clock((s.refresh-now)/1000),1600);
    s.refresh=now+10000;s.roll++;save();render();
  };
  board.querySelectorAll('.offer').forEach(el=>el.onclick=()=>{index=+el.dataset.offer;render(false)});
  $('#start').onclick=()=>{
    if(!item)return vehicles();
    if(start(s,item)){save();render();if(!s.trips)notify('On your way! Your trip continues if you close the game.',4500)}
  };
}
function updateTrip(p){
  const l=p.leg,t=player.active;
  $('#leg').textContent=modes[l.vehicle].name+' → '+(l.world?cities[l.world].name:district(l.city).nodes[l.to].title);
  $('#eta').textContent=clock(p.left);$('.progress div').style.width=p.ratio*100+'%';
  $('#moved').textContent=km(p.km)+' / '+km(t.km);$('#percent').textContent=Math.floor(p.ratio*100)+'%';
  $('#find').hidden=!!saved||!t.find||!!t.claimed||p.ratio<.28||p.ratio>.8;
  $('#find').textContent='★ +'+money(Math.ceil(t.cash*.12));
}
$('#find').onclick=()=>{
  const t=player.active;
  if(t&&t.find&&!t.claimed&&!saved){
    t.claimed=true;player.cash+=Math.ceil(t.cash*.12);$('#find').hidden=true;save();stats();notify('Roadside find! +'+money(Math.ceil(t.cash*.12)));
  }
};
function exitDemo(){
  player=saved;saved=null;render();notify('Back to your trip board.');
}
function finish(cancel=false){
  if(saved)return exitDemo();
  const result=resolve(player,Date.now(),cancel);if(!result)return;
  dialog.close();save();render();
  if(result.cancelled)return notify('Stopped at '+title(player.pos));
  notify('Arrived in '+result.name+'! +'+money(result.cash)+' · +'+result.xp+' XP'+
    (result.level?' · Level '+result.level:'')+(result.discoveries?' · '+result.discoveries+(result.discoveries===1?' new stop':' new stops'):'')+
    (result.badges.length?' · '+result.badges.join(', '):''),6500);
}
function open(name,body){
  $('dialog h2').textContent=name;sheet.innerHTML=body;
  if(!dialog.open){dialog.showModal();dialog.scrollTop=0}
}
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()};
function vehicles(){
  const s=player;
  open('Vehicles','<p>'+(s.active?'Finish your trip to switch vehicles.':'Choose a travel mode or try a short preview. Test rides leave your career unchanged.')+'</p>'+
    modes.map(m=>{
      const have=s.owned.includes(m.id),usable=s.level>=m.level&&s.cash>=m.cost;
      const label=s.mode===m.id?'In use':have?'Use':s.level<m.level?'Lv '+m.level:money(m.cost);
      const via={foot:'Roads & trails',bike:'Roads & trails',road:'Roads only',rail:'Station to station',air:'Airport to airport',sea:'Port to port'}[m.net];
      return '<div class="line">'+art(m.net)+'<div><b>'+m.name+'</b><br><small class="sub">'+via+(!have?' · '+money(m.cost):'')+'</small></div><button class="mini" data-try="'+m.id+'" '+(s.active?'disabled':'')+'>Try</button><button class="mini" data-use="'+m.id+'" '+(s.active||s.mode===m.id||(!have&&!usable)?'disabled':'')+'>'+label+'</button></div>';
    }).join(''));
  sheet.querySelectorAll('[data-use]').forEach(el=>el.onclick=()=>{
    const i=+el.dataset.use;if(s.owned.includes(i))s.mode=i;else if(!buy(s,i))return;
    dialog.close();render();save();
  });
  sheet.querySelectorAll('[data-try]').forEach(el=>el.onclick=()=>{
    dialog.close();$('#notice').hidden=true;saved=player;player=demo(+el.dataset.try);render();
  });
}
function shop(){
  const s=player;
  open('Upgrades','<div class="row"><h3 class="mint">'+money(s.cash)+'</h3>'+[1,10,100].map(n=>'<button data-count="'+n+'" class="mini" '+(count===n?'disabled':'')+'>'+(n===100?'Max':'×'+n)+'</button>').join('')+'</div>'+
    '<p>'+(s.active?'Upgrades unlock again at arrival.':'Every trip takes at least 2 minutes. Speed boosts shorten longer trips.')+'</p>'+
    upgrades.map(([name,v,,desc],i)=>{
      const n=s.up[i];let cost=0,k=0;
      for(;k<count&&n+k<100;k++){
        const p=price(i,n+k);if(p+cost>s.cash)break;cost+=p;
      }
      return '<div class="line"><div><b>'+name+' · '+n+'</b><br><small class="sub">'+desc+' · +'+v+'% each</small></div><button class="mini" data-up="'+i+'" '+(k&&!s.active?'':'disabled')+'>'+(n===100?'Max':(k>1?'×'+k+' ':'')+money(cost||price(i,n)))+'</button></div>';
    }).join(''));
  sheet.querySelectorAll('[data-count]').forEach(el=>el.onclick=()=>{count=+el.dataset.count;shop()});
  sheet.querySelectorAll('[data-up]').forEach(el=>el.onclick=()=>{upgrade(s,+el.dataset.up,count);stats();save();shop();render(false)});
}
function atlas(){
  const s=player,seen=Object.keys(s.seen),hubs=new Set(seen.map(k=>k.split('/')[0]));
  open('Travel atlas','<div class="row"><h3>'+rank(s.level)+' · Lv '+s.level+'</h3><span class="purple">'+s.xp+' / '+need(s.level)+' XP</span></div>'+
    '<p>'+s.trips+' trips · '+km(s.km)+' traveled<br>'+hubs.size+' / '+Object.keys(cities).length+' cities · '+seen.length+' stops · '+new Set([...hubs].map(id=>cities[id].country)).size+' countries</p>'+
    '<button id="showWorld" class="mini">View map</button><h3>Discoveries</h3>'+
    [...hubs].map(id=>'<div><b>'+cities[id].name+', '+cities[id].country+'</b><p>'+seen.filter(k=>k.startsWith(id+'/')).map(k=>district(id).nodes[k.split('/')[1]].title+' ×'+s.seen[k]).join(' · ')+'</p></div>').join('')+
    '<h3>Milestones</h3>'+milestones.map(([n,,v],i)=>'<div class="row"><span class="'+(s.badges.includes(i)?'mint':'sub')+'">'+(s.badges.includes(i)?'✓ ':'· ')+n+'</span><small>'+money(v)+'</small></div>').join('')+
    '<h3>Recent trips</h3>'+s.log.slice(0,10).map(l=>'<p>'+l.name+' · '+modes[l.vehicle].name+' · '+km(l.km)+'</p>').join(''));
  $('#showWorld').onclick=()=>{dialog.close();if(!globalView)map.toggle()};
}
$('nav').onclick=e=>{
  const tab=e.target.closest('button');if(!tab)return;
  [()=>{map.reset();if(!player.active&&globalView!==!!choices[index]?.remote)map.toggle()},shop,vehicles,atlas][+tab.dataset.tab]();
};
$('#menu').onclick=()=>{
  const s=player;
  open('Travel a Trip','<h3>How to play</h3><p>Pick a destination to see its route. Tap Start Trip and let your traveler move. Trips take at least two minutes. Your current trip can finish while you’re away.</p>'+
    '<p>Tap a gold bonus when it appears. A ★ offer pays 50% extra base cash. Buy a bicycle at level 3 for $160. Select Vehicles → Try for a quick preview of any mode.</p>'+
    '<p>Pinch or use + and − to zoom. Drag to pan. The globe switches between local and world views. Roads are solid and trails are dotted. Intercity trips include travel to the right terminal.</p>'+
    (!s.active&&!s.trips?'<h3>Starting city</h3><select id="home">'+['PDX','BUE','HEL','TYO','CAI','SYD'].map(id=>'<option value="'+id+'" '+(id===s.pos.id?'selected':'')+'>'+cities[id].region+' · '+cities[id].name+'</option>').join('')+'</select>':'')+
    '<button class="mini" id="motion">Reduced motion · '+(reduce?'On':'Off')+'</button>'+
    '<h3>Save on this device</h3><button class="mini" id="export">Export backup</button><label class="file">Import backup<input type="file" accept=".json" hidden id="import"></label><p id="info">World '+SEED+' · Geography from Natural Earth. Local towns, services and routes are simulated.</p>');
  if($('#home'))$('#home').onchange=e=>{player=fresh(e.target.value);save();render();dialog.close()};
  $('#motion').onclick=()=>{reduce=!reduce;$('#motion').textContent='Reduced motion · '+(reduce?'On':'Off')};
  $('#export').onclick=()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='travel-a-trip.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  $('#import').onchange=async e=>{
    try{
      const data=restore(await e.target.files[0].text());
      if(confirm('Replace this career with your imported save?')){player=data;dialog.close();save();render();if(player.active)finish()}
    }catch{if($('#info'))$('#info').textContent='Invalid or incompatible save.'}
  };
};
let lastUI=0,lastFrame=-100;
function frame(time){
  requestAnimationFrame(frame);
  if(time-lastFrame<32)return;lastFrame=time;
  let p=player.active?progress(player.active):null;
  if(p&&p.left<=0){finish();p=null}
  if(p&&time-lastUI>150){updateTrip(p);lastUI=time}
  map.draw(player,player.active||choices[index],p,reduce?0:time);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&player.active&&progress(player.active).left<=0)finish()});
render();if(player.active&&progress(player.active).left<=0)finish();requestAnimationFrame(frame);

