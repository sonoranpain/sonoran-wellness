/* global window */
/* The cell.
   Three parts, all computed in the browser:
     1. At load, two textures are drawn once: a block of 3D noise (cytoplasm, organelles, chromatin
        threads) and a height map of the membrane.
     2. Each frame, light is marched through the cell. Thin cytoplasm scatters it, the nucleus holds
        coiled chromatin that shades itself, and everything behind is tinted by what is in front.
     3. The membrane is drawn over the result at full resolution, with its own relief and highlights.
   `day` runs from 0 (lit from behind, at dawn) to 1 (lit from the upper left, on paper).
   This is an illustration. It does not depict a product or a sample. */
window.FirstLight = window.FirstLight || {};
window.FirstLight.cell = (() => {
  "use strict";

  const HASH = `
    float h31(vec3 p){ p=fract(p*vec3(.1031,.1130,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
    vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
    #define CORNERS(F) mix(mix(mix(F(vec3(0)),F(vec3(1,0,0)),u.x),mix(F(vec3(0,1,0)),F(vec3(1,1,0)),u.x),u.y),\\
      mix(mix(F(vec3(0,0,1)),F(vec3(1,0,1)),u.x),mix(F(vec3(0,1,1)),F(vec3(1,1,1)),u.x),u.y),u.z)
    #define CELL3 vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);`;

  // Repeating noise block. R cloud, G organelles, B distance to a chromatin thread, A filaments.
  const VOLUME = `#version 300 es
    precision highp float; out vec4 o; uniform float uZ,uN;
    ${HASH}
    float value(vec3 p,float per){ CELL3
      #define V(a) h31(mod(i+a,per)+per*1.37)
      return CORNERS(V); }
    float cloud(vec3 p,float per){ float s=0.,a=.5,n=0.; for(int k=0;k<4;k++){ s+=a*value(p,per); n+=a; p*=2.; per*=2.; a*=.5; } return s/n; }
    float grad(vec3 p,float per,float seed){ CELL3
      #define G(a) dot(h33(mod(i+a,per)+per*1.9+seed)*2.-1.,f-a)
      return CORNERS(G); }
    // Two noise fields that are near zero together trace a winding line through space.
    float thread(vec3 p,float per,float seed){ return length(vec2(grad(p*per,per,seed),grad(p*per,per,seed+37.))); }
    float vesicles(vec3 p,float per){ vec3 i=floor(p),f=fract(p); float m=0.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
        vec3 g=vec3(x,y,z),c=mod(i+g,per)+per*2.1; float rad=.12+.34*pow(h31(c+7.7),3.);
        m=max(m,smoothstep(rad,rad*.55,length(g+h33(c)-f))); }
      return m; }
    float rods(vec3 p,float per){ vec3 i=floor(p),f=fract(p); float m=0.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
        vec3 g=vec3(x,y,z),c=mod(i+g,per)+per*3.3,r=h33(c),axis=normalize(h33(c+4.4)-.5),v=f-g-.2-.6*r;
        float t=clamp(dot(v,axis),-.34,.34),rad=.15+.06*r.y; v+=.07*sin(t*9.+r.x*6.)*cross(axis,vec3(.3,.8,.5))-axis*t;
        m=max(m,smoothstep(rad,rad*.45,length(v))*step(.25,h31(c+1.1))); }
      return m; }
    void main(){
      vec3 p=vec3(gl_FragCoord.xy/uN,uZ);
      float lines=max(1.-thread(p,6.,0.)/.30,1.-thread(p+.37,7.,90.)/.28);
      o=vec4(cloud(p*4.,4.),max(vesicles(p*7.,7.)*.55,rods(p*6.,6.)),clamp(lines,0.,1.),1.-abs(2.*cloud(p*5.+1.5,5.)-1.)); }`;

  // Membrane height, one cube face at a time: a slow swell, scattered blebs, and a fine nap.
  const RELIEF = `#version 300 es
    precision highp float; out vec4 o; uniform mat3 uFace; uniform float uN;
    ${HASH}
    float value(vec3 p){ CELL3
      #define V(a) h31(i+a)
      return CORNERS(V); }
    float cloud(vec3 p){ float s=0.,a=.5; for(int k=0;k<5;k++){ s+=a*value(p); p=p*2.03+vec3(7.1,3.7,1.9); a*=.5; } return s; }
    float buds(vec3 p,float keep,float lo,float hi){ vec3 i=floor(p),f=fract(p); float m=0.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
        vec3 g=vec3(x,y,z); if(h31(i+g+3.3)>keep) continue;
        float rad=mix(lo,hi,pow(h31(i+g+5.9),2.)),d=length(g+.15+.7*h33(i+g+11.)-f)/rad;
        if(d<1.){ float q=1.-d*d,h=q*sqrt(q)*rad; m=max(m,h)+.35*min(m,h); } }
      return m; }
    void main(){
      vec3 d=normalize(uFace*vec3(gl_FragCoord.xy/uN*2.-1.,1.));
      vec3 q=d+(vec3(cloud(d*2.+3.),cloud(d*2.+17.),cloud(d*2.+31.))-.5)*.1;
      float patchy=smoothstep(.40,.68,cloud(q*2.1+40.));
      o=vec4((cloud(q*1.15+5.)-.5)*.06+buds(q*5.+2.,.16,.2,.5)*.032+buds(q*19.+4.,.35,.3,.7)*.0084*patchy+buds(q*52.+1.,.9,.4,.85)*.0065,0.,0.,1.); }`;

  const LIGHT = `
    float through(vec3 p,vec3 L){ float b=dot(p,L); return -b+sqrt(max(b*b+1.-dot(p,p),0.)); }`;

  // Light marched through the cell, front to back.
  const INSIDE = `#version 300 es
    precision highp float; precision highp sampler3D; out vec4 o;
    uniform float uN,uDay,uTime; uniform mat3 uRot; uniform vec3 uSun,uNuc; uniform sampler3D uVolume;
    ${LIGHT}
    const float NUC=.54;
    void main(){
      vec2 q=(gl_FragCoord.xy/uN*2.-1.)*1.04; float r2=dot(q,q); if(r2>=1.){ o=vec4(0.); return; }
      float top=sqrt(1.-r2),len=2.*top; vec3 p=vec3(q,top),d=vec3(0,0,-1);
      // where this ray enters and leaves the neighborhood of the nucleus
      vec2 nq=q-uNuc.xy; float reach=NUC*1.12,m=reach*reach-dot(nq,nq),half_=sqrt(max(m,0.)),ta=top-uNuc.z-half_,tb=top-uNuc.z+half_; bool core=m>0.;
      float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      mat3 inv=transpose(uRot); vec3 sunIn=inv*uSun,T=vec3(1.),C=vec3(0.);
      vec3 absorb=mix(vec3(.10,.62,1.35),vec3(.11,.34,.64),uDay),absorbN=mix(vec3(.22,.80,1.5),vec3(1.4,3.4,3.6),uDay);
      vec3 sun=mix(vec3(1.5,.84,.26),vec3(1.22,1.12,1.06),uDay),amb=mix(vec3(.70,.33,.06),vec3(.64,.55,.47),uDay);
      vec3 haze=mix(vec3(.96,.27,.07),vec3(.34,.07,.10),uDay),wallC=mix(vec3(1.,.66,.36),vec3(.94,.50,.36),uDay);
      vec3 shadeC=mix(vec3(.80,.17,.035),vec3(.24,.03,.07),uDay),litC=mix(vec3(1.,.86,.70),vec3(1.,.52,.25),uDay);
      int steps=core?50:26;
      for(int i=0;i<steps;i++){
        float fi=float(i)+jitter,t,dt;
        if(!core){ dt=len/26.; t=dt*fi; } else if(i<10){ dt=ta/10.; t=dt*fi; } else if(i<42){ dt=(tb-ta)/32.; t=ta+dt*(fi-10.); } else { dt=(len-tb)/8.; t=tb+dt*(fi-42.); }
        vec3 x=p+d*t,s=inv*x,nx=x-uNuc,k=inv*nx,S,ext; float R=length(x); vec4 a=texture(uVolume,s*.42+vec3(0.,uTime*.004,0.));
        float nd=length(k*vec3(1.,1.06,1.02))/NUC+(a.r-.5)*.24;
        if(nd<1.){
          // chromatin at two scales; sampling again toward the light shades each thread
          vec3 c=s*.92+vec3(.2,.1,.6),c2=s*1.7+vec3(.5,.3+uTime*.002,.1);
          float f=texture(uVolume,c).b,fs=texture(uVolume,c+sunIn*.035).b,g=texture(uVolume,c2).b,gs=texture(uVolume,c2+sunIn*.04).b;
          float inner=smoothstep(1.,.90,nd),wall=smoothstep(.10,0.,abs(nd-.955)),big=smoothstep(.40,.66,f)*inner,small=smoothstep(.46,.76,g)*inner*.55,sum=big+small+1e-3;
          float lit=(clamp(.40+(f-fs)*4.4,0.,1.)*big+clamp(.40+(g-gs)*4.2,0.,1.)*small)/sum;
          float nucleoli=smoothstep(.115,.07,length(k-vec3(-.17,.13,.14)))+smoothstep(.09,.05,length(k-vec3(.19,-.07,.18)))+smoothstep(.08,.045,length(k-vec3(-.03,-.22,.16)));
          float depth=through(nx/NUC,uSun)*.5,dens=sum*11.+inner*.8+wall*1.7+nucleoli*8.;
          vec3 color=(haze*inner*.8+mix(shadeC,litC,lit)*sum*11.+wallC*wall*1.7+mix(vec3(1.,.92,.72),vec3(1.,.62,.34),uDay)*nucleoli*8.)/dens;
          vec3 light=mix(vec3(4.4,3.5,3.),vec3(4.4,3.8,3.4),uDay)*exp(-depth*mix(vec3(.2,.34,.42),vec3(1.3,1.9,2.),uDay))*(mix(.12,.2,uDay)+.8*lit)+mix(vec3(.95,.38,.14),vec3(.30,.23,.31),uDay);
          light*=mix(mix(vec3(.92,.42,.14),vec3(1.),smoothstep(-.1,.9,nx.z/NUC)),vec3(1.),uDay); // rounds off the glowing core
          S=color*light*dens*.62; ext=vec3(dens*.62)+absorbN*inner;
        } else {
          vec4 b=texture(uVolume,s*.85+vec3(.3+uTime*.003,.1,.7)),f=texture(uVolume,s*1.5+vec3(.1,.6+uTime*.002,.2));
          float filaments=smoothstep(.70,.97,b.a)*.8+smoothstep(.74,.98,f.a)*.7,hug=exp(-(nd-1.)*mix(3.4,5.5,uDay));
          float organelles=smoothstep(.2,.75,b.g)*smoothstep(1.05,1.22,nd)*smoothstep(.97,.86,R);
          float dens=(.07+.30*smoothstep(.36,.76,a.r)+.60*filaments+.45*hug*(.3+b.r))*smoothstep(1.,.93,R)*mix(.72,1.,uDay),scatter=dens*.62+organelles*2.6;
          float shadow=1.-.68*smoothstep(-.1,.3,dot(-nx,uSun))*smoothstep(.58,.34,length(cross(nx,uSun)));
          float gather=pow(max(dot(x,-uSun),0.),2.)*smoothstep(.3,1.,R); // a clear ball focuses light on its far side
          vec3 light=sun*(.8*exp(-absorb*through(x,uSun)*.55)*shadow+gather*vec3(.9,.62,.40))+amb*mix(1.,.6,smoothstep(0.,.7,1.-R));
          vec3 glow=mix(vec3(2.7,1.45,.42),vec3(.28,.10,.07),uDay)*(hug+(1.-uDay)*.08);
          S=(light*.62+glow)*mix(mix(vec3(1.,.64,.20),vec3(1.,.90,.76),uDay),mix(vec3(.95,.40,.08),vec3(.94,.50,.24),uDay),organelles)*scatter;
          ext=(absorb*(dens*.8+organelles*2.6+.10)+scatter*.26)*1.5;
        }
        C+=T*S*dt; T*=exp(-ext*dt); if(T.r<.01) break;
      }
      o=vec4(C,1.-dot(T,vec3(.3,.4,.3))); }`;

  const TONE = `
    vec3 tone(vec3 c){ float m=max(c.r,max(c.g,c.b)); c/=1.+.22*max(m-.6,0.); return 1.-exp(-c*1.5); }`;

  // Membrane: the near surface, seen at full resolution.
  const MEMBRANE = `#version 300 es
    precision highp float; precision highp samplerCube; out vec4 o;
    uniform vec3 uCell,uSun; uniform float uDay,uFocus,uLight,uNight; uniform mat3 uRot; uniform samplerCube uRelief; uniform sampler2D uInside;
    ${TONE}
    float H(vec3 v,float l){ return textureLod(uRelief,v,l).r; }
    void main(){
      vec2 q=(gl_FragCoord.xy-uCell.xy)/uCell.z; float r2=dot(q,q); const float OUT=1.06,IN=.955; if(r2>OUT*OUT){ o=vec4(0.); return; }
      mat3 inv=transpose(uRot); float px=1./uCell.z,lod=max(0.,log2(px*512.));
      // step in from just outside the cell until the surface is met, so the outline is the real relief
      float z0=sqrt(OUT*OUT-r2),zl=IN*IN-r2,z1=zl>0.?sqrt(zl):-.1,hit=-1.,prev=0.,zp=z0;
      for(int i=1;i<=10;i++){ float z=mix(z0,z1,float(i)/10.); vec3 p=vec3(q,z); float l=length(p),gap=l-1.-H(inv*(p/l),lod);
        if(gap<0.){ hit=mix(zp,z,clamp(prev/(prev-gap),0.,1.)); break; } prev=gap; zp=z; }
      // a clean outline: coverage measured against the relief at the horizon, which sits just behind the plane of focus
      float r=sqrt(r2),cover=smoothstep(-1.,1.,(1.+H(inv*vec3(q/max(r,.001),0.),max(lod+1.,3.2))-r)/max(px*1.3,.0042)); if(cover<=0.){ o=vec4(0.); return; } if(hit<-.5) hit=0.;
      vec3 ball=normalize(vec3(q,hit)),s=inv*ball,ta=normalize(cross(abs(s.y)<.9?vec3(0,1,0):vec3(1,0,0),s)),tb=cross(s,ta);
      float e=max(px*1.2,.0024),h=H(s,lod); vec2 g=(vec2(H(normalize(s+ta*e),lod),H(normalize(s+tb*e),lod))-h)/e; vec3 slope=ta*g.x+tb*g.y;
      vec3 n=normalize(uRot*normalize(s-slope)),soft=normalize(uRot*normalize(s-slope*.35));
      float fres=pow(1.-max(ball.z,0.),2.4),edge=smoothstep(.10,.95,fres),fine=pow(1.-max(n.z,0.),3.);
      vec2 uv=(q+(n.xy-ball.xy)*.012*(1.-fres))/1.04*.5+.5; vec4 c=textureLod(uInside,uv,mix(2.8,.4,uFocus)); c.rgb=tone(c.rgb);
      float ao=clamp(1.+(h-H(s,lod+3.5))*16.,.35,1.2),wrap=clamp((dot(n,uSun)+.5)/1.5,0.,1.); vec3 half_=normalize(uSun+vec3(0,0,1));
      float shine=pow(max(dot(n,half_),0.),90.)*.10+pow(max(dot(soft,half_),0.),44.)*.15+pow(max(dot(ball,half_),0.),9.)*.09;
      float bounce=pow(max(dot(ball,normalize(vec3(-uSun.xy,.35))),0.),5.);
      vec3 day=mix(vec3(1.,.88,.79),vec3(.96,.60,.43),edge)*(wrap*vec3(.66,.64,.62)+vec3(.68,.54,.47))*mix(ao,1.,.5)+bounce*edge*vec3(.30,.20,.12);
      day=mix(day,vec3(1.,.95,.89),clamp(fine*.5*wrap,0.,1.));
      vec3 dawn=mix(vec3(1.,.50,.22),vec3(1.04,.80,.62),edge)*mix(ao,1.,.6)*(.98+.16*wrap);
      float veil=.03+.10*(1.-uFocus),aDay=veil*(1.-edge)+.12*edge+.56*edge*edge*edge+fine*.08,aDawn=veil*(1.-edge)+.22*edge+.70*edge*edge+fine*.10;
      float a=clamp(mix(aDawn,aDay,uDay),0.,1.); vec3 hi=shine*mix(vec3(.8,.67,.46),vec3(1.,.97,.93),uDay);
      vec3 col=mix(dawn,day,uDay)*a+c.rgb*(1.-a); float al=a+c.a*(1.-a); col+=hi*(1.-col*.75); al=max(al,max(hi.r,max(hi.g,hi.b)));
      // Against a night sky the rim burns and the body is darker, so the light reads as coming through it.
      if(uNight>0.){ float side=.5+.5*dot(q/max(r,.001),normalize(vec2(.42,.9))),core=smoothstep(.66,.42,r);
        vec3 dim=mix(vec3(.74,.58,.50),vec3(1.16,1.04,.94),side)*mix(vec3(1.),vec3(.86,.78,.74),smoothstep(1.,.74,r)); dim=mix(dim,vec3(1.12,1.0,.92),core);
        col*=mix(vec3(1.),dim,uNight*smoothstep(1.,.90,r)); al=mix(al,1.,uNight*smoothstep(1.,.84,r)); }
      o=vec4(col*uLight,al)*cover; }`;

  // Neighbors far out of focus. The nucleus is only a warm tint at this distance.
  const NEIGHBOR = `#version 300 es
    precision highp float; out vec4 o; uniform vec3 uCell; uniform vec2 uRes; uniform float uBlur,uTurn,uAlpha; uniform sampler2D uInside;
    ${TONE}
    void main(){
      vec2 q=(gl_FragCoord.xy-uCell.xy)/uCell.z; float r=length(q),s=.10+uBlur*.095; if(r>1.+s){ o=vec4(0.); return; }
      float c=cos(uTurn),n=sin(uTurn),disc=smoothstep(1.+s,1.-s,r),rim=smoothstep(.35,1.,r),lit=dot(q,vec2(-.62,.78))*.5+.5;
      vec4 t=textureLod(uInside,mat2(c,n,-n,c)*q*.8/1.04*.5+.5,3.4+uBlur*.5); t.rgb=tone(t.rgb);
      vec3 body=mix(vec3(.90,.50,.28),vec3(1.,.90,.76),smoothstep(.1,.9,lit)); body=mix(body,t.rgb/max(t.a,.2),.22*(1.-rim));
      vec2 in_=min(gl_FragCoord.xy,uRes-gl_FragCoord.xy)/uRes.y; float frame=smoothstep(0.,.07,min(in_.x,in_.y));
      o=vec4(body,1.)*disc*frame*(.26+.40*rim*mix(1.,.3,lit))*uAlpha; }`;

  const NUCLEUS_AT = [0.05, 0.03, 0.1];

  function create(gl, kit) {
    const BLOCK = 128, FACE = 1024;
    const volume = gl.createTexture(), relief = gl.createTexture(), frame = gl.createFramebuffer();
    let inside = null, size = 0;

    // Draw the two lookup textures once.
    function bake() {
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);

      gl.bindTexture(gl.TEXTURE_3D, volume);
      gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, BLOCK, BLOCK, BLOCK);
      for (const axis of ["S", "T", "R"]) gl.texParameteri(gl.TEXTURE_3D, gl[`TEXTURE_WRAP_${axis}`], gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      let u = kit.use("volume");
      gl.uniform1f(u.uN, BLOCK);
      gl.viewport(0, 0, BLOCK, BLOCK);
      for (let z = 0; z < BLOCK; z++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, volume, 0, z);
        gl.uniform1f(u.uZ, (z + 0.5) / BLOCK);
        kit.fill();
      }

      gl.bindTexture(gl.TEXTURE_CUBE_MAP, relief);
      gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 11, gl.R16F, FACE, FACE);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      u = kit.use("relief");
      gl.uniform1f(u.uN, FACE);
      gl.viewport(0, 0, FACE, FACE);
      const faces = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
      faces.forEach((m, i) => {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, relief, 0);
        gl.uniformMatrix3fv(u.uFace, false, m);
        kit.fill();
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    }

    // The marched layer is soft, so `most` can stay well under the size of the cell on screen.
    function resize(diameter, most = 832) {
      const next = Math.round(Math.min(most, Math.max(320, diameter)) / 64) * 64;
      if (next === size) return;
      size = next;
      if (inside) gl.deleteTexture(inside);
      inside = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, inside);
      gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(size)) + 1, gl.RGBA16F, size, size);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    const nucleus = (m) => [0, 1, 2].map((i) => m[i] * NUCLEUS_AT[0] + m[i + 3] * NUCLEUS_AT[1] + m[i + 6] * NUCLEUS_AT[2]);

    function march(v) {
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, inside, 0);
      gl.viewport(0, 0, size, size);
      const u = kit.use("inside");
      gl.uniform1f(u.uN, size);
      gl.uniform1f(u.uDay, v.day);
      gl.uniform1f(u.uTime, v.time);
      gl.uniformMatrix3fv(u.uRot, false, v.rot);
      gl.uniform3fv(u.uSun, v.sun);
      gl.uniform3fv(u.uNuc, nucleus(v.rot));
      kit.bind(0, gl.TEXTURE_3D, volume, u.uVolume);
      if (v.seen) {
        // only the part of the cell that is on screen, with a margin
        const [[x, y, r], w, h] = v.seen, to = (p, c) => Math.min(size, Math.max(0, ((p - c) / r / 2.08 + 0.5) * size));
        const x0 = to(-0.05 * w, x), y0 = to(-0.05 * h, y);
        kit.clipped(x0, y0, to(1.05 * w, x) - x0, to(1.05 * h, y) - y0);
      } else kit.fill();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, inside);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    function draw(v) {
      const u = kit.use("membrane");
      gl.uniform3fv(u.uCell, v.at);
      gl.uniform1f(u.uDay, v.day);
      gl.uniform1f(u.uFocus, v.focus);
      gl.uniform1f(u.uLight, v.light);
      gl.uniform1f(u.uNight, v.night || 0);
      gl.uniformMatrix3fv(u.uRot, false, v.rot);
      gl.uniform3fv(u.uSun, v.sun);
      kit.bind(0, gl.TEXTURE_CUBE_MAP, relief, u.uRelief);
      kit.bind(1, gl.TEXTURE_2D, inside, u.uInside);
      kit.within(v.at, 1.07);
    }

    function neighbor(at, blur, turn, alpha) {
      const u = kit.use("neighbor");
      gl.uniform3fv(u.uCell, at);
      gl.uniform2f(u.uRes, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform1f(u.uBlur, blur);
      gl.uniform1f(u.uTurn, turn);
      gl.uniform1f(u.uAlpha, alpha);
      kit.bind(0, gl.TEXTURE_2D, inside, u.uInside);
      kit.within(at, 1.5);
    }

    return { bake, resize, march, draw, neighbor, volume };
  }

  return { shaders: { volume: VOLUME, relief: RELIEF, inside: INSIDE, membrane: MEMBRANE, neighbor: NEIGHBOR }, create };
})();
