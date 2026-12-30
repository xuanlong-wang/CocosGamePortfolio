import type { Draw, Pose } from './renderer'

type Layer = CanvasRenderingContext2D
export type View = {
  W:number, H:number, narrow:boolean, progress:number, still:boolean,
  time:number, pointerX:number, pointerY:number, dragX:number, dragY:number, hover:number
}

const TAU = Math.PI*2
const clamp=(n:number,l=0,h=1)=>Math.max(l,Math.min(h,n))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const step=(a:number,b:number,t:number)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}

let seed=199513
function rnd(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
const flecks=Array.from({length:136},()=>[rnd(),rnd(),rnd(),rnd()*TAU])
const ions=Array.from({length:112},()=>[rnd()*TAU,rnd()-.5,rnd()-.5,rnd()])
function glow(c:Layer,x:number,y:number,r:number,color:string,k=1,sy=1,ang=0){
  if(r<.15 || k<.004)return
  c.save();c.translate(x,y);c.rotate(ang);c.scale(1,sy)
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,'rgba('+color+','+clamp(k)+')')
  g.addColorStop(.29,'rgba('+color+','+k*.55+')')
  g.addColorStop(.63,'rgba('+color+','+k*.13+')')
  g.addColorStop(1,'rgba('+color+',0)')
  c.fillStyle=g
  c.fillRect(-r,-r,2*r,2*r)
  c.restore()
}
function spark(c:Layer,x:number,y:number,k:number,s:number,roll=0){
  if(k<=.018)return
  c.save();c.translate(x,y);c.rotate(roll)
  glow(c,0,0,s*2.95,'80,203,255',.25*k)
  glow(c,0,0,s*.49,'226,250,255',k)
  c.fillStyle='rgba(236,253,255,'+k+')'
  c.beginPath()
  c.moveTo(-1.5*s,0)
  c.quadraticCurveTo(0,s*.058,0,s*.92)
  c.quadraticCurveTo(0,s*.058,1.5*s,0)
  c.quadraticCurveTo(0,-s*.058,0,-s*.92)
  c.quadraticCurveTo(0,-s*.058,-1.5*s,0)
  c.fill()
  c.restore()
}
function dust(back:Layer,{W,H,pointerX:aimX,pointerY:aimY}:View,t:number,fade:number,heat:number){
  if(fade<.005)return
  back.save()
  for(const [x,y,f,b] of flecks){
    const u=x*W-aimX*12*f+Math.cos(b+t*.16)*4
    const v=y*H-aimY*8*f+Math.sin(t*.16+b)*5
    const n=.17+.83*(.5+.5*Math.sin(b+t*(.43+f)))
    const a=(.047+.21*f*n)*fade*(1+heat)
    const r=.24+f*.62
    back.fillStyle='rgba(175,206,251,'+a+')'
    back.beginPath();back.arc(u,v,r,0,TAU);back.fill()
  }
  back.restore()
}
// Behind and in front of the sculpture, draw opposite halves of one orbit.
function filaments(c:Layer,view:View,front:boolean,t:number,fade:number,burst:number,eject:number,over:number){
  const {W,H,narrow,pointerX,pointerY}=view
  const strength=fade
  if(strength<.008)return
  const radius=(narrow ? .465*W:Math.min(W*.32,H*.579))*(1+burst*.052+eject*.93+over*.024)
  const depth=radius*(narrow ? .289:.229)*(1+Math.sin(t*.48)*.068)
  const slope=-.216+Math.cos(.32*t)*.035+.037*pointerY-eject*.12
  const centerX=W*.5+pointerX*4+eject*W*.04, centerY=H*(narrow ? .394:.393)+pointerY*4
  const width=clamp(W/1000,.72,1.35)
  c.save()
  c.translate(centerX,centerY)
  c.rotate(slope)
  c.globalCompositeOperation='lighter'
  const begin=front?0:Math.PI
  function node(a:number,path:number):[number,number]{
    const u=Math.sin(a),v=Math.cos(a)
    const amp=1.1+.044*depth
    const b=Math.sin(2*a+path*.22+t*.56)*amp
    return [(radius+path*.73*width)*v+u*b,depth*u+u*(path*1.1*width+Math.sin(3*a-t*.74+path*.35)*3.5*width)+path*width*.35]
  }
  const grad=c.createLinearGradient(-radius,0,radius,0)
  grad.addColorStop(0,'#aa80fe')
  grad.addColorStop(.065,'#d5dafd')
  grad.addColorStop(.23,'#667fff')
  grad.addColorStop(.44,'#7fbeff')
  grad.addColorStop(.67,'#d5bffe')
  grad.addColorStop(.87,'#7bf4ff')
  grad.addColorStop(.98,'#b2ddfc')
  grad.addColorStop(1,'#6b96ff')
  c.strokeStyle=grad
  const alpha=(front ? .73:.42)*strength*(1+burst*.41)
  for(const [path,thickness,lum] of [[0,20,.019],[0,10,.028],[0,3,.068],[0,1.07,.78],[.47,.69,.32],[-1.2,.6,.38],[2.5,.65,.25],[-3,.82,.34],[4.5,.8,.25],[-5.9,.66,.15],[9,.63,.12]]){
    c.lineWidth=thickness*width
    c.globalAlpha=clamp(alpha*lum)
    c.beginPath()
    for(let i=0;i<=88;i++){
      const angle=begin+i/88*Math.PI
      const [x,y]=node(angle,path)
      if(!i)c.moveTo(x,y);else c.lineTo(x,y)
    }
    c.stroke()
  }
  for(const [a,off,offset,light] of ions){
    const m=(a+t*(.074+light*.068)+eject*.96)%TAU
    if((m<Math.PI)!==front) continue
    const p=node(m,off*7)
    c.fillStyle=offset>0?'#9ddcff':'#c9b8ff'
    c.globalAlpha=clamp(alpha*(.3+light*.62))
    c.beginPath();c.arc(p[0]+width*off*13,p[1]+width*offset*27,(.35+.73*light)*width,0,TAU);c.fill()
  }
  for (let i=0;i<3;i++){
    let a=((i/3+.025)*TAU+.277*t+eject*1.75)%TAU
    if((a<Math.PI)!==front)continue
    const p=node(a,0)
    c.globalAlpha=clamp(strength*.9)
    if(i===0) spark(c,p[0],p[1],.89,5.7*width,.31)
    else glow(c,p[0],p[1],9*width,'133,224,255',.86,.46)
    const n=.135
    for(let j=0;j<19;j++){
      c.globalAlpha=clamp(strength*.76*(1-j/19))
      c.lineWidth=width*(1.32-j*.037)
      c.strokeStyle='#dbfeff'
      c.beginPath();c.moveTo(...node(a-j/19*n,0));c.lineTo(...node(a-(j+1)/19*n,0));c.stroke()
    }
  }
  c.restore()
}

