(() => {
  'use strict';

/* Each chapter is built in local 3D coordinates. The points, paths and
   lights share a camera so rotation, entry and scroll stay in sync. */
function sculpture(ctx, kind, seed = 0) {
  const {sin,cos,min,max,sqrt,pow,PI,floor} = Math, TAU = 2*PI;
  const unit = a => max(0,min(1,a));
  let randomState = 9319 + seed;
  const random = () => (randomState = (Math.imul(randomState,1664525)+1013904223)>>>0)/4294967296;
  const nodes = [], paths = [], lights = [];
  let yaw = 0, pitch = 0, roll = 0, turn = 0, swing = .16;
  function point(x,y,z,brightness=.8,radius=1.2) {
    const index = nodes.length;
    const theta = index*2.399963, r = 190+random()*64;
    nodes.push({x,y,z,brightness,radius,
      ax:r*cos(theta),ay:r*sin(theta)*.33,az:r*sin(theta)*.81,
      phase:random()*TAU,px:0,py:0,pz:0});
    return index;
  }
  function trail(ids, strength=.4, speed=0, offset=random()) {
    paths.push({ids,strength,speed,offset});
  }
  function beacon(id, strength=1) {lights.push([id,strength,random()*TAU]);}
  const blend = (a,b,t) => a+(b-a)*t;
  function segment(a,b,steps,brightness,radius){
    const chain=[];
    for(let i=0;i<=steps;i++){
      const u=i/steps;
      chain.push(point(blend(a[0],b[0],u),blend(a[1],b[1],u),blend(a[2],b[2],u),brightness,radius));
    }
    return chain;
  }
  function sphere(cx,cy,cz,r,count,brightness=1) {
    for(let i=0;i<count;i++){
      const y=2*(i+.5)/count-1,h=sqrt(1-y*y),a=i*2.399963;
      point(cx+r*h*cos(a),cy+y*r,cz+r*h*sin(a),brightness*(.87-.2*y),r>60?1.34:1.04);
    }
  }
  function ring(radius,width,axis,tilt,flow,broken=false) {
    const edge = [];
    for(let j=0;j<320;j++){
      if (broken && j>119 && j<165) continue;
      const t=TAU*j/319;
      for(let k=0;k<9;k++){
        const a=TAU*k/9, r=radius+width*cos(a);
        const x=r*cos(t), y=r*sin(t), z=width*sin(a);
        const Y=y*cos(tilt)-z*sin(tilt);
        const id=point(x*cos(axis)-Y*sin(axis),x*sin(axis)+Y*cos(axis),
          y*sin(tilt)+z*cos(tilt),.74+.28*sin(a-.8)+.15*cos(3*t),1.03);
        if(k===2)edge.push(id);
      }
    }
    if (broken) {
      trail(edge.slice(0,120),.45,flow);
      trail(edge.slice(120),.45,flow);
      beacon(edge[119]); beacon(edge[120]);
    } else trail(edge,.48,flow);
  }
  if(kind==='focus' || kind==='lost'){
    // A dense core inside three independently inclined gyroscope rings.
    turn=.18; pitch=.2; roll=-.31;
    const lost=kind==='lost';
    if (!lost) sphere(0,0,0,84,2900);
    ring(124,6,.41,1.14,.22,lost);
    ring(163,7,-.85,.94,.18,lost);
    ring(201,5,.06,1.17,.155,lost);
  } else if(kind==='evidence'){
    // Synthetic recurving ridges, deliberately not a personal fingerprint.
    yaw=.24; roll=.25; pitch=.05; swing=.29;
    for(let i=0;i<32;i++){
      const u=.026+i*.031,rx=u*.765,ry=u*.935;
      const start=-.1+.05*u, center=-.075+.095*u;
      function ridge(x,y){
        const X=x+.13*sin(4.4*y+.44)*(1-x*x*1.28)+.03*sin(9*y+3*x);
        const Y=y+.044*sin(5*x-2.1*y),d=(X/.83)**2+(Y/1.045)**2;
        if(d>1 || (i%5===2 && y>.24+i*.006 && y<.31+i*.006 && x<0))return;
        point(X*185,Y*185,98*sqrt(1-d)-50,.95,1.15);
      }
      const n=Math.ceil(PI*ry*68);
      for(let j=0;j<n;j++){
        const t=j/n*PI;
        ridge(center-rx*cos(t),start-ry*sin(t));
      }
      for(const side of [-1,1]) for(let j=0;j<82;j++){
        const t=j/68;
        if(i%7===0 && j>19+i && j<25+i && side<0)continue;
        ridge(center+side*rx-t*t*(.06+.45*(1-u))+.15*t-.06*t*t*t,start+t);
      }
    }
  } else if(kind==='layers') {
    // Suspended square meshes with lit edges and vertical data paths.
    yaw=-.76; pitch=-.48; swing=.29;
    for (let l=-1;l<=1;l++) {
      const h=l*87;
      for(let i=-22;i<=22;i++) for(let j=-22;j<=22;j++) {
        const edge=max(Math.abs(i),Math.abs(j));
        const signal=sin(.28*i+.24*j+l*1.6);
        point(i*6,h,j*6,edge===22?1.3:.66+.22*signal,edge===22?1.75:1.16);
      }
      const corners=[[-132,-132],[132,-132],[132,132],[-132,132]];
      const edges=[];
      for(let j=0;j<4;j++) {
        const [x,z]=corners[j],[X,Z]=corners[(j+1)%4];
        const e=segment([x,h,z],[X,h,Z],60,1.1,1.15);
        edges.push(...e);
        beacon(e[0],.78);
        trail(segment([x,h+7,z],[X,h+7,Z],55,.42,.9),.43);
      }
      trail(edges,.68,.105,l*.26+.32);
    }
    for(const [x,z] of [[-96,96],[96,-96],[96,96],[-96,-96],[0,0]]){
      const ids=segment([x,87,z],[x,-87,z],42,.69,1.1);
      trail(ids,.64,.34);beacon(ids[42],.8);
    }
  } else if (kind==='origin'){
    // Two interwoven paths and bridging rungs.
    roll=-.36; yaw=.12; swing=.1;
    const tracks=[[],[]];
    for(let i=0;i<320;i++) {
      const t=i/319, x=(2*t-1)*218;
      const ends=[];
      for(let j=0;j<2;j++) {
        const a=t*3.76*PI+j*PI-.82;
        ends.push([x,89*cos(a),89*sin(a)]);
        for(let k=0;k<12;k++) {
          const b=k*TAU/12,r=89+11*cos(b);
          const id=point(x+10*sin(b),r*cos(a),r*sin(a),.83+.24*cos(b)+.12*j,1.27);
          if(k===0)tracks[j].push(id);
        }
      }
      if(i%10===4){
        const ids=segment(ends[0],ends[1],40,.74,.98);
        trail(ids,.22);if(i%50===4)beacon(ids[0],.78);
      }
    }
    tracks.forEach((ids,i)=>trail(ids,.5,.136,i*.5));
  } else if(kind==='signal') {
    // A traveling signal, sampled on a gently twisted ribbon.
    swing=.135; pitch=-.34; roll=-.12;
    for(let j=0;j<49;j++){
      const v=j/24-1, ids=[];
      for(let i=0;i<170;i++){
        const u=(i/169-.5)*2;
        ids.push(point(u*242,v,v*95,.85+.22*cos(3*u+v),1.26));
      }
      if(j%16===0)trail(ids,.48,.21,.01*j);
    }
  } else {
    // One constellation per article, with a shared topology and different bearing.
    yaw=(seed%10)*.32; pitch=-.21; roll=-.15;turn=.11;
    const vertices=[], twist=TAU*(seed%7)/7;
    for(let k=0;k<2;k++) for(let i=0;i<5;i++){
      const w=i/5*TAU+twist+k*PI/5;
      vertices.push([156*sin(w),k?66:-66,156*cos(w)]);
    }
    vertices.push([0,-164,0],[0,164,0]);
    sphere(0,0,0,52,1150);
    for(let i=0;i<12;i++){
      const v=vertices[i], primary=(i+seed)%4===0;
      sphere(...v,primary?19:11,primary?175:80,1.12);
      if(primary)beacon(point(...v,1.3,1.3),1.25);
      for(let j=i+1;j<12;j++){
        const w=vertices[j];
        if(Math.hypot(w[0]-v[0],w[1]-v[1],w[2]-v[2])>200)continue;
        trail(segment(v,w,48,.67,1),.37,(i*3+j+seed)%4===0?.19:0);
      }
    }
    ring(210,2,.19,1.34,.14);
  }
  const stars=Array.from({length:138},()=>[random()*570-285,random()*424-212,random(),TAU*random()]);
  const buckets=Array.from({length:28},()=>[]);
  const colors=buckets.map((_,i)=>{
    const x=i/27, c=(a,b)=>Math.round(blend(a,b,x));
    return 'rgb('+c(17,204)+','+c(53,255)+','+c(62,222)+')';
  });
  const halo=ctx.createRadialGradient(0,0,0,0,0,244);
  halo.addColorStop(0,'#2aa69936');halo.addColorStop(.58,'#218d8721');halo.addColorStop(1,'#0c504800');
  function lamp(x,y,r,light){
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#f3ffd9');glow.addColorStop(.15,'#c0ff7df0');
    glow.addColorStop(.42,'#98ff884d');glow.addColorStop(1,'#84e78900');
    ctx.fillStyle=glow;ctx.globalAlpha=light;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  return function paint({time=0, x=0,y=0, scroll=0, intro=1}) {
    const w=ctx.canvas.width,h=ctx.canvas.height, size=min(w/600,h/460);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    const zoom=(1+.085*scroll)*size;
    ctx.setTransform(zoom,0,0,zoom,w/2,h/2+size*(3.3*sin(time*.8)+scroll*42));
    ctx.globalAlpha=1;
    ctx.fillStyle=halo;ctx.fillRect(-244,-244,488,488);
    ctx.fillStyle='#b9eedc';
    for(const [a,b,k,p] of stars){
      ctx.globalAlpha=.18+.17*sin(p+time*.65);
      ctx.fillRect(a+sin(.24*time+p)*6,b+cos(.18*time+p)*6,1+k,1+k);
    }
    const a=yaw+x+sin(time*.53)*swing+turn*time+.68*scroll-.7*(1-intro);
    const b=pitch+y+.064*sin(time*.59)+.22*scroll;
    const c=roll+.035*sin(time*.45)-scroll*.31;
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(c),sc=sin(c);
    const morph=max(1-intro,unit((scroll-.22)*1.44));
    const signal=kind==='signal', helix=kind==='origin',print=kind==='evidence';
    const ct=cos(.52*time),st=sin(.52*time);
    const scanner=sin(time*.74-.36)*199;
    for(const bucket of buckets)bucket.length=0;
    for(const p of nodes) {
      let X=p.x,Y=p.y,Z=p.z;
      if(signal){
        const u=X/242,v=Y,t=time*.94;
        Y=(77*sin(5.1*u+v*1.7-t)+41*cos(8*u-2.7*v+t*.67))*(1-u*u*.58)+v*16;
        Z+=.2*Y;
      } else if(helix){
        Y=ct*p.y-st*p.z;Z=st*p.y+ct*p.z;
      }
      if(morph>0) {
        const f=unit(morph+(.11*sin(p.phase))*sin(morph*PI));
        X=blend(X,p.ax,f);Y=blend(Y,p.ay,f);Z=blend(Z,p.az,f);
      }
      const u=ca*X+sa*Z, v=ca*Z-sa*X;
      const k=cb*Y-sb*v, depth=sb*Y+cb*v;
      const z=880/(880-depth), px=z*(cc*u-sc*k),py=z*(sc*u+cc*k);
      p.px=px; p.py=py; p.pz=depth;
      const light=.69+.00191*depth-.00062*py-.00039*px+.155*sin(py*.031+px*.008-time*1.5);
      const flash=print ? .58*unit(1-Math.abs(scanner-py)/31) : 0;
      const bright=unit(light*p.brightness+flash);
      const r=p.radius*z*(.74+.39*bright)*(1-.18*morph);
      buckets[floor(bright*27)].push(px,py,r);
    }
    const emphasis=unit(1-morph*3);
    if(emphasis>0) {
      ctx.strokeStyle='#9dd8c8';ctx.lineWidth=.85;
      for(const path of paths){
        ctx.globalAlpha=path.strength*emphasis;
        ctx.beginPath();
        for(const id of path.ids) {
          const p=nodes[id];
          ctx.lineTo(p.px,p.py);
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
    for(let i=0;i<buckets.length;i++) {
      const bucket=buckets[i];
      if(!bucket.length)continue;
      ctx.fillStyle=colors[i];ctx.beginPath();
      for(let j=0;j<bucket.length;j+=3){
        const x=bucket[j],y=bucket[j+1],r=bucket[j+2];
        if(size<.91)ctx.rect(x-r*.88,y-r*.88,r*1.76,r*1.76);
        else{ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU);}
      }
      ctx.fill();
    }
    if(emphasis>0) {
      for(const [id,power,phase] of lights){
        const p=nodes[id];
        lamp(p.px,p.py,(18+3*sin(time*2.7+phase))*power,emphasis*unit(.8+p.pz*.0025));
      }
      for(const {ids,speed,offset} of paths){
        if(!speed)continue;
        const t=(time*speed+offset)%1, at=t*(ids.length-1), i=floor(at);
        const first=nodes[ids[i]],end=nodes[ids[i+1]];
        const x=blend(first.px,end.px,at-i),y=blend(first.py,end.py,at-i);
        const start=max(0,i-Math.ceil(ids.length*.14)), tail=nodes[ids[start]];
        const gradient=ctx.createLinearGradient(tail.px,tail.py,x,y);
        gradient.addColorStop(0,'#83de7600');gradient.addColorStop(1,'#c7ff7c');
        ctx.globalAlpha=emphasis*unit(min(t,1-t)*13)*unit(.82+first.pz*.0021);
        ctx.strokeStyle=gradient;ctx.lineWidth=1.65;ctx.beginPath();
        for(let j=start;j<=i;j++)ctx.lineTo(nodes[ids[j]].px,nodes[ids[j]].py);
        ctx.lineTo(x,y);ctx.stroke();lamp(x,y,21,ctx.globalAlpha);
      }
      if(print) {
        const scan=ctx.createLinearGradient(-192,0,192,0);
        scan.addColorStop(0,'#a8ff8800');scan.addColorStop(.5,'#caff85');scan.addColorStop(1,'#a8ff8800');
        ctx.globalAlpha=emphasis;ctx.fillStyle=scan;
        ctx.fillRect(-192,scanner-1,384,1.8);
        const tx=sin(time*2.2)*138;
        lamp(tx,scanner,14,emphasis);
      }
    }
    ctx.globalAlpha=1;
  };
}

  const holder = document.querySelector('.scene-pending');
  if (!holder) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = matchMedia('(forced-colors: active)');
  const article = !!document.querySelector('.article-layout');
  const current = document.querySelector('.navigation [aria-current="page"]');
  const slug = current?.getAttribute('href')?.split('/').pop();
  const chapter = article ? 'lattice' : ({
    'about.html':'focus', 'writeups.html':'evidence', 'certificates.html':'layers',
    'background.html':'origin', 'contact.html':'signal'
  })[slug] || 'lost';
  const labels = {
    focus:'A gyroscope with three rotating rings', evidence:'A fingerprint made of light',
    layers:'Three interconnected layers', origin:'A double helix',
    signal:'A traveling signal', lattice:'A constellation of connected nodes', lost:'An open orbit'
  };
  const seed = article ? [...holder.querySelector('h1').textContent].reduce((n,c)=>n+c.charCodeAt(0),0) : 0;
  const stage = document.createElement('div');
  stage.className = 'scene-stage';
  stage.innerHTML = '<canvas class="scene-visual" role="img" tabindex="0"></canvas>' +
    '<div class="scene-controls"><span aria-hidden="true"><svg viewBox="0 0 28 16"><path d="M1 8h26M6 3 1 8l5 5M22 3l5 5-5 5"/></svg>Drag to rotate</span>' +
    '<button type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="pause" d="M7 5v10M13 5v10"/><path class="play" d="m7 4 9 6-9 6Z"/></svg></button></div>';
  const surface = stage.querySelector('canvas'), button = stage.querySelector('button');
  surface.setAttribute('aria-label',labels[chapter]+'. Drag or use arrow keys to rotate. Press Home to reset.');
  const context = surface.getContext('2d');
  if (!context) { holder.classList.remove('scene-pending'); return; }
  holder.append(stage);
  holder.classList.remove('scene-pending');
  const header = document.querySelector('.site-header');
  const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
  const ease = (a,b,dt,speed) => Math.abs(a-b)<.0008 ? b : a+(b-a)*(1-Math.exp(-dt*speed));
  let x=0,y=0,dx=0,dy=0,parallaxX=0,parallaxY=0,holding=null;
  let time=0,entry=reduced.matches?1:0,scroll=0,target=0;
  let visible=false,paused=reduced.matches,frame=0,last=0;
  let layout=true,measure=true,paint,failed=false;
  function label() {
    button.classList.toggle('paused',paused);
    button.title=paused?'Play motion':'Pause motion';
    button.setAttribute('aria-label',button.title);
  }
  function wake() {
    if (!frame && !failed && !document.hidden && !contrast.matches) frame=requestAnimationFrame(tick);
  }
  function relocate(){ measure=true; wake(); }
  function resize(){ layout=true; relocate(); }
  function readLayout() {
    const rect=surface.getBoundingClientRect();
    const top=header?.getBoundingClientRect().bottom || 0;
    visible=rect.width>0 && rect.height>0 && rect.bottom>top && rect.top<innerHeight;
    if (visible && layout) {
      const ratio=Math.min(window.devicePixelRatio||1,2,980/rect.width);
      const w=Math.round(rect.width*ratio), h=Math.round(rect.height*ratio);
      if(surface.width!==w || surface.height!==h){ surface.width=w; surface.height=h; }
      layout=false;
    }
    target=reduced.matches ? 0 : clamp((top-rect.top)/Math.max(1,rect.height),0,1);
    measure=false;
  }
  function tick(now) {
    frame=0;
    if (document.hidden || contrast.matches) return;
    if (measure) readLayout();
    if (!visible) { last=0; return; }
    const dt=last ? Math.min((now-last)/1000,.065) : 1/60;
    const run=!paused && !holding;
    const goalX=dx+(run?parallaxX:0),goalY=dy+(run?parallaxY:0);
    const settling=Math.abs(x-goalX)+Math.abs(y-goalY)>.0008 || (!paused && Math.abs(scroll-target)>.0008);
    if(run && last && !settling && entry>=1 && now-last<32){wake();return;}
    last=now;
    if(run) {
      time+=dt;
      entry=Math.min(1,entry+dt/1.12);
      scroll=ease(scroll,target,dt,12);
    }
    x=paused?dx:ease(x,goalX,dt,holding?40:10);
    y=paused?dy:ease(y,goalY,dt,holding?40:10);
    try {
      if(!paint)paint=sculpture(context,chapter,seed);
      paint({time,x,y,scroll,intro:1-Math.pow(1-entry,3)});
    } catch {
      failed=true;
      stage.remove();
      return;
    }
    if (run || (!paused && settling && !holding))wake();
    else last=0;
  }
  function stop(){
    cancelAnimationFrame(frame);frame=last=0;
    holding=null;parallaxX=parallaxY=0;
  }
  function reset(){
    entry=1;time=dx=dy=x=y=parallaxX=parallaxY=0;wake();
  }
  button.addEventListener('click',()=>{
    paused=!paused;
    if(paused){entry=1;dx=x;dy=y;parallaxX=parallaxY=0;}
    label();wake();
  });
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    holding={id:e.pointerId,x:e.clientX,y:e.clientY};
    dx=x;dy=y;parallaxX=parallaxY=0;
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
    if(holding && holding.id===e.pointerId){
      const scale=4/Math.max(1,surface.clientWidth);
      dx+=(e.clientX-holding.x)*scale;
      if(e.pointerType!=='touch')dy=clamp(dy-(e.clientY-holding.y)*scale,-1.15,1.15);
      holding.x=e.clientX;holding.y=e.clientY;
      x=dx;y=dy;
    } else if(!holding && !paused && !reduced.matches && e.pointerType==='mouse') {
      parallaxX=.32*(e.offsetX/surface.clientWidth-.5);
      parallaxY=-.23*(e.offsetY/surface.clientHeight-.5);
    }
    wake();
  },{passive:true});
  surface.addEventListener('pointerleave',()=>{parallaxX=parallaxY=0;wake();});
  surface.addEventListener('lostpointercapture',()=>{holding=null;wake();});
  surface.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    switch(e.key){
      case 'ArrowLeft':dx-=.27;break;
      case 'ArrowRight':dx+=.27;break;
      case 'ArrowUp':dy=Math.min(1.15,dy+.18);break;
      case 'ArrowDown':dy=Math.max(-1.15,dy-.18);break;
      case 'Home':reset();break;
      default:return;
    }
    e.preventDefault();wake();
  });
  window.addEventListener('resize',resize);
  // A long article needs no animation work or layout reads past its heading.
  if ('IntersectionObserver' in window) {
    const visibility=new IntersectionObserver(([entry])=>{
      if (entry.isIntersecting) {
        window.addEventListener('scroll',relocate,{passive:true});
        relocate();
      } else {
        window.removeEventListener('scroll',relocate);
        stop();
      }
    });
    visibility.observe(stage);
  } else window.addEventListener('scroll',relocate,{passive:true});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',resize);
  document.addEventListener('visibilitychange',()=>{stop();resize();});
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(surface);
  reduced.addEventListener?.('change',()=>{
    paused=reduced.matches; scroll=0; stop();reset();label();resize();
  });
  contrast.addEventListener?.('change',()=>{stop();resize();});
  label();wake();
})();
