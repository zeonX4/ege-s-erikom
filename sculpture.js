// The studio stills and the interactive meshes use the same three space curves.
// A depth buffer and a normal lookup keep dragging independent of WebGL support.
function mountSculpture(){
 const host=document.querySelector('.model'),canvas=host.querySelector('canvas')
 let ctx,renderer
 const resetButton=document.querySelector('#resetModel')
 const {sin,cos,hypot,exp,min,max,PI}=Math,tau=PI*2
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
 const diff=(a,b)=>a.map((v,i)=>v-b[i])
 const unit=v=>{const length=hypot(...v)||1;return v.map(n=>n/length)}
 function turn(v,a,b,c){
  const [x,y,z]=v,u=x*cos(c)-y*sin(c),v1=x*sin(c)+y*cos(c)
  const w=v1*sin(a)+z*cos(a)
  return [u*cos(b)+w*sin(b),v1*cos(a)-z*sin(a),w*cos(b)-u*sin(b)]
 }
 function path(t,id){
  if(id===0)return [3.45*cos(t),1.43*sin(2*t)+.52*cos(t),1.2*sin(t)]
  if(id===1)return turn([2*cos(t)+1.08*cos(2*t),2*sin(t)-1.08*sin(2*t),1.25*sin(3*t)],.48,.19,.32)
  return turn([2*cos(t),2*sin(t),.82*cos(3*t)],.57,.44,-.2)
 }
 const rows=288,cols=88,stride=cols+1,meshes=[]
 function mesh(id){
  // Transport a rounded rectangular cross-section along each guide curve.
  const point=[],vertices=[],normals=[]
  for(let i=-1;i<=rows+1;i++){
   const t=tau*i/rows,p=path(t,id),tangent=unit(diff(path(t+.003,id),path(t-.003,id)))
   const h=unit(cross(tangent,[0,0,1])),v=cross(tangent,h)
   const angle=t*(id===2?1.5:1)+(id===0?.46:.2)
   const ring=[]
   for(let j=0;j<cols;j++){
    const u=j*tau/cols,c=cos(u),s=sin(u),r=(id===1?.79:.82)*(c**4+s**4)**(-.25)
    const a=1.13*r*c,b=r*s*(id===2?.29:.75)
    const m=a*cos(angle)-b*sin(angle),n=a*sin(angle)+b*cos(angle)
    ring.push(p.map((q,k)=>q+h[k]*m+v[k]*n))
   }
   point.push(ring)
  }
  for(let i=1;i<=rows+1;i++)for(let j=0;j<=cols;j++){
   const k=j%cols,ring=point[i]
   vertices.push(ring[k])
   const along=diff(point[i+1][k],point[i-1][k]),around=diff(ring[(k+1)%cols],ring[(k+cols-1)%cols])
   normals.push(unit(cross(around,along)))
  }
  return {vertices,normals}
 }
 const side=768
 // Shade each pixel from its interpolated surface normal, including during drag.
 function createRenderer(){
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true})
  if(!gl){ctx=canvas.getContext('2d');return null}
  const program=gl.createProgram()
  function shader(type,source){
   const s=gl.createShader(type)
   gl.shaderSource(s,source);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(program,s);gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,`
   attribute vec3 pos;
   attribute vec3 normal;
   uniform vec2 size;
   varying highp vec3 surface;
   void main(){
    gl_Position=vec4((pos.xy/size-0.5)*vec2(2.,-2.),-pos.z*0.1,1.);
    surface=normal;
   }`)
  shader(gl.FRAGMENT_SHADER,`
   precision highp float;
   varying highp vec3 surface;
   float band(float n,float width){float v=n/width;return exp(-v*v);}
   void main(){
    vec3 n=normalize(surface);
    float x=n.x,y=n.y,z=abs(n.z);
    float a=2.*z*(y-.27*x),b=2.*x*z+.21*(2.*z*z-1.),c=2.*z*(z-.32*x)-1.;
    float soft=.26*band(a-.81,.21)+.16*band(b+.8,.16)+.28*band(b-.86,.12);
    float light=.59*band(a-.77,.088)+1.4*band(a-.625,.024)+.62*band(b-.91,.04)+.86*band(b+.89,.022);
    float edge=.74*band(z-.115,.065)+.48*band(z-.29,.028);
    float violet=.6*band(a+.64,.18)+.78*band(a+.38,.035)+1.1*band(a+.85,.063)+.55*band(c+.76,.14);
    float inner=.48*band(x-.4*y+.18,.135)+.24*band(y+.16*x+.22,.22)+.4*band(c+.61,.033);
    vec3 rgb=vec3(31.,20.,58.)+vec3(200.,202.,196.)*(light+soft+edge)
       +vec3(112.,80.,154.)*(violet+inner+.14*(1.+y));
    gl_FragColor=vec4(rgb/255.,1.);
   }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const indices=new Uint16Array(rows*cols*6)
  for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){
   const i=r*stride+q,j=i+stride
   indices.set([i,j,j+1,i,j+1,i+1],6*(r*cols+q))
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  for(const [name,count,offset] of [['pos',3,0],['normal',3,12]]){
   const loc=gl.getAttribLocation(program,name)
   gl.enableVertexAttribArray(loc)
   gl.vertexAttribPointer(loc,count,gl.FLOAT,false,24,offset)
  }
  const size=gl.getUniformLocation(program,'size')
  return (width,height)=>{
   gl.viewport(0,0,width,height)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform2f(size,width,height)
   gl.bufferData(gl.ARRAY_BUFFER,projected,gl.DYNAMIC_DRAW)
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  }
 }
 canvas.onwebglcontextlost=e=>{e.preventDefault();reset()}
 canvas.onwebglcontextrestored=()=>{renderer=undefined;schedule()}
 function material(){
  // Studio strips, soft fill, internal purple reflections and grazing highlights.
  const bytes=new Uint8ClampedArray(side*side*4)
  const band=(n,w)=>exp(-n*n/(w*w))
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const x=i*2/(side-1)-1,y=j*2/(side-1)-1,z=Math.sqrt(max(0,1-x*x-y*y))
   const a=2*z*(y-.27*x),b=2*x*z+.21*(2*z*z-1),c=2*z*(z-.32*x)-1
   const soft=.26*band(a-.81,.21)+.16*band(b+.8,.16)+.28*band(b-.86,.12)
   const light=.59*band(a-.77,.088)+1.4*band(a-.625,.024)+.62*band(b-.91,.04)+.86*band(b+.89,.022)
   const edge=.74*band(z-.115,.065)+.48*band(z-.29,.028)
   const violet=.6*band(a+.64,.18)+.78*band(a+.38,.035)+1.1*band(a+.85,.063)+.55*band(c+.76,.14)
   const inner=.48*band(x-.4*y+.18,.135)+.24*band(y+.16*x+.22,.22)+.4*band(c+.61,.033)
   const base=light+soft+edge,colour=violet+inner+.14*(1+y)
   const idx=4*(i+side*j)
   bytes[idx]=31+200*base+112*colour
   bytes[idx+1]=20+202*base+80*colour
   bytes[idx+2]=58+196*base+154*colour
   bytes[idx+3]=255
  }
  return new Uint32Array(bytes.buffer)
 }
 let texture,depth,frame,pixels,request=0,dirty=false,drag=null
 const projected=new Float32Array((rows+1)*stride*6)
 const identity=()=>[[1,0,0],[0,1,0],[0,0,1]]
 let axes=identity()
 function draw(){
  request=0
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h||!dirty)return
  if(renderer===undefined)renderer=createRenderer()
  const limit=renderer?(drag?1728:2400):(drag?900:1800)
  const scale=min(limit/max(w,h),max(drag?1.5:2.5,devicePixelRatio))
  const width=Math.round(w*scale),height=Math.round(h*scale)
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height
  }
  if(!renderer&&(frame?.width!==width||frame?.height!==height)){
   depth=new Float32Array(width*height)
   frame=ctx.createImageData(width,height)
   pixels=new Uint32Array(frame.data.buffer)
  }
  if(!renderer){pixels.fill(0);depth.fill(-Infinity);texture??=material()}
  const {vertices,normals}=meshes[currentSlide]??=mesh(currentSlide)
  const [a,b,c]=axes,p=projected
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(let i=0;i<vertices.length;i++){
   const [x,y,z]=vertices[i],[u,v,t]=normals[i],k=6*i
   const X=x*a[0]+y*b[0]+z*c[0],Y=-(x*a[1]+y*b[1]+z*c[1])
   p[k]=X;p[k+1]=Y;p[k+2]=x*a[2]+y*b[2]+z*c[2]
   p[k+3]=u*a[0]+v*b[0]+t*c[0]
   p[k+4]=u*a[1]+v*b[1]+t*c[1]
   p[k+5]=u*a[2]+v*b[2]+t*c[2]
   left=min(left,X);top=min(top,Y);right=max(right,X);bottom=max(bottom,Y)
  }
  const fit=.957*min(width/(right-left),height/(bottom-top))
  for(let k=0;k<p.length;k+=6){
   p[k]=(p[k]-(left+right)/2)*fit+width/2
   p[k+1]=(p[k+1]-(top+bottom)/2)*fit+height/2
  }
  function triangle(i,j,k){
   const x=p[i],y=p[i+1],dx=p[j]-x,dy=p[j+1]-y,ex=p[k]-x,ey=p[k+1]-y
   const det=dx*ey-dy*ex
   if(det<.00001)return
   const x1=Math.ceil(min(x,p[j],p[k])),x2=Math.floor(max(x,p[j],p[k]))
   const y1=Math.ceil(min(y,p[j+1],p[k+1])),y2=Math.floor(max(y,p[j+1],p[k+1]))
   for(let yy=y1;yy<=y2;yy++)for(let xx=x1;xx<=x2;xx++){
    const f=((xx-x)*ey-(yy-y)*ex)/det,g=(dx*(yy-y)-dy*(xx-x))/det,h=1-f-g
    if(f<-.00001||g<-.00001||h<-.00001)continue
    const l=yy*width+xx,Z=p[i+2]*h+p[j+2]*f+p[k+2]*g
    if(Z<=depth[l])continue
    depth[l]=Z
    const U=Math.round((1+p[i+3]*h+p[j+3]*f+p[k+3]*g)*(side-1)*.5)
    const V=Math.round((1+p[i+4]*h+p[j+4]*f+p[k+4]*g)*(side-1)*.5)
    pixels[l]=texture[V*side+U]
   }
  }
  if(renderer)renderer(width,height)
  else {
   for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){
    const i=(r*stride+q)*6,j=i+6*stride
    triangle(i,j,j+6);triangle(i,j+6,i+6)
   }
   ctx.putImageData(frame,0,0)
  }
  host.classList.add('rotated')
  resetButton.hidden=false
 }
 function schedule(){if(!request)request=requestAnimationFrame(draw)}
 function rotate(a,b,c){
  axes=axes.map(v=>turn(v,a,b,c))
  dirty=true;schedule()
 }
 function reset(){
  drag=null;dirty=false;axes=identity()
  host.classList.remove('rotated','moving')
  resetButton.hidden=true
 }
 host.onpointerdown=e=>{
  if(e.button!==0||drag)return
  host.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  host.classList.add('moving')
 }
 host.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!dx&&!dy)return
  const rate=4.5/max(180,host.clientHeight)
  if(e.shiftKey)rotate(0,0,-dx*rate)
  else rotate(dy*rate,dx*rate,0)
  drag.x=e.clientX;drag.y=e.clientY
 }
 host.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return
  drag=null;host.classList.remove('moving');schedule()
 }
 host.ondblclick=reset
 host.onkeydown=e=>{
  const delta={ArrowLeft:[0,-.2,0],ArrowRight:[0,.2,0],ArrowUp:[-.2,0,0],ArrowDown:[.2,0,0]}
  if(e.key==='Home')reset()
  else if(delta[e.key])rotate(...delta[e.key])
  else return
  e.preventDefault()
 }
 resetButton.onclick=()=>{reset();host.focus({preventScroll:true})}
 new ResizeObserver(()=>{if(dirty)schedule()}).observe(host)
 return reset
}
