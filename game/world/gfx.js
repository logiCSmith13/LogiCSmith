/* FRACTURA 3D — the look: wet mirror floors, water, fog, bloom, soft focus.
   Everything is computed here; no textures are downloaded. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, TH = FW.theme, c3 = FW.vec;
  const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  // One small tiling noise texture replaces thousands of per-pixel noise calculations. RG and B: raw noise. A: soft clouds.
  const NS = 256, noise = (() => {
    const d = new Uint8Array(NS * NS * 4), r = new Float32Array(NS * NS); for (let i = 0; i < NS * NS; i++) { d[i * 4] = Math.random() * 256; d[i * 4 + 1] = Math.random() * 256; d[i * 4 + 2] = Math.random() * 256; r[i] = Math.random(); }
    const at = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (m, n) => r[((n % p + p) % p) * NS + ((m % p + p) % p)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) d[(y * NS + x) * 4 + 3] = 255 * (at(x / 4, y / 4, 64) * 0.55 + at(x / 2, y / 2, 128) * 0.3 + at(x, y, 256) * 0.15);
    const t = new T.DataTexture(d, NS, NS); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  const v4s = () => [0, 1, 2, 3].map(() => new T.Vector4(0, -50, 0, 0));
  const U = { uTime: { value: 0 }, uN: { value: noise }, uRefl: { value: black }, uReflOn: { value: 0 }, uReflM: { value: new T.Matrix4() }, uRes: { value: new T.Vector2(1, 1) }, uHero: { value: new T.Vector3() }, uHeroS: { value: new T.Vector3(0.5, 0.5, 30) }, uFade: { value: 1 }, uFlash: { value: 0 }, uRain: { value: TH.rain },
    uSun: { value: new T.Vector3(-0.52, 0.74, 0.42).normalize() }, uShadow: { value: black }, uShadowM: { value: new T.Matrix4() }, uShadowOn: { value: 0 }, uL: { value: v4s() }, uTeal: { value: new T.Vector4(0, -50, 0, 0) }, uLamp: { value: new T.Vector4(0, 3, 0, 11) }, uHit: { value: 0 } };
  const COMMON = `
    uniform float uTime, uReflOn, uFade, uFlash, uRain; uniform sampler2D uRefl, uN; uniform vec2 uRes; uniform vec3 uHero, uHeroS;
    float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ return texture2D(uN,(p+.5)/256.).r; }
    float fbm(vec2 p){ return texture2D(uN,p/64.).a; }
    // Rings from raindrops: each cell drops at its own time.
    vec2 rip(vec2 p){ vec2 q=p*1.7, c=floor(q), f=fract(q)-.5; float r=h21(c), t=fract(uTime*.75+r); vec2 o=(vec2(h21(c+5.2),h21(c+9.7))-.5)*.5, d=f-o; float l=length(d), w=sin((l-t*.55)*42.)*smoothstep(.09,0.,abs(l-t*.55))*(1.-t); return d/max(l,.001)*w*uRain*1.3; }
    vec3 sky(vec3 d){ float h=d.y; vec3 c=mix(${c3(TH.sky[0])},${c3(TH.sky[1])},smoothstep(-.05,.6,h)); float t=max(dot(normalize(vec3(d.x+1e-4,0.,d.z)),vec3(.387,0.,-.922)),0.); t*=t; t*=t*t; c+=${c3(TH.sky[2])}*t*t*exp(-abs(h-.04)*6.)*.5; return c+uFlash*vec3(.10,.14,.2)*(1.-abs(h)); }
    vec3 fogged(vec3 c, vec3 wp){ float d=length(wp.xz-uHero.xz); vec3 dir=normalize(wp-cameraPosition); float x=max(d-22.,0.)*.0150, f=1.-exp(-x*sqrt(sqrt(x))*1.02); float low=exp(-max(wp.y,0.)*.30)*smoothstep(17.,54.,d)*(.30+.30*vn(wp.xz*.05+uTime*.05)); f=clamp(f+(1.-f)*low,0.,.985); return mix(c, sky(vec3(dir.x,max(dir.y,-.12)*.6+.02,dir.z))*1.25, f); }
    uniform mat4 uReflM; vec3 mirror(vec3 wp, vec2 off, float lod){ vec3 q=cameraPosition+(wp-cameraPosition)*cameraPosition.y/max(cameraPosition.y-wp.y,.01); vec4 k=uReflM*vec4(q.x,0.,q.z,1.); vec2 s=k.xy/k.w*.5+.5; return textureLod(uRefl, clamp(s+off,.002,.998), lod).rgb; }`;

  // ---- one lean material for every voxel in the game ----
  // Firelight on scenery never changes place, so it is baked per corner ("lit": warm, teal). Moving things look up the four nearest fires per corner.
  const WARM = c3(TH.warm), TEAL = c3(TH.gate), SUN = c3(TH.sun), MIRROR = TH.wet.toFixed(2), LAMP = "vec3(1.,.527,.255)";
  function voxel(o) {
    const wet = !!o.wet, live = !!o.live, far = !!o.far, fade = !!o.fade, end = !!o.end;
    return new T.ShaderMaterial({ uniforms: live ? Object.assign({}, U, { uHit: { value: 0 } }) : U, vertexShader: `
      attribute vec3 color; attribute vec2 fx; ${live ? "" : "attribute vec2 lit;"} varying vec2 vFx, vLit; varying vec3 vCol, vWp, vN; varying vec4 vSh; varying float vLamp; ${end ? "varying vec3 vP;" : ""} uniform float uTime; uniform mat4 uShadowM; uniform vec4 uL[4], uTeal, uLamp;
      float lamp(vec4 L, vec3 p, vec3 n, float r){ vec3 d=L.xyz-p; float l=length(d), w=clamp(1.-pow(l/r,4.),0.,1.); return L.w*max(dot(n,d/l)*.85+.15,0.)*w*w/pow(max(l,.35),1.7); }
      void main(){ ${end ? "vP=position-normal*.05;" : ""} vec4 w=modelMatrix*vec4(position,1.); if(fx.y>0.){ w.x+=(sin(uTime*1.5+w.y*.9+w.z*.4)+.5*sin(uTime*3.1+w.x))*fx.y*.22; w.z+=cos(uTime*1.2+w.y*.8+w.x*.5)*fx.y*.18; }
        vWp=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vCol=color; vFx=fx; vSh=uShadowM*vec4(vWp+vN*.06,1.);
        ${live ? "float a=0.; for(int i=0;i<4;i++) a+=lamp(uL[i],vWp,vN,17.); vLit=vec2(a,lamp(uTeal,vWp,vN,13.))*.32;" : "vLit=lit*16.*vec2(1.+.07*sin(uTime*9.+vWp.x*.2)+.05*sin(uTime*23.+vWp.z*.2),1.);"}
        vLamp=lamp(uLamp,vWp,vN,7.)*.32; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec2 vFx, vLit; varying vec3 vCol, vWp, vN; varying vec4 vSh; varying float vLamp; uniform sampler2D uShadow; uniform float uShadowOn, uHit; ${end ? "varying vec3 vP; uniform float uAsh, uGone; uniform vec2 uWay; uniform vec3 uEdge;" : ""} uniform vec3 uSun; uniform vec4 uL[4];` + COMMON + `
      float dep(vec2 u){ return dot(texture2D(uShadow,u),vec4(255./256./16777216.,255./256./65536.,255./256./256.,255./256.)); }
      float shade(){ if(uShadowOn<.5) return 1.; vec3 s=vSh.xyz/vSh.w; if(s.x<.0||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.; float z=s.z-.0012, t=.55/2048.; float a=h21(floor(gl_FragCoord.xy))*1.57; vec2 r=vec2(cos(a),sin(a))*t*1.8, q=vec2(-r.y,r.x); return (step(z,dep(s.xy+r))+step(z,dep(s.xy-r))+step(z,dep(s.xy+q))+step(z,dep(s.xy-q)))*.25; }
      void main(){
        vec3 n=normalize(vN), glow=vCol*vFx.x*(.82+.18*sin(uTime*7.+vWp.x*3.+vWp.z*2.))*4.6; ${end ? "vec3 cell=floor(vP*2.381); float left=h21(cell.xy+cell.z*17.3)*.4+.6*clamp(vWp.y*uWay.x+uWay.y,0.,1.)-uGone*1.01; if(left<0.) discard; glow=mix(glow,vec3(0.),uAsh)+uEdge*smoothstep(.10,.0,left)*step(.001,uGone)*3.;" : ""}
        vec3 amb=mix(${c3(TH.amb[0])},${c3(TH.amb[1])},n.y*.5+.5), moon=${SUN}*max(dot(n,uSun),0.);
        vec3 fire=${WARM}*vLit.x+${TEAL}*vLit.y+${LAMP}*vLamp;
        if(${far ? "true" : "uReflOn<.5"}){ gl_FragColor=vec4(fogged(vCol*(1.-.88*min(vFx.x*2.,1.))*(amb+moon+fire)+glow,vWp),1./gl_FragCoord.w); return; }   // what the wet floor sees: no grain, no shadow
        ${!fade ? "" : `if(uFade>.5){ float vz=1./gl_FragCoord.w, dn=vWp.y>-.6?smoothstep(.66,.54,vz/uHeroS.z):0.; if(vWp.y>1.1&&vz<uHeroS.z-1.6){ vec2 q=(gl_FragCoord.xy/uRes-uHeroS.xy)*vec2(uRes.x/uRes.y,1.); dn=max(dn,smoothstep(.17,.09,length(q))); } if(dn>0.&&dn>h21(floor(gl_FragCoord.xy))) discard; }`}
        vec3 an=abs(n); vec2 tp=an.y>.6?vWp.xz:(an.x>.6?vWp.zy:vWp.xy); vec4 g1=texture2D(uN,tp*.055), g2=texture2D(uN,tp*.021); float gr=g1.r*.45+g2.g*.55;
        vec3 vc=${end ? "mix(vCol,vec3(dot(vCol,vec3(.4)))*.7+.03,uAsh)" : "vCol"}, alb=vc*(.78+.44*gr)*(1.-.88*min(vFx.x*2.,1.)); vec2 bn=(g1.gb-.5)*.34; float wet=0., pud=0.; vec2 nd=vec2(0.);
        ${wet ? `wet=step(.8,n.y)*(1.-smoothstep(.05,.35,abs(vWp.y))); if(wet>.01){ float rz=vWp.z*.92, row=floor(rz), wd=.52+.32*h21(vec2(row,4.)); vec2 wob=(texture2D(uN,vWp.xz*.0068).rg-.5)*.09; vec2 tq=vec2((vWp.x+wob.x)*wd+h21(vec2(row,9.))*7.,rz+wob.y); vec2 tf=abs(fract(tq)-.5), ti=floor(tq); float jn=smoothstep(0.,.045,max(tf.x-.5+.055*wd,tf.y-.445)), th=h21(ti)${TH.calm ? `, calm=smoothstep(${(TH.calm + 1).toFixed(1)},${(TH.calm - 3).toFixed(1)},vWp.z)` : ""};
          pud=smoothstep(.50,.62,fbm(vWp.xz*.21+3.)+jn*.05-th*.05)${TH.calm ? "*(1.-calm); wet*=1.-.9*calm" : ""}; alb*=(.7+.6*th)*(1.-.62*jn)*mix(.72,.34,pud); bn*=1.-pud; vec2 fine=texture2D(uN,vWp.xz*.0195).gb-.5; nd=(fine*.10+(vec2(h21(ti+3.),h21(ti+8.))-.5)*.05)*(1.-pud)${TH.rain ? "+rip(vWp.xz)*mix(.03,.16,pud)" : ""}; }` : ""}
        vec3 bump=an.y>.6?vec3(bn.x+nd.x,0.,bn.y+nd.y):(an.x>.6?vec3(0.,bn.y,bn.x):vec3(bn,0.)); vec3 nn=normalize(n+bump); float k=1.+(dot(nn,normalize(uHero+vec3(0.,3.,0.)-vWp))-dot(n,normalize(uHero+vec3(0.,3.,0.)-vWp)))*.8;
        float ml=max(dot(nn,uSun),0.); vec3 c=alb*(amb+fire*clamp(k,.55,1.5)+(ml>0.?${SUN}*ml*shade():vec3(0.)))+glow;
        ${wet ? `if(wet>.01){ vec3 v=normalize(cameraPosition-vWp); float ct=clamp(v.y,0.,1.), fr=pow(1.-ct,4.); c+=mirror(vWp,nd*vec2(.55,.8),mix(3.2,.35,pud))*(mix(.20,.62,pud)+fr*.5)*wet*${MIRROR}; vec3 N=normalize(vec3(nd.x*2.2,1.,nd.y*2.2)); for(int i=0;i<4;i++){ vec3 L=uL[i].xyz-vWp; float l=length(L); if(l<11.&&uL[i].w>1.){ float s=max(dot(N,normalize(L/l+v)),0.); s*=s; s*=s; s*=s; s*=s; s*=s; c+=${WARM}*(s*mix(.10,.25,pud)+s*s*s*mix(.2,.8,pud))*uL[i].w*.07*(1.-l/11.); } } }` : ""}
        ${live ? "c=mix(c,vec3(3.2,2.6,2.2),uHit); c+=(vCol*.7+.06)*pow(1.-abs(dot(n,normalize(cameraPosition-vWp))),1.6)*.16;" : ""}
        gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }` });
  }
  // floor: wet, never see-through (so phones can skip hidden pixels). stone: dry, fades when it hides the hero. far: distant city, no detail.
  const floor = voxel({ wet: true }), stone = voxel({ fade: true }), far = voxel({ far: true }), scenery = new Set([floor, stone, far]), solid = voxel({ live: true }), liveMat = () => { const m = voxel({ live: true }); m.uniforms.uHit = { value: 0 }; return m; };
  // For guardians: uAsh turns them to cold stone, uGone eats them away block by block along uWay, leaving a bright edge.
  const ending = () => { const m = voxel({ live: true, end: true }); Object.assign(m.uniforms, { uAsh: { value: 0 }, uGone: { value: 0 }, uWay: { value: new T.Vector2(0.06, 0) }, uEdge: { value: new T.Color(1, 1, 1) } }); return m; };
  // Bake every fire into a mesh's corners.
  function bake(root, fires, teals) {
    const p = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3(), d = new T.Vector3(); root.updateMatrixWorld(true);
    root.traverse((m) => {
      if (!m.isMesh || !scenery.has(m.material) || m.geometry.attributes.lit) return; const G = m.geometry, P = G.attributes.position, N = G.attributes.normal, a = new Uint16Array(P.count * 2), s = G.boundingSphere.clone().applyMatrix4(m.matrixWorld); nm.getNormalMatrix(m.matrixWorld);
      const sum = (list, r) => list.filter((L) => L.p.distanceTo(s.center) < s.radius + r), F = sum(fires, 17), E = sum(teals, 13);
      if (F.length || E.length) for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        const add = (list, r) => { let t = 0; for (const L of list) { d.copy(L.p).sub(p); d.y += L.up || 0; const l2 = d.lengthSq(); if (l2 > r * r) continue; const l = Math.sqrt(l2), w = 1 - Math.pow(l / r, 4), f = Math.max(0, (d.dot(n) / l) * 0.85 + 0.15); t += (L.s * f * w * w) / Math.pow(Math.max(l, 0.35), 1.7); } return Math.min(65535, (t * 0.32 / 16) * 65535); };
        a[i * 2] = add(F, 17); a[i * 2 + 1] = add(E, 13);
      }
      G.setAttribute("lit", new T.BufferAttribute(a, 2, true)); m.matrixAutoUpdate = false;
    });
  }
  // Transparent effect sheets: light shafts, mist, flames. Additive, never written to depth.
  const fxMat = (frag, uniforms, blend) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: blend || T.AdditiveBlending, uniforms: Object.assign({}, U, uniforms || {}), vertexShader: "varying vec2 vUv; varying vec3 vWp; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vWp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: "varying vec2 vUv; varying vec3 vWp;" + COMMON + frag });

  let R, scene, cam, vcam, rt, rrt, chain = [], quad, qs, qc, water, dome, scale = 1, W = 1, H = 1;
  const pass = (frag, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: "varying vec2 vUv;" + frag });
  const down = pass("uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv-vec2(px.x,-px.y)).rgb; gl_FragColor=vec4(min(c/8.,vec3(40.)),1.); }", { t: { value: null }, px: { value: new T.Vector2() } });
  const up = pass("uniform sampler2D t, b; uniform vec2 px; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+px*vec2(-1.,0.)).rgb*2.+texture2D(t,vUv+px*vec2(1.,0.)).rgb*2.+texture2D(t,vUv+px*vec2(0.,1.)).rgb*2.+texture2D(t,vUv+px*vec2(0.,-1.)).rgb*2.+texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb; gl_FragColor=vec4(mix(texture2D(b,vUv).rgb,c/12.,.62),1.); }", { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() } });
  const final = pass(`uniform sampler2D t, bl, bs; uniform float uFocus, uRange, uTime, uDim, uSharp; uniform vec2 uRes;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec4 m=texture2D(t,vUv); float z=m.a, coc=smoothstep(uRange,uRange*3.2,abs(z-uFocus)); vec3 c=m.rgb;
      if(uSharp>0.&&coc<.5){ vec2 e=1./uRes; vec3 n=texture2D(t,vUv+vec2(0.,e.y)).rgb, o=texture2D(t,vUv-vec2(0.,e.y)).rgb, w=texture2D(t,vUv+vec2(e.x,0.)).rgb, x=texture2D(t,vUv-vec2(e.x,0.)).rgb; c=clamp(c+(c-(n+o+w+x)*.25)*uSharp,min(c,min(min(n,o),min(w,x))),max(c,max(max(n,o),max(w,x)))); }   // crisp edges when the picture is enlarged
      vec3 s=texture2D(bs,vUv).rgb, b=texture2D(bl,vUv).rgb; c=mix(c,s,coc); c*=1.-uDim*smoothstep(uRange*.6,uRange*1.5,z-uFocus); c=mix(c,b,.10)+max(b-.6,0.)*.12; c=aces(c*1.5);
      float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,.94); c=mix(c,c*${c3(TH.shade)}+vec3(0.,.004,.010)*${TH.light || TH.id === "hell" ? "0." : "1."},1.-smoothstep(0.,.5,l)); vec2 q=vUv-.5; c*=1.-dot(q,q)*1.05; c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy+uTime*60.,vec2(12.9,78.2)))*43758.5)-.5)*.018; gl_FragColor=vec4(c,1.); }`,
    { t: { value: null }, bl: { value: null }, bs: { value: null }, uSharp: { value: 0 }, uFocus: { value: 30 }, uRange: { value: 14 }, uTime: U.uTime, uDim: { value: 0 }, uRes: U.uRes });

  // What lies below the platforms. Water is written out in init; these replace it on other floors.
  const SEA = {
    ice: `void main(){ vec2 p=vWp.xz, w=(texture2D(uN,p*.0052).rg-.5)*2.6; float dist=length(cameraPosition-vWp), a=fbm(p*.62+w), b=fbm(p*1.9-w*1.4), k=smoothstep(.030,.0,abs(a-.5))+.45*smoothstep(.026,.0,abs(b-.5)); k*=1.-smoothstep(34.,80.,dist); float drift=smoothstep(.505,.555,fbm(p*.15+9.)+.06*(vn(p*1.3)-.5)); vec2 n=(texture2D(uN,p*.011).gb-.5)*.09+w*.012; vec3 v=normalize(cameraPosition-vWp); float fr=.10+.90*pow(1.-clamp(v.y,0.,1.),4.); vec3 c=${c3(TH.deep || [0, 0, 0])}*(.45+1.1*fbm(p*.33-4.))+mirror(vWp,n,1.7)*(.22+fr*.5); c+=vec3(.34,.60,.80)*k*.20; c=mix(c,${c3(TH.low || [0, 0, 0])}*(.80+.4*vn(p*.8)),drift*.94); gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
    ink: `void main(){ vec2 p=vWp.xz, w=(texture2D(uN,p*.006+uTime*.0016).rg-.5)*3.; float dist=length(cameraPosition-vWp), f=fbm(p*.10+w+uTime*.02), g=fbm(p*.24-w*1.6-uTime*.015); vec2 n=(texture2D(uN,p*.014+uTime*.006).gb-.5)*.07; vec3 v=normalize(cameraPosition-vWp); float fr=.16+.84*pow(1.-clamp(v.y,0.,1.),4.); float k=smoothstep(.045,.0,abs(f-.5))*smoothstep(.40,.62,g)*(1.-smoothstep(40.,95.,dist)); vec3 c=${c3(TH.deep || [0, 0, 0])}*(.6+1.2*g)+mirror(vWp,n,1.7)*(.34+fr*.5)+mix(vec3(.16,.10,.52),vec3(.60,.34,.08),smoothstep(.45,.6,g))*k*.62; gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
    gears: `float gE; vec4 cog(vec2 p, float s, float w){ vec2 c=floor(p/s+.5), q=p-c*s; float od=mod(c.x+c.y,2.), d=od<.5?1.:-1., a=atan(q.y,q.x)-d*uTime*w, l=length(q)/s, id=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5); float t=cos(16.*a+od*3.14159), r=.468+.040*smoothstep(-.4,.4,t); float on=smoothstep(gE,-gE,l-r), n=od<.5?5.:6., sp=abs(sin(a*n*.5))*l; float hole=smoothstep(.150-gE,.150+gE,l)*smoothstep(.345+gE,.345-gE,l)*smoothstep(.026-gE,.026+gE,sp); hole=max(hole,smoothstep(.045+gE,.045-gE,l)); float edge=smoothstep(.030,.0,abs(l-r+.012))+.8*smoothstep(.016,.0,abs(l-.365))+.7*smoothstep(.016,.0,abs(l-.130)); float br=.55+.45*pow(abs(cos(atan(q.y,q.x)*1.+.7+sin(l*90.)*.05)),3.); vec3 m=id<.45?vec3(.42,.235,.070):id<.75?vec3(.36,.135,.055):vec3(.15,.175,.215); return vec4(m*(br*.62+edge*.55),on*(1.-hole)); }
    void main(){ vec3 v=normalize(cameraPosition-vWp); float dist=length(cameraPosition-vWp); gE=.004+dist*.00022; vec2 k=v.xz/max(v.y,.16); vec4 a=cog(vWp.xz,8.,.22), b=cog(vWp.xz-k*2.2+vec2(3.,5.),13.,-.13), d=cog(vWp.xz-k*5.+7.,21.,.08); vec3 c=vec3(.050,.022,.010)+vec3(.30,.11,.02)*pow(fbm(vWp.xz*.05-uTime*.03),2.); c=mix(c,d.rgb*.22,d.a); c=mix(c*(1.-.4*a.a),b.rgb*.42,b.a); c=mix(c,a.rgb+mirror(vWp,vec2(0.),1.7)*.16,a.a); gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
    petals: `void main(){ vec2 p=vWp.xz, w=(texture2D(uN,p*.006+uTime*.0014).rg-.5)*2.; float dist=length(cameraPosition-vWp); vec2 n=(texture2D(uN,p*.014+uTime*.005).gb-.5)*.06; vec3 v=normalize(cameraPosition-vWp); float fr=.14+.86*pow(1.-clamp(v.y,0.,1.),4.), drift=smoothstep(.40,.66,fbm(p*.13+3.+uTime*.006)); vec3 c=${c3(TH.deep || [0, 0, 0])}*(.6+1.1*fbm(p*.22-uTime*.012))+mirror(vWp,n,1.7)*(.34+fr*.5); for(int i=0;i<3;i++){ float s=1.35+float(i)*.55; vec2 q=(p+w*.7+vec2(uTime*.05,-uTime*.03)*(1.+float(i)*.4))/s+float(i)*7.3, g=floor(q), f=q-g-.5; vec3 h=vec3(fract(sin(dot(g,vec2(127.1,311.7)))*43758.5),fract(sin(dot(g,vec2(269.5,183.3)))*43758.5),fract(sin(dot(g,vec2(419.2,371.9)))*43758.5)); if(h.x>drift*.62) continue; f+=(h.yz-.5)*.5; float a=h.z*6.28+uTime*.1*(h.y-.5); f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; f.x*=1.+f.y*1.5; float l=length(f*vec2(1.5,1.)), m=smoothstep(.30,.26,l); c=mix(c,mix(vec3(.13,.004,.014),vec3(.40,.022,.042),smoothstep(-.25,.25,f.y)*.7+.3*h.y)*(.55+.5*(1.-abs(f.x)*5.)*.6),m*(1.-smoothstep(60.,120.,dist))); } gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
    lava: `void main(){ vec2 p=vWp.xz, w=(texture2D(uN,p*.0019+uTime*vec2(.0006,-.0004)).gb-.5)*3.; float a=fbm(p*.42+w+uTime*.030), b=fbm(p*1.15-w*.6-uTime*.045), v=abs(a-.5)*2., k=smoothstep(.22,.0,v)+.45*smoothstep(.12,.0,abs(b-.5)*2.); float beat=.85+.15*sin(uTime*.8+p.x*.12+p.y*.09); vec3 c=mix(vec3(.030,.008,.004),vec3(.30,.040,.006),smoothstep(.75,.2,v)); c+=vec3(2.4,.40,.030)*k*k*beat*.30; gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
    space: `float pt(vec2 p, float s, float k){ vec2 q=p/s, c=floor(q), f=q-c-.5; vec3 h=vec3(fract(sin(dot(c,vec2(127.1,311.7)))*43758.5),fract(sin(dot(c,vec2(269.5,183.3)))*43758.5),fract(sin(dot(c,vec2(419.2,371.9)))*43758.5)); if(h.x>k) return 0.; f+=(h.yz-.5)*.7; float l=length(f)*s, a=max(0.,1.-abs(f.x)*s*6.)*max(0.,1.-abs(f.y)*s*.9)+max(0.,1.-abs(f.y)*s*6.)*max(0.,1.-abs(f.x)*s*.9); return (smoothstep(.17,.02,l)*2.+a*.45*step(h.z,.4))*(.65+.35*sin(uTime*(1.+h.y*2.)+h.z*6.28)); }
    void main(){ vec3 v=normalize(cameraPosition-vWp); vec2 k=v.xz/max(v.y,.20), p=vWp.xz-k*9., f=vWp.xz-k*26.; float dist=length(cameraPosition-vWp); vec2 w=(texture2D(uN,p*.0016+uTime*.0004).rg-.5)*9.; float a=fbm(p*.034+w*.5), b=fbm(p*.075-w*.6+4.), c0=fbm(f*.016+9.); vec3 c=${c3(TH.deep || [0, 0, 0])}*(.5+c0); c+=mix(vec3(.050,.016,.150),vec3(.012,.115,.150),smoothstep(.40,.62,b))*smoothstep(.42,.78,a)*1.5; c+=vec3(.42,.12,.20)*pow(smoothstep(.52,.86,a*.6+b*.5),2.)*.55; c*=1.-.75*smoothstep(.54,.70,fbm(p*.05+w*.8+20.)); float n=1.-smoothstep(70.,150.,dist); c+=vec3(.75,.85,1.1)*pt(f,3.4,.55)*.8*n+vec3(1.1,.90,.66)*pt(p,8.5,.42)*1.1*n; gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
    thunder: `void main(){ vec2 p=vWp.xz; float t=uTime*.16; vec2 q=p-vec2(18.,-40.); float an=length(q)*.012; q=mat2(cos(an),-sin(an),sin(an),cos(an))*q; float a=fbm(q*.10+vec2(t*.7,t*.3)), b=fbm(q*.27-vec2(t*.4,-t*.9)+a*2.6), d=a*.55+b*.45, e=fbm((q+vec2(-1.8,1.5))*.10+vec2(t*.7,t*.3)); float lit=clamp(.5+(a-e)*3.8,0.,1.); vec3 c=mix(${c3(TH.low || [0, 0, 0])},${c3(TH.deep || [0, 0, 0])},smoothstep(.36,.70,d))*(.55+.75*lit); vec2 g=floor(p/22.); float s=fract(sin(dot(g,vec2(127.1,311.7)))*43758.5), k=fract(uTime*.13+s), f=smoothstep(0.,.02,k)*smoothstep(.12,.03,k); vec2 o=(fract(p/22.)-.5)*2.; c+=vec3(.42,.62,1.05)*f*smoothstep(1.,.0,length(o))*(.25+smoothstep(.60,.36,d))*.75; float vein=smoothstep(.009,.0,abs(b-.5+.10*(a-.5)))*f*f*smoothstep(.7,.0,length(o)); c+=vec3(.55,.85,1.7)*vein; c+=uFlash*vec3(.28,.34,.48)*d; gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
    cloud: `void main(){ vec2 p=vWp.xz; float t=uTime*.10, a=fbm(p*.13+vec2(t*.6,t*.25)), b=fbm(p*.34-vec2(t*.5,-t*.8)+a*2.2), c0=fbm(p*.06-t*.2), d=a*.5+b*.28+c0*.42; float e=fbm((p+vec2(-1.6,1.3))*.13+vec2(t*.6,t*.25)); float lit=clamp(.5+(a-e)*3.4,0.,1.); vec3 c=mix(${c3(TH.low || [0, 0, 0])},${c3(TH.deep || [0, 0, 0])},smoothstep(.34,.74,d))*(.62+.62*lit); c+=uFlash*vec3(.2,.2,.3)*d; gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`,
  };
  function init(canvas, sc, camera) {
    R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false }); if (!R.capabilities.isWebGL2) throw new Error("WebGL2 needed");
    R.shadowMap.enabled = true; R.shadowMap.type = T.BasicShadowMap; R.toneMapping = T.NoToneMapping; R.info.autoReset = false; scene = sc;
    // Every solid pixel stores its distance in the alpha channel, for the focus blur. Copying a separate depth buffer out of a
    // smoothed (MSAA) picture is very slow in Windows browsers. Blended effects must leave that channel alone.
    const gl = R.getContext(), mix = gl.blendFuncSeparate.bind(gl); gl.blendFunc = gl.blendFuncSeparate = (a, b) => mix(a, b, gl.ZERO, gl.ONE); T.ShaderChunk.opaque_fragment += "\n#ifdef OPAQUE\n gl_FragColor.a = 1. / gl_FragCoord.w;\n#endif\n";
    try { const x = gl.getExtension("WEBGL_debug_renderer_info"); clock.gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \([^,]*, */, "").replace(/ *(\(0x|Direct3D|, D3D|OpenGL|Metal Render).*$/, "").trim(); } catch (e) { clock.gpu = ""; } cam = camera; cam.layers.enable(1); vcam = new T.PerspectiveCamera(); vcam.matrixAutoUpdate = true;
    qs = new T.Scene(); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2), down); quad.frustumCulled = false; qs.add(quad);
    water = new T.Mesh(new T.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 vWp; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: "varying vec3 vWp;" + COMMON + (SEA[TH.sea] || `
      void main(){ vec2 p=vWp.xz; float t=uTime; vec2 n=(texture2D(uN,p*.0021+vec2(t*.0009,t*.0004)).rg-.5)*.62+(texture2D(uN,p*.0088-vec2(t*.002,-t*.0018)).gb-.5)*.22+rip(p*.8)*.16*uRain; vec3 v=normalize(cameraPosition-vWp); float dist=length(cameraPosition-vWp); n*=mix(1.,.35,smoothstep(30.,120.,dist)); vec3 N=normalize(vec3(n.x,1.,n.y)); float ct=clamp(dot(v,N),0.,1.), fr=.06+.94*pow(1.-ct,4.); vec3 deep=${c3(TH.deep||[0,0,0])}+vec3(.0,.007,.009)*vn(p*.12); vec3 r=mirror(vWp,n*vec2(.16,.24),1.1); vec3 L=normalize(vec3(-.45,.62,.35)), hv=normalize(L+v); float sp=pow(max(dot(N,hv),0.),260.)*2.4; vec3 c=deep*(1.+uFlash*3.)+r*(.34+fr*.6)+vec3(.3,.45,.6)*sp; gl_FragColor=vec4(fogged(c,vWp),1./gl_FragCoord.w); }`) }));
    water.position.y = TH.at; water.layers.set(1); water.frustumCulled = false; scene.add(water);
    dome = new T.Mesh(new T.SphereGeometry(250, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec3 vD;" + COMMON + `void main(){ vec3 d=normalize(vD); vec3 c=sky(d)*1.25; vec2 q=d.xz/(max(d.y,.0)+.22); float cl=fbm(q*1.6+uTime*.012); c+=${c3(TH.cloud)}*smoothstep(.45,.85,cl)*smoothstep(.02,.3,d.y)*(1.+uFlash*8.); vec3 M=normalize(vec3(-.45,.50,-.72)); float m=dot(d,M); c+=${c3(TH.disc)}*(smoothstep(.9982,.9986,m)*1.1+pow(max(m,0.),180.)*.35); float st=step(.9985,h21(floor(d.xz/max(d.y,.05)*140.))); c+=st*smoothstep(.15,.5,d.y)*${TH.stars.toFixed(2)}*(1.-smoothstep(.45,.6,cl)); gl_FragColor=vec4(c,1./gl_FragCoord.w); }` })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
    return R;
  }
  // The canvas always matches the screen. The 3D picture behind it is W x H, and is enlarged or shrunk to fit.
  let CW = 1, CH = 1;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 3), k = Math.min(1, Math.sqrt(8.3e6 / Math.max(1, innerWidth * innerHeight * dpr * dpr))); CW = Math.max(2, Math.round(innerWidth * dpr * k)); CH = Math.max(2, Math.round(innerHeight * dpr * k));
    W = Math.max(2, Math.round(innerWidth * scale)); H = Math.max(2, Math.round(innerHeight * scale)); R.setPixelRatio(1); R.setSize(CW, CH, false);
    [rt, rrt, ...chain.flatMap((c) => [c.a, c.b])].forEach((x) => x && x.dispose()); const hf = { type: T.HalfFloatType, depthBuffer: false };
    rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: quality.msaa, resolveDepthBuffer: false, resolveStencilBuffer: false }); const f = Math.min(1, 1080 / Math.min(W, H));      // glow and mirror look the same at every resolution, and cost the same above 1080p
    const rw = Math.max(2, Math.round(W * f * quality.mirror)), rh = Math.max(2, Math.round(H * f * quality.mirror)); rrt = new T.WebGLRenderTarget(rw, rh, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
    chain = []; let w = Math.round(W * f), h = Math.round(H * f); for (let i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); chain.push({ w, h, a: new T.WebGLRenderTarget(w, h, hf), b: new T.WebGLRenderTarget(w, h, hf) }); }
  }
  // Picture quality. The player can fix a resolution. On Auto the game starts at the screen's own resolution, gives up reflections and
  // smoothing first and resolution last, never goes below 720p on a computer, and climbs back up when there is room.
  const touch = matchMedia("(pointer: coarse)").matches, SIZES = { 720: 1, 1080: 1, 1440: 1, 2160: 1 };
  const TIERS = touch ? [[2.08e6, 2, 0.42, 1], [1.3e6, 2, 0.36, 1], [0.93e6, 2, 0.36, 2], [0.62e6, 2, 0.3, 2], [0.45e6, 0, 0.25, 3]] : [[3.7e6, 4, 0.5, 1], [3.7e6, 2, 0.36, 1], [2.08e6, 4, 0.36, 1], [2.08e6, 2, 0.3, 2], [1.44e6, 2, 0.3, 2], [0.93e6, 2, 0.25, 2], [0.93e6, 0, 0.2, 3]];
  const quality = { mode: "auto", tier: touch ? 2 : 1, msaa: 2, mirror: 0.42, budget: 1e6, skip: 1 }, clock = { period: 1000 / 60, seen: [], probing: 0, gpu: "", median: 0 }; let hold = 2500, frame = 0, ceil = 0, tries = 0, log = [];
  const KEY = "fractura.picture"; try { const q = JSON.parse(localStorage.getItem(KEY) || "{}"); if (q.mode === "auto" || SIZES[q.mode]) quality.mode = q.mode; if (q.tier >= 0 && q.tier < TIERS.length) quality.tier = Math.max(0, q.tier - 1); } catch (e) { /* fine */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ mode: quality.mode, tier: quality.tier })); } catch (e) { /* fine */ } };
  function fit() {
    const dpr = Math.min(devicePixelRatio || 1, 3), area = Math.max(1, innerWidth * innerHeight); if (quality.mode === "auto") { [quality.budget, quality.msaa, quality.mirror, quality.skip] = TIERS[quality.tier]; scale = Math.min(dpr, Math.sqrt(quality.budget / area)); } else { scale = Math.min(quality.mode / Math.min(innerWidth, innerHeight), Math.sqrt(1.05e7 / area)); quality.budget = area * scale * scale; quality.msaa = quality.budget > 4e6 ? 2 : 4; quality.mirror = 0.42; quality.skip = 1; } resize();
  }
  function setMode(m) { quality.mode = m; ceil = tries = 0; if (m === "auto") quality.tier = touch ? 2 : 1; keep(); fit(); hold = 1500; log = []; }
  const probe = (n) => { clock.seen = []; clock.probing = n || 18; };                  // true while the caller should not draw
  function probed(ms) { if (!clock.probing) return false; clock.seen.push(ms); if (--clock.probing === 0) { const a = clock.seen.slice(3).sort((x, y) => x - y); clock.period = Math.max(4, a[a.length >> 1]); log = []; hold = Math.max(hold, 600); } return true; }
  // Judge by the middle frame of the last 40, so one stutter while loading never costs any sharpness.
  function pace(ms) {
    if (ms > 250) return; if ((hold -= ms) > 0) return; log.push(ms); if (log.length < 40) return; const m = log.sort((a, b) => a - b)[20]; log = []; clock.median = m; if (quality.mode !== "auto") return;
    const goal = Math.max(clock.period, 1000 / 60), go = (t, wait) => { quality.tier = t; keep(); fit(); hold = wait; };
    if (m > goal * 1.12) { if (quality.tier < TIERS.length - 1) { ceil = quality.tier + 1; go(Math.min(TIERS.length - 1, quality.tier + (m > goal * 1.8 ? 2 : 1)), 700); } else hold = 5000; }
    else if (quality.tier && quality.tier === ceil && m < goal * 0.62) { if ((clock.good = (clock.good || 0) + 1) > 24) { clock.good = 0; ceil--; } }      // the slow spell has passed: allow one step sharper again
    else if (quality.tier > ceil && (m < goal * 0.62 || (clock.period > 14 && tries < 2 && (clock.good = (clock.good || 0) + 1) > 25))) { if (m >= goal * 0.62) tries++; clock.good = 0; go(quality.tier - 1, 1500); }
  }
  const N = new T.Vector3(), V3 = new T.Vector3(), L3 = new T.Vector3(), P4 = new T.Plane(), Q4 = new T.Vector4(), C4 = new T.Vector4(); let sun = null;
  function mirrorCam() {                                                 // the scene as seen from below the floor
    cam.getWorldPosition(V3); cam.getWorldDirection(L3); vcam.position.set(V3.x, -V3.y, V3.z); N.set(0, 1, 0).applyQuaternion(cam.quaternion); vcam.up.set(N.x, -N.y, N.z); vcam.lookAt(V3.x + L3.x, -V3.y - L3.y, V3.z + L3.z); vcam.near = cam.near; vcam.far = cam.far; vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert(); vcam.projectionMatrix.copy(cam.projectionMatrix);
    // Clip everything under the floor by tilting the near plane onto it.
    P4.set(N.set(0, 1, 0), 0.02).applyMatrix4(vcam.matrixWorldInverse); C4.set(P4.normal.x, P4.normal.y, P4.normal.z, P4.constant); const e = vcam.projectionMatrix.elements; Q4.set((Math.sign(C4.x) + e[8]) / e[0], (Math.sign(C4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); C4.multiplyScalar(2 / C4.dot(Q4)); e[2] = C4.x; e[6] = C4.y; e[10] = C4.z + 1; e[14] = C4.w; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
  }
  const blit = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  function render(focus, range, dim) {
    R.info.reset(); dome.position.copy(cam.position); water.position.x = Math.round(U.uHero.value.x); water.position.z = Math.round(U.uHero.value.z);
    frame++;
    // Shadows and the mirror take turns, so no frame pays for both.
    const first = frame < 4, doMirror = first || frame % (2 * quality.skip) === 0, doShadow = first || frame % 2 === 1; R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false;
    if (doMirror) { mirrorCam(); U.uReflM.value.multiplyMatrices(vcam.projectionMatrix, vcam.matrixWorldInverse); const h = U.uHero.value, off = []; scene.children.forEach((o) => { if (o.visible && o.isMesh && scenery.has(o.material)) { const b = o.geometry.boundingSphere, d = Math.hypot(b.center.x + o.position.x - h.x, b.center.z + o.position.z - h.z) - b.radius; if (d > 16 || o.userData.dull) { o.visible = false; off.push(o); } } }); U.uReflOn.value = 0; U.uRefl.value = black; R.setRenderTarget(rrt); R.render(scene, vcam); off.forEach((o) => (o.visible = true)); }
    if (doShadow && sun) { sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); U.uShadowM.value.copy(sun.shadow.matrix); if (sun.shadow.map) { U.uShadow.value = sun.shadow.map.texture; U.uShadowOn.value = 1; } R.shadowMap.needsUpdate = true; }
    U.uReflOn.value = 1; U.uRefl.value = rrt.texture; U.uRes.value.set(W, H); V3.copy(U.uHero.value); V3.y += 1; const dz = V3.distanceTo(cam.position); V3.project(cam); U.uHeroS.value.set((V3.x + 1) / 2, (V3.y + 1) / 2, dz); R.setRenderTarget(rt); R.render(scene, cam);
    let src = rt.texture, sw = W, sh = H; chain.forEach((c) => { down.uniforms.t.value = src; down.uniforms.px.value.set(1 / sw, 1 / sh); blit(down, c.a); src = c.a.texture; sw = c.w; sh = c.h; });
    let low = chain[5].a.texture; for (let i = 4; i >= 0; i--) { const c = chain[i]; up.uniforms.t.value = low; up.uniforms.b.value = c.a.texture; up.uniforms.px.value.set(1 / chain[i + 1].w, 1 / chain[i + 1].h); blit(up, c.b); low = c.b.texture; }
    const u = final.uniforms; u.t.value = rt.texture; u.bl.value = low; u.bs.value = chain[2].a.texture; u.uSharp.value = W < CW * 0.98 ? 0.55 : 0; u.uFocus.value = focus; u.uRange.value = range; u.uDim.value = dim || 0; blit(final, null);
  }
  // A small picture of its own little scene, as pixels: the smith's portrait. Leaves the renderer as it was.
  function photo(sc, c, n) { const t = new T.WebGLRenderTarget(n, n, { samples: 4 }), px = new Uint8Array(n * n * 4), old = R.getRenderTarget(), col = R.getClearColor(new T.Color()), al = R.getClearAlpha(); R.setClearColor(0, 0); R.setRenderTarget(t); R.clear(); R.render(sc, c); R.readRenderTargetPixels(t, 0, 0, n, n, px); R.setRenderTarget(old); R.setClearColor(col, al); t.dispose(); return px; }
  Object.assign(FW, { gfx: { photo, U, floor, stone, far, scenery, solid, liveMat, ending, bake, fxMat, init, resize, fit, render, pace, probe, probed, clock, quality, setMode, SIZES, size: () => [W, H], compile: () => R.compile(scene, cam), setSun: (s) => (sun = s), COMMON, scale: () => scale, info: () => R.info.render } });
})(window);
