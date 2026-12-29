import{CatmullRomCurve3 as e,Mesh as t,PerspectiveCamera as n,PlaneGeometry as r,Scene as i,ShaderMaterial as a,TextureLoader as o,Vector2 as s,Vector3 as c,Vector4 as l,WebGLRenderer as u}from"./three.module-DL7lddbi.js";var d=new URL(`relief-D5r9bhhh.png`,import.meta.url).href,f=`float hash(vec2 p) {
  vec3 r=fract(p.xyx*.1031);
  r+=dot(r,r.yzx+33.33);
  return fract((r.x+r.y)*r.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`,p=`
varying vec2 uvSky;
uniform float ascent,t,aspect;
${f}
void main(){
  vec2 uv=uvSky;
  float x=(uv.x-.67)*aspect;
  float y=uv.y;
  float lightY=.48+.56*sin(min(ascent*2.6,1.57));
  float sun=length(vec2(x,y-lightY));
  float beam=x/(1.63-y);
  float rays=.55*(pow(noise(vec2(beam*32.+t*.3,t*.32)),3.)+.34*noise(vec2(beam*92.,t*.42)));
  vec3 sea=mix(vec3(.006,.029,.085),vec3(.03,.52,.63),
               smoothstep(-.2,1.1,y)*(.46+.54*exp(-abs(x)*2.)));
  sea+=vec3(.26,.81,.88)*(.85*exp(-sun*4.)+.34*rays*y);
  float spread=smoothstep(.32,.98,ascent);
  float exposure=smoothstep(.33,1.0,ascent+.16*y+.065*rays);
  vec3 col=mix(sea,vec3(1.),exposure);
  col+=vec3(.24,.36,.39)*rays*spread*(1.-exposure);
  col=mix(col,vec3(1.),smoothstep(.41,.56,ascent)*(1.-smoothstep(0.,.4,y)));
  float blend=smoothstep(0.,.28,ascent);
  gl_FragColor=vec4(col*blend,blend);
}`,m=`
uniform float t, progress, aspect;
uniform vec4 ripples[8];
uniform vec4 hover;
uniform float turn;
varying vec3 v;
varying float contourOffset;
uniform sampler2D relief;
void main(){
  vec2 p=position.xy;
  vec2 heightData=texture2D(relief,vec2(uv.x,1.-uv.y)).rg;
  float height=dot(heightData,vec2(256.,1.))*255./8192.;
  v=vec3(p.x,height*.71,p.y);
  // Push projected contours away from the pointer without stretching the radius on wide screens.
  gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
  contourOffset=0.;
  if(gl_Position.w>.1){
    vec2 uv=gl_Position.xy/gl_Position.w*.5+.5;
    vec2 offset=uv-hover.xy;
    float proximity=length(offset*vec2(aspect,1.));
    float push=1.28*hover.z*exp(-258.*proximity*proximity);
    gl_Position.xy+=offset*push*2.*gl_Position.w;
    float wake=0.;
    for(int i=0;i<8;i++){
      vec4 drop=ripples[i];
      float age=drop.z;
      if(age>=1.)continue;
      vec2 delta=(uv-drop.xy)*vec2(aspect,1.);
      float r2=dot(delta,delta);
      if(r2>.04)continue;
      float envelope=exp(-r2*390.)*smoothstep(0.,.1,age)*(1.-smoothstep(.1,1.,age));
      wake+=sin(delta.y*46.+delta.x*14.+1.7-age*8.)*envelope*drop.w;
    }
    // A rotating shear acts on the bands without turning the rock mesh.
    float angle=turn*2.6-proximity*24.;
    vec2 radial=offset*vec2(aspect,1.);
    float curl=dot(radial,vec2(cos(angle),sin(angle)))*10.;
    contourOffset=.17*wake/(1.+abs(wake)*.7)
                  +curl*hover.z*exp(-172.*proximity*proximity);
  }
}`,h=`
varying vec3 v;
varying float contourOffset;
uniform float t,progress,ascent,turn;
${f}
uniform sampler2D relief;
// Sweep arcs around each summit. Integer repeats keep the phase continuous
// at the angular seam, and neighbouring elevations follow in sequence.
vec2 orbitBand(vec2 delta,float phase){
  float r2=dot(delta,delta);
  float weight=1./(1.+r2*r2*.025);
  float angle=atan(delta.y,delta.x+.00001);
  float arc=.5+.5*cos(4.*angle-phase);
  return vec2(weight*arc*arc*arc,weight);
}
void main(){
  vec3 terrain=texture2D(relief,vec2(v.x,-v.z)/32.+.5).rgb;
  float height=dot(terrain.rg,vec2(256.,1.))*255./8192.*.71;
  float light=terrain.b;
  vec2 strata=vec2(v.x+.65*v.z,v.y*1.8+.23*v.z);
  float grain=.5*noise(strata*13.)+.32*noise(strata*46.)+.18*noise(strata*118.);
  float dist=length(cameraPosition-v);
  // Rotate a shallow wave through the contour field across all the ridges.
  vec2 axis=vec2(cos(turn),sin(turn));
  vec2 flow=vec2(dot(v.xz,axis),dot(v.xz,vec2(-axis.y,axis.x)));
  float current=.065*sin(flow.x*.91+flow.y*.38-t*1.25)
               +.025*sin(flow.y*1.34+t*1.55);
  // Trace the same relief used to shade the rock, including the fine gullies.
  float f=height*9.+contourOffset+current;
  float width=max(.002,fwidth(f));
  float line=1.-smoothstep(.03,.03+width*.68,abs(fract(f+.5)-.5));
  line*=1.-smoothstep(.32,1.1,width);
  float phase=t*4.5+turn*1.6-height*3.2;
  vec2 bands=orbitBand(v.xz-vec2(3.7,-2.),phase)
            +orbitBand(v.xz-vec2(-8.,-1.),phase)
            +orbitBand(v.xz-vec2(-4.8,-5.6),phase)
            +orbitBand(v.xz-vec2(4.7,-10.5),phase)
            +orbitBand(v.xz-vec2(8.6,-8.4),phase);
  float pulse=bands.x/bands.y;
  float shimmer=noise(v.xz*2.2+vec2(t*.23,-t*.16));
  vec3 rock=mix(vec3(.004,.019,.048),vec3(.24,.57,.59),pow(light,1.45));
  vec3 face=normalize(cross(dFdx(v),dFdy(v)));
  float rim=pow(1.-abs(dot(face,normalize(cameraPosition-v))),3.);
  float bounce=smoothstep(1.1,3.8,v.y)*(1.-light);
  rock+=vec3(.046,.22,.24)*bounce*(.62+.48*rim);
  rock*=.56+.64*grain+.27*shimmer;
  float ink=line*(.12+.21*light+.52*pulse)*(.72+.48*grain);
  rock=mix(rock,vec3(.23,.86,.88)+vec3(.22,.12,.12)*pulse,ink);
  float glow=exp(-.12*abs(v.x-3.));
  vec3 fog=mix(vec3(.04,.14,.21),vec3(.24,.74,.82),glow);
  rock=mix(rock,fog,smoothstep(4.,21.,dist)*.91);
  rock=mix(rock,vec3(.045,.41,.54),smoothstep(.05,.57,ascent)*.84);
  vec3 porcelain=vec3(.58,.68,.76)+light*.26+line*.13;
  porcelain=mix(porcelain,vec3(1.),smoothstep(10.,21.,dist));
  gl_FragColor=vec4(mix(porcelain,rock,smoothstep(.02,.93,progress)),1.);
}`;async function g(f,g){let _=await new o().loadAsync(d),v=new u({alpha:!0,antialias:!0}),ee=new i,y=new n(53,1,.1,95),b=Array.from({length:8},()=>new l(0,0,1,0)),x=0,S=-1/0,C=new s(-1e3,-1e3),w=new l(.5,.5,0,0),T=new l(.5,.5,0,0),E={turn:{value:0},relief:{value:_},hover:{value:w},ascent:{value:0},t:{value:0},progress:{value:1},aspect:{value:1},ripples:{value:b}},te=new t(new r(32,32,448,448),new a({uniforms:E,vertexShader:m,fragmentShader:h,side:2}));te.frustumCulled=!1;let D=new t(new r(2,2),new a({uniforms:E,depthWrite:!1,depthTest:!1,vertexShader:`varying vec2 uvSky; void main(){uvSky=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:p}));D.frustumCulled=!1,D.renderOrder=-1,ee.add(D,te),g.prepend(v.domElement),v.domElement.setAttribute(`aria-hidden`,`true`);let O=g.querySelector(`.trade-copy p`),k=O.textContent,A=k.length,j=document.createElement(`span`);j.className=`trade-readable`,j.textContent=k;let M=document.createElement(`span`);M.className=`trade-typing`,M.setAttribute(`aria-hidden`,`true`);let ne=document.createTextNode(``),N=document.createElement(`span`);N.className=`trade-caret`;let P=document.createElement(`span`);P.style.visibility=`hidden`,P.textContent=k.slice(0,A),M.append(ne,N,P);let F=[...g.querySelectorAll(`.trade-copy,.trade-slide`)],re=.72,I=(F.length-1)*re;f.parentElement.style.setProperty(`--story-height`,100+I*100+`svh`);let L=-1;O.replaceChildren(j,M);let R=g.querySelector(`.trade-motion`),z=matchMedia(`(prefers-reduced-motion: reduce)`),B=new s,V=new s,ie=t=>new e(t.map(e=>new c(...e))),ae=ie([[0,3.25,6.1],[-8.1,5.45,5.3],[-.45,3.2,-.25],[.25,4.65,-4.7],[.35,5.7,-8.2],[6.7,3.85,-5.55]]),oe=ie([[0,1.87,-1.4],[-9.1,2.85,-3.6],[-5.55,1.88,-6.7],[3.45,2.35,-11.5],[7.8,2.55,-6.5],[4.1,2.05,1.2]]),H=new c,U=new c,W,se,G,K,ce,q=z.matches,J=!1,Y=0,le=0,X=e=>Math.max(0,Math.min(1,e)),Z=e=>e*e*(3-2*e);function Q(){J&&!Y&&(Y=requestAnimationFrame(ue))}function ue(e){if(Y=0,!J)return;let t=g.clientHeight;if(!t)return;let n=Math.min(64,Math.max(0,e-le)),r=f.getBoundingClientRect().top;W??=e;let i=q?1:X((e-W)/1550);se!==i&&g.style.setProperty(`--copy-progress`,i),se=i;let a=Math.max(0,-r/t),o=Math.min(a,I)/re,s=Math.max(0,a-I),c=1-Math.exp(-n/155);K=q||K==null?o:K+(o-K)*c,ce!==o&&F.forEach((e,t)=>{let n=t-o,r=z.matches?Number(t===Math.round(o)):1-Z(X((Math.abs(n)-.16)/.34));e.style.opacity=r,e.style.translate=z.matches?`none`:`0 `+Math.max(-1,Math.min(1,n))*20+`svh`;let i=r<.01;i!==(e.getAttribute(`aria-hidden`)===`true`)&&e.setAttribute(`aria-hidden`,String(i))}),ce=o;let l=z.matches?0:X(s/.69);G=q||G==null?l:G+(l-G)*(1-Math.exp(-n/45)),Math.abs(l-G)<1e-4&&(G=l),E.ascent.value=G;let u=q?A:Math.min(A,Math.max(0,Math.floor((e-W-720)/17)));u!==L&&(L=u,ne.data=k.slice(0,u),P.textContent=k.slice(u,A),N.hidden=u===0||u===A),g.style.setProperty(`--reveal`,1-Z(X(G/.46))),g.style.setProperty(`--rise`,Z(X(G/.4)));let d=z.matches?0:Z(X(s/.22));if(f.parentElement.style.setProperty(`--globe-entry`,z.matches?1:Z(X(s/.3))),g.style.maskImage=d?`linear-gradient(black ${100-50*d}%,transparent)`:`none`,g.style.opacity=1-Z(X(s/.76)),R.hidden=!1,g.inert=G>.45,!q){Q(),E.t.value+=n*42e-5,w.lerp(T,1-Math.exp(-n/(T.z?72:195))),B.lerp(V,1-Math.exp(-n/185)),E.turn.value=E.t.value*.52+B.x*1.12-B.y*.44;for(let e of b)e.z=Math.min(1,e.z+n/740)}le=e;let p=Z(X(G/.63)),m=E.t.value,h=z.matches?0:Math.sin(m*.78)*.085,_=z.matches?0:X(K/(F.length-1));ae.getPoint(_,H),oe.getPoint(_,U);let x=(B.x*.32+h)*(1-p),S=H.x-U.x,C=H.z-U.z;y.position.set(U.x+S*Math.cos(x)+C*Math.sin(x),H.y+p*1.35+B.y*.82+h*1.7,U.z+C*Math.cos(x)-S*Math.sin(x)-p*.18),y.lookAt(U.x-B.x*.34,U.y+p*2.3-B.y*.18,U.z),v.render(ee,y)}g.onpointermove=e=>{let t=g.getBoundingClientRect(),n=(e.clientX-t.left)/t.width,r=(e.clientY-t.top)/t.height;if(q||z.matches||e.pointerType===`touch`)return;w.z<.01&&w.set(n,1-r,0,0),T.set(n,1-r,+!e.target.closest(`button`),0),V.set(n-.5,r-.5);let i=e.timeStamp-S,a=Math.hypot(e.clientX-C.x,e.clientY-C.y);if(i<60||a<6||e.target.closest(`button`))return;let o=.5+.5*X(a/i);C.set(e.clientX,e.clientY),b[x].set(n,1-r,0,o),x=(x+1)%b.length,S=e.timeStamp},g.onpointerleave=()=>{T.z=0,V.set(0,0),C.set(-1e3,-1e3)};function de(){w.z=T.z=0;for(let e of b)e.z=1}function $(e){e&&de(),q=e,R.textContent=q?`▶`:`Ⅱ`,R.setAttribute(`aria-label`,q?`Play animation`:`Pause animation`),Q()}R.onclick=()=>$(!q),z.onchange=()=>$(z.matches),$(q),new ResizeObserver(()=>{g.clientHeight&&(y.aspect=g.clientWidth/g.clientHeight,E.aspect.value=y.aspect,y.updateProjectionMatrix(),v.setPixelRatio(Math.min(devicePixelRatio,1.25)),v.setSize(g.clientWidth,g.clientHeight,!1),Q())}).observe(g),new IntersectionObserver(([e])=>{J=e.isIntersecting,J?window.addEventListener(`scroll`,Q,{passive:!0}):(window.removeEventListener(`scroll`,Q),de(),e.boundingClientRect.top<0&&f.parentElement.style.setProperty(`--globe-entry`,1),K=G=void 0),Q()}).observe(g)}export{g as mountTerrain};