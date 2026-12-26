(async()=>{'use strict';
const stage=document.querySelector('.paper-stage'),canvas=document.getElementById('paper-canvas'),world=document.querySelector('.paper-world'),nav=document.querySelector('.paper-nav'),links=[...nav.querySelectorAll('[data-chapter]')],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const paths=['design','photo','art'],mobileSize=()=>innerWidth<=720,artPeel=.47;
const poseCenters=[[-5.65,-1.10],[3.35,-2.90],[7.7,-4.65]],idleCenter=[-4.1,-1.1];
const underlayBoxes=[[-4.963,.984,2.600], [3.468,-1.005,2.850], [7.821,-2.832,2.900]];
let hitData=null;
async function prepareHit(){if(hitData)return hitData;const [m,b,im]=await Promise.all([fetch('paper20/mesh-meta.json').then(r=>r.json()),fetch('paper20/mesh.bin').then(r=>r.arrayBuffer()),new Promise((res,rej)=>{const a=new Image();a.onload=()=>res(a);a.onerror=rej;a.src='paper20/underlays.png'})]);const arr=k=>{let a=m.arrays[k];return new ({'<f4':Float32Array,'<u2':Uint16Array,'<i2':Int16Array}[a.type])(b,a.offset,a.length)};const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);hitData={pos:arr('position'),d:Array.from({length:5},(_,i)=>arr('delta'+i)),ind:arr('index'),scale:m.deltaScale,alpha:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};return hitData}
prepareHit().catch(()=>{});
function hitWork(i,x,y,weights){const h=hitData;if(!h||i<0)return false;const [cx,cy,w]=underlayBoxes[i],u=(x-cx)/w+.5,v=(y-cy)/w+.5;if(u<=0||u>=1||v<=0||v>=1)return false;const tx=Math.floor((u+i)/3*h.w),ty=Math.floor((1-v)*h.h);if(h.alpha[(ty*h.w+tx)*4+3]<45)return false;
 const a=h.pos,d=h.d,k=h.scale,ind=h.ind;function point(n){const j=n*3;let X=a[j],Y=a[j+1];for(let z=0;z<5;z++){X+=d[z][j]*weights[z]*k;Y+=d[z][j+1]*weights[z]*k}return [X,Y]}
 for(let t=0;t<ind.length;t+=3){const A=point(ind[t]),B=point(ind[t+1]),C=point(ind[t+2]);if(x<Math.min(A[0],B[0],C[0])||x>Math.max(A[0],B[0],C[0])||y<Math.min(A[1],B[1],C[1])||y>Math.max(A[1],B[1],C[1]))continue;const edge=(P,Q)=>(Q[0]-P[0])*(y-P[1])-(Q[1]-P[1])*(x-P[0]);const a1=edge(A,B),b1=edge(B,C),c1=edge(C,A);if((a1>=0&&b1>=0&&c1>=0)||(a1<=0&&b1<=0&&c1<=0))return false}
 return true;
}
let fallbackOn=false;
function fallback(reason='unavailable'){
 if(fallbackOn)return;fallbackOn=true;world.dataset.rendererReason=reason;world.dataset.fallback='true';delete world.dataset.ready;
 let selected=-1,opened=false,generation=0,busy=false,visible=null;const wrap=document.querySelector('.paper-fallback'),fb=document.createElement('canvas');
 fb.className='mobile-paper-animation';fb.width=650;fb.height=1400;wrap.appendChild(fb);const ctx=fb.getContext('2d',{alpha:false}),cache=new Map();
 function get(k){if(cache.has(k))return cache.get(k);const im=new Image();im.src='paper20/frames/'+k+'.webp';const p=new Promise((res,rej)=>{im.onload=()=>res(im);im.onerror=rej;if(im.complete&&im.naturalWidth)res(im)});cache.set(k,p);return p}
 const frame=(g,k)=>g+'-'+String(k).padStart(2,'0');
 function draw(im){if(!ctx)return;ctx.fillStyle='#fff';ctx.fillRect(0,0,650,1400);ctx.drawImage(im,0,0,650,1400);wrap.dataset.animationReady='true'}
 async function animate(sequence){const token=++generation;busy=true;try{const ims=await Promise.all(sequence.map(get));if(token!==generation)return;let t0=performance.now();function step(t){if(token!==generation)return;let k=reduce?ims.length-1:Math.min(ims.length-1,Math.floor((t-t0)/32));draw(ims[k]);visible=sequence[k];if(k<ims.length-1)requestAnimationFrame(step);else busy=false}requestAnimationFrame(step)}catch(e){if(token===generation){busy=false;delete wrap.dataset.animationReady}}}
 function travel(i){const seq=[];if(selected>=0){if(!opened)for(let k=0;k<12;k++)seq.push(frame(paths[selected]+'hold',k));for(let k=15;k>=0;k--)seq.push(frame(paths[selected],k))}for(let k=0;k<16;k++)seq.push(frame(paths[i],k));selected=i;opened=true;nav.dataset.active=paths[i];world.dataset.state=paths[i];links.forEach((a,k)=>k===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));animate(seq)}
 function toggle(){if(selected<0){travel(0);return}const seq=[];if(opened){for(let k=11;k>=0;k--)seq.push(frame(paths[selected]+'hold',k))}else{for(let k=0;k<12;k++)seq.push(frame(paths[selected]+'hold',k))}opened=!opened;animate(seq)}
 if(mobileSize()&&ctx&&!reduce){let idleStart=performance.now(),idleLast=-1;function idle(t){if(selected>=0||busy)return;let k=Math.floor((t-idleStart)/430)%8;if(k!==idleLast){idleLast=k;get(frame('idle',k)).then(im=>{if(selected<0&&!busy&&idleLast===k)draw(im)}).catch(()=>{})}requestAnimationFrame(idle)}requestAnimationFrame(idle)}
 links.forEach((el,i)=>el.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!mobileSize())return;if(selected===i&&opened&&!busy)return;e.preventDefault();e.stopImmediatePropagation();if(selected===i)toggle();else travel(i)},true));
 let swipe=null;wrap.addEventListener('pointerdown',e=>{swipe={x:e.clientX,y:e.clientY}});wrap.addEventListener('pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>30){const i=Math.max(0,Math.min(2,(selected<0?0:selected)+(dx<0?1:-1)));if(i!==selected)travel(i);return}if(Math.abs(dy)>18||busy)return;
 if(selected>=0&&opened){const r=fb.getBoundingClientRect(),scale=Math.max(r.width/650,r.height/1400),px=(e.clientX-r.left+(650*scale-r.width)/2)/scale,py=(e.clientY-r.top+(1400*scale-r.height)/2)/scale,ex=6.45,ey=ex*1400/650,cam=poseCenters[selected],x=(px/650-.5)*ex/1.02+cam[0],y=(.5-py/1400)*ey/1.02+cam[1],weights=[.5,.5,0,0,0];weights[selected+2]=selected===2?artPeel:1;if(hitWork(selected,x,y,weights)){location.assign(links[selected].href);return}}
 toggle()}); 
}
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false})||canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'default',preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:false});
if(!gl){fallback('webgl2-unavailable');return}
const base='paper20/';
const loadImage=(src)=>new Promise((resolve,reject)=>{const a=new Image();a.onload=()=>resolve(a);a.onerror=reject;a.src=src});
try{
const [meta,bin,albedo,normal,material,underlays]=await Promise.all([fetch(base+'mesh-meta.json').then(r=>r.json()),fetch(base+'mesh.bin').then(r=>r.arrayBuffer()),loadImage(base+'albedo.webp'),loadImage(base+'normal.webp'),loadImage(base+'height.webp'),loadImage(base+'underlays.png')]);
const arr=k=>{let a=meta.arrays[k];return new ({'<f4':Float32Array,'<u2':Uint16Array,'<i2':Int16Array}[a.type])(bin,a.offset,a.length)};
const vertCommon=`
uniform vec4 u_weights;uniform float u_weight4,u_scale;uniform vec3 u_camera;uniform vec2 u_extent;uniform vec3 u_L,u_R,u_U;
vec3 displace(vec3 p,vec3 d0,vec3 d1,vec3 d2,vec3 d3,vec3 d4){return p+u_scale*(d0*u_weights.x+d1*u_weights.y+d2*u_weights.z+d3*u_weights.w+d4*u_weight4);}
vec3 lightCoord(vec3 p){return vec3(dot(p,u_R)/12.6,dot(p,u_U)/12.6,-dot(p,u_L)/17.0);}
vec4 cameraCoord(vec3 p){return vec4((p.xy-u_camera.xy)*2./u_extent*u_camera.z,clamp(-p.z*.07,-.98,.98),1.);}
`;
const attrib=`layout(location=0) in vec3 a_position;layout(location=1) in vec3 a_normal;layout(location=2) in vec3 a_tangent;layout(location=3) in vec2 a_uv;layout(location=4) in vec3 a_d0;layout(location=5) in vec3 a_d1;layout(location=6) in vec3 a_d2;layout(location=7) in vec3 a_d3;layout(location=8) in vec3 a_d4;`;
const pexpr='displace(a_position,a_d0,a_d1,a_d2,a_d3,a_d4)';
const shad=`
uniform sampler2D u_shadow;
float shadowAt(vec3 p,float radius,float bias){
 vec3 q=vec3(dot(p,u_R)/12.6,dot(p,u_U)/12.6,-dot(p,u_L)/17.0)*.5+.5;
 if(q.x<=0.||q.x>=1.||q.y<=0.||q.y>=1.)return 1.;
 float vis=0.;float w=0.;
 for(int i=0;i<64;i++){float a=float(i)*2.39996323;float r=sqrt((float(i)+.5)/64.);vec2 off=vec2(cos(a),sin(a))*r*radius;float d=texture(u_shadow,q.xy+off).r;float k=exp(-r*r*1.6);vis+=smoothstep(q.z-bias-.0014,q.z-bias+.0014,d)*k;w+=k;}
 return vis/w;
}
`;
const vsPaper='#version 300 es\nprecision highp float;'+attrib+vertCommon+`
out vec3 v_world,v_normal,v_tangent;out vec2 v_uv;
void main(){v_world=${pexpr};v_normal=a_normal;v_tangent=a_tangent;v_uv=a_uv;gl_Position=cameraCoord(v_world);}
`;
const fsPaper='#version 300 es\nprecision highp float;uniform vec3 u_L,u_R,u_U;uniform sampler2D u_albedo,u_normal,u_material;in vec3 v_world,v_normal,v_tangent;in vec2 v_uv;out vec4 outColor;'+shad+`
void main(){
 vec3 N=normalize(v_normal);vec3 F=normalize(cross(dFdx(v_world),dFdy(v_world))); if(dot(F,N)<0.)F=-F;N=normalize(mix(N,F,.10));if(N.z<0.)N=-N;vec3 T=normalize(v_tangent-N*dot(v_tangent,N));vec3 B=normalize(cross(N,T));
 vec3 m=texture(u_normal,v_uv).rgb*2.-1.;vec3 n=normalize(T*m.x*.66+B*m.y*.66+N*max(.48,m.z));
 vec3 base=texture(u_albedo,v_uv).rgb;
 // Single broad light, diffuse matte fibers, thin-paper transmission on the back of a fold.
 float diffuse=max(0.,dot(n,u_L)),back=max(0.,dot(-n,u_L));
 float self=shadowAt(v_world,.012,.0035);
 float rough=texture(u_material,v_uv).g;
 float light=.67+.36*diffuse+.16*back;
 light*=.90+.10*self;
 vec3 col=pow(max(base,vec3(.001)),vec3(2.2))*light;
 float spec=pow(max(0.,dot(n,normalize(vec3(0,0,1)+u_L))),mix(22.,6.,rough))*.018;
 col+=spec;
 col=pow(clamp(col,0.,1.),vec3(1./2.2));
 if(!gl_FrontFacing)col=mix(col,vec3(.94,.92,.89),.075);
 outColor=vec4(col,1.);
}`;
const vsDepth='#version 300 es\nprecision highp float;'+attrib+vertCommon+`void main(){vec3 p=${pexpr};gl_Position=vec4(lightCoord(p),1.);}`;
const fsDepth='#version 300 es\nprecision mediump float;void main(){}';
const vsFloor='#version 300 es\nprecision highp float;layout(location=0) in vec2 a_pos;out vec2 v_clip;void main(){v_clip=a_pos;gl_Position=vec4(a_pos,.999,1.);}';
const fsFloor='#version 300 es\nprecision highp float;in vec2 v_clip;uniform vec3 u_camera,u_L,u_R,u_U;uniform vec2 u_extent;uniform vec4 u_weights;uniform float u_weight4,u_phone;uniform sampler2D u_underlays;out vec4 outColor;'+shad+`
vec4 lay(vec2 xy,vec2 c,float idx,float width,float height){
 vec2 p=(xy-c)/vec2(width,height)+.5;
 // Explicit stable footprint, calculated outside conditionals. Padded tile,
 // no level-of-detail selection on a divergent shader branch.
 vec2 dx=dFdx(p)*1024.,dy=dFdy(p)*1024.;
 float lod=clamp(log2(max(1.,max(length(dx),length(dy)))),0.,7.);
 vec2 q=clamp(p,vec2(.004),vec2(.996));
 vec4 a=textureLod(u_underlays,vec2((q.x+idx)/3.,q.y),lod);
 float inside=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);
 a.rgb=min(a.rgb,vec3(a.a));return a*inside;
}
void main(){vec2 xy=v_clip*u_extent*.5/u_camera.z+u_camera.xy;vec3 p=vec3(xy,0);float sh=shadowAt(p,.030,.0018);
 vec3 ground=mix(vec3(.985,.982,.978),vec3(1.),u_phone);float diffuse=mix(.99-.025*length(v_clip*vec2(.55,.35)),1.,u_phone);ground*=diffuse;
 vec4 d=lay(xy,vec2(-4.963,0.984),0.,2.600,2.600);
 vec4 ph=lay(xy,vec2(3.468,-1.005),1.0,2.850,2.850);
 vec4 a=lay(xy,vec2(7.821,-2.832),2.0,2.900,2.900);
 ground=ground*(1.-d.a)+d.rgb;ground=ground*(1.-ph.a)+ph.rgb;ground=ground*(1.-a.a)+a.rgb;
 vec3 shade=ground*vec3(.70,.685,.66);outColor=vec4(mix(ground,shade,(1.-sh)*.50),1.);}
`;
const vsLine='#version 300 es\nprecision highp float;layout(location=0) in vec3 a_position;layout(location=3) in vec4 a_color;layout(location=4) in vec3 a_d0;layout(location=5) in vec3 a_d1;layout(location=6) in vec3 a_d2;layout(location=7) in vec3 a_d3;layout(location=8) in vec3 a_d4;'+vertCommon+`out vec4 v_color;void main(){v_color=a_color;gl_Position=cameraCoord(${pexpr});}`;
const fsLine='#version 300 es\nprecision mediump float;in vec4 v_color;out vec4 outColor;void main(){outColor=v_color;}';
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function program(v,f){let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(const k of ['u_weights','u_weight4','u_scale','u_camera','u_extent','u_L','u_R','u_U','u_albedo','u_normal','u_material','u_shadow','u_underlays','u_phone'])u[k]=gl.getUniformLocation(p,k);return {p,u}}
const paper=program(vsPaper,fsPaper),depth=program(vsDepth,fsDepth),floor=program(vsFloor,fsFloor),line=program(vsLine,fsLine);
function attr(index,n,data,type=gl.FLOAT){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,n,type,false,0,0)}
const paperVAO=gl.createVertexArray();gl.bindVertexArray(paperVAO);attr(0,3,arr('position'));attr(1,3,arr('normal'));attr(2,3,arr('tangent'));attr(3,2,arr('uv'));for(let i=0;i<5;i++)attr(4+i,3,arr('delta'+i),gl.SHORT);const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,arr('index'),gl.STATIC_DRAW);
const floorVAO=gl.createVertexArray();gl.bindVertexArray(floorVAO);attr(0,2,new Float32Array([-1,-1,1,-1,-1,1,1,1]));
const lineVAO=gl.createVertexArray();gl.bindVertexArray(lineVAO);attr(0,3,arr('linePosition'));attr(3,4,arr('lineColor'));for(let i=0;i<5;i++)attr(4+i,3,arr('lineDelta'+i),gl.SHORT);gl.bindVertexArray(null);
function tex(im,unit){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);return t}
tex(albedo,0);tex(normal,1);tex(material,2);tex(underlays,4);
const SIZE=1024,shadowTex=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SIZE,SIZE,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('shadow framebuffer incomplete');gl.bindFramebuffer(gl.FRAMEBUFFER,null);
const normalize=a=>{const d=Math.hypot(...a);return a.map(v=>v/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const L=normalize([-.47,.53,.78]),R=normalize(cross([0,1,0],L)),U=cross(L,R);
let center=[-.32,0],goal=[-.32,0],vel=[0,0],zoom=1.065,goalZoom=1.065,zvel=0,leaving=false,last=performance.now(),active=-1;let focus=[0,0,0],goalFocus=[0,0,0];const move=[[-5.65,1.15],[3.35,-.65],[7.7,-2.4]],mobile=()=>canvas.getBoundingClientRect().width<721;
function select(index){if(leaving)return;active=index;goal=move[index].slice();if(mobile())goal=poseCenters[index].slice();goalZoom=mobile()?1.02:1.20;goalFocus=[0,0,0];goalFocus[index]=index===2?artPeel:1;nav.dataset.active=links[index].dataset.chapter}
let tapIndex=-1,drag=null,mobileOpened=false,lastPose=null;
const coarse=()=>matchMedia('(hover: none), (pointer: coarse)').matches||mobile();
const hint=document.querySelector('.paper-instruction');function setHint(active){if(!hint)return;hint.dataset.i=active?'enterHint':'tapHint';hint.textContent=labels[window.paperLanguage||'en'][hint.dataset.i]}
function settle(){if(leaving)return;active=-1;goalFocus=[0,0,0];goal=mobile()?idleCenter.slice():[-.32,0];goalZoom=mobile()?1:1.065;nav.removeAttribute('data-active')}
links.forEach((el,i)=>{
 el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!coarse())select(i)});
 el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!coarse()&&!leaving)settle()});
 el.addEventListener('focus',()=>{if(!coarse())select(i)});
 el.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  if(coarse()&&(tapIndex!==i||!mobileOpened)){e.preventDefault();tapIndex=i;mobileOpened=true;select(i);setHint(true);el.setAttribute('aria-current','true');links.forEach((other,k)=>{if(k!==i)other.removeAttribute('aria-current')});return}
  if(reduce)return;e.preventDefault();select(i);leaving=true;goalZoom=3.0;goalFocus[i]=i===2?artPeel:1;stage.dataset.leaving='1';setTimeout(()=>location.assign(el.href),740)
 })
});
canvas.addEventListener('pointerdown',e=>{if(!coarse()||leaving)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,g:[...goal],moved:false}});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||leaving)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<12&&!drag.moved)return;drag.moved=true;const rect=canvas.getBoundingClientRect();goal=[Math.max(-5.4,Math.min(8.5,drag.g[0]-(e.clientX-drag.x)*10.8/rect.height)),Math.max(-3.8,Math.min(3.,drag.g[1]+(e.clientY-drag.y)*10.8/rect.height))];});
function endDrag(e){if(!drag)return;const d=drag;drag=null;if(d.moved||e.type==='pointercancel')return;
 if(tapIndex<0){tapIndex=active>=0?active:0;mobileOpened=true;select(tapIndex);links[tapIndex].setAttribute('aria-current','true');return}
 if(mobileOpened&&lastPose){const r=canvas.getBoundingClientRect(),{cam,extent,weights}=lastPose,x=((e.clientX-r.left)/r.width-.5)*extent[0]/cam[2]+cam[0],y=(.5-(e.clientY-r.top)/r.height)*extent[1]/cam[2]+cam[1];if(hitWork(tapIndex,x,y,weights)){leaving=true;goalZoom=3;stage.dataset.leaving='1';setTimeout(()=>location.assign(links[tapIndex].href),740);return}}
 mobileOpened=!mobileOpened;goalFocus=[0,0,0];if(mobileOpened)goalFocus[tapIndex]=tapIndex===2?artPeel:1;
}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
window.addEventListener('pageshow',()=>{leaving=false;tapIndex=-1;mobileOpened=false;setHint(false);links.forEach(el=>el.removeAttribute('aria-current'));zoom=mobile()?1:1.065;settle();stage.removeAttribute('data-leaving')});
if(mobile()){center=idleCenter.slice();goal=center.slice();zoom=goalZoom=1}
function uni(p,w0,w1,extent,cam){gl.useProgram(p.p);const u=p.u;gl.uniform4f(u.u_weights,w0,w1,focus[0],focus[1]);gl.uniform1f(u.u_weight4,focus[2]);gl.uniform1f(u.u_scale,meta.deltaScale);gl.uniform3fv(u.u_camera,cam);gl.uniform2fv(u.u_extent,extent);gl.uniform3fv(u.u_L,L);gl.uniform3fv(u.u_R,R);gl.uniform3fv(u.u_U,U);gl.uniform1i(u.u_albedo,0);gl.uniform1i(u.u_normal,1);gl.uniform1i(u.u_material,2);gl.uniform1i(u.u_shadow,3);gl.uniform1i(u.u_underlays,4);gl.uniform1f(u.u_phone,mobile()?1:0)}
function tick(t){if(fallbackOn)return;
 const dt=Math.min(.045,Math.max(.001,(t-last)/1000));last=t;const blend=1-Math.exp(-dt*(leaving?8:6));
 for(let k=0;k<2;k++){vel[k]+=(goal[k]-center[k])*82*dt;vel[k]*=Math.exp(-14*dt);center[k]+=vel[k]*dt;}
 for(let k=0;k<3;k++)focus[k]+=(goalFocus[k]-focus[k])*(1-Math.exp(-dt*5.2));
 zvel+=(goalZoom-zoom)*(leaving?64:70)*dt;zvel*=Math.exp(-11*dt);zoom+=zvel*dt;
 const r=canvas.getBoundingClientRect(),D=Math.min(devicePixelRatio||1,r.width<720?2.0:1.6);const w=Math.max(1,Math.round(r.width*D)),h=Math.max(1,Math.round(r.height*D));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
 const aspect=w/h;let eh=mobile()?Math.max(6.6,6.45/aspect):Math.max(9.92,15.86/aspect),ew=eh*aspect;
 let shift=reduce?0:Math.sin(t*.00046)*.12,phase=reduce?.5:.5+.5*Math.sin(t*.00057);const cam=[center[0]+shift,center[1]+(reduce?0:.085*Math.sin(t*.00051)),zoom],extent=[ew,eh];lastPose={cam,extent,weights:[phase,1-phase,...focus]};
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,SIZE,SIZE);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.0,1.1);uni(depth,phase,1-phase,extent,cam);gl.bindVertexArray(paperVAO);gl.drawElements(gl.TRIANGLES,meta.triangleIndices,gl.UNSIGNED_SHORT,0);gl.disable(gl.POLYGON_OFFSET_FILL);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);uni(floor,phase,1-phase,extent,cam);gl.bindVertexArray(floorVAO);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);uni(paper,phase,1-phase,extent,cam);gl.bindVertexArray(paperVAO);gl.drawElements(gl.TRIANGLES,meta.triangleIndices,gl.UNSIGNED_SHORT,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);uni(line,phase,1-phase,extent,cam);gl.bindVertexArray(lineVAO);gl.drawArrays(gl.LINES,0,meta.lineCount);gl.disable(gl.BLEND);
 world.dataset.ready='true';requestAnimationFrame(tick);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('context-lost')});requestAnimationFrame(tick);
}catch(e){console.error('Paper renderer',e);fallback(String(e.message||e))}
})();
