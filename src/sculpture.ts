import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import studio from './studio.glsl?raw'
import { playCue } from './sound'

const vertex = `
varying vec3 norm;
varying vec3 localPos;
varying vec3 localNorm;
varying vec3 viewPos;
void main(){
  localPos=position;
  localNorm=normal;
  norm=normalMatrix*normal;
  vec4 p=modelViewMatrix*vec4(position,1.);
  viewPos=p.xyz;
  gl_Position=projectionMatrix*p;
}`

// A continuous rounded bevel around the twelve outside and inside corners.
function dpad() {
  const a=.85, b=3.05
  const points = [[-a,b],[a,b],[a,a],[b,a],[b,-a],[a,-a],[a,-b],[-a,-b],[-a,-a],[-b,-a],[-b,a],[-a,a]]
  const path=new T.Shape()
  points.forEach(([x,y],i)=>{
    const neighbor = (offset:number) => {
      const [nx,ny]=points[(i+offset+12)%12]
      const r=(Math.abs(x)===a && Math.abs(y)===a) ? .52 : .20
      return [x+r*Math.sign(nx-x),y+r*Math.sign(ny-y)] as const
    }
    if(i) path.lineTo(...neighbor(-1))
    else path.moveTo(...neighbor(-1))
    path.quadraticCurveTo(x,y,...neighbor(1))
  })
  path.closePath()
  const raw=new T.ExtrudeGeometry(path,{depth:.82,curveSegments:8,bevelEnabled:true,bevelSegments:12,bevelSize:.25,bevelThickness:.25})
  raw.center()
  raw.deleteAttribute('normal')
  raw.deleteAttribute('uv')
  const merged=mergeVertices(raw,.0002)
  merged.computeVertexNormals()
  raw.dispose()
  return merged
}

type Body = {
  model:T.Mesh, origin:T.Vector3, angle:T.Euler, offset:T.Vector2, speed:T.Vector2, radius:number
}

