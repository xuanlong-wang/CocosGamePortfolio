import { Vector2 } from 'three'
import { createRenderer, createFallback, type Draw, type Pose } from './entry/renderer'
import { compose, drawScene, type View } from './entry/scene'
import { playCue } from './sound'

type Drag = { id:number, index:number, start:Vector2, from:Vector2, moved:boolean }
const clamp=(n:number,limit=1)=>Math.max(-limit,Math.min(limit,n))

// One scene is visible throughout the entrance. The glass key and its satellites
// keep their positions, lighting and clock when the rest of the site unlocks.
export function createSculpture(host:HTMLElement, reduced:MediaQueryList, open:()=>void) {
  let staticOnly=false
  function useStill(){
    staticOnly=true
    const image=new Image()
    image.alt=''
    image.src=import.meta.env.BASE_URL+'hero-fallback.png'
    host.classList.remove('active')
    host.replaceChildren(image)
  }
  const canvas=()=>document.createElement('canvas')
  const sky=canvas(), solid=canvas(), orbit=canvas()
  const back=sky.getContext('2d',{willReadFrequently:true})
  if (!back) { useStill(); return }
  let near=back
  const halo=host.querySelector<HTMLElement>('.halo')!
  const view:View={
    W:0,H:0,narrow:false,progress:document.documentElement.hasAttribute('data-entry')?0:1,
    time:1.2,still:reduced.matches,pointerX:0,pointerY:0,dragX:0,dragY:0,hover:0
  }
  let render:Draw, simple=false, loaded=false, frame=0, last=0, offscreen=false
  let slowFrames=0, hover=false, inside=false, drag:Drag|undefined
  const pointer=new Vector2(), aim=new Vector2()
  let poses:Pose[]=[]
  const bodies:{offset:Vector2,speed:Vector2}[]=[]
  const position=(e:PointerEvent)=>{
    const rect=host.getBoundingClientRect()
    pointer.set(e.clientX-rect.left,e.clientY-rect.top)
    aim.set(clamp(pointer.x/view.W*2-1),clamp(pointer.y/view.H*2-1))
  }
  function pick(){
    for(let i=poses.length-1;i>=0;i--){
      const [kind,x,y,r,,,rot]=poses[i]
      const dx=(pointer.x-x)/r, dy=(pointer.y-y)/r
      const a=Math.abs(dx*Math.cos(rot)-dy*Math.sin(rot))
      const b=Math.abs(dx*Math.sin(rot)+dy*Math.cos(rot))
      if(kind<2 ? Math.min(a,b)<.46&&Math.max(a,b)<1.08 : dx*dx+dy*dy<1.05) return i
    }
    return -1
  }
  function leave(){
    inside=false
    aim.set(0,0)
    host.classList.remove('pointing')
  }
  function clearDrag(){
    if(drag&&host.hasPointerCapture(drag.id))host.releasePointerCapture(drag.id)
    drag=undefined
    host.classList.remove('grabbing')
  }
  host.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||drag||!poses.length)return
    position(e)
    const index=pick()
    const waiting=view.progress===0
    if(waiting ? index!==poses.length-1 : view.progress!==1||view.still)return
    if(index<0 && (view.narrow?pointer.y>view.H*.55:pointer.x<view.W*.35))return
    const target=index<0?poses.length-1:index
    drag={id:e.pointerId,index:target,start:pointer.clone(),from:bodies[target].offset.clone(),moved:false}
    host.setPointerCapture(e.pointerId)
    host.classList.add('grabbing')
  })
  host.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return
    position(e)
    if(drag&&drag.id===e.pointerId){
      const dx=pointer.x-drag.start.x,dy=pointer.y-drag.start.y
      drag.moved ||= Math.hypot(dx,dy)>5
      if(view.progress===0&&!view.still){
        const r=poses[drag.index][3]
        view.dragX=clamp(1.4*dx/r,1.28)
        view.dragY=clamp(1.3*dy/r,1.15)
      }
    }
    if(e.pointerType==='touch')return
    inside=!!drag||pick()>=0
    host.classList.toggle('pointing',inside && !view.still)
    halo.style.transform='translate3d('+pointer.x+'px,'+pointer.y+'px,0)'
  })
  function release(e:PointerEvent) {
    if(!drag||e.pointerId!==drag.id)return
    const tap=!drag.moved
    clearDrag()
    if(e.pointerType!=='mouse')leave()
    if(e.type!=='pointerup')return
    if(view.progress===0&&tap)open()
    else if(view.progress===1)playCue('glass')
  }
  host.addEventListener('pointerup',release)
  host.addEventListener('pointercancel',release)
  host.addEventListener('lostpointercapture',release)
  host.addEventListener('pointerleave',leave)

  // Anchor springs are in CSS pixels. Projected radii are smaller than the
  // meshes, allowing objects on different depth planes to pass one another.
  function physics(dt:number){
    const unit=poses[poses.length-1][3]/3.4
    for(let i=0;i<poses.length;i++){
      const {offset,speed}=bodies[i]
      const [,x,y,r]=poses[i]
      if(drag?.index===i){
        speed.copy(pointer).sub(drag.start).add(drag.from).sub(offset).multiplyScalar(17).clampLength(0,17*unit)
      }else{
        speed.addScaledVector(offset,-dt*30)
        if(inside&&!drag){
          const dx=x+offset.x-pointer.x,dy=y+offset.y-pointer.y
          const f=Math.max(0,1.6+(r*.58-Math.hypot(dx,dy))/unit)*dt*(i===poses.length-1?1.2:7.4)
          speed.x+=f*dx
          speed.y+=f*dy
        }
        speed.multiplyScalar(Math.exp(-dt*6))
      }
      for(let j=0;j<i;j++){
        const b=bodies[j]
        const dx=x+offset.x-poses[j][1]-b.offset.x,dy=y+offset.y-poses[j][2]-b.offset.y
        const d=Math.hypot(dx,dy)||.001
        const overlap=(r+poses[j][3])*.57-d
        if(overlap<=0)continue
        const impulse=overlap*dt*100/d
        if(i!==drag?.index){speed.x+=impulse*dx;speed.y+=impulse*dy}
        if(j!==drag?.index){b.speed.x-=impulse*dx;b.speed.y-=impulse*dy}
      }
    }
    for(const b of bodies)b.offset.addScaledVector(b.speed,dt).clampLength(0,unit*3.1)
  }

  function schedule(){
    if(!frame&&!staticOnly&&!offscreen&&!document.hidden)frame=requestAnimationFrame(paint)
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    last=0
    view.W=w;view.H=h
    view.narrow=w/h<=1.1
    const ratio=Math.min(2,devicePixelRatio,(simple?1440:1940)/w)
    for(const c of simple?[sky]:[sky,solid,orbit]){
      c.width=Math.round(w*ratio)
      c.height=Math.round(h*ratio)
    }
    schedule()
  }
  function useFallback(){
    if(simple)return
    simple=true
    loaded=false
    solid.remove();orbit.remove()
    near=back!
    render=createFallback(near,()=>{loaded=true;schedule()},useStill)
    resize()
  }
  function paint(now:number){
    frame=0
    if(staticOnly||offscreen||document.hidden||!view.W)return
    const elapsed=last?(now-last)/1000:0
    // Limit idle drift on high-refresh displays. Opening and dragging
    // always get the full refresh rate.
    if(last && elapsed<.023 && !inside && !drag && !hover && !reduced.matches &&
      (view.progress===0||view.progress===1) && loaded){
      schedule()
      return
    }
    if(!simple&&!reduced.matches){
      slowFrames=elapsed>.072&&elapsed<.8?slowFrames+1:0
      if(slowFrames>=4)useFallback()
    }
    const dt=Math.min(.06,Math.max(0,elapsed))
    last=now
    view.still=reduced.matches
    view.time=view.still?1.46:view.time+dt
    const lerp=1-Math.exp(-dt*7)
    view.pointerX+=(aim.x-view.pointerX)*lerp
    view.pointerY+=(aim.y-view.pointerY)*lerp
    view.hover+=((hover?1:0)-view.hover)*lerp
    if(!drag){view.dragX*=Math.exp(-dt*3.6);view.dragY*=Math.exp(-dt*3.6)}
    poses=compose(view)
    while(bodies.length<poses.length)bodies.push({offset:new Vector2(),speed:new Vector2()})
    if(view.progress===1&&!view.still){
      physics(dt*.5)
      physics(dt*.5)
      for(let i=0;i<poses.length;i++){
        const {x,y}=bodies[i].offset
        const k=3.4/poses[poses.length-1][3]
        poses[i][1]+=x;poses[i][2]+=y
        poses[i][4]+=y*k*.43;poses[i][5]+=x*k*.43;poses[i][6]+=x*k*.13
      }
    }
    drawScene(view,poses,render,back!,near)
    if(loaded)host.classList.add('active')
    if(!view.still)schedule()
  }
  host.prepend(sky,solid,orbit)
  const front=orbit.getContext('2d',{willReadFrequently:true})
  let gpu:Draw|null=null
  try { if(front&&!reduced.matches)gpu=createRenderer(solid) }catch{ /* Use the pre-rendered controls. */ }
  if(gpu&&front){
    render=gpu
    near=front
    loaded=true
    solid.addEventListener('webglcontextlost',useFallback,{once:true})
    resize()
  }else useFallback()
  new ResizeObserver(resize).observe(host)
  reduced.addEventListener('change',()=>{clearDrag();leave();schedule()})
  document.addEventListener('visibilitychange',()=>{last=0;schedule()})
  return {
    setProgress(scroll:number){
      offscreen=scroll>=.95
      if(scroll>.15)leave()
      if(offscreen){clearDrag();last=0;cancelAnimationFrame(frame);frame=0}
      else schedule()
    },
    setEntry(progress:number){
      if(view.progress!==progress&&(progress===0||view.progress===0)){
        clearDrag();leave()
        view.dragX=view.dragY=view.pointerX=view.pointerY=0
        for(const b of bodies){b.offset.set(0,0);b.speed.set(0,0)}
      }
      view.progress=progress
      schedule()
    },
    hover(active:boolean){hover=active}
  }
}
