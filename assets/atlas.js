(() => {
  'use strict';
/* A single set of points drawn in three different 3D coordinate systems. */
function signalAtlas(ctx, land) {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI, rad = PI / 180;
  const {sin, cos, sqrt, max, min, floor, pow} = Math;
  const clamp = v => max(0, min(1, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  let seed = 1731;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const globe = (lat, lon) => [cos(lat*rad)*sin(lon*rad),sin(lat*rad),cos(lat*rad)*cos(lon*rad)];
  const earth = [], ridges = [], waves = [];
  for (const [lat, cols, offset, ...runs] of land) {
    for (let k = 0; k < runs.length; k += 2) {
      for (let j = runs[k]; j < runs[k+1]; j++) earth.push(globe(lat, (j+offset)*360/cols - 180));
    }
  }
  // Deliberately synthetic ridge pattern: a winding loop with a recurving delta.
  for (let i = 0; i < 36; ++i) {
    const r = .022 + i * .028, rx = r * .78, ry = r * .91;
    const start = -.105 + r * .035, center = -.075 + .095 * r;
    const put = (x, y) => {
      const u = x + .13 * sin(4.4*y+.44) * (1 - x*x*1.28) + .03 * sin(9*y+3*x);
      const v = y + .044 * sin(5*x - y*2.1);
      const d = (u/.83)**2 + (v/1.045)**2;
      if (d > .99 || (i%5===2 && y > .22+i*.006 && y < .29+i*.006 && x < 0)) return;
      ridges.push([u, -v, (.58*sqrt(max(0,1-d))-.25)+.018*cos(i*.46)]);
    };
    const n = Math.ceil(PI * ry * 104);
    for (let j=0;j<n;j++) {
      const a = j/n*PI;
      put(center-rx*cos(a), start-ry*sin(a));
    }
    for (const sign of [-1,1]) {
      for(let j=0;j<125;j++) {
        const v = j/104;
        const lean = v*v * (.06 + .45*(1-r));
        let x = center + sign*rx - lean + .15*v - .06 * v*v*v;
        if (sign>0) x += .06*pow(v,2.5)*(1-r);
        if(i%7===0 && j>30+i && j<39+i && sign<0) continue;
        put(x,start+v);
      }
    }
  }
  const total = earth.length;
  const rows = 51, cols = Math.ceil(total/rows);
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const u = i/(cols-1)*2-1, v = j/(rows-1)*2-1;
    waves.push([u,v,rand()]);
  }
  // Distribute paths in three dimensions so the change of shape has depth.
  function shuffle(arr) {
    for(let i=arr.length-1;i>0;i--){const j=floor(rand()*(i+1));[arr[j],arr[i]]=[arr[i],arr[j]]}
  }
  shuffle(ridges);shuffle(waves);
  const particles=earth.map(([x,y,z],i)=>{
    const [a,b,c]=ridges[floor(i*ridges.length/total)], [u,v]=waves[i];
    return {x,y,z,a,b,c,u,v,t:rand(),s:rand(),p:rand()*TAU};
  });
  const stars=Array.from({length:420},()=>[rand()*922-461,rand()*830-415,rand(),rand()*6]);
  const routes=[], hubs=[
    [60.17,24.94],[51.51,-.12],[40.71,-74],[35.68,139.69],[1.29,103.85],
    [-33.87,151.2],[-23.55,-46.63],[25.2,55.27],[37.77,-122.4],[55.75,37.62],
    [6.52,3.38],[-33.92,18.42],[19.08,72.88],[64.14,-21.94],[30.04,31.24],
    [34.05,-118.24],[22.32,114.17],[41.01,28.98],[48.86,2.35],[52.52,13.41],
    [43.65,-79.38],[59.91,10.75],[13.75,100.5],[-1.29,36.82],[14.6,120.98]
  ].map(([a,b])=>globe(a,b));
  for(const [a,b,lift] of [[2,0,.37],[1,7,.22],[0,4,.43],[10,18,.21],[7,11,.26],[0,3,.398],[13,1,.15],[6,10,.32],[12,14,.16],[0,17,.13],[8,3,.36],[16,5,.35],[2,6,.29],[12,4,.16],[3,4,.19],[8,2,.24],[20,13,.24],[23,4,.4],[11,6,.39],[15,24,.47],[7,22,.28],[0,21,.09],[2,18,.36]]) {
    const track=[], f=hubs[a], g=hubs[b];
    const arc=Math.acos(min(1,f[0]*g[0]+f[1]*g[1]+f[2]*g[2]));
    for(let j=0;j<=72;j++){
      const t=j/72, k=(1+lift*.96*sin(t*PI))/sin(arc);
      track.push(f.map((v,i)=>k*(v*sin((1-t)*arc)+g[i]*sin(t*arc))));
    }
    routes.push({track,phase:rand(),speed:.083+rand()*.11,prime:a===0||b===0});
  }
  const buckets=Array.from({length:32},()=>[]);
  const palette=Array.from({length:32},(_,i)=>{
    const v=i/31, mix=(a,b)=>Math.round(a+v*(b-a));
    return 'rgb('+mix(21,209)+','+mix(58,255)+','+mix(62,213)+')';
  });
  function radial(x,y,r,stops){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [p,c] of stops)g.addColorStop(p,c);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function glow(x,y,r,hot=false){
    radial(x,y,r,[[0,hot?'#f4ffd9ee':'#c5ffdfdf'],[.09,hot?'#c7ff96ca':'#92fcddb0'],[.33,hot?'#acff6146':'#48f5ce33'],[1,'#6dff9200']]);
  }
  function disc(x,y,r,fill){
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  }
  function line(points,color,width=1){
    ctx.beginPath();let run=false;
    for(const p of points){
      if(!p){run=false;continue}
      if(run)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
      run=true;
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  const R=287, camera=4.8, focal=R*sqrt(camera*camera-1);
  const circles=[];
  for(let k=-5;k<=5;k++){
    const ring=[];
    for(let j=0;j<=120;j++)ring.push(globe(k*15,j*3));
    circles.push(ring);
  }
  for(let k=0;k<24;k++){
    const ring=[];
    for(let j=-30;j<=30;j++)ring.push(globe(j*3,k*15));
    circles.push(ring);
  }
  const orbits=[[-.49,.31,1.42],[.56,.53,1.26],[-1.09,.89,1.17]].map(([a,b,r],i)=>
    Array.from({length:193},(_,j)=>{
      const q=j/192*TAU;
      return [R*r*(cos(a)*cos(q)-b*sin(a)*sin(q)),R*r*(sin(a)*cos(q)+b*cos(a)*sin(q)),sin(q),i];
    })
  );
  function orbitPass(front,t){
    for(const orbit of orbits){
      const i=orbit[0][3], visible=p=>(p[2]>=0)===front;
      line(orbit.map(p=>visible(p)?p:null),i===0?'#a6efc752':'#97dfdc27',.85);
      const k=floor(((t*(.034+i*.009)+.19+i*.39)%1)*192);
      const p=orbit[k];
      if(visible(p)){
        const l=[];
        for(let a=0;a<16;a++)l.unshift(orbit[(k+192-a)%192]);
        const grad=ctx.createLinearGradient(l[0][0],l[0][1],p[0],p[1]);grad.addColorStop(0,'#c8ffad00');grad.addColorStop(1,'#e6ffbfea');
        line(l,grad,1.65);glow(p[0],p[1],18,true);disc(p[0],p[1],2.5,'#f1ffdf');
      }
    }
  }
  return function render({time=0,yaw=0,pitch=0,progress=0,hover=0}={}){
    const w=ctx.canvas.width,h=ctx.canvas.height,scale=min(w/878,h/800);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    const m=smooth(progress), n=smooth(progress-1), earthAlpha=1-smooth(progress*1.9);
    const burst=sin(PI*m), scatter=sin(PI*n);
    const zoom=.965+.035*m+.09*burst+.065*scatter;
    ctx.scale(zoom,zoom);
    if (m>.025) {
      ctx.globalAlpha=m;
      radial(-19,-15,357,[[0,'#2e988f30'],[.63,'#23868e15'],[1,'#00799400']]);
      ctx.globalAlpha=1;
    }
    const a=.395+time*.032+yaw+m*1.7;
    const b=.545+pitch+.05*sin(time*.24)-m*.63;
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),cc=cos(-.18),sc=sin(-.18);
    const rotate=(x,y,z)=>{
      const X=ca*x-sa*z,Z=sa*x+ca*z,Y=sb*Z-cb*y;
      return [X*cc-Y*sc,X*sc+Y*cc,sb*y+cb*Z]
    };
    const project=([x,y,z])=>{
      const k=focal/(camera-z);
      return [k*x,k*y,z];
    };
    const earthView=point=>{
      const p=rotate(...point);
      return p[2]<1/camera?null:project(p);
    };
    const starBright=.8-.32*m;
    ctx.fillStyle='#c2f2ea';
    for(const [x,y,r,p] of stars){
      ctx.globalAlpha=starBright*r*(.42+.26*sin(p+time*.65));
      const s=.65+r*r*1.75;
      ctx.fillRect(x+6*cos(p+time*.09)+18*burst*sin(p),y+8*sin(p+time*.08),s,s);
    }
    ctx.globalAlpha=1;
    if(earthAlpha>.001){
      ctx.globalAlpha=earthAlpha;
      radial(-22,-25,R*1.4,[[0,'#2ba39c44'],[.62,'#37a99427'],[.77,'#4ad6b113'],[1,'#0e6e6c00']]);
      orbitPass(false,time);
      const ocean=ctx.createRadialGradient(-155,-205,10,0,0,R);
      ocean.addColorStop(0,'#2d6867');ocean.addColorStop(.29,'#123939');ocean.addColorStop(.78,'#071b20');ocean.addColorStop(.965,'#0b2229');ocean.addColorStop(1,'#2a6164');
      disc(0,0,R,ocean);
      ctx.save();ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.clip();
      radial(-121,-257,342,[[0,'#aaefcf3d'],[.66,'#29756d1e'],[1,'#257b8000']]);
      for(const c of circles)line(c.map(earthView),'#93dfcf28',.72);
      ctx.restore();
      const rim=ctx.createLinearGradient(-120,-290,195,275);
      rim.addColorStop(0,'#c4ffe5');rim.addColorStop(.22,'#84d4bf9c');rim.addColorStop(.8,'#447e8846');rim.addColorStop(1,'#94d7d07a');
      ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.strokeStyle=rim;ctx.lineWidth=1.65;ctx.stroke();
      ctx.globalAlpha=1;
    }
    const spin=.23+.21*sin(.38*time)+yaw*.24+hover*.23, fs=sin(spin),fc=cos(spin);
    const angle=.26+.05*sin(.6*time)+pitch*.28,ts=sin(angle),tc=cos(angle);
    const signalTime=time*.73+yaw*.84;
    const blend=burst+scatter;
    for(const bucket of buckets)bucket.length=0;
    for(let i=0;i<total;i++){
      const p=particles[i];
      const X=ca*p.x-sa*p.z,Z=sa*p.x+ca*p.z,Y=sb*Z-cb*p.y;
      const ex=X*cc-Y*sc,ey=X*sc+Y*cc,ez=sb*p.y+cb*Z;
      if(m===0&&ez<1/camera)continue;
      const phase=clamp(m+burst*(p.t-.5)*.31),end=clamp(n+scatter*(p.s-.5)*.28);
      const k=1-phase, f=phase-end;
      let x=k*ex, y=k*ey, z=k*ez;
      let l=clamp(.42+.45*ez-.42*ey-.21*ex);
      let light=k*l*(ez<.2?.22:1);
      if(f>0){
        const X=p.a*fc+p.c*fs, Z=-p.a*fs+p.c*fc;
        x+=f*(X*tc+p.b*ts);y+=f*(X*ts-p.b*tc);
        z+=f*Z;
        const shine=sin(p.b*5+hover*2.1-time*1.19);
        light+=f*(.63+.29*p.c+.26*shine);
      }
      if(end>0){
        const u=p.u,v=p.v;
        const s=sin(4.9*u+v*1.6-signalTime),pulse=cos(u*2.5-signalTime*.4);
        const Y=.36*s+.21*sin(7.2*u-2.75*v+signalTime*.7)+.13*v;
        const height=.63+.37*pulse;
        x+=end*(u*1.21+.035*v);
        y+=end*(Y*height+.22*v-.16*u);
        z+=end*(.5*v+.27*Y);
        light+=end*(.62+.26*s+.19*cos(5.9*u+signalTime));
      }
      if(blend>.001){
        // During the camera move the same points form an inclined double helix.
        const twist=(p.p-PI)*.36, loop=p.p*2.3+progress*4.3+(i%2)*PI;
        const reach=.51+(p.t-.5)*.17;
        const weight=blend*blend*.88;
        x+=weight*(twist-x+.14*sin(loop)+.06*(p.t-.5));
        y+=weight*(reach*cos(loop)-.26*twist-y+.08*(p.s-.5));
        z+=weight*(reach*sin(loop)-z+.35*(p.s-.5));
      }
      const k1=focal/(camera-z);
      const px=x*k1,py=y*k1;
      const luminance=clamp(light*(.56+p.t*.56)+.045*p.s);
      const index=min(31,floor(luminance*32));
      const size=(1.25+1.32*p.s+1.05*luminance)*(.85+.23*z)*(1+.24*m-.39*blend);
      const r=size*.5;
      buckets[index].push(px,py,r);
    }
    // Batch by illumination. A few dozen paints cover the entire point cloud.
    for(let i=0;i<32;i++){
      const q=buckets[i];
      if(!q.length)continue;
      ctx.fillStyle=palette[i];ctx.beginPath();
      for(let j=0;j<q.length;j+=3){
        const x=q[j],y=q[j+1],r=q[j+2];
        if(scale<.82) ctx.rect(x-.88*r,y-.88*r,1.76*r,1.76*r);
        else {ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU);}
      }
      ctx.fill();
    }
    if(earthAlpha>.001){
      ctx.globalAlpha=earthAlpha;
      for(const {track,phase,speed,prime} of routes){
        const path=track.map(p=>{
          const v=project(rotate(...p));
          return v[2]>=.2||v[0]*v[0]+v[1]*v[1]>R*R?v:null;
        });
        line(path,prime?'#d2ff88a0':'#9ee5d77a',prime?1.36:1.03);
        const frame=floor(((time*speed+phase)%1)*72), tip=path[frame];
        if(tip){
          const seg=path.slice(max(frame-10,0),frame+1);
          if(seg[0]&&seg.length>1){
            const stroke=ctx.createLinearGradient(seg[0][0],seg[0][1],tip[0],tip[1]);
            stroke.addColorStop(0,'#ffffff00');stroke.addColorStop(1,prime?'#e2ff96':'#e0fbff');
            line(seg,stroke,2.3);
          }
          glow(tip[0],tip[1],prime?17:11,prime);disc(tip[0],tip[1],1.75,'#f4ffe8');
        }
      }
      hubs.forEach((hub,i)=>{
        const p=earthView(hub);if(!p)return;
        const [x,y]=p, hot=i===0||i===7||i===1||i===10||i===2;
        glow(x,y,(hot?31:18)*(1+.1*sin(time*2.5+i)),hot);
        disc(x,y,hot?3.4:2.35,hot?'#e2ff9c':'#c5fff0');
        if(hot){
          ctx.strokeStyle='#ccff9499';ctx.lineWidth=1.05;
          ctx.beginPath();ctx.arc(x,y,7.7+1.5*sin(time*2+i),0,TAU);ctx.stroke();
        }
      });
      orbitPass(true,time);
    }
    ctx.globalAlpha=1;
  };
}

  // Simplified land rows derived from VTK Earth data. See atlas-license.txt.
  const land = [[-89.04,6,0,0,6],[-87.98,12,0.5,0,12],[-86.92,18,0,0,18],[-85.86,25,0.5,0,25],[-84.8,31,0,0,2,4,31],[-83.74,37,0.5,3,36],[-82.68,43,0,4,42],[-81.62,49,0.5,3,16,19,46],[-80.56,56,0,6,17,24,53],[-79.5,62,0.5,5,18,26,59],[-78.44,68,0,5,20,28,66],[-77.38,74,0.5,5,6,7,21,30,71],[-76.32,80,0,7,23,24,25,35,77],[-75.26,86,0.5,10,17,18,28,39,82],[-74.2,92,0,17,18,21,31,43,89],[-73.14,99,0.5,21,23,30,33,46,96],[-72.08,104,0,33,35,49,72,73,102],[-71.02,110,0.5,34,36,56,76,77,106],[-69.96,116,0,36,38,68,81,82,110],[-68.9,122,0.5,38,39,72,73,75,85,87,113],[-67.84,128,0,80,89,93,117],[-66.78,134,0.5,42,43,86,88,100,111,112,114,115,120],[-65.72,140,0,45,46],[-64.66,145,0.5,47,48],[-63.6,151,0,51,52],[-53.0,204,0,61,62],[-51.94,209,0.5,62,65],[-50.88,214,0,64,66],[-49.82,219,0.5,64,68],[-48.76,224,0,66,71],[-47.7,229,0.5,67,73],[-46.64,233,0,68,73,226,227],[-45.58,238,0.5,70,75,229,232],[-44.52,242,0,73,78,234,237],[-43.46,247,0.5,73,79,240,242],[-42.4,251,0,75,82,227,229,245,247],[-41.34,255,0.5,75,81,230,232,249,251],[-40.28,259,0,77,85,255,257],[-39.22,263,0.5,78,86,259,261],[-38.16,267,0,79,91,239,241,242,243,264,266],[-37.1,271,0.5,80,93,241,248,267,268],[-36.04,275,0,82,94,245,253,271,272],[-34.98,278,0.5,83,94,229,230,246,255],[-33.92,282,0,85,100,156,162,232,236,237,238,247,260],[-32.86,285,0.5,86,96,97,101,157,165,234,241,249,263],[-31.8,289,0,88,104,160,169,238,248,251,268],[-30.74,292,0.5,88,104,160,171,239,270],[-29.68,295,0,90,107,162,174,242,274],[-28.62,298,0.5,90,108,163,176,244,276],[-27.56,301,0,92,110,164,178,246,279],[-26.5,304,0.5,92,111,165,180,248,281],[-25.44,307,0,94,113,167,182,192,193,251,284],[-24.38,309,0.5,94,114,167,185,192,195,252,285],[-23.32,312,0,95,118,169,187,194,198,255,287],[-22.26,314,0.5,96,121,170,188,195,199,256,287],[-21.2,317,0,97,123,171,190,198,202,261,290],[-20.14,319,0.5,97,124,171,190,199,203,265,291],[-19.08,321,0,98,126,172,193,200,205,269,292],[-18.02,323,0.5,98,126,172,195,201,206,271,293],[-16.96,325,0,98,128,174,198,203,208,275,289,290,295],[-15.9,327,0.5,96,128,174,200,205,209,277,288,292,296],[-14.84,328,0,96,129,176,202,208,210,279,281,283,288,294,297],[-13.78,330,0.5,95,129,176,202,209,211,284,290,295,297],[-12.72,331,0,96,131,178,203,211,212,286,292,296,298],[-11.66,333,0.5,95,132,179,204,289,290,298,299],[-10.6,334,0,95,134,180,205],[-9.54,335,0.5,95,134,180,204,283,284,305,307],[-8.48,336,0,95,136,181,205,273,275,276,282,286,287,299,302,305,307],[-7.42,337,0.5,94,136,181,205,269,275,299,306],[-6.36,338,0,94,137,181,206,269,271,300,308],[-5.3,338,0.5,93,136,180,206,267,268,281,282,298,306],[-4.24,339,0,94,134,181,207,267,270,284,286,297,307],[-3.18,339,0.5,94,132,179,207,265,269,275,279,281,285,294,304],[-2.12,339,0,94,123,124,128,179,200,202,209,265,269,274,280,282,285,294,296,299,301],[-1.06,340,0.5,94,121,124,126,178,200,202,210,265,268,274,281,283,284,285,286,294,297],[0.0,340,0,95,122,179,201,202,211,265,268,274,281],[1.06,340,0.5,95,123,179,212,263,267,273,282,284,285,287,288],[2.12,339,0,96,122,179,213,262,265,266,268,275,281],[3.18,339,0.5,97,121,179,214,261,263,265,267,276,280],[4.24,339,0,97,121,178,215,260,263,265,267,277,281],[5.3,338,0.5,96,119,160,168,174,215,258,259,263,266,277,281],[6.36,338,0,97,115,159,172,174,216,245,246,264,265,279,280,286,288],[7.42,337,0.5,95,114,157,215,243,245,283,287],[8.48,336,0,91,94,95,96,97,113,156,215,240,241,243,244,260,262,284,287],[9.54,335,0.5,89,91,93,94,97,111,155,215,239,241,259,260,265,266],[10.6,334,0,88,90,98,104,105,106,108,110,154,208,210,215,238,242,259,260,264,267,281,283],[11.66,333,0.5,87,89,99,100,152,206,213,214,236,240,258,259,262,267,279,282],[12.72,331,0,86,89,151,207,235,240,257,258,259,267],[13.78,330,0.5,82,88,150,204,205,209,233,239,255,265,276,278],[14.84,328,0,80,89,149,202,204,210,232,237,254,264,274,276],[15.9,327,0.5,75,77,78,83,85,87,148,199,202,211,230,237,252,262,273,274],[16.96,325,0,73,83,148,198,201,212,229,237,248,250,251,260,271,273],[18.02,323,0.5,70,82,96,98,147,196,199,212,227,237,246,257,269,271],[19.08,321,0,68,75,80,83,96,100,147,194,198,213,226,237,245,255],[20.14,319,0.5,66,74,79,82,91,94,145,192,195,211,224,236,242,254],[21.2,317,0,66,73,80,83,90,92,144,192,193,211,221,222,223,236,240,254],[22.26,314,0.5,65,72,83,89,142,189,191,209,217,236,237,256,262,263],[23.32,312,0,61,62,64,72,143,187,190,208,216,258,261,262],[24.38,309,0.5,59,60,62,71,141,185,187,199,201,203,212,256,258,259],[25.44,307,0,58,59,61,71,141,184,186,198,201,202,204,210,211,256],[26.5,304,0.5,57,58,60,70,83,84,140,181,183,194,200,253],[27.56,301,0,55,57,59,70,82,84,140,179,181,192,195,252],[28.62,298,0.5,56,69,81,82,140,176,177,189,191,249],[29.68,295,0,53,54,56,71,72,75,80,81,140,187,189,248],[30.74,292,0.5,52,53,54,80,138,161,162,244],[31.8,289,0,51,80,137,157,161,165,173,243,249,251],[32.86,285,0.5,50,79,135,152,170,238,244,247],[33.92,282,0,49,80,136,149,169,236,247,248],[34.98,278,0.5,46,80,134,147,167,231,237,238,241,246],[36.04,275,0,45,80,138,146,165,230,235,237,242,245],[37.1,271,0.5,43,78,129,134,142,143,146,147,152,153,156,173,176,228,231,233,238,242],[38.16,267,0,43,77,127,134,145,146,150,152,154,170,174,222,227,229,237,239],[39.22,263,0.5,41,76,125,131,138,139,143,144,146,148,151,167,171,218,220,221,223,225,234,235],[40.28,259,0,41,77,124,130,136,137,141,142,144,146,149,166,169,217,218,223,231,232],[41.34,255,0.5,40,77,121,129,137,139,141,148,150,153,157,162,166,219,227,228],[42.4,251,0,39,65,66,69,70,77,120,128,134,136,139,145,155,159,162,217,224,226],[43.46,247,0.5,38,63,64,75,118,120,122,126,127,128,131,133,135,143,151,156,159,216,221,223],[44.52,242,0,38,65,68,76,77,78,121,130,132,141,147,153,156,213,217,218],[45.58,238,0.5,37,61,62,63,65,78,118,127,128,139,141,142,144,150,153,210],[46.64,233,0,37,58,62,75,116,137,138,140,142,148,150,207,209,210],[47.7,229,0.5,35,57,60,73,77,81,112,203,205,206],[48.76,224,0,35,58,59,72,76,79,110,111,112,200,201,202],[49.82,219,0.5,32,33,34,69,74,76,110,195,196,197],[50.88,214,0,32,72,105,191,192,193],[51.94,209,0.5,4,5,30,58,59,72,99,100,102,105,107,188,195,196],[53.0,204,0,30,56,58,71,97,99,100,103,105,182,183,184,191,192],[54.06,199,0.5,28,54,56,68,94,96,98,99,104,107,108,177,186,188],[55.12,194,0,28,53,55,65,93,94,95,97,102,103,109,171,181,185],[56.18,189,0.5,10,11,25,48,54,62,92,93,99,100,101,103,106,167,176,180],[57.24,184,0,12,13,24,45,53,61,90,91,97,98,99,101,103,104,105,164,173,176],[58.3,178,0.5,11,13,23,43,51,55,56,58,86,87,92,93,95,97,101,159,167,169],[59.36,173,0,9,13,14,15,20,41,50,54,90,95,99,156,158,159,160,161,164,165],[60.42,168,0.5,7,15,16,40,48,51,63,64,87,92,94,96,97,156,160,162,163,164],[61.48,162,0,7,39,47,49,60,62,84,89,91,152,155,159],[62.54,157,0.5,7,38,48,49,57,60,81,86,88,157],[63.6,151,0,8,37,40,42,46,49,55,59,68,69,81,84,85,151],[64.66,145,0.5,2,3,6,7,8,37,38,40,41,42,43,46,52,56,64,67,77,81,82,88,89,144],[65.72,140,0,0,4,5,37,42,44,45,46,51,56,61,65,75,79,80,84,86,140],[66.78,134,0.5,0,3,7,36,41,44,47,54,72,82,84,134],[67.84,128,0,0,2,6,24,26,28,29,30,31,33,34,35,39,41,46,53,70,79,80,81,82,90,91,128],[68.9,122,0.5,5,21,23,24,29,30,32,33,36,38,44,52,67,74,82,86,87,118,119,122],[69.96,116,0,6,13,16,18,21,26,27,29,33,37,42,51,66,68,80,110,113,114],[71.02,110,0.5,19,23,26,27,28,33,39,47,71,72,75,77,78,101,102,103],[72.08,104,0,16,22,27,31,37,46,68,69,72,73,75,90,93,96],[73.14,99,0.5,15,17,25,27,34,42,65,66,72,82],[74.2,92,0,17,18,23,25,32,41,61,62,69,75],[75.26,86,0.5,15,17,20,24,29,38,57,58,64,70,76,78],[76.32,80,0,15,16,20,21,22,23,25,36,63,65],[77.38,74,0.5,19,21,23,33,58,59],[78.44,68,0,18,20,21,30,37,39,53,55],[79.5,62,0.5,16,18,20,28,33,35,48,49],[80.56,56,0,16,26],[81.62,49,0.5,12,15,16,21,22,23],[82.68,43,0,12,14,17,19]];
  const track = document.querySelector('.journey');
  if (!track || !window.matchMedia) return;
  const canvases = Array.from(track.querySelectorAll('.atlas-canvas'));
  const [globe] = canvases;
  const tools = track.querySelector('.scene-tools');
  const hint = track.querySelector('.drag-note');
  const control = track.querySelector('.motion-switch');
  const rail = track.querySelector('.qual-rail');
  const last = track.querySelector('.practice');
  const desktop = matchMedia('(min-width: 901px)');
  const staticArt = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const limit = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const views = canvases.map(canvas => ({
    canvas, frame:canvas.parentElement, draw:null, visible:false, target:0, progress:null
  }));
  let active = false, paused = false, dragging = null, interactive = null;
  let yaw = 0, pitch = 0, angle = 0, tilt = 0, hover = 0, hoverTarget = 0;
  let elapsed = 0, prev = 0, raf = 0, dirty = true;
  function wake() {
    if (active && !document.hidden && !raf) raf = requestAnimationFrame(tick);
  }
  function measure() {
    const height = window.innerHeight;
    const wide = desktop.matches;
    const scale = Math.min(1.8, window.devicePixelRatio || 1);
    for (const [i, view] of views.entries()) {
      view.visible = false;
      if (wide && i) continue;
      const box = view.frame.getBoundingClientRect();
      if (!box.width || box.bottom <= 0 || box.top >= height) continue;
      view.visible = true;
      const c = view.canvas;
      const w = Math.round(Math.min(wide ? 1060 : 710, view.frame.clientWidth * scale));
      if (w && c.width !== w) {
        c.width = w; c.height = Math.round(w * 800 / 878);
      }
      if (wide) {
        const center = box.top + box.height / 2;
        const divider = rail.getBoundingClientRect();
        const span = Math.min(height * .73, 550, box.height);
        view.target = limit(.5 + (center - divider.top - divider.height / 2) / span)
                    + limit(.5 + (center - last.getBoundingClientRect().top) / span);
      } else {
        // On narrow screens each chapter assembles in place as it enters the viewport.
        view.target = i ? i - .52 * limit((box.top - height * .47) / (height * .53)) : 0;
      }
      if (view.progress === null || paused) view.progress = wide || !i ? view.target : i;
    }
    dirty = false;
  }
  function setInteraction(on) {
    if (interactive === on) return;
    interactive = on;
    globe.parentElement.classList.toggle('interactive', on);
    globe.tabIndex = on ? 0 : -1;
    if (on) globe.removeAttribute('aria-hidden');
    else globe.setAttribute('aria-hidden', 'true');
    hint.hidden = !on;
    if (!on) dragging = null;
  }
  function draw(now) {
    if (dirty) measure();
    if (!views.some(v => v.visible)) { prev = 0; return; }
    const dt = prev ? Math.min((now - prev) * .001, .08) : 1/60;
    const moving = !paused && (Math.abs(yaw-angle)+Math.abs(pitch-tilt)+Math.abs(hover-hoverTarget) > .001
       || views.some(v => v.visible && Math.abs(v.target-v.progress) > .001));
    const autoplay = !paused && views[0].visible && !dragging;
    if (!moving && autoplay && prev && now - prev < 32) { wake(); return; }
    prev = now;
    if (autoplay) elapsed += dt;
    const ease = (x,y,s) => Math.abs(y-x)<.001 ? y : x + (y-x)*(1-Math.exp(-s*dt));
    angle = paused ? yaw : ease(angle,yaw,dragging ? 34 : 13);
    tilt = paused ? pitch : ease(tilt,pitch,dragging ? 34 : 13);
    hover = ease(hover,hoverTarget,7);
    for (const [i, v] of views.entries()) {
      if (!v.visible) continue;
      if (!v.draw) {
        const ctx = v.canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        v.draw = signalAtlas(ctx,land);
      }
      v.progress = paused ? (desktop.matches ? Math.round(v.target) : i) : ease(v.progress,v.target,14);
      if (!i) setInteraction(v.progress < .12);
      const position = Math.min(1,v.progress);
      v.draw({
        time: i ? 2 + 4*v.progress : elapsed, progress:v.progress,
        yaw:angle*(1-position),pitch:tilt*(1-position),hover:paused ? 0 : hover
      });
      v.canvas.hidden = false;
      v.frame.classList.add('painted');
    }
    if (autoplay || (moving && !paused)) wake();
    else prev = 0;
  }
  function tick(now) {
    raf = 0;
    if (!active || document.hidden) return;
    try { draw(now); } catch { stop(); }
  }
  function stop() {
    active = false;
    cancelAnimationFrame(raf);
    prev = raf = 0;
    track.classList.remove('is-live');
    tools.hidden = control.hidden = true;
    setInteraction(false);
    for (const v of views) {
      v.frame.classList.remove('painted');
      v.canvas.hidden = true;
      v.progress = null;
    }
  }
  function setup() {
    stop();
    if (staticArt.matches) return;
    active = dirty = true;
    track.classList.add('is-live');
    tools.hidden = control.hidden = false;
    wake();
  }
  function refresh() { dirty = true; wake(); }
  control.addEventListener('click', () => {
    paused = !paused;
    control.classList.toggle('paused',paused);
    control.title = paused ? 'Play motion' : 'Pause motion';
    control.setAttribute('aria-label',control.title);
    refresh();
  });
  globe.addEventListener('pointerdown', e => {
    if (!interactive || !e.isPrimary || e.button !== 0) return;
    dragging = { id:e.pointerId, x:e.clientX, y:e.clientY };
    globe.setPointerCapture(e.pointerId);
  });
  globe.addEventListener('pointermove', e => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const scale = 4 / Math.max(globe.clientWidth,1);
    yaw -= (e.clientX-dragging.x)*scale;
    if (e.pointerType !== 'touch') pitch = limit(pitch+(e.clientY-dragging.y)*scale,-1.55,.85);
    dragging.x = e.clientX; dragging.y = e.clientY;
    wake();
  }, {passive:true});
  function release() { dragging = null; wake(); }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) globe.addEventListener(type,release);
  globe.addEventListener('keydown', e => {
    if (!interactive || e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case 'ArrowLeft': yaw += .32; break;
      case 'ArrowRight': yaw -= .32; break;
      case 'ArrowUp': pitch = Math.max(-1.55,pitch-.2); break;
      case 'ArrowDown': pitch = Math.min(.85,pitch+.2); break;
      case 'Home': elapsed = yaw = pitch = angle = tilt = 0; break;
      default: return;
    }
    e.preventDefault();
    wake();
  });
  track.querySelectorAll('.case-row').forEach((row,i) => {
    const point = () => { hoverTarget = [1,-.6,.45][i] || 0; wake(); };
    const clear = () => { hoverTarget = 0; wake(); };
    row.addEventListener('pointerenter',point);
    row.addEventListener('pointerleave',clear);
    row.addEventListener('focus',point);
    row.addEventListener('blur',clear);
  });
  window.addEventListener('scroll',refresh,{passive:true});
  window.addEventListener('resize',refresh);
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',() => {
    cancelAnimationFrame(raf); prev = raf = 0; dragging = null; refresh();
  });
  for (const mq of [staticArt,desktop]) {
    if (mq.addEventListener) mq.addEventListener('change',setup);
    else mq.addListener(setup);
  }
  document.fonts?.ready.then(refresh);
  setup();
})();