export function createSculpture(host:HTMLElement) {
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
  if(!gl) return
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const camera = new T.OrthographicCamera(-6.1,6.1,5,-5,.1,57)
  camera.position.z = 30
  const scene=new T.Scene()
  const back=new T.WebGLRenderTarget(1,1)
  const size=new T.Vector2(), mouse=new T.Vector2(0,0), hit=new T.Vector2(1.82,.46)
  const uniforms={size:{value:size},time:{value:0},hit:{value:hit},behind:{value:back.texture}}
  const surfaces = Array.from({length:8},(_,i)=>new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:studio,
    uniforms:{...uniforms,finish:{value:i},behind:i>1?{value:null}:uniforms.behind}
  }))
  const bodies:Body[]=[]
  const pad=dpad(), ball=new T.SphereGeometry(1,64,40)
  function add(geometry:T.BufferGeometry, mat:number, scale:number, pos:number[], rot:number[], radius:number){
    const model=new T.Mesh(geometry,surfaces[mat])
    model.position.set(pos[0],pos[1],pos[2])
    model.rotation.set(rot[0],rot[1],rot[2],'ZXY')
    model.scale.setScalar(scale)
    model.layers.set(mat<2 ? 1 : 0)
    scene.add(model)
    bodies.push({model,origin:model.position.clone(),angle:model.rotation.clone(),
      offset:new T.Vector2(),speed:new T.Vector2(),radius})
    return model
  }
  const hero=add(pad,0,1.04,[0,.02,2],[-.43,-.37,-.265],2.03)
  add(pad,2,.56,[-2.78,2.71,-.4],[.25,-.52,.2],1.28)
  add(ball,3,1.23,[-2.87,-2.89,.42],[0,0,0],.94)
  add(new RoundedBoxGeometry(2,2,2,8,.46),5,.91,[-3.89,-1.24,-.28],[.53,.42,.49],.74)
  add(new T.CapsuleGeometry(.51,1.24,14,40),4,1,[2.47,-2.1,1],[.1,.12,-1.12],.76)
  add(ball,1,.5,[.03,-4.2,2],[0,0,0],.36)
  add(ball,1,.36,[-.95,4.07,.3],[0,0,0],.27)
  add(ball,1,.245,[-5.15,-1.65,0],[0,0,0],.18)
  add(ball,2,1.82,[5.1,-2.38,-2.8],[.42,.3,-.42],1.15)
  add(pad,2,.59,[5.68,2.02,-3.5],[.15,.62,-.65],1.04)
  add(new T.CylinderGeometry(.92,.92,.94,100),6,1,[3.33,2.65,-1],[.8,-.4,-.7],.71)
  add(new T.CapsuleGeometry(.41,3,16,56),5,1,[1.94,-4.62,0],[.45,.31,-.84],.54)
  function button(x:number,y:number,triangle:boolean) {
    const base=add(new T.CylinderGeometry(.54,.54,.33,64),7,1,[x,y,.8],[.97,.22,triangle?.51:-.6],.42)
    const mark=new T.Group()
    const ring=new T.Mesh(new T.TorusGeometry(.525,.016,12,64),surfaces[3])
    ring.rotation.x=Math.PI/2
    ring.position.y=.168
    base.add(ring)
    const bar=new RoundedBoxGeometry(.45,.04,.069,3,.02)
    for(let i=0; i<(triangle?3:2); i++){
      const stroke=new T.Mesh(bar,surfaces[2])
      stroke.rotation.y=i*Math.PI*2/(triangle?3:4)
      if(triangle)stroke.translateZ(.119)
      mark.add(stroke)
    }
    mark.position.y=.17
    base.add(mark)
  }
  button(4.14,.44,false)
  button(1.13,-3.42,true)

  let progress=0, time=0, frame=0, last=0, inside=false, dragging:Body|undefined
  const pointer=new T.Vector2(), dragStart=new T.Vector2(), aim=new T.Vector2()
  const caster=new T.Raycaster()
  caster.layers.enable(1)
  const halo=host.querySelector<HTMLElement>('.halo')!
  const coarse=matchMedia('(pointer:coarse)').matches
  let maxDpr=coarse?1.6:1.45
  let sampleTime=0, samples=0
  function resize() {
    const w=host.clientWidth, h=host.clientHeight
    const ratio=Math.min(devicePixelRatio,maxDpr,1870/w)
    if(!w||!h)return
    renderer.setSize(Math.floor(w*ratio),Math.floor(h*ratio),false)
    renderer.getDrawingBufferSize(size)
    back.setSize(Math.round(size.x*.6),Math.round(size.y*.6))
  }
  function locate(e:PointerEvent) {
    const rect=host.getBoundingClientRect()
    const dx=e.clientX-rect.left,dy=e.clientY-rect.top
    mouse.set(dx/rect.width*2-1,1-dy/rect.height*2)
    pointer.set(mouse.x*6.1,mouse.y*5)
    inside=true
    halo.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
    host.classList.add('pointing')
  }
  let touchStart: PointerEvent | undefined
  function grab(e: PointerEvent) {
    locate(e)
    caster.setFromCamera(mouse,camera)
    const target=caster.intersectObjects(scene.children,false)[0]?.object
    dragging=bodies.find(b=>b.model===target) ?? bodies[0]
    dragStart.copy(pointer).sub(dragging.offset)
    host.setPointerCapture(e.pointerId)
    host.classList.add('grabbing')
  }
  host.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    if(e.pointerType==='touch') touchStart=e
    else grab(e)
  })
  host.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return
    // Vertical touch gestures page the site without tugging the model.
    if(e.pointerType==='touch' && !dragging) {
      if(!touchStart)return
      const dx=Math.abs(e.clientX-touchStart.clientX)
      const dy=Math.abs(e.clientY-touchStart.clientY)
      if(Math.max(dx,dy)<6)return
      const start=touchStart
      touchStart=undefined
      if(dy>=dx)return
      grab(start)
    }
    locate(e)
  })
  function leave(){
    inside=false
    host.classList.remove('pointing')
  }
  function release(e:PointerEvent){
    if(!e.isPrimary)return
    if(dragging && e.type==='pointerup')playCue('glass')
    touchStart=undefined
    if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId)
    dragging=undefined
    host.classList.remove('grabbing')
    if (e.pointerType!=='mouse')leave()
  }
  host.addEventListener('pointerup',release)
  host.addEventListener('pointercancel',release)
  host.addEventListener('pointerleave',leave)
  function physics(dt:number) {
    // Spring anchors restore the composition after a drag. Each pair has its own
    // projected collision radius so the foreground and back layer may overlap.
    for(const a of bodies) {
      if(a===dragging) {
        a.speed.set((pointer.x-dragStart.x-a.offset.x)*17,(pointer.y-dragStart.y-a.offset.y)*17).clampLength(0,17)
      } else {
        a.speed.addScaledVector(a.offset,-dt*30)
        if(inside && !dragging){
          const dx=a.origin.x+a.offset.x-pointer.x,dy=a.origin.y+a.offset.y-pointer.y
          const f=Math.max(0,1.6+a.radius-Math.hypot(dx,dy))*dt*(a.model===hero?1.2:7.4)
          a.speed.x+=f*dx
          a.speed.y+=f*dy
        }
        a.speed.multiplyScalar(Math.exp(-dt*6))
      }
    }
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++) {
      const a=bodies[i],b=bodies[j]
      const dx=a.origin.x+a.offset.x-b.origin.x-b.offset.x
      const dy=a.origin.y+a.offset.y-b.origin.y-b.offset.y
      const distance=Math.hypot(dx,dy)||.001
      const overlap=a.radius+b.radius-distance
      if(overlap<=0)continue
      const impulse=overlap*dt*100/distance
      if(a!==dragging){a.speed.x+=impulse*dx;a.speed.y+=impulse*dy}
      if(b!==dragging){b.speed.x-=impulse*dx;b.speed.y-=impulse*dy}
    }
    for(const a of bodies)a.offset.addScaledVector(a.speed,dt).clampLength(0,a===bodies[0]?2.8:3.35)
  }
  const target=new T.Vector2()
  function animate(now:number) {
    frame=0
    if(progress>=.95||document.hidden)return
    const elapsed=(now-last)/1000
    const dt=Math.min(.04,elapsed)
    // Fall back to a lower backing resolution on devices with slow fragment shaders.
    if(elapsed>0 && elapsed<.5 && maxDpr>.85) {
      sampleTime+=elapsed
      if(++samples>=35) {
        if(sampleTime>1.25) {
          maxDpr=Math.max(.85,Math.min(devicePixelRatio,maxDpr)*.76)
          resize()
        }
        samples=0
        sampleTime=0
      }
    }
    last=now
    time+=dt
    uniforms.time.value=time
    physics(dt*.5)
    physics(dt*.5)
    aim.lerp(inside ? mouse : target.set(0,0),1-Math.exp(-5*dt))
    hit.lerp(inside ? pointer : target.set(1.82+.24*Math.sin(time*.7),.46+.13*Math.sin(time*.52)),1-Math.exp(-6*dt))
    bodies.forEach(({model,origin,angle,offset},i)=>{
      const phase=time*.69+i*12.8
      const weight=i===0?.45:1
      model.position.copy(origin)
      model.position.x+=offset.x+weight*.09*Math.sin(phase)+aim.x*(.11+origin.z*.04)
      model.position.y+=offset.y+weight*.12*Math.cos(phase*1.32)+aim.y*(.1+origin.z*.04)
      model.rotation.set(
        angle.x+.055*Math.sin(phase)-.29*aim.y-offset.y*.43,
        angle.y+.061*Math.cos(phase)+.38*aim.x+offset.x*.43,
        angle.z+.054*Math.sin(phase*.64)+.04*aim.x+.13*offset.x,'ZXY')
    })
    // Layer zero supplies the image actually refracted through layer one.
    camera.layers.set(0)
    renderer.setRenderTarget(back)
    renderer.render(scene,camera)
    camera.layers.enable(1)
    renderer.setRenderTarget(null)
    renderer.render(scene,camera)
    host.classList.add('active')
    frame=requestAnimationFrame(animate)
  }
  function start(){
    if(!frame && progress<.95 && !document.hidden) {
      last=performance.now()
      frame=requestAnimationFrame(animate)
    }
  }
  resize()
  new ResizeObserver(resize).observe(host)
  document.addEventListener('visibilitychange',start)
  canvas.addEventListener('webglcontextlost',()=>{
    host.classList.remove('active')
    cancelAnimationFrame(frame)
    frame=0
  })
  canvas.addEventListener('webglcontextrestored',start)
  host.prepend(canvas)
  return {
    setProgress(p:number){
      progress=p
      if(p>.15)leave()
      start()
    }
  }
}
