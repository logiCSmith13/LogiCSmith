/* FRACTURA 3D — the look: wet mirror floors, water, fog, bloom, soft focus.
   Everything is computed here; no textures are downloaded. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW;
  const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const U = { uTime: { value: 0 }, uRefl: { value: black }, uReflOn: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uHero: { value: new T.Vector3() }, uHeroS: { value: new T.Vector3(0.5, 0.5, 30) }, uFade: { value: 1 }, uFlash: { value: 0 }, uRain: { value: 1 } };
  const COMMON = `
    uniform float uTime, uReflOn, uFade, uFlash, uRain; uniform sampler2D uRefl; uniform vec2 uRes; uniform vec3 uHero, uHeroS;
    float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ return vn(p)*.55+vn(p*2.13+7.1)*.3+vn(p*4.31+3.7)*.15; }
    // Rings from raindrops: each cell drops at its own time.
    vec2 rip(vec2 p){ vec2 s=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(1.4+float(k)*.7)+float(k)*17.3, c=floor(q), f=fract(q)-.5; float r=h21(c+float(k)*3.1), t=fract(uTime*.75+r); vec2 o=(vec2(h21(c+5.2),h21(c+9.7))-.5)*.5, d=f-o; float l=length(d), w=sin((l-t*.55)*42.)*smoothstep(.09,0.,abs(l-t*.55))*(1.-t); s+=d/max(l,.001)*w; } return s*uRain; }
    vec3 sky(vec3 d){ float h=d.y; vec3 c=mix(vec3(.0042,.0112,.0225),vec3(.0016,.0040,.0100),smoothstep(-.05,.6,h)); float t=max(dot(normalize(vec3(d.x+1e-4,0.,d.z)),normalize(vec3(.42,0.,-1.))),0.); c+=vec3(.26,.12,.03)*pow(t,14.)*exp(-abs(h-.04)*6.)*.5; float m=max(dot(normalize(vec3(-d.x+1e-4,0.,-d.z)),normalize(vec3(.5,0.,-.6))),0.); c+=vec3(.004,.014,.026)*m*exp(-abs(h)*3.); return c+uFlash*vec3(.10,.14,.2)*(1.-abs(h)); }
    vec3 fogged(vec3 c, vec3 wp){ vec2 r=wp.xz-uHero.xz; float d=length(r); vec3 dir=normalize(wp-cameraPosition); float f=1.-exp(-pow(max(d-17.,0.)*.0165,1.35)); float low=exp(-max(wp.y,0.)*.30)*smoothstep(12.,46.,d)*(.30+.30*vn(wp.xz*.05+uTime*.05)); f=clamp(f+(1.-f)*low,0.,.985); return mix(c, sky(vec3(dir.x,max(dir.y,-.12)*.6+.02,dir.z))*1.25, f); }
    vec3 mirror(vec2 off, float lod){ vec2 s=gl_FragCoord.xy/uRes; s.x=1.-s.x; return textureLod(uRefl, clamp(s+off,.002,.998), lod).rgb; }`;

  // Patch a standard material with grain, wet stone, reflections, fog and see-through walls.
  function patch(m, o) {
    o = o || {}; m.customProgramCacheKey = () => "fw" + (o.wet ? 1 : 0) + (o.solid ? 1 : 0);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 fx; varying vec2 vFx; varying vec3 vWp, vWn; uniform float uTime;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vec3 b0=(modelMatrix*vec4(position,1.)).xyz; float sw=fx.y; transformed.x+=(sin(uTime*1.5+b0.y*.9+b0.z*.4)+.5*sin(uTime*3.1+b0.x))*sw*.22; transformed.z+=cos(uTime*1.2+b0.y*.8+b0.x*.5)*sw*.18;
          vFx=fx; vWp=(modelMatrix*vec4(transformed,1.)).xyz; vWn=normalize(mat3(modelMatrix)*objectNormal);`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vFx; varying vec3 vWp, vWn;" + COMMON)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          ${o.solid ? "" : `if(uReflOn>.5 && uFade>.5 && vWp.y>1.1){ vec2 q=(gl_FragCoord.xy/uRes-uHeroS.xy)*vec2(uRes.x/uRes.y,1.); float near=step(gl_FragCoord.w,1e9)*step(1./gl_FragCoord.w,uHeroS.z-1.6); float k=near*smoothstep(.17,.09,length(q)); if(k>h21(floor(gl_FragCoord.xy))) discard; }
          if(uReflOn>.5 && uFade>.5 && vWp.y>-.6){ float dn=smoothstep(.66,.54,1./gl_FragCoord.w/uHeroS.z); if(dn>h21(floor(gl_FragCoord.xy)+7.)) discard; }`}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec3 an=abs(vWn); vec2 tp=an.y>.6?vWp.xz:(an.x>.6?vWp.zy:vWp.xy); float gr=vn(tp*9.)*.6+vn(tp*23.)*.4; diffuseColor.rgb*=(.78+.44*gr)*(1.-.88*min(vFx.x*2.,1.));
          float wet=0., pud=0.; vec2 nd=vec2(0.);
          ${o.wet ? `wet=step(.8,vWn.y)*(1.-smoothstep(.05,.35,abs(vWp.y))); if(wet>.01){ float rz=vWp.z*.92, row=floor(rz), wd=.52+.32*h21(vec2(row,4.)); vec2 tq=vec2((vWp.x+(vn(vWp.xz*1.7)-.5)*.10)*wd+h21(vec2(row,9.))*7.,rz+(vn(vWp.xz*1.9+5.)-.5)*.08); vec2 tf=abs(fract(tq)-.5), ti=floor(tq); float edge=max(tf.x-.5+.055*wd,tf.y-.5+.055)+.0, jn=smoothstep(0.,.045,edge); float th=h21(ti);
            pud=smoothstep(.50,.62,fbm(vWp.xz*.21+3.)+jn*.05-th*.05); diffuseColor.rgb*=(.7+.6*th)*(1.-.62*jn); diffuseColor.rgb*=mix(.72,.34,pud); nd=(vec2(vn(vWp.xz*5.),vn(vWp.xz*5.+31.))-.5)*.10*(1.-pud)+(vec2(h21(ti+3.),h21(ti+8.))-.5)*.05*(1.-pud)+rip(vWp.xz)*mix(.03,.16,pud); }` : ""}`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.25*gr,.05,1.); roughnessFactor=mix(roughnessFactor,mix(.34,.09,pud),wet);")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nvec2 bn=vec2(vn(tp*14.+.35)-vn(tp*14.-.35),vn(tp*14.+vec2(9.,3.))-vn(tp*14.+vec2(9.7,3.)))*.16*(1.-pud); vec3 wb=an.y>.6?vec3(bn.x,0.,bn.y):(an.x>.6?vec3(0.,bn.y,bn.x):vec3(bn,0.)); normal=normalize(normal+(viewMatrix*vec4(wb+vec3(nd.x,0.,nd.y),0.)).xyz);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat fl=.82+.18*sin(uTime*7.+vWp.x*3.+vWp.z*2.)*sin(uTime*3.3+vWp.y); totalEmissiveRadiance+=vColor.rgb*vFx.x*fl*4.6;")
        .replace("#include <opaque_fragment>", `
          ${o.wet ? "if(uReflOn>.5 && wet>.01){ float ct=clamp(dot(normalize(cameraPosition-vWp),vec3(0.,1.,0.)),0.,1.), fr=pow(1.-ct,4.); vec3 rf=mirror(nd*vec2(.55,.8), mix(3.2,.35,pud)); outgoingLight+=rf*(mix(.20,.62,pud)+fr*.5)*wet; }" : ""}
          #include <opaque_fragment>`)
        .replace("#include <tonemapping_fragment>", "gl_FragColor.rgb=fogged(gl_FragColor.rgb,vWp);\n#include <tonemapping_fragment>");
    };
    return m;
  }
  const std = (p) => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.9, metalness: 0 }, p));
  const stone = patch(std(), { wet: true }), solid = patch(std({ roughness: 0.7 }), { solid: true });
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
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.info.autoReset = false; scene = sc; cam = camera; cam.layers.enable(1); vcam = new T.PerspectiveCamera(); vcam.matrixAutoUpdate = true;
    qs = new T.Scene(); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2), down); quad.frustumCulled = false; qs.add(quad);
    water = new T.Mesh(new T.PlaneGeometry(460, 460).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 vWp; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: "varying vec3 vWp;" + COMMON + `
      void main(){ vec2 p=vWp.xz; float t=uTime; vec2 n=vec2(vn(p*.55+vec2(t*.22,t*.1))-vn(p*.55+vec2(.5+t*.22,t*.1)), vn(p*.6+vec2(9.,t*.2))-vn(p*.6+vec2(9.,.5+t*.2)))*.55+vec2(vn(p*2.1-t*.5)-.5,vn(p*2.3+t*.45)-.5)*.16+rip(p*.9)*.16; vec3 v=normalize(cameraPosition-vWp); float dist=length(cameraPosition-vWp); n*=mix(1.,.35,smoothstep(30.,120.,dist)); vec3 N=normalize(vec3(n.x,1.,n.y)); float ct=clamp(dot(v,N),0.,1.), fr=.06+.94*pow(1.-ct,4.); vec3 deep=vec3(.003,.012,.018)+vec3(.0,.007,.009)*vn(p*.12); vec3 r=mirror(n*vec2(.16,.24),1.1); vec3 L=normalize(vec3(-.45,.62,.35)), hv=normalize(L+v); float sp=pow(max(dot(N,hv),0.),260.)*2.4; vec3 c=deep*(1.+uFlash*3.)+r*(.34+fr*.6)+vec3(.3,.45,.6)*sp; gl_FragColor=vec4(fogged(c,vWp),1.); }` }));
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
  // Frame budget: aim for the display's refresh, give up sharpness before smoothness.
  const quality = { msaa: 4, mirror: 0.5, max: 1.5, level: 0 }; let ema = 14, hold = 0;
  function setScale(s) { scale = s; resize(); }
  function pace(ms) {
    if (ms > 200) return; ema += (ms - ema) * 0.06; hold -= ms;
    if (hold > 0) return;
    if (ema > 17.6) { hold = 1500; ema = 15; if (scale > 0.75) setScale(Math.max(0.7, scale * 0.85)); else if (quality.level < 2) { quality.level++; quality.msaa = quality.level === 1 ? 2 : 0; quality.mirror = quality.level === 1 ? 0.36 : 0.25; if (quality.level === 2) sun.shadow.autoUpdate = true; resize(); } }
  }
  const N = new T.Vector3(), V3 = new T.Vector3(), L3 = new T.Vector3(), P4 = new T.Plane(), Q4 = new T.Vector4(), C4 = new T.Vector4(); let sun = { shadow: {} };
  function mirrorCam() {                                                 // the scene as seen from below the floor
    cam.getWorldPosition(V3); cam.getWorldDirection(L3); vcam.position.set(V3.x, -V3.y, V3.z); N.set(0, 1, 0).applyQuaternion(cam.quaternion); vcam.up.set(N.x, -N.y, N.z); vcam.lookAt(V3.x + L3.x, -V3.y - L3.y, V3.z + L3.z); vcam.near = cam.near; vcam.far = cam.far; vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert(); vcam.projectionMatrix.copy(cam.projectionMatrix);
    // Clip everything under the floor by tilting the near plane onto it.
    P4.set(N.set(0, 1, 0), 0.02).applyMatrix4(vcam.matrixWorldInverse); C4.set(P4.normal.x, P4.normal.y, P4.normal.z, P4.constant); const e = vcam.projectionMatrix.elements; Q4.set((Math.sign(C4.x) + e[8]) / e[0], (Math.sign(C4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); C4.multiplyScalar(2 / C4.dot(Q4)); e[2] = C4.x; e[6] = C4.y; e[10] = C4.z + 1; e[14] = C4.w; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
  }
  const blit = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  function render(focus, range, dim) {
    R.info.reset(); dome.position.copy(cam.position); water.position.x = Math.round(U.uHero.value.x); water.position.z = Math.round(U.uHero.value.z);
    mirrorCam(); U.uReflOn.value = 0; U.uRefl.value = black; R.shadowMap.autoUpdate = true; R.setRenderTarget(rrt); R.render(scene, vcam);
    U.uReflOn.value = 1; U.uRefl.value = rrt.texture; U.uRes.value.set(W, H); R.shadowMap.autoUpdate = false; V3.copy(U.uHero.value); V3.y += 1; const dz = V3.distanceTo(cam.position); V3.project(cam); U.uHeroS.value.set((V3.x + 1) / 2, (V3.y + 1) / 2, dz); R.setRenderTarget(rt); R.render(scene, cam);
    let src = rt.texture, sw = W, sh = H; chain.forEach((c) => { down.uniforms.t.value = src; down.uniforms.px.value.set(1 / sw, 1 / sh); blit(down, c.a); src = c.a.texture; sw = c.w; sh = c.h; });
    let low = chain[5].a.texture; for (let i = 4; i >= 0; i--) { const c = chain[i]; up.uniforms.t.value = low; up.uniforms.b.value = c.a.texture; up.uniforms.px.value.set(1 / chain[i + 1].w, 1 / chain[i + 1].h); blit(up, c.b); low = c.b.texture; }
    const u = final.uniforms; u.t.value = rt.texture; u.bl.value = low; u.bs.value = chain[2].a.texture; u.d.value = rt.depthTexture; u.uNear.value = cam.near; u.uFar.value = cam.far; u.uFocus.value = focus; u.uRange.value = range; u.uDim.value = dim || 0; blit(final, null);
  }
  Object.assign(FW, { gfx: { U, patch, stone, solid, fxMat, init, resize, render, pace, setScale, quality, setSun: (s) => (sun = s), COMMON, scale: () => scale, info: () => R.info.render } });
})(window);
