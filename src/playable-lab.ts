import { completedLines } from './lab-rules'

// Illustrations use the same 480 × 416 drawing area as the full-game demos.
// All labels and shapes below are fixed examples, independent of user input.
const ice = '#83edff', gold = '#ffcd65', green = '#a0ee95', dim = '#96a8c7', red = '#ff887d'
const plate = '#182740'
const box = (x:number,y:number,w:number,h:number,fill:string,r=12,stroke='none') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
const dot = (x:number,y:number,r:number,fill:string,stroke='none') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
const label = (x:number,y:number,words:string,color='#f7f9ff',size=22) =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" font-weight="600">${words}</text>`
const line = (d:string,color:string,width=3,pattern='') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${pattern || 'none'}" stroke-linejoin="round" stroke-linecap="round"/>`
const repeat = (n:number, draw:(i:number)=>string) => Array.from({length:n},(_,i)=>draw(i)).join('')

function cooling(done:boolean) {
  const drops = done ? 48 : 47
  const safe = drops >= 48
  const fill = safe ? ice : '#ff8540'
  const bridge = repeat(6,i=>box(105+45*i,232,43,32,safe ? '#86a7bb' : '#c63f1b',5,fill))
  const chest = `<g transform="translate(300 ${safe ? 185 : 92})">` +
    box(-31,0,62,46,'#ad5825',8,gold)+line('M-30 18H30',gold,5)+box(-6,12,12,15,gold,3)+'</g>'
  const splash = safe ? line('M130 196l15 15 31-38',green,7)
    : line('M149 100v92',ice,3,'6 9')+'<path d="M149 155Q122 189 149 191Q176 189 149 155" fill="'+ice+'"/>'
  return {
    art: box(55,62,370,224,'#121e31',18,'#37455b') + box(95,75,109,44,'#2069a9',8) +
      label(150,104,'清水',ice,19) + splash + bridge + chest +
      (!safe ? line('M256 142H394',gold,7) + dot(394,142,11,'#182740',gold) : '') +
      box(55,309,370,9,plate,5)+box(55,309,370*Math.min(drops/48,1),9,fill,5) +
      label(240,353, '落地水滴　'+drops+' / 48', fill),
    status: safe ? '冷却完成 · 宝箱安全落地' : '差一滴水 · 熔岩仍有危险',
  }
}

function gate(done:boolean) {
  let crew=5, passed=false
  const frames = [9,10,11].map(distance=>{
    if (done && distance>=10 && !passed) { crew*=3; passed=true }
    return crew
  })
  const lane = (x:number,n:number,text:string,tint:string) =>
    box(x,64,168,96,plate,14,tint)+label(x+84,110,text,tint,38)+label(x+84,142,n+' 人','#dae0f4',18)
  const people = repeat(crew,i=>{
    const x=240+((i%5)-2)*38, y=done?192+Math.floor(i/5)*37:240
    return dot(x,y,10,'#7cbaff')+box(x-12,y+12,24,9,'#4286fb',4)
  })
  return {
    art: lane(57,5+8,'+8',dim)+lane(255,5*3,'×3',green)+people+
      (!done?line('M246 218l70-39m-16-3 18 2-8 17',ice,3):'')+
      repeat(3,i=>label(112+128*i,321,['过门前','越过时','下一帧'][i],dim,18)+
        label(112+128*i,352,(!done && i ? '—' : frames[i]+' 人'),i?green:ice,23)),
    status: done ? '通过一次 · 5 × 3 = 15 人' : '起跑人数 · 5 人',
  }
}

function pulse(done:boolean) {
  const radius=9.9
  const targets=[[5,0],[-4,5],[-6,-6],[0,-9.9],[13,0],[-11,6]]
  let hits=0
  const marks=targets.map(([dx,dz])=>{
    const hit=done && Math.hypot(dx,dz)<radius
    if(hit) hits++
    const x=240+dx*14, y=203+dz*14
    return dot(x,y,16,hit ? '#783938' : '#536e3d',hit ? red : green)+
      (hit?label(x,y+6,'−7',red,16):dot(x-5,y,2.6,'#fff')+dot(x+5,y,2.6,'#fff'))
  }).join('')
  return {
    art: dot(240,203,radius*14,done?'#68eaff25':'#12223b',done?ice:'#53647c')+
      line('M240 203V64',dim,2,'5 7') + label(282,122,'9.9',ice,20) +
      dot(240,203,21,'#1a66cd',ice)+line('M232 210l8-17 8 17',ice,4) + marks +
      label(240,36,'范围边界',dim,17),
    status: done ? '命中 '+hits+' 只 · 每只受到 7 点伤害' : '脉冲就绪 · 半径 9.9',
  }
}

function screws(done:boolean) {
  const cyan='#4fdbdf'
  const screw=(x:number,y:number,color:string)=>dot(x,y,19,color,'#ffffff8c')+
    line(`M${x-8} ${y}h16m-8 -8v16`,'#151b29',4)
  const tray=(x:number,y:number,color:string,count:number)=>box(x,y,178,72,'#121a29',16,color)+
    repeat(3,i=>i<count?screw(x+36+53*i,y+36,color):dot(x+36+53*i,y+36,19,plate,'#455575'))
  return {
    art: label(140,79,done?'新工具盒':'红色工具盒',done?gold:red,20)+label(340,79,'蓝色工具盒',cyan,20)+
      tray(51,97,done?gold:red,done?1:2)+tray(251,97,cyan,1)+
      (done?line('M216 261l-87-65m3 19-5-21 23-1',gold,4):
        screw(192,228,red)+line('M192 200v-21m-9 9 9-10 9 10',red,3))+
      label(240,277,'暂存槽',dim,18)+tray(151,291,dim,0)+(done?'':screw(187,327,gold)),
    status:done?'黄螺丝归盒 · 暂存 0 / 3':'等待换盒 · 暂存 1 / 3',
  }
}