// Interpolate each piece independently from its orbit into the home composition.
// The press and the lift only affect the D-pad, never the page or the camera.
export function compose(view:View):Pose[] {
  const {W,H,narrow,time,progress:u,still,pointerX,pointerY,hover:over,dragX,dragY}=view
  const a=still?0:time
  const shift=still?0:1
  const m=(narrow?Math.min(W*.292,H*.181):Math.min(W*.181,H*.352))
  const homeX=W*(narrow ? .548:.646),homeY=H*(narrow ? .287:.493)
  const middle=narrow ? .385:.387
  const first=narrow?Math.min(W*.291,H*.198):Math.min(W*.215,H*.217)
  const p=step(.035,.745,u)
  const items:Pose[]=[]
  const offsetX=pointerX*shift,offsetY=pointerY*shift
  const osc=still?0:1
  function piece(id:number,x:number,y:number,r:number,ox:number,oy:number,rad:number,rx:number,ry:number,rz:number,light:number,delay:number,scale:number,angle:number){
    const i=items.length+1
    const q=step(.105+delay,(i===2 ? .59:.762)+delay,u)
    const jump=Math.sin(Math.PI*q)
    const phase=i*2.32
    const sway=Math.sin(.43*a+phase)
    const drift=Math.cos(.54*a+phase)
    const z=.46+(i%5)*.23
    const x0=W*(.5+(x-.5)*(narrow?1.201:1))
    const y0=H*(middle+(y-.387)*(narrow ? .823:1))
    const r0=r*(narrow?Math.min(W*.72,H*.6):H)
    const x1=homeX+m*ox, y1=homeY+m*oy
    const px=mix(x0,x1,q)+osc*(m*jump*(i%2 ? .175:-.15)+sway*m*.033+offsetX*z*m*.074)
    const py=mix(y0,y1,q)+osc*(m*jump*(i===2?-.24:i%3 ? .29:-.23)+drift*m*.038+offsetY*z*m*.072)
    const radius=mix(r0,m*rad,q)*(1+.065*jump)
    const intensity=mix(light,scale,step(.106+delay,.70+delay,u))
    items.push([id,px,py,radius,rx+osc*(.09*drift+.22*jump+offsetY*.065),ry+osc*(.136*sway-.23*jump-offsetX*.126),rz+osc*(.08*sway+jump*angle+(1-q)*angle*.36),intensity])
  }
  piece(2,.994,.535,.198,1.49,.735,.536,.2,.2,-.2,.33,.04,.9,-.27)
  piece(1,.099,.32,.156,-.82,-.919,.545,.27,-.16,.235,.32,.04,.93,.36)
  piece(1,.862,.484,.117,1.25,-.58,.481,.25,-.2,-.58,.43,.064,.76,-.46)
  piece(7,.337,.217,.039,-1.12,.427,.36,.33,-.56,-.37,.64,.076,1,.46)
  piece(10,.092,.760,.063,narrow ? .85:.705,narrow?1.31:1.418,.366,.20,-.15,.77,.25,.045,.94,-.38)
  piece(9,.758,.237,.073,1.004,-.774,.296,-.697,.355,-.28,.86,.004,1,.29)
  piece(4,.226,.608,.060,-.826,.899,.356,.29,.21,-.18,.89,.035,1,-.32)
  piece(5,.837,.372,.028,1.237,-.117,.159,-.49,.21,-.25,.42,.048,1,.48)
  piece(6,.147,.431,.042,.368,1.03,.156,-.525,.16,.09,.74,.089,1,.4)
  piece(8,.733,.584,.061,.801,.688,.313,.2,-.22,.48,.95,.058,1,-.48)
  piece(3,.293,.359,.019,-.308,-1.142,.102,.19,.12,.13,.99,.0,1,.38)
  piece(3,.671,.184,.026,-1.46,.53,.073,.15,-.12,.3,.98,.013,1,-.19)
  piece(3,.63,.639,.025,.002,1.294,.137,-.21,.03,.49,.98,.021,1,.43)
  const press=step(0,.074,u)*(1-step(.074,.238,u))
  const lift=Math.sin(Math.PI*step(.048,.628,u))
  const liftX=narrow ? .014:.042
  const zoom=1-.102*press+.036*over*(1-p)+.088*lift
  const x=W*mix(.5,homeX/W,p)+m*liftX*Math.sin(Math.PI*p)+offsetX*m*.05+osc*2*Math.sin(a*.84)
  const y=H*mix(middle,homeY/H,p)-m*.138*lift+offsetY*m*.036+osc*Math.sin(a*1.08)*H*.0078
  const size=mix(first,m,p)*zoom
  const pitch=mix(-.313,-.346,p)+osc*(Math.sin(a*.67)*.066+offsetY*.24+.223*press-.176*lift)+dragY
  const yaw=mix(-.34,-.276,p)+osc*(Math.sin(a*.56+.2)*.102+offsetX*.31+.48*lift)+dragX
  const roll=mix(-.222,-.145,p)+osc*(Math.sin(a*.55+2.45)*.07+offsetX*.061+.245*lift+.046*over)
  items.push([0,x,y,size,pitch,yaw,roll,1])
  return items
}

