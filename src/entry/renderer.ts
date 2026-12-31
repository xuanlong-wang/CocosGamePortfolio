import vertex from './controls.vert?raw'
import fragment from '../studio.glsl?raw'
import atlasUrl from './controls.webp'

export type Pose = [material:number, x:number, y:number, radius:number, rx:number, ry:number, rz:number, light:number]
type Geometry = [number[], number[]]
export type Draw = (w:number, h:number, items:Pose[], time:number, pulse:number, over:number, streak:number)=>void

// Column-major rotation for the rounded controls. Each has its own local
// perspective so the same object can move all the way across a wide display.
function turnMatrix(rx:number,ry:number,rz:number) {
  const a=Math.cos(rx), b=Math.sin(rx), c=Math.cos(ry), d=Math.sin(ry), e=Math.cos(rz), f=Math.sin(rz)
  return [e*c,f*c,-d, e*d*b-f*a, f*d*b+e*a,c*b, e*d*a+f*b,f*d*a-e*b,c*a]
}
// A continuous bevel includes both the inner and outer D-pad corners.
function keyBoundary(box:boolean) {
  const w=.354, h=.754
  const corners=box?[[h,h],[-h,h],[-h,-h],[h,-h]]:
  [[w,1],[-w,1],[-w,w],[-1,w],[-1,-w],[-w,-w],[-w,-1],[w,-1],[w,-w],[1,-w],[1,w],[w,w]]
  const edge:number[][]=[]
  const normal=(v:number[],t:number[])=>{
    const x=t[0]-v[0], y=t[1]-v[1], n=Math.hypot(x,y)
    return [y/n,-x/n]
  }
  corners.forEach((point,i)=>{
    const n=normal(corners[(i+corners.length-1)%corners.length],point)
    const next=normal(point,corners[(i+1)%corners.length])
    const sign=Math.sign(n[0]*next[1]-n[1]*next[0])
    const radius=box ? .221:sign>0 ? .125:-.097
    const cx=point[0]-(n[0]+next[0])*radius, cy=point[1]-(n[1]+next[1])*radius
    const start=Math.atan2(n[1],n[0])
    const steps=box?16:11
    for (let j=0;j<=steps;j++){
      const theta=start+sign*(Math.PI*.5)*(j/steps)
      const x=Math.cos(theta),y=Math.sin(theta)
      edge.push([cx+radius*x,cy+radius*y,x,y])
    }
  })
  return edge
}
function roundedSolid(kind:number):Geometry {
  const box=kind===7,coin=kind===9
  const edge=coin?Array.from({length:112},(_,i)=>{
    const v=i/112*Math.PI*2,x=Math.cos(v),y=Math.sin(v)
    return [x,y,x,y]
  }):keyBoundary(box)
  const vertices=[], faces=[], n=edge.length
  const bevel=coin ? .066:box ? .185:.081
  const half=coin ? .478:box ? .696:.232
  const steps=coin?9:box?11:15
  let line=0
  for(const sign of [-1,1]){
    for(let i=0;i<=steps;i++,line++){
      const a=(sign===1?i/steps:i/steps-1)*Math.PI*.5
      const c=Math.cos(a),s=Math.sin(a)
      const inset=bevel*(1-c),z=sign*(half-bevel)+bevel*s
      for (let j=0;j<n;j++){
        const [x,y,nx,ny]=edge[j]
        vertices.push(x-inset*nx,y-inset*ny,z,c*nx,c*ny,s)
        if (line) {
          const a=(line-1)*n+j, b=(line-1)*n+(j+1)%n
          faces.push(a,b,a+n,b,b+n,a+n)
        }
      }
    }
  }
  for(const dir of [-1,1]){
    const off=dir>0?(line-1)*n:0, i=vertices.length/6
    vertices.push(0,0,dir*half,0,0,dir)
    for(let j=0;j<n;j++) faces.push(i,off+j,off+(j+1)%n)
  }
  return [vertices,faces]
}
function roundForm(pill:boolean):Geometry {
  const points=[],indices=[]
  const steps=pill?21:31, segments=pill?56:72
  const r=pill ? .377:1, d=1-r
  let line=0
  for (const side of [-1,1]){
    for(let j=0;j<=steps;j++,line++){
      const phi=(side<0?j/steps-1:j/steps)*Math.PI*.5
      const x=Math.sin(phi),width=Math.cos(phi)
      for(let k=0;k<segments;k++){
        const v=k/segments*Math.PI*2
        const y=Math.cos(v)*width,z=Math.sin(v)*width
        points.push(side*d+x*r,y*r,z*r,x,y,z)
        if (line) {
          const m=(line-1)*segments+k, b=(line-1)*segments+(k+1)%segments
          indices.push(m,b,m+segments,b,b+segments,m+segments)
        }
      }
    }
  }
  return [points,indices]
}
// Sprite rectangles, radius and camera angles baked from these same meshes.
// Used on devices without reliable GPU acceleration.
const samples=[
  [0,0,768,310,-.31,-.29,-.19],
  [768,0,384,148,.29,-.28,.22],
  [1152,0,384,157,.13,.06,.06],
  [768,384,192,85,-.1,.03,0],
  [1152,384,384,171,.2,.18,.17],
  [960,384,192,72,-.49,.21,-.21],
  [768,576,192,75,-.52,.16,.09],
  [0,768,384,141,.42,-.56,-.37],
  [384,768,384,150,.2,-.22,.5],
  [768,768,384,153,-.7,.34,-.34],
  [1152,768,384,150,.24,.32,.68]
]
export function createRenderer(canvas:HTMLCanvasElement):Draw|null {
  const options:WebGLContextAttributes={alpha:true,premultipliedAlpha:true,antialias:true,depth:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true}
  const gl=canvas.getContext('webgl2',options) ?? canvas.getContext('webgl',options)
  if(!gl) return null
  const driver=gl.getExtension('WEBGL_debug_renderer_info')
  if(driver && /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL)))return null
  const compile=(type:number,source:string)=>{
    const s=gl.createShader(type)!
    gl.shaderSource(s,source)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s) || 'Shader unavailable')
    return s
  }
  const prog=gl.createProgram()!
  gl.attachShader(prog,compile(gl.VERTEX_SHADER,vertex))
  gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fragment))
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog) || 'Shader link failed')
  gl.useProgram(prog)
  const handles:Record<string,WebGLUniformLocation|null>={}
  for (const key of ['uSize','uPose','uModel','uMat','uFx','uLight']) handles[key]=gl.getUniformLocation(prog,key)
  const a=gl.getAttribLocation(prog,'aPoint'), n=gl.getAttribLocation(prog,'aNormal')
  gl.enableVertexAttribArray(a)
  gl.enableVertexAttribArray(n)
  const make=([vs,fs]:Geometry)=>{
    const vbo=gl.createBuffer(),ibo=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vs),gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(fs),gl.STATIC_DRAW)
    return {vbo,ibo,count:fs.length}
  }
  const pad=make(roundedSolid(0)), key=make(roundedSolid(7)), coin=make(roundedSolid(9))
  const ball=make(roundForm(false)),tablet=make(roundForm(true))
  const bodies=[pad,pad,ball,ball,ball,coin,coin,key,tablet,coin,tablet]
  gl.clearColor(0,0,0,0)
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  return (w,h,items,time,pulse,over,streak)=>{
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform2f(handles.uSize,w,h)
    gl.uniform4f(handles.uFx,time,pulse,over,streak)
    for(let i=0;i<items.length;i++){
      const [id,x,y,r,rx,ry,rz,light]=items[i]
      if(r<1 || light<.01) continue
      const {vbo,ibo,count}=bodies[id]
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
      gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,0)
      gl.vertexAttribPointer(n,3,gl.FLOAT,false,24,12)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
      gl.uniform1i(handles.uMat,id)
      gl.uniformMatrix3fv(handles.uModel,false,turnMatrix(rx,ry,rz))
      gl.uniform4f(handles.uPose,x,y,r,.89-i*1.78/items.length)
      gl.uniform1f(handles.uLight,light)
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
    }
  }
}
export function createFallback(ctx:CanvasRenderingContext2D, onReady:()=>void, onError:()=>void):Draw {
  const {canvas}=ctx
  const sheet=new Image()
  sheet.fetchPriority='high'
  sheet.onload=onReady
  sheet.onerror=onError
  sheet.src=atlasUrl
  return (w,h,items)=>{
    if(!sheet.naturalWidth)return
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    for(const [id,x,y,r,rx,ry,rz,light] of items){
      if(r<1||light<.01)continue
      const [sx,sy,sz,sr,ax,ay,az]=samples[id]
      const l=r*sz/(2*sr)
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(az-rz)
      ctx.scale(1-.26*(Math.sin(ry)**2-Math.sin(ay)**2),1-.26*(Math.sin(rx)**2-Math.sin(ax)**2))
      ctx.globalAlpha=Math.min(light,1)
      ctx.drawImage(sheet,sx,sy,sz,sz,-l,-l,2*l,2*l)
      ctx.restore()
    }
  }
}