function bloom(done:boolean) {
  const garden=[1,1,0,0,1,0]
  if (done && garden[0]===garden[1] && garden[0]<3) {
    garden[1]++
    garden[0]=0
  }
  const cells=garden.map((level,i)=>{
    const x=105+i%3*135, y=139+Math.floor(i/3)*146
    const color=level===2?gold:green
    const flower=level===2 ? repeat(8,n=>dot(x+23*Math.cos(n*Math.PI/4),y-9+23*Math.sin(n*Math.PI/4),10,gold))+dot(x,y-9,18,'#bd6c30')
      : line(`M${x} ${y+6}v-22m0 14-17-14m17 14 19-14`,green,5)+
        dot(x-18,y-19,12,'#79c64e',green)+dot(x+17,y-21,12,'#55ae4e',green)
    return box(x-55,y-58,110,116,'#163232',23,level ? color : '#415e5e') +
      (level ? flower + label(x,y+42,level===1?'幼苗 · 1':'向日葵 · 2',color,17):label(x,y+7,'＋',dim,25))
  }).join('')
  return {
    art: cells+line('M103 63Q172 19 238 63l-18-1m18 1-7-17',green,4),
    status: done ? '中间升到 2 级 · 左侧空出 1 格' : '两株同级幼苗 · 可以合成',
  }
}

function parking(done:boolean) {
  const grid=repeat(24,i=>box(54+i%6*62,81+Math.floor(i/6)*62,58,58,plate,7))
  const row=[0,1]
  const obstacle=done ? [] : [4]
  const exit=6
  let free=row[1]+1
  while (free<exit && !obstacle.includes(free)) free++
  const blocked=free<exit
  const tint=blocked?red:green
  const car=box(56,209,114,49,'#dba439',13,gold)+line('M89 234h47l-13-12m13 12-13 12','#37250e',5)
  return {
    art:grid+car+line(`M187 234H${54+free*62-8}`,tint,4,'6 9')+
      (blocked ? box(306,147,49,112,'#267cd4',13,ice)+line('M330 230V182l-12 13m12-13 12 13','#fff',4)+
        line('M275 224l19 19m0-19-19 19',red,4):line('M409 218l18 16-18 16',green,4))+
      label(240,55,'出口方向　→',dim,20)+label(240,363,'前方空位　'+(free-row[1]-1)+' 格',tint,21),
    status:blocked?'前方有车 · 路线被挡住':'整条车道畅通 · 可以出港',
  }
}

function candy(done:boolean) {
  const rows = ['22..44.1','2..33..1','111..222','44..5..3','..22..33','1222.444','..5..22.','333...11']
  const jewels = [17,22,42,56,62]
  const cells = [19,20]
  const colors = [plate,'#f75b91','#449ff9','#9a70f0','#45c89d','#ff9840']
  const preview=rows.map((row,y)=>row.split('').map((c,x)=>done && cells.includes(x+y*8)?'4':c).join(''))
  const {hits}=completedLines(preview)
  const stars=jewels.filter(cell=>hits.has(cell)).length
  return {
    art: repeat(64,i=>{
      const x=72+i%8*42,y=26+Math.floor(i/8)*42
      const color=colors[Number(preview[Math.floor(i/8)][i%8])||0]
      return box(x,y,37,37,color,8,hits.has(i)?gold:cells.includes(i)?ice:'none')+
        (jewels.includes(i)?label(x+18.5,y+27,'★','#fff4a7',25):'')
    })+(done?'':line('M238 84v17l-8-8m8 8 8-8',ice,3)),
    status:done?'预览消除 1 行 · 收集 '+stars+' 颗星':'第三行 · 中间还差两格',
  }
}

function bridge(done:boolean) {
  const wood=done ? 6 : 5
  const ready=wood>=6
  return {
    art:box(34,69,412,255,'#114766',35)+
      repeat(6,i=>line(`M201 ${91+i*37}h18m25 8h26`,'#277590',4))+
      box(51,90,125,214,'#477e46',34,green)+box(304,90,125,214,'#477e46',34,green)+
      repeat(wood,i=>box(167+i*24,167,22,58,'#b97b44',4,gold))+
      dot(106,256,16,'#445dff',ice)+dot(367,127,14,'#9da8b7','#e0e9ff')+
      (ready?line('M106 256L163 196H313L367 127',ice,5,'6 8')+
        dot(163,196,6,ice)+dot(313,196,6,ice):line('M283 186l18 18m0-18-18 18',red,4))+
      label(111,288,'起点','#fff',18)+label(368,167,'石堆','#fff',18)+
      label(240,362,'建桥木材　'+wood+' / 6',gold,22),
    status:ready?'桥已连通 · 经过两端桥头':'木桥未完工 · 对岸不可达',
  }
}

const rules: Record<string, (played:boolean)=>{art:string, status:string}> = {
  'playable-pin-rescue':cooling, 'playable-gate-rush':gate,
  'playable-zombie-survival':pulse, 'playable-screw-workshop':screws,
  'playable-bloom-defense':bloom, 'playable-parking-jam':parking,
  'playable-star-blocks':candy, 'playable-island-builder':bridge,
}

export function drawAdRule(stage: SVGSVGElement, id:string, played:boolean) {
  const {art,status}=rules[id](played)
  stage.innerHTML = art
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stage.animate([{opacity:.55},{opacity:1}],{duration:220, easing:'ease-out'})
  }
  return status
}
