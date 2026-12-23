// Original grid sprites, shared by the canvas and SVG controls.
export const colors={k:'#09171e',g:'#4eda9c',l:'#a2f6ab',t:'#258576',d:'#155054',
  w:'#ebf4e1',y:'#ffcf62',o:'#ea8249',r:'#cb5754',a:'#7396a3',b:'#45738b',c:'#8fd4e0',v:'#ae99ec',n:'#233b49'};
export const sprites={
 tree:['     l     ','    lgg    ','    gtg    ','   lgttg   ','  lggtttt  ','   lgggt   ','  lgggttt  ',' lggggtttt ','ggggttttttt','    oo     ','    oo     '],
 mountain:['       w     ','      www    ','     wwwww   ','   w wcwccw  ','  wwwcbbbbb  ',' wwwacbbbnbb ',' acaaabbbnbb ','aaabbbbnnnbbb','bbbnnnnnnnnnn','ttttttttttttt'],
 town:['     r       ','    roo   y  ','   roooo  o  ','  rooooorrr  ',' rooooooorrr ','rrrrrrrrrrrro',' wwcwwwwwccw ',' wwnwwwywnnw ',' wwwnnwywwww ',' wwwnnwwwwww ',' aaaaaaaaaaa '],
 foot:['      ww   ','      ww   ','           ','    gggg   ','   gtgg g  ','  gg ggg w ','  g  ggg   ','     yy    ','    yy y   ','   yy   y  ','  yy    yy ','  ww    ww '],
 bike:['   ww   ww  ','    g   g   ','    ggggg   ','   g g g g  ',' ww  gg  ww ','w  w  g w  w',' ww      ww '],
 road:['   yyyy    ','  ywwcay   ',' ywwccbay  ','yyyyyyyyyyy','wyyyyyyyyyr',' kk     kk ',' aa     aa '],
 air:['       w      ','      ww      ','     www      ',' ww www       ',' awwww        ','  wwwww       ','  wc  ww      ',' cw    ww     ','ww      ww    ','        ww    '],
 rail:['  wwwwwww  ',' wwyyyyyww ',' wcbbbbbaw ',' wcbbbbbaw ',' waaaaaaaw ',' wyywwwyyw ',' wwwwwwwww ','  nnnnnnn  ','  a     a  ',' aaaaaaaaa '],
 sea:['      y    ','    ww     ','   wccww   ',' wwwwwwwww ','  bbbbbbb  ','   bbbbb   ',' cc ccc cc '],
 logo:['          yy    ','    w    yyyy   ','   www   yyyy   ','  wwccw   yy    ',' wccbbcw     l  ','wcbbbbbbw   lgg ','bbbbbbbbb  lgggt','   l   l    ggt ','  lgg lgg  ggggt','  ggt ggt ggggtt',' gggtgggtt   o  ','gggttggttt goggg','tttttttttttttttt','    cccccccc    ','  ccc           ','    ccccccccc   ']
};
export function stamp(ctx,key,x,y,z=2){
  const s=sprites[key];if(!s)return;
  const w=Math.max(...s.map(r=>r.length));
  s.forEach((r,j)=>[...r].forEach((v,i)=>{
    if(v!==' '){ctx.fillStyle=colors[v];ctx.fillRect(Math.round(x-z*w/2)+i*z,Math.round(y-z*s.length/2)+j*z,z,z)}
  }));
}
export function art(key){
  const s=sprites[key]||sprites.town;
  const w=Math.max(...s.map(r=>r.length));
  return '<svg aria-hidden="true" class="art" viewBox="0 0 '+w+' '+s.length+'" shape-rendering="crispEdges">'+s.map((r,j)=>[...r].map((v,i)=>v===' '?'':'<rect x="'+i+'" y="'+j+'" width="1" height="1" fill="'+colors[v]+'"/>').join('')).join('')+'</svg>';
}
const paths={
 trips:'M3 7h5V2H3zM16 22h5v-5h-5zM8 5h9v2h2v3h-2v2H6v2H4v3h2v2h10',
 upgrades:'M3 12l9-9 9 9h-6v9H9v-9z M12 3v1',
 vehicles:'M2 18v-7l3-6h14l3 6v7zM3 11h18M5 14h3m8 0h3M5 18v3m14-3v3',
 atlas:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 globe:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2q-9 10 0 20q9-10 0-20',
 focus:'M5 5h14v14H5zM12 1v7m0 8v7M1 12h7m8 0h7',
 pin:'M8 3h8l4 4v6l-8 9-8-9V7zM10 8h4v4h-4z',
 refresh:'M20 10V5l-3 2a8 8 0 1 0 2 10M20 10h-6',
 close:'M5 5l14 14m0-14L5 19', arrow:'M3 12h17m-7-7 7 7-7 7',
 menu:'M3 5h18M3 12h18M3 19h18',clock:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 5v7h5',
 plus:'M4 12h16M12 4v16', minus:'M4 12h16',chev:'M6 9l6 6 6-6'
};
export const icon=k=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';

