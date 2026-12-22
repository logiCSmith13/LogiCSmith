/* FRACTURA 3D — the look: wet mirror floors, water, fog, bloom, soft focus.
   Everything is computed here; no textures are downloaded. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW;
  const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  // One small tiling noise texture replaces thousands of per-pixel noise calculations. RG and B: raw noise. A: soft clouds.
  const NS = 256, noise = (() => {
    const d = new Uint8Array(NS * NS * 4), r = new Float32Array(NS * NS); for (let i = 0; i < NS * NS; i++) { d[i * 4] = Math.random() * 256; d[i * 4 + 1] = Math.random() * 256; d[i * 4 + 2] = Math.random() * 256; r[i] = Math.random(); }
    const at = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (m, n) => r[((n % p + p) % p) * NS + ((m % p + p) % p)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) d[(y * NS + x) * 4 + 3] = 255 * (at(x / 4, y / 4, 64) * 0.55 + at(x / 2, y / 2, 128) * 0.3 + at(x, y, 256) * 0.15);
    const t = new T.DataTexture(d, NS, NS); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  const v4s = () => [0, 1, 2, 3].map(() => new T.Vector4(0, -50, 0, 0));
  const U = { uTime: { value: 0 }, uN: { value: noise }, uRefl: { value: black }, uReflOn: { value: 0 }, uReflM: { value: new T.Matrix4() }, uRes: { value: new T.Vector2(1, 1) }, uHero: { value: new T.Vector3() }, uHeroS: { value: new T.Vector3(0.5, 0.5, 30) }, uFade: { value: 1 }, uFlash: { value: 0 }, uRain: { value: 1 },
    uSun: { value: new T.Vector3(-0.52, 0.74, 0.42).normalize() }, uShadow: { value: black }, uShadowM: { value: new T.Matrix4() }, uShadowOn: { value: 0 }, uL: { value: v4s() }, uTeal: { value: new T.Vector4(0, -50, 0, 0) }, uLamp: { value: new T.Vector4(0, 3, 0, 11) }, uHit: { value: 0 } };
  const COMMON = `
    uniform float uTime, uReflOn, uFade, uFlash, uRain; uniform sampler2D uRefl, uN; uniform vec2 uRes; uniform vec3 uHero, uHeroS;
    float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ return texture2D(uN,(p+.5)/256.).r; }
    float fbm(vec2 p){ return texture2D(uN,p/64.).a; }
    // Rings from raindrops: each cell drops at its own time.
    vec2 rip(vec2 p){ vec2 q=p*1.7, c=floor(q), f=fract(q)-.5; float r=h21(c), t=fract(uTime*.75+r); vec2 o=(vec2(h21(c+5.2),h21(c+9.7))-.5)*.5, d=f-o; float l=length(d), w=sin((l-t*.55)*42.)*smoothstep(.09,0.,abs(l-t*.55))*(1.-t); return d/max(l,.001)*w*uRain*1.3; }
    vec3 sky(vec3 d){ float h=d.y; vec3 c=mix(vec3(.0042,.0112,.0225),vec3(.0016,.0040,.0100),smoothstep(-.05,.6,h)); float t=max(dot(normalize(vec3(d.x+1e-4,0.,d.z)),vec3(.387,0.,-.922)),0.); t*=t; t*=t*t; c+=vec3(.26,.12,.03)*t*t*exp(-abs(h-.04)*6.)*.5; return c+uFlash*vec3(.10,.14,.2)*(1.-abs(h)); }
    vec3 fogged(vec3 c, vec3 wp){ float d=length(wp.xz-uHero.xz); vec3 dir=normalize(wp-cameraPosition); float x=max(d-17.,0.)*.0165, f=1.-exp(-x*sqrt(sqrt(x))*1.02); float low=exp(-max(wp.y,0.)*.30)*smoothstep(12.,46.,d)*(.30+.30*vn(wp.xz*.05+uTime*.05)); f=clamp(f+(1.-f)*low,0.,.985); return mix(c, sky(vec3(dir.x,max(dir.y,-.12)*.6+.02,dir.z))*1.25, f); }
    uniform mat4 uReflM; vec3 mirror(vec3 wp, vec2 off, float lod){ vec3 q=cameraPosition+(wp-cameraPosition)*cameraPosition.y/max(cameraPosition.y-wp.y,.01); vec4 k=uReflM*vec4(q.x,0.,q.z,1.); vec2 s=k.xy/k.w*.5+.5; return textureLod(uRefl, clamp(s+off,.002,.998), lod).rgb; }`;

  // ---- one lean material for every voxel in the game ----
  // Firelight on scenery never changes place, so it is baked per corner ("lit": warm, teal). Moving things look up the four nearest fires per corner.
  const WARM = "vec3(1.,.195,.021)", TEAL = "vec3(.028,.745,.687)", LAMP = "vec3(1.,.527,.255)";
  function voxel(o) {
    const wet = !!o.wet, live = !!o.live, far = !!o.far, fade = !!o.fade;
    return new T.ShaderMaterial({ uniforms: live ? Object.assign({}, U, { uHit: { value: 0 } }) : U, vertexShader: `
      attribute vec3 color; attribute vec2 fx; ${live ? "" : "attribute vec2 lit;"} varying vec2 vFx, vLit; varying vec3 vCol, vWp, vN; varying vec4 vSh; varying float vLamp; uniform float uTime; uniform mat4 uShadowM; uniform vec4 uL[4], uTeal, uLamp;
      float lamp(vec4 L, vec3 p, vec3 n, float r){ vec3 d=L.xyz-p; float l=length(d), w=clamp(1.-pow(l/r,4.),0.,1.); return L.w*max(dot(n,d/l)*.85+.15,0.)*w*w/pow(max(l,.35),1.7); }
      void main(){ vec4 w=modelMatrix*vec4(position,1.); if(fx.y>0.){ w.x+=(sin(uTime*1.5+w.y*.9+w.z*.4)+.5*sin(uTime*3.1+w.x))*fx.y*.22; w.z+=cos(uTime*1.2+w.y*.8+w.x*.5)*fx.y*.18; }
        vWp=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vCol=color; vFx=fx; vSh=uShadowM*vec4(vWp+vN*.06,1.);
        ${live ? "float a=0.; for(int i=0;i<4;i++) a+=lamp(uL[i],vWp,vN,17.); vLit=vec2(a,lamp(uTeal,vWp,vN,13.))*.32;" : "vLit=lit*16.*vec2(1.+.07*sin(uTime*9.+vWp.x*.2)+.05*sin(uTime*23.+vWp.z*.2),1.);"}
        vLamp=lamp(uLamp,vWp,vN,7.)*.32; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec2 vFx, vLit; varying vec3 vCol, vWp, vN; varying vec4 vSh; varying float vLamp; uniform sampler2D uShadow; uniform float uShadowOn, uHit; uniform vec3 uSun; uniform vec4 uL[4];` + COMMON + `
      float dep(vec2 u){ return dot(texture2D(uShadow,u),vec4(255./256./16777216.,255./256./65536.,255./256./256.,255./256.)); }
      float shade(){ if(uShadowOn<.5) return 1.; vec3 s=vSh.xyz/vSh.w; if(s.x<.0||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.; float z=s.z-.0012, t=.55/2048.; float a=h21(floor(gl_FragCoord.xy))*1.57; vec2 r=vec2(cos(a),sin(a))*t*1.8, q=vec2(-r.y,r.x); return (step(z,dep(s.xy+r))+step(z,dep(s.xy-r))+step(z,dep(s.xy+q))+step(z,dep(s.xy-q)))*.25; }
      void main(){
        vec3 n=normalize(vN), glow=vCol*vFx.x*(.82+.18*sin(uTime*7.+vWp.x*3.+vWp.z*2.))*4.6;
        vec3 amb=mix(vec3(.0040,.0033,.0031),vec3(.0415,.0865,.1575),n.y*.5+.5)*.6, moon=vec3(.212,.381,.701)*.30*max(dot(n,uSun),0.);
        vec3 fire=${WARM}*vLit.x+${TEAL}*vLit.y+${LAMP}*vLamp;
        if(${far ? "true" : "uReflOn<.5"}){ gl_FragColor=vec4(fogged(vCol*(1.-.88*min(vFx.x*2.,1.))*(amb+moon+fire)+glow,vWp),1.); return; }   // what the wet floor sees: no grain, no shadow
        ${!fade ? "" : `if(uFade>.5){ float vz=1./gl_FragCoord.w, dn=vWp.y>-.6?smoothstep(.66,.54,vz/uHeroS.z):0.; if(vWp.y>1.1&&vz<uHeroS.z-1.6){ vec2 q=(gl_FragCoord.xy/uRes-uHeroS.xy)*vec2(uRes.x/uRes.y,1.); dn=max(dn,smoothstep(.17,.09,length(q))); } if(dn>0.&&dn>h21(floor(gl_FragCoord.xy))) discard; }`}
        vec3 an=abs(n); vec2 tp=an.y>.6?vWp.xz:(an.x>.6?vWp.zy:vWp.xy); vec4 g1=texture2D(uN,tp*.055), g2=texture2D(uN,tp*.021); float gr=g1.r*.45+g2.g*.55;
        vec3 alb=vCol*(.78+.44*gr)*(1.-.88*min(vFx.x*2.,1.)); vec2 bn=(g1.gb-.5)*.34; float wet=0., pud=0.; vec2 nd=vec2(0.);
        ${wet ? `wet=step(.8,n.y)*(1.-smoothstep(.05,.35,abs(vWp.y))); if(wet>.01){ float rz=vWp.z*.92, row=floor(rz), wd=.52+.32*h21(vec2(row,4.)); vec2 wob=(texture2D(uN,vWp.xz*.0068).rg-.5)*.09; vec2 tq=vec2((vWp.x+wob.x)*wd+h21(vec2(row,9.))*7.,rz+wob.y); vec2 tf=abs(fract(tq)-.5), ti=floor(tq); float jn=smoothstep(0.,.045,max(tf.x-.5+.055*wd,tf.y-.445)), th=h21(ti);
          pud=smoothstep(.50,.62,fbm(vWp.xz*.21+3.)+jn*.05-th*.05); alb*=(.7+.6*th)*(1.-.62*jn)*mix(.72,.34,pud); bn*=1.-pud; vec2 fine=texture2D(uN,vWp.xz*.0195).gb-.5; nd=(fine*.10+(vec2(h21(ti+3.),h21(ti+8.))-.5)*.05)*(1.-pud)+rip(vWp.xz)*mix(.03,.16,pud); }` : ""}
        vec3 bump=an.y>.6?vec3(bn.x+nd.x,0.,bn.y+nd.y):(an.x>.6?vec3(0.,bn.y,bn.x):vec3(bn,0.)); vec3 nn=normalize(n+bump); float k=1.+(dot(nn,normalize(uHero+vec3(0.,3.,0.)-vWp))-dot(n,normalize(uHero+vec3(0.,3.,0.)-vWp)))*.8;
        float ml=max(dot(nn,uSun),0.); vec3 c=alb*(amb+fire*clamp(k,.55,1.5)+(ml>0.?vec3(.212,.381,.701)*.30*ml*shade():vec3(0.)))+glow;
        ${wet ? `if(wet>.01){ vec3 v=normalize(cameraPosition-vWp); float ct=clamp(v.y,0.,1.), fr=pow(1.-ct,4.); c+=mirror(vWp,nd*vec2(.55,.8),mix(3.2,.35,pud))*(mix(.20,.62,pud)+fr*.5)*wet; vec3 N=normalize(vec3(nd.x*2.2,1.,nd.y*2.2)); for(int i=0;i<4;i++){ vec3 L=uL[i].xyz-vWp; float l=length(L); if(l<11.&&uL[i].w>1.){ float s=max(dot(N,normalize(L/l+v)),0.); s*=s; s*=s; s*=s; s*=s; s*=s; c+=${WARM}*(s*mix(.10,.25,pud)+s*s*s*mix(.2,.8,pud))*uL[i].w*.07*(1.-l/11.); } } }` : ""}
        ${live ? "c=mix(c,vec3(3.2,2.6,2.2),uHit); c+=(vCol*.7+.06)*pow(1.-abs(dot(n,normalize(cameraPosition-vWp))),1.6)*.16;" : ""}
        gl_FragColor=vec4(fogged(c,vWp),1.); }` });
  }
  // floor: wet, never see-through (so phones can skip hidden pixels). stone: dry, fades when it hides the hero. far: distant city, no detail.
  const floor = voxel({ wet: true }), stone = voxel({ fade: true }), far = voxel({ far: true }), scenery = new Set([floor, stone, far]), solid = voxel({ live: true }), liveMat = () => { const m = voxel({ live: true }); m.uniforms.uHit = { value: 0 }; return m; };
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
  const final = pass(`uniform sampler2D t, bl, bs, d; uniform float uNear, uFar, uFocus, uRange, uTime, uDim; uniform vec2 uRes;
    float vz(float z){ return uNear*uFar/(uFar-z*(uFar-uNear)); }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ float z=vz(texture2D(d,vUv).r); float coc=smoothstep(uRange,uRange*3.2,abs(z-uFocus)); vec3 c=texture2D(t,vUv).rgb, s=texture2D(bs,vUv).rgb, b=texture2D(bl,vUv).rgb; c=mix(c,s,coc); c*=1.-uDim*smoothstep(uRange*.6,uRange*1.5,z-uFocus); c=mix(c,b,.10)+max(b-.6,0.)*.12; c=aces(c*1.5);
      float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,.94); c=mix(c,c*vec3(.90,1.02,1.08)+vec3(0.,.004,.010),1.-smoothstep(0.,.5,l)); vec2 q=vUv-.5; c*=1.-dot(q,q)*1.05; c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy+uTime*60.,vec2(12.9,78.2)))*43758.5)-.5)*.018; gl_FragColor=vec4(c,1.); }`,
    { t: { value: null }, bl: { value: null }, bs: { value: null }, d: { value: null }, uNear: { value: 1 }, uFar: { value: 1 }, uFocus: { value: 30 }, uRange: { value: 14 }, uTime: U.uTime, uDim: { value: 0 }, uRes: U.uRes });

  function init(canvas, sc, camera) {
    R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false }); if (!R.capabilities.isWebGL2) throw new Error("WebGL2 needed");
    R.shadowMap.enabled = true; R.shadowMap.type = T.BasicShadowMap; R.toneMapping = T.NoToneMapping; R.info.autoReset = false; scene = sc; cam = camera; cam.layers.enable(1); vcam = new T.PerspectiveCamera(); vcam.matrixAutoUpdate = true;
    qs = new T.Scene(); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2), down); quad.frustumCulled = false; qs.add(quad);
    water = new T.Mesh(new T.PlaneGeometry(460, 460).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 vWp; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: "varying vec3 vWp;" + COMMON + `
      void main(){ vec2 p=vWp.xz; float t=uTime; vec2 n=(texture2D(uN,p*.0021+vec2(t*.0009,t*.0004)).rg-.5)*.62+(texture2D(uN,p*.0088-vec2(t*.002,-t*.0018)).gb-.5)*.22+rip(p*.8)*.16; vec3 v=normalize(cameraPosition-vWp); float dist=length(cameraPosition-vWp); n*=mix(1.,.35,smoothstep(30.,120.,dist)); vec3 N=normalize(vec3(n.x,1.,n.y)); float ct=clamp(dot(v,N),0.,1.), fr=.06+.94*pow(1.-ct,4.); vec3 deep=vec3(.003,.012,.018)+vec3(.0,.007,.009)*vn(p*.12); vec3 r=mirror(vWp,n*vec2(.16,.24),1.1); vec3 L=normalize(vec3(-.45,.62,.35)), hv=normalize(L+v); float sp=pow(max(dot(N,hv),0.),260.)*2.4; vec3 c=deep*(1.+uFlash*3.)+r*(.34+fr*.6)+vec3(.3,.45,.6)*sp; gl_FragColor=vec4(fogged(c,vWp),1.); }` }));
    water.position.y = -0.34; water.layers.set(1); water.frustumCulled = false; scene.add(water);
    dome = new T.Mesh(new T.SphereGeometry(250, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec3 vD;" + COMMON + "void main(){ vec3 d=normalize(vD); vec3 c=sky(d)*1.25; vec2 q=d.xz/(max(d.y,.0)+.22); float cl=fbm(q*1.6+uTime*.012); c+=vec3(.012,.021,.032)*smoothstep(.45,.85,cl)*smoothstep(.02,.3,d.y)*(1.+uFlash*8.); vec3 M=normalize(vec3(-.45,.50,-.72)); float m=dot(d,M); c+=vec3(.75,.9,1.)*(smoothstep(.9982,.9986,m)*1.1+pow(max(m,0.),180.)*.35); float st=step(.9985,h21(floor(d.xz/max(d.y,.05)*140.))); c+=st*smoothstep(.15,.5,d.y)*.5*(1.-smoothstep(.45,.6,cl)); gl_FragColor=vec4(c,1.); }" })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
    return R;
  }
  function resize() {
    W = Math.max(2, Math.round(innerWidth * scale)); H = Math.max(2, Math.round(innerHeight * scale)); R.setPixelRatio(1); R.setSize(W, H, false);
    [rt, rrt, ...chain.flatMap((c) => [c.a, c.b])].forEach((x) => x && x.dispose()); const hf = { type: T.HalfFloatType, depthBuffer: false };
    rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: quality.msaa }); rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType);
    const rw = Math.max(2, Math.round(W * quality.mirror)), rh = Math.max(2, Math.round(H * quality.mirror)); rrt = new T.WebGLRenderTarget(rw, rh, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
    chain = []; let w = W, h = H; for (let i = 0; i < 6; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); chain.push({ w, h, a: new T.WebGLRenderTarget(w, h, hf), b: new T.WebGLRenderTarget(w, h, hf) }); }
  }
  // Frame budget. First measure how fast this screen can go with nothing to draw, then give up sharpness, never smoothness, to match it.
  const touch = matchMedia("(pointer: coarse)").matches, quality = { msaa: touch ? 2 : 4, mirror: 0.42, budget: touch ? 0.62e6 : 1.6e6, level: 0, skip: 1 };
  const clock = { period: 1000 / 60, seen: [], probing: 0 }; let ema = 0, hold = 1200, frame = 0;
  try { const b = +localStorage.getItem("fractura.sharp"); if (b >= 0.3e6 && b < quality.budget) quality.budget = b; } catch (e) { /* fine */ }
  function fit() { scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(quality.budget / Math.max(1, innerWidth * innerHeight))); resize(); }
  const probe = (n) => { clock.seen = []; clock.probing = n || 18; };                  // true while the caller should not draw
  function probed(ms) { if (!clock.probing) return false; clock.seen.push(ms); if (--clock.probing === 0) { const a = clock.seen.slice(3).sort((x, y) => x - y); clock.period = Math.max(4, a[a.length >> 1]); ema = 0; hold = 600; } return true; }
  function pace(ms) {
    if (ms > 250) return; ema = ema ? ema + (ms - ema) * 0.08 : ms; if ((hold -= ms) > 0) return; const goal = Math.max(clock.period, 1000 / 60);
    if (ema < goal * 1.12) return; hold = 700; const over = ema / goal; ema = 0;
    if (quality.budget > 0.42e6) { quality.budget *= Math.max(0.55, Math.min(0.85, 1 / over)); if (quality.budget < 0.9e6) { quality.msaa = Math.min(quality.msaa, 2); quality.mirror = 0.36; } fit(); try { localStorage.setItem("fractura.sharp", Math.round(quality.budget * 1.15)); } catch (e) { /* fine */ } }
    else if (quality.level < 3) { quality.level++; quality.skip = quality.level + 1; quality.mirror = [0.36, 0.3, 0.25, 0.2][quality.level]; if (quality.level > 1) quality.msaa = 0; fit(); }
    else hold = 4000;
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
    const u = final.uniforms; u.t.value = rt.texture; u.bl.value = low; u.bs.value = chain[2].a.texture; u.d.value = rt.depthTexture; u.uNear.value = cam.near; u.uFar.value = cam.far; u.uFocus.value = focus; u.uRange.value = range; u.uDim.value = dim || 0; blit(final, null);
  }
  Object.assign(FW, { gfx: { U, floor, stone, far, scenery, solid, liveMat, bake, fxMat, init, resize, fit, render, pace, probe, probed, clock, quality, compile: () => R.compile(scene, cam), setSun: (s) => (sun = s), COMMON, scale: () => scale, info: () => R.info.render } });
})(window);