export function drawScene(view:View,objects:Pose[],draw:Draw,back:Layer,near:Layer) {
  const {W,H,progress:u,hover,time}=view
  const [,anchorX,anchorY,anchorR]=objects[objects.length-1]
  const entry=1-step(.083,.54,u)
  const burst=Math.exp(-(((u-.188)/.098)**2))*step(.008,.154,u)
  const eject=step(.058,.657,u)
  const sweep=mix(-1.68,1.68,step(.041,.427,u))
  for(const c of back===near?[back]:[back,near]){
    c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0)
    c.clearRect(0,0,W,H)
  }
  const b=anchorR
  const x=anchorX,y=anchorY
  const spot=entry
  glow(back,x,y,2.65*b,'77,119,209',.18*spot+.037+burst*.16,.78,-.28)
  glow(back,x+b*.37,y-b*.13,1.62*b,'111,68,183',.135*spot,.89)
  glow(back,x-b*.32,y+b*.68,1.7*b,'49,190,230',.112*spot+burst*.28,.68,-.37)
  glow(back,x+.5*b,y-.64*b,1.07*b,'181,113,222',.093*spot+burst*.2)
  glow(back,W*.50,H*.65,W*.198,'110,165,228',.18*spot,.066)
  dust(back,view,time,entry,burst)
  filaments(back,view,false,time,entry,burst,eject,hover)
  draw(W,H,objects,time,burst,hover,sweep)
  filaments(near,view,true,time,entry*.92,burst,eject,hover)
  if(spot>.001) {
    const level=(.33+.33*Math.cos(1.45*time))*.44+.17
    spark(near,x-b*.229,y-b*.918,level*spot,12,.13)
    glow(near,x+.68*b,y+.364*b,b*.41,'107,150,255',.097*spot)
    glow(near,x-.65*b,y-.458*b,b*.35,'105,191,255',.128*spot)
    const glint=step(.04,.19,u)*(1-step(.20,.36,u))
    if(glint>.005){
      glow(near,x,y,b*1.22,'158,201,255',glint*.27,.76,-.54)
      spark(near,x+b*clamp(sweep,-.94,.9),y-.17*b,glint*.8,b*.25,-.17)
    }
  }
}
