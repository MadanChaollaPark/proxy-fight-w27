// Physical components share one scene, camera and light rig throughout a game.
function makeTable(canvas,notify){
  const T=window.THREE,pi=Math.PI,tau=2*pi
  const opts={antialias:true,alpha:false,powerPreference:'high-performance'}
  const context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts)
  const primary=context?new T.WebGLRenderer({canvas,context,...opts}):softwareTable(canvas)
  let renderer=primary,backup=null
  canvas.dataset.renderer=context?'WebGL':'Software 3D'
  renderer.setClearColor(0x12100e)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.32,145)
  const cache=new Map(),geo=new Map(),textures=new Map(),interactive=[]
  const get=(m,k,fn)=>{if(!m.has(k))m.set(k,fn());return m.get(k)}
  // A large side window and two soft studio strips. The brass reflects the
  // same room as the lacquer, filtered by the colour of the metal.
  function studio(brass){
    const faces=Array.from({length:6},(_,i)=>{
      const can=document.createElement('canvas');can.width=can.height=128
      const c=can.getContext('2d'),g=c.createLinearGradient(0,0,0,128)
      g.addColorStop(0,'#24252a');g.addColorStop(.35,'#484544')
      g.addColorStop(.51,'#141819');g.addColorStop(.57,'#070b0d');g.addColorStop(.8,'#24352d');g.addColorStop(1,'#131e1a')
      c.fillStyle=i===2?'#24252a':i===3?'#131e1a':g;c.fillRect(0,0,128,128)
      const strip=(x,y,w,h,color,blur)=>{
        c.filter='blur('+blur+'px)';c.fillStyle=color;c.fillRect(x,y,w,h)
      }
      if(i===0){
        strip(14,7,99,56,'#fff5da55',9)
        strip(21,10,46,49,'#fff7e7',2)
        strip(72,10,14,49,'#f9e7c3',1.5)
      }else if(i===1){
        strip(45,5,17,66,'#c4e4ff',3)
        strip(70,8,5,56,'#f0f5fe',1)
      }else if(i===2){
        strip(66,25,38,70,'#fff3d8',6)
      }else if(i===5){
        strip(23,8,87,17,'#ffda9c',3)
      }else if(i===4){
        strip(15,21,61,22,'#5f625f',6)
      }
      if(brass){
        c.filter='none';c.globalCompositeOperation='multiply'
        c.fillStyle='#ffca68';c.fillRect(0,0,128,128)
      }
      return can
    })
    const env=new T.CubeTexture(faces)
    env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true
    return env
  }
  const env=studio(false),goldEnv=studio(true)
  function group(parent,x=0,y=0,z=0,angle=0){
    const o=new T.Group()
    parent.add(o);o.position.set(x,y,z);o.rotation.y=angle
    return o
  }
  function texture(key,make){
    return get(textures,key,()=>{
      const t=new T.CanvasTexture(make())
      t.colorSpace=T.SRGBColorSpace
      t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
      return t
    })
  }
  function material(c){
    if(typeof c!=='string')return c
    return get(cache,c,()=>{
      const shiny=c.startsWith('*'),metal=c.startsWith('+')
      const m=new T.MeshPhongMaterial({color:metal||shiny?c.slice(1):c,shininess:metal?90:shiny?82:16,
        specular:metal?0xffd181:shiny?0x72675d:0x11100f})
      if(metal||shiny){
        m.envMap=metal?goldEnv:env
        m.combine=metal?T.MixOperation:T.AddOperation
        m.reflectivity=metal?.52:.17
      }
      return m
    })
  }
  function mesh(parent,geometry,m,x=0,y=0,z=0,cast=true){
    const obj=new T.Mesh(geometry,material(m))
    obj.position.set(x,y,z)
    obj.receiveShadow=true;obj.castShadow=cast
    parent.add(obj);return obj
  }
  function outline(w,h,r){
    r=Math.min(w/2,h/2,Math.max(.001,r))
    const a=w/2,b=h/2,s=new T.Shape()
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b)
    s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r)
    s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b)
    s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r)
    s.quadraticCurveTo(-a,-b,-a+r,-b)
    return s
  }
  function slab(g,x,y,z,w,h,d,r,m,bevel=0){
    const geom=get(geo,[w,h,d,r,bevel].join('/'),()=>{
      const a=new T.ExtrudeGeometry(outline(w-2*bevel,d-2*bevel,r-bevel),{depth:h-2*bevel,bevelEnabled:bevel>0,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:7})
      a.rotateX(-pi/2);a.translate(0,bevel,0);return a
    })
    return mesh(g,geom,m,x,y,z)
  }
  // Penumbrae widen with the gap between the object and the table. Project
  // the surface normal into light space to compare depths on the same plane.
  const plateAngle=.29
  function tableShadows(shader){
    const s=key.shadow.camera
    const angle=shader.defines?.BADGE?plateAngle:0
    const normal=new T.Vector3(0,Math.cos(angle),Math.sin(angle))
    const light=key.position.clone().sub(key.target.position).normalize()
    const right=new T.Vector3(light.z,0,-light.x).normalize()
    const up=new T.Vector3().crossVectors(light,right)
    const slope=v=>(normal.dot(v)/normal.dot(light)).toFixed(6)
    const hook='#include <shadowmap_pars_fragment>'
    shader.fragmentShader=shader.fragmentShader.replace(hook,`${hook}
      #ifdef USE_SHADOWMAP
        float readDepth(sampler2D depths, vec2 uv) {
          #if __VERSION__ >= 300
            return unpackRGBAToDepth(textureLod(depths,uv,0.));
          #else
            return unpackRGBAToDepth(texture2D(depths,uv));
          #endif
        }
        float tabletopShadow(sampler2D depths, vec2 mapSize, float bias, float radius, vec4 coord) {
          vec3 p=coord.xyz/coord.w;
          if (any(lessThan(p,vec3(0.))) || any(greaterThan(p,vec3(1.)))) return 1.;
          const vec2 scale=1./vec2(${(s.right-s.left).toFixed(2)},${(s.top-s.bottom).toFixed(2)});
          const float rangeZ=${(s.far-s.near).toFixed(2)};
          const vec2 slope=vec2(${slope(right)},${slope(up)});
          float center=(p.z+bias)*rangeZ-.008;
          // Rotate a small disk per pixel to break up bands along long edges.
          float theta=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          vec2 dir=vec2(cos(theta),sin(theta));
          const mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
          float gap=0.;
          for(int i=0;i<7;i++) {
            vec2 d=dir*(.023*float(i));
            float z=rangeZ*readDepth(depths,p.xy+d*scale);
            gap=max(gap,center+dot(slope,d)-z);
            dir=turn*dir;
          }
          if(gap<=0.)return 1.;
          float width=clamp(.136*gap,.014,.24);
          float lit=0.;
          for(int i=0;i<16;i++) {
            vec2 d=dir*width*sqrt((float(i)+.5)/16.);
            lit+=step((center+dot(slope,d))/rangeZ,readDepth(depths,p.xy+d*scale));
            dir=turn*dir;
          }
          return lit/16.;
        }
        #define getShadow tabletopShadow
      #endif
    `)
  }
  function face(g,x,y,z,w,d,r,key,make,back=false){
    const geometry=get(geo,['face',w,d,r].join('/'),()=>{
      const f=new T.ShapeGeometry(outline(w,d,r),8)
      const {position,uv}=f.attributes
      for(let k=0;k<position.count;k++)uv.setXY(k,position.getX(k)/w+.5,position.getY(k)/d+.5)
      return f
    })
    const mat=get(cache,'print'+key,()=>{
      const m=new T.MeshPhongMaterial({map:texture(key,make),specular:0x080807,shininess:22})
      if(key.startsWith('seat:')){
        m.defines={BADGE:1}
        m.onBeforeCompile=tableShadows
      }
      if(['mat','wood','cover','memo','scoreboard','coverfire','coverpay','folio'].includes(key))m.onBeforeCompile=tableShadows
      return m
    })
    const a=mesh(g,geometry,mat,x,y,z,false)
    a.rotation.x=back?pi/2:-pi/2
    return a
  }
  function box(g,x,y,z,w,h,d,m){
    const a=mesh(g,get(geo,'cube',()=>new T.BoxGeometry()),m,x,y,z)
    a.scale.set(w,h,d);return a
  }
  function cylinder(g,x,y,z,r,h,m,n=56){
    const o=mesh(g,get(geo,'c'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,x,y,z)
    o.scale.set(r,h,r);return o
  }
  function lathe(g,x,y,z,points,color,key){
    return mesh(g,get(geo,key,()=>new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),56)),color,x,y,z)
  }
  function shadow(g,x,z,w,d,opacity=.6,rad=.18,y=.005){
    const mat=get(cache,'shadow'+rad+'/'+opacity,()=>{
      const c=document.createElement('canvas');c.width=c.height=256
      const a=c.getContext('2d')
      a.filter='blur(14px)';a.beginPath();a.roundRect(40,40,176,176,Math.min(88,rad*175));a.fill()
      const t=new T.CanvasTexture(c)
      return new T.MeshBasicMaterial({map:t,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
    })
    const p=mesh(g,get(geo,'plane',()=>new T.PlaneGeometry()),mat,x,y,z,false)
    p.rotation.x=-pi/2;p.scale.set(w*1.45,d*1.45,1)
    return p
  }
  const brass='+#ffb742'
  const sceneBase=group(scene),props=group(scene)
  const surface=group(sceneBase,0,-.21)
  const plank=face(surface,0,0,0,84,68,.1,'wood',Print.wood)
  // Large surfaces need subdivisions when the camera crosses an edge in
  // software 3D, including when we switch renderers in the middle of play.
  plank.geometry=new T.PlaneGeometry(84,68,36,30)
  plank.material.map.wrapS=plank.material.map.wrapT=T.RepeatWrapping
  plank.material.map.repeat.set(4,4)
  // Crop the wood at the window sill without changing the grain under the board.
  const fullTop=plank.geometry,windowTop=new T.PlaneGeometry(84,52,36,24)
  windowTop.translate(0,-8,0)
  const topUV=windowTop.attributes.uv
  for(let i=0;i<topUV.count;i++)topUV.setY(i,topUV.getY(i)*52/68)
  shadow(surface,.06,.09,19.45,12.82,.73,.06)
  slab(surface,0,.015,0,19.32,.16,12.92,1.21,'#102720',.05)
  slab(surface,0,.146,0,19.22,.063,12.82,1.17,'#224337',.022)
  face(surface,0,.21,0,19.18,12.78,1.16,'mat',Print.mat)
  const ambient=new T.HemisphereLight(0xe6edff,0x8f735a,.89)
  scene.add(ambient)
  const key=new T.DirectionalLight(0xffefd9,2.48)
  key.position.set(-8.2,10,-4.5);scene.add(key,key.target)
  key.castShadow=true
  key.shadow.mapSize.set(2048,2048)
  Object.assign(key.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:.8,far:32})
  key.shadow.normalBias=.009;key.shadow.bias=-.00017
  const fill=new T.DirectionalLight(0xc5ddfa,.49)
  fill.position.set(3,5,8);scene.add(fill)
  const rim=new T.DirectionalLight(0xffc482,.71)
  rim.position.set(6,2,-8);scene.add(rim)
  const warm=new T.PointLight(0xffc680,17,16,2)
  warm.position.set(-4.5,5.1,-3);scene.add(warm)
  function signet(parent,x,y,z,r,id){
    const g=group(parent,x,y,z)
    g.scale.setScalar(r)
    lathe(g,0,0,0,[[0,0],[.94,0],[1,.024],[1,.075],[.968,.113],[.92,.14],[.89,.14],[.861,.102],[0,.102]],brass,'signet')
    const enamel=get(cache,'enamel'+id,()=>new T.MeshPhongMaterial({
      map:texture('stamp'+id,()=>Type.seal(id)),specular:0x372b21,shininess:55
    }))
    mesh(g,get(geo,'enamel',()=>new T.CircleGeometry(.888,56)),enamel,0,.116,0,false).rotation.x=-pi/2
    return g
  }
  function pawn(parent,x,z,color,size=1,office=null,liftable=false){
    const g=group(parent,x,0,z)
    g.scale.setScalar(size)
    // Keep the contact shadows on the felt as a player lifts a piece.
    const floor=liftable?group(parent,x,0,z):g
    floor.scale.setScalar(size)
    shadow(floor,.01,.01,1.17,1.17,.92,.5)
    shadow(floor,.16,.09,1.37,1.37,.42,.5,.007)
    const lacquer='*'+color
    // Turned foot, two recessed cuts, and a brass ferrule under the head.
    lathe(g,0,0,0,[
      [0,.006],[.48,.006],[.527,.038],[.551,.075],[.558,.123],[.544,.163],[.497,.19],
      [.49,.214],[.502,.247],[.488,.275],[.417,.298],[.403,.316],[.424,.343],[.409,.379],
      [.369,.397],[.332,.424],[.272,.51],[.218,.665],[.201,.797],[.214,.854],
      [.243,.884],[.312,.917],[.337,.947],[.332,.973],[.306,.997],[.235,1.014],
      [.214,1.09],[.171,1.136],[0,1.136]
    ],lacquer,'pawn')
    lathe(g,0,0,0,[[.491,.18],[.516,.193],[.517,.225],[.495,.241]],brass,'ring')
    lathe(g,0,0,0,[[.231,1.002],[.27,1.014],[.274,1.046],[.245,1.071],[.173,1.082]],brass,'collar')
    mesh(g,get(geo,'sphere',()=>new T.SphereGeometry(.363,48,32)),lacquer,0,1.374,0)
    // A neutral tie is common to every director. Only a private display
    // figure or a publicly revealed seat can wear an allegiance pin.
    if(office===null){
      const tie=group(g,0,.646,.254)
      tie.rotation.x=-.36
      const cut=get(geo,'tie',()=>{
        const shape=new T.Shape()
        shape.moveTo(0,-.248);shape.lineTo(-.081,-.145);shape.lineTo(-.033,.144)
        shape.lineTo(.033,.144);shape.lineTo(.081,-.145);shape.closePath()
        return new T.ExtrudeGeometry(shape,{depth:.024,bevelSize:.008,bevelThickness:.006,bevelSegments:1})
      })
      mesh(tie,cut,brass)
      box(tie,0,.181,.013,.093,.093,.046,brass).rotation.z=pi/4
    }else{
      signet(g,0,.619,.279,.239,office).rotation.x=1.07
      if(office===2){
        lathe(g,0,0,0,[[.245,1.574],[.322,1.606],[.31,1.651],[.28,1.665],[.24,1.632]],brass,'circlet')
        const crown=get(geo,'crown',()=>{
          const form=new T.LatheGeometry([[.284,1.62],[.306,1.73],[.269,1.73],[.246,1.62]].map(([r,h])=>new T.Vector2(r,h)),64)
          const v=form.attributes.position
          for(let j=0;j<v.count;j++){
            if(v.getY(j)<1.7)continue
            const tip=Math.pow(Math.cos(Math.floor(j/4)*pi/8),4)
            v.setXYZ(j,v.getX(j)*(1+.119*tip),1.715+.162*tip,v.getZ(j)*(1+.119*tip))
          }
          form.computeVertexNormals()
          return form
        })
        mesh(g,crown,brass)
        for(let j=0;j<8;j++){
          const theta=j*pi/4
          mesh(g,get(geo,'finial',()=>new T.SphereGeometry(.034,10,8)),brass,.323*Math.sin(theta),1.871,.323*Math.cos(theta))
        }
      }
    }
    return g
  }
  function coin(parent,x,y,z,color=brass,size=1){
    const g=group(parent,x,y,z)
    g.scale.setScalar(size)
    if(y<.04)shadow(g,.02,.02,1.08,1.05,.68,.5)
    // Vertical milled edges catch individual highlights even when stacked.
    const reeds=get(geo,'coin-edge',()=>{
      const shape=new T.CylinderGeometry(.49,.49,.066,144,1,true)
      const p=shape.attributes.position
      for(let i=0;i<p.count;i++)if((i%145)%2)p.setXYZ(i,p.getX(i)*.981,p.getY(i),p.getZ(i)*.981)
      const edge=shape.toNonIndexed();edge.computeVertexNormals()
      return edge
    })
    mesh(g,reeds,color,0,.053,0)
    lathe(g,0,0,0,[[0,0],[.467,0],[.49,.01],[.49,.023],[.475,.025],[.475,.081],[.49,.084],[.49,.095],[.464,.118],[.422,.118],[.4,.098],[0,.098]],color,'rim')
    const stamp=get(cache,'token',()=>new T.MeshPhongMaterial({
      map:texture('token',()=>Print.print(256,256,'#e9ac4f',({circle,text,rays})=>{
        circle(128,128,121,'#74491b',4);circle(128,128,114,'#ffe7a5',2)
        rays(128,128,90,109,52,'#985417',3);circle(128,128,82,'#8e520e',3)
        text('Y',128,137,129,'#fff0bc','Anton');text('Y',128,131,129,'#703911','Anton')
      })),
      specular:0x755126,shininess:32,envMap:goldEnv,combine:T.AddOperation,reflectivity:.065
    }))
    mesh(g,get(geo,'stamp',()=>new T.CircleGeometry(.4,56)),stamp,0,.1,0,false).rotation.x=-pi/2
    return g
  }
  function card(parent,x,y,z,w,d,angle,front,back='back',depth=.045,shade=true){
    const pivot=group(parent,x,y+depth/2,z,angle)
    if(shade)shadow(parent,x+.023,z+.027,w*1.015,d*1.02,.69,.055,Math.max(.004,y-.007)).rotation.z=angle
    slab(pivot,0,-depth/2,0,w,depth,d,.071,'#ead9b9',Math.min(depth*.27,.016))
    face(pivot,0,depth/2+.002,0,w-.012,d-.012,.069,front.key,front.draw)
    if(front.stamp!==undefined){
      signet(pivot,0,depth/2+.004,-d*96/1008,w*.205,front.stamp)
    }
    if(back)face(pivot,0,-depth/2-.002,0,w-.012,d-.012,.069,back,()=>Print.card('','hidden'),true)
    return pivot
  }
  function stack(parent,x,z,w,d,qty=12,angle=.1,type='hidden'){
    const g=group(parent,x,.005,z,angle)
    shadow(g,.057,.09,w*1.034,d*1.054,.69,.075)
    // Count the visible top card too. Slight irregularities in the cut and
    // alignment separate the paper edges when seen at a grazing angle.
    for(let j=0;j<qty-1;j++){
      const leaf=slab(g,.017*Math.sin(j*3.7),.006+j*.046,.012*Math.cos(j*2.6),w,.046,d,.071,j%3?'#f4dfb8':'#e7cd96',.009)
      leaf.rotation.y=.016*Math.sin(j*2.3)
      leaf.castShadow=j===0||j===qty-2
    }
    card(g,0,.046*(qty-1)+.006,0,w,d,-.048,{key:'deck'+type,draw:()=>Print.card(' ',type)},null,.044,false)
    return g
  }
  function coffee(parent,x,z){
    const g=group(parent,x,0,z,-.45)
    shadow(g,.12,.1,2.27,2.26,.67,.49)
    shadow(g,0,0,1.53,1.54,.89,.5,.009)
    const porcelain='*#fff2d6'
    lathe(g,0,0,0,[[0,.01],[.605,.01],[.63,.022],[.641,.068],[.73,.12],[.801,.24],[.852,.41],[.922,1.28],[.918,1.326],[.897,1.352],[.859,1.355],[.838,1.33],[.816,1.21],[.715,.22],[0,.22]],porcelain,'cup')
    lathe(g,0,0,0,[[.918,1.196],[.919,1.216],[.916,1.22]],brass,'cup-trim')
    const coffee=new T.MeshPhongMaterial({map:texture('espresso',Print.espresso),shininess:124,specular:0x4e321a})
    mesh(g,new T.CircleGeometry(.82,64),coffee,0,1.166,0,false).rotation.x=-pi/2
    lathe(g,0,0,0,[[.817,1.168],[.807,1.181],[.79,1.169],[.76,1.165]],'*#99532b','crema')
    const loop=new T.CatmullRomCurve3([[.876,1.104],[1.25,1.081],[1.444,.87],[1.419,.595],[1.17,.382],[.836,.35]].map(([r,h])=>new T.Vector3(r,h,0)))
    mesh(g,new T.TubeGeometry(loop,32,.098,12),porcelain)
  }
  function pen(g,x,z,angle){
    const f=group(g,x,.115,z,angle)
    shadow(f,.04,0,.31,4,.68,.18,-.097)
    const p=group(f);p.rotation.x=-pi/2
    lathe(p,0,-1.92,0,[[0,0],[.11,.05],[.105,2.89],[.08,3.39],[0,3.84]],'*#192426','pen')
    for(const y of [-1.8,-.47,-.404,1.2])cylinder(p,0,y,0,.117,.042,brass)
    lathe(p,0,1.21,0,[[.112,0],[.074,.43],[.021,.692],[0,.74]],brass,'nib')
    box(p,0,-1.28,.112,.055,.99,.062,brass)
  }
  function bankersLamp(){
    const stand=group(scene,-8.72,0,-5.03,.33)
    shadow(stand,.09,.08,1.89,1.87,.68,.5)
    shadow(stand,0,0,1.52,1.52,.95,.5,.009)
    lathe(stand,0,0,0,[[0,.009],[.704,.009],[.766,.046],[.766,.106],[.724,.142],[.694,.16],[.688,.206],[.642,.24],[.445,.286],[.349,.344],[.25,.461],[.176,.488],[.147,.618],[.117,.654],[.115,1.37],[.189,1.426],[.185,1.522],[.124,1.59],[0,1.622]],brass,'lamp-stem')
    lathe(stand,0,0,0,[[.755,.094],[.77,.103],[.77,.134],[.694,.16],[.694,.18]],'*#0d3026','lamp-base')
    const glass=new T.MeshPhongMaterial({color:0x006238,specular:0x26482f,shininess:72,envMap:env,combine:T.AddOperation,reflectivity:.14})
    const opal=new T.MeshBasicMaterial({color:0xffdda5})
    const shade=group(stand,0,2.51,0)
    shade.rotation.x=-.32
    // The glass is arched along the length of the bulb. The open edge
    // faces slightly forward so the opal liner is visible from the box.
    const arch=new T.Shape()
    arch.moveTo(-.315,-.603)
    arch.bezierCurveTo(.331,-.592,.593,-.43,.593,0)
    arch.bezierCurveTo(.593,.43,.331,.592,-.315,.603)
    arch.closePath()
    const hood=new T.ExtrudeGeometry(arch,{depth:2.208,bevelThickness:.11,bevelSize:.067,bevelSegments:6,curveSegments:40})
    hood.translate(0,0,-1.104)
    hood.rotateZ(pi/2);hood.rotateY(pi/2)
    mesh(shade,hood,glass)
    slab(shade,0,-.42,0,2.413,.054,1.309,.122,brass,.015)
    slab(shade,0,-.46,0,2.35,.057,1.25,.108,opal,.023)
    for(const side of [-1,1]){
      const arm=new T.CatmullRomCurve3([[0,1.46],[.56,1.57],[1.17,1.82],[1.366,2.16],[1.366,2.51]].map(([x,y])=>new T.Vector3(x*side,y,0)))
      mesh(stand,new T.TubeGeometry(arm,18,.061,10),brass)
      cylinder(stand,side*1.33,2.51,0,.135,.29,brass,24).rotation.z=pi/2
      cylinder(stand,side*1.491,2.51,0,.084,.045,'*#214539',24).rotation.z=pi/2
    }
    cylinder(stand,.91,1.642,.28,.017,1.06,brass,8)
    lathe(stand,.91,.943,.28,[[0,0],[.065,.034],[.076,.096],[.042,.162],[.031,.181],[0,.186]],brass,'lamp-pull')
    return {glass,opal}
  }
  const lamp=bankersLamp()
  function decor(){
    const papers=group(props,8.88,0,.42,-.23)
    shadow(papers,.12,.14,4.74,6.35,.74)
    for(let k=0;k<5;k++){
      const p=group(papers,0,.019*k+.014,0,.025*k)
      slab(p,0,0,0,4.91,.019,6.41,.06,k%2?'#c4a070':'#efdeba')
      if(k===4)face(p,0,.021,0,4.87,6.39,.052,'memo',Print.documentPage)
    }
    
  }
  function penOnFolder(){
    const f=group(props,8.88,.12,.42,-.23)
    pen(f,-.79,1.17,-.22)
  }
  decor();penOnFolder()
  coffee(props,7.24,-4.32)
  const base=group(scene)
  function gameBox(){
    const g=group(base,-2.64,.008,-.24,-.102)
    shadow(g,.19,.18,6.65,7.75,.64,.033)
    shadow(g,.045,.05,6.29,7.48,.91,.023,.007)
    slab(g,0,.02,0,6.14,1.25,7.31,.106,'#172e2c',.039)
    slab(g,0,.177,0,6.154,.044,7.324,.106,brass,.01)
    slab(g,0,.31,0,6.245,1.059,7.425,.106,'#0a1b1e',.045)
    face(g,0,1.37,0,6.182,7.366,.071,'cover',Print.cover)
    // Folded brass shoes wrap over the rim, with a headed pin at each
    // corner of the printed rule. Reuse one casting on all four corners.
    const corner=new T.Shape()
    corner.moveTo(.32,0);corner.lineTo(.098,0)
    corner.quadraticCurveTo(0,0,0,.098)
    corner.lineTo(0,.32);corner.lineTo(.052,.32)
    corner.lineTo(.052,.235);corner.lineTo(.235,.052)
    corner.lineTo(.32,.052);corner.closePath()
    const shoe=new T.ExtrudeGeometry(corner,{depth:.041,bevelSegments:2,bevelThickness:.009,bevelSize:.009,curveSegments:5})
    shoe.rotateX(-pi/2)
    for(const [x,z,turn] of [[-1,1,0],[1,1,1],[1,-1,2],[-1,-1,3]]){
      const cap=group(g,x*3.125,1.345,z*3.715,turn*pi/2)
      mesh(cap,shoe,brass)
      for(const side of [0,1]){
        const flap=slab(cap,side?.008:.17,-.162,side?-.17:-.008,side?.038:.297,.19,side?.297:.038,.014,brass,.008)
        flap.castShadow=false
      }
      cylinder(cap,.104,.053,-.104,.039,.021,brass,18)
    }
    const spine=face(g,0,.819,3.714,6.14,.938,.018,'spine',()=>Print.print(1092,168,'#14262b',({text,box,flame})=>{
      box(8,8,1076,152,'#d4914c',2)
      text('FOUNDER',519,87,99,'#f9e7bf','Anton','right',480)
      text('KILLER',538,87,99,'#fd552e','Anton','left',403)
      flame(103,82,85,'#fd552e','#14262b');text('W27',986,87,44,'#dfb780')
    }));spine.rotation.x=0
    spine.material.emissiveMap=spine.material.map
    spine.material.emissive.set(0xffebcc)
    spine.material.emissiveIntensity=.22
    // Printed edges stay upright from any seat as the box is orbited.
    for(const [x,z,heading] of [[0,-3.714,pi],[3.124,0,pi/2],[-3.124,0,-pi/2]]){
      const edge=spine.clone()
      edge.rotation.y=heading
      edge.position.set(x,spine.position.y,z)
      if(x)edge.scale.x=7.31/6.14
      g.add(edge)
    }
    return g
  }
  const lid=gameBox()
  const drawing=stack(base,2.42,-2.492,2.41,3.375,14,-.125)
  const fan=group(base)
  const fireCard=card(fan,3.45,.079,1.22,2.61,3.655,.152,{key:'coverfire',draw:()=>Print.card('FIRE','fire','MOTION  /  01')},'back',.074)
  const payCard=card(fan,5.69,.18,1.54,2.61,3.655,-.194,{key:'coverpay',draw:()=>Print.card('PAY','pay','MOTION  /  02')},'back',.074)
  const scarlet=pawn(base,4.73,-2.51,'#dc3e22',1.27)
  const cream=pawn(base,5.89,-1.43,'#eed09a',1.11)
  const onyx=pawn(base,1.426,.49,'#171e27',1.13)
  const coins=group(base)
  for(let k=0;k<5;k++)coin(coins,1.38+.025*k,.111*k,2.093+.017*k,brass,.94)
  coin(coins,1.87,.006,3.07,brass,.93)
  let live=null,started=performance.now(),animations=[],dealtAt=null,countFrame=null,focusKey=null
  function focusPiece(key=null){
    if(focusKey===key)return
    focusKey=key
    invalidate()
  }
  const playerColors=['#d69838','#3a7991','#bc3320','#e8d8ac','#40336d','#428660','#b54e79','#242632','#df7e36','#80a1a5']
  const drop=(o,h,delay=0,flip=0)=>{
    animations.push({o,h,delay,flip,y:o.position.y,angle:o.rotation.x})
    return o
  }
  function positions(n,mobile){
    const points=[]
    const row=(count,z,extent,scale,curve=0)=>{
      for(let i=0;i<count;i++){
        const t=count===1?0:2*i/(count-1)-1
        points.push([t*extent,z+curve*t*t,scale])
      }
    }
    if(mobile){
      // Phone seats are staggered above and below the board.
      const line=(m,z,rear)=>{
        if(m<=3)row(m,z,m===2?1.81:2.59,1.02)
        else{
          row(2,z,1.72,.91)
          row(m-2,z+rear*2.12,m===4?1.74:2.52,.93)
        }
      }
      line(Math.floor(n/2),2.64,1)
      line(Math.ceil(n/2),-4.06,-1)
    }else{
      const side=n>=8?2:1,front=Math.floor((n-side*2)/2),back=n-front-side*2
      row(front,2.75,front===2?2.25:3.07,.97,-.065)
      for(const dir of [-1,1])for(let j=0;j<side;j++)points.push([dir*5.36,side===1?-.54:-1.86+j*2.96,1.08])
      row(back,-4.3,back===2?2.19:3.28,1.053,.04)
    }
    return points
  }
  function labels(g,player,x,z,k,index,roll){
    const p=group(g,x,0,z)
    p.scale.setScalar(k)
    const display=player.status||'DIRECTOR'
    const accent=player.tone||'#243131'
    const name=player.name.toUpperCase()
    const texkey='seat:'+name+':'+display+':'+accent+':'
    const figure=pawn(p,0,0,playerColors[index],.86,player.revealed,true)
    if(player.choice||player.revealed!==undefined){
      const ring=mesh(p,get(geo,'focusRing',()=>new T.TorusGeometry(.72,.06,8,48)),
        get(cache,'keyFocus',()=>new T.MeshBasicMaterial({color:'#ffefae'})),0,.052,0,false)
      ring.rotation.x=-pi/2
      p.userData.keyFocus=ring
      ring.visible=false
    }
    const plate=group(p,0,.08,.814)
    plate.rotation.x=plateAngle
    slab(plate,0,.002,0,2.217,.19,.861,.069,'#38211a',.038)
    slab(plate,0,.187,0,2.19,.041,.836,.048,brass,.011)
    const badge=selected=>face(plate,0,.231,0,2.135,.79,.031,texkey+Number(!!selected),
      ()=>Type.badge(name,display,accent,selected))
    const paper=badge(player.selected)
    shadow(p,0,.855,2.38,.98,.7,.09)
    if(player.revealed!==undefined){
      const medal=signet(p,.812,.113,-.014,.339,player.revealed)
      medal.rotation.x=.3
      shadow(p,.814,.025,.79,.72,.68,.5)
      drop(medal,1.35,64*index,pi*2)
      hit(p,'inspect'+index)
      p.userData.lift=figure
    }
    if(player.choice){
      hit(p,player.choice)
      const halo=mesh(p,get(geo,'seatHalo',()=>new T.TorusGeometry(.58,.038,8,48)),material('+#ffc666'),0,.029,0,false)
      halo.rotation.x=-pi/2
      p.userData.glow=halo;p.userData.lift=figure;p.userData.title=name
      if(player.selected){
        // Keep the current pick slightly proud of the felt after release.
        p.userData.defaultY=.115
        if(!reduce.matches)figure.position.y=.28
        halo.scale.setScalar(1.12)
      }
      if(player.voted!=null){
        let gold
        p.userData.markSpeaker=key=>{
          const active=player.choice===key
          if(active&&!gold)gold=badge(true)
          if(gold)gold.visible=active
          paper.visible=!active
          halo.visible=active
          p.userData.defaultY=active ? .16 : 0
        }
        p.userData.markSpeaker(live.speaker)
      }
    }
    if(roll){
      const v=player.voted
      // The shared-device staging screen never receives a ballot value.
      const front=v==null?{key:'back',draw:()=>Print.card('','hidden')}:
        {key:'mark'+v,draw:()=>Type.voteMark(v)}
      const ballot=card(p,.766,.146,-.178,.774,1.076,-.132,front,'back',.043,false)
      ballot.rotation.order='YXZ'
      const closed=face(plate,0,.231,0,2.135,.79,.031,'seat:'+name+':sealed',
        ()=>Type.badge(name,'SEALED','#253234'))
      const y=ballot.position.y
      roll.push({yes:v,turn(q,shown){
        // Lift through the turn so the bottom edge clears the felt.
        const arc=Math.sin(pi*q)
        ballot.position.set(.766+.063*arc,y+.81*arc+.022*Math.sin(2*pi*q),-.178-.11*arc)
        ballot.rotation.x=.247+pi*(1-q)
        ballot.rotation.y=-.132+.161*arc
        closed.visible=!shown
        paper.visible=shown
        if(shown)p.userData.markSpeaker?.(live.speaker)
      }})
    }
    if(player.mark){
      const token=coin(p,-.74,.013,-.14,brass,.65)
      drop(token,1,.08)
    }
  }
  // Leave the ballot cards and camera in place while another director speaks.
  function speaker(key){
    live.speaker=live.speaker===key?null:key
    for(const p of interactive)p.userData.markSpeaker?.(live.speaker)
    invalidate()
    return live.speaker
  }
  function credential(parent,model,mobile){
    const item=model.cards[0],{seat,stamp}=item
    const book=group(parent,0,0,mobile?.33:.04)
    book.scale.setScalar(mobile?.937:1.036)
    shadow(book,.095,.124,8.52,6.57,.73,.035)
    shadow(book,.052,.03,8.39,6.26,.92,.026,.009)
    slab(book,0,.012,0,8.36,.274,6.254,.171,'#201710',.059)
    slab(book,0,.072,0,8.37,.054,6.259,.17,brass,.016)
    slab(book,0,.212,0,8.33,.139,6.22,.155,'#0e2926',.039)
    const contacts=item.contacts||[]
    face(book,0,.354,0,8.267,6.15,.129,contacts.length?'roster':'folio',()=>Type.folio(contacts.length))
    for(const z of [-2.43,-1.82,1.82,2.43]){
      const ring=mesh(book,get(geo,'binder',()=>new T.TorusGeometry(.242,.039,10,32)),brass,0,.317,z)
      ring.scale.y=.834
    }
    for(const x of [-3.962,3.962])for(const z of [-2.932,2.932]){
      slab(book,x,.331,z,.341,.052,.29,.065,brass,.023)
      cylinder(book,x,.387,z,.038,.014,'#543b19',16)
    }
    const stand=group(book,-2.097,.361,.282,.035)
    shadow(stand,.08,.03,2.79,2.86,.8,.23,.004)
    slab(stand,0,0,0,2.63,.18,2.74,.214,'#0c1a1a',.054)
    slab(stand,0,.139,0,2.62,.064,2.73,.212,brass,.022)
    slab(stand,0,.199,0,2.54,.049,2.64,.16,'#173834',.014)
    const bust=group(stand,0,.254,-.241)
    cylinder(bust,0,.065,0,.966,.139,brass)
    cylinder(bust,0,.14,0,.912,.091,'#10181a')
    const figurine=pawn(bust,0,0,playerColors[seat],1.51,stamp===3?null:stamp)
    figurine.position.y=.179
    const nameplate=group(stand,0,.442,1.098)
    nameplate.rotation.x=.36
    slab(nameplate,0,0,0,2.524,.096,.885,.057,brass,.028)
    const name=model.players[seat].name.toUpperCase()
    face(nameplate,0,.099,0,2.45,.815,.043,'owner:'+seat+':'+name,
      ()=>Type.badge(name,'SEAT  '+String(seat+1).padStart(2,'0'),'#1c3a39'))
    // Reuse the seat paint and crown to help Founders recognise allies
    // when the folio closes and the neutral pieces return to the table.
    contacts.forEach((id,j)=>{
      const step=Math.min(1.79,3.36/contacts.length)
      const tag=group(book,-2.087+(j-(contacts.length-1)/2)*step,.36,2.278)
      const width=step-.056,label=width-.461
      slab(tag,0,0,0,width,.078,.654,.046,brass,.015)
      const title=model.players[id].name.toUpperCase()
      face(tag,.194,.081,0,label,.589,.026,'ally:'+label+':'+j+':'+title,()=>Type.contact(title,j===0,label/.589))
      pawn(tag,.217-width/2,.087,playerColors[id],.316,j===0?2:1).position.y=.081
    })
    const hold=group(book,2.036,1.37,.06,-.037)
    shadow(book,2.058,.15,3.79,5.18,.35,.046,.36)
    const paper=card(hold,0,0,0,3.702,5.183,0,item,'back',.088,false)
    paper.rotation.x=.38
    drop(paper,item.flip?1.93:.56,0,item.flip?pi:.18)
    if(item.action){
      hit(hold,item.action)
      hold.userData.lift=paper;hold.userData.defaultY=paper.position.y
    }
  }
  function socket(board,x,z,side){
    // A bevel around each recess catches the light at a grazing angle.
    const rim=get(geo,'socket',()=>{
      const shape=outline(1.331,1.383,.075)
      shape.holes.push(outline(1.251,1.314,.041))
      const frame=new T.ExtrudeGeometry(shape,{
        depth:.033,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:4
      })
      return frame.rotateX(-pi/2)
    })
    mesh(board,rim,side?'*#398571':'*#be4f32',x,.328,z)
  }
  function splitFlap(parent,x){
    const base=group(parent,x,.318,-.163)
    slab(base,0,0,0,1.69,.094,2.028,.088,brass,.02)
    slab(base,0,.068,0,1.654,.098,1.984,.072,'#0a1012',.021)
    const reel=group(base,0,.177,0)
    const sheet=group(reel,0,.009,0)
    const half=(parent,n,bottom,z,back=false)=>face(parent,0,0,z,1.538,.9,.024,
      'flap:'+n+':'+bottom,()=>Type.flap(n,bottom),back)
    for(const s of [-1,1]){
      box(reel,s*.766,.011,0,.15,.06,.146,'#201810')
      box(reel,s*.766,.028,0,.127,.063,.111,brass)
    }
    let above=half(reel,0,false,-.456),below=half(reel,0,true,.456)
    let current=0,lower=0
    return (n,progress)=>{
      if(current!==n){
        reel.remove(above)
        above=half(reel,n,false,-.456)
        sheet.clear()
        if(progress<1){
          half(sheet,n-1,false,-.456)
          half(sheet,n,true,-.456,true)
        }
        current=n
      }
      const next=progress<1?n-1:n
      if(lower!==next){
        reel.remove(below)
        below=half(reel,next,true,.456)
        lower=next
      }
      sheet.visible=progress<1
      sheet.rotation.x=progress*pi
    }
  }
  function makeCounter(board,model,roll){
    const tally=model.tally,n=roll.length
    const nominee=model.players[tally.nominee].name.toUpperCase()
    const title=nominee+' FOR CFO'
    face(board,0,.321,-1.731,4.04,.684,.01,'voteTitle:'+title,
      ()=>Type.inscription(title,'#f6e7c7','#112625',800,134))
    const counters=[splitFlap(board,-1.032),splitFlap(board,1.032)]
    const footer=group(board,0,.326,1.55)
    for(const s of [-1,1]){
      const label=s<0?'FIRE '+model.score[0]:'PAY '+model.score[1]
      face(footer,s*2.81,0,0,1.28,.476,.016,'score:'+label,
        ()=>Type.inscription(label,s<0?'#ff8862':'#8ddabb','#0a1719',280,103))
    }
    slab(footer,0,0,0,3.936,.048,.724,.05,brass,.014)
    let plate
    const display=(label,bg,fg)=>{
      if(plate)footer.remove(plate)
      plate=face(footer,0,.051,0,3.848,.65,.03,'result:'+label,
        ()=>Type.inscription(label,fg,bg,796,137))
    }
    display(tally.sealed?'BALLOTS SEALED':tally.needed+' YES TO ELECT','#222629','#ffe7aa')
    if(tally.sealed){
      for(const p of roll)p.turn(0,false)
      return null
    }
    // One clock drives the cards, seat labels, drums and public announcement.
    const gap=Math.min(118,680/(n-1)),duration=410,readAt=211
    let announced=false
    return (elapsed,instant)=>{
      const ms=instant||tally.done?Infinity:elapsed-80
      const totals=[0,0],latest=[-Infinity,-Infinity]
      for(let i=0;i<n;i++){
        const p=roll[i],age=ms-i*gap
        const q=T.MathUtils.smoothstep(age,0,duration)
        p.turn(q,age>=readAt)
        if(age<readAt)continue
        const side=p.yes?0:1
        totals[side]++
        latest[side]=i*gap+readAt
      }
      const counted=totals[0]+totals[1]
      for(let i=0;i<2;i++)counters[i](totals[i],T.MathUtils.smoothstep(ms-latest[i],0,Math.min(gap,112)))
      const done=ms>=(n-1)*gap+duration
      if(done&&!announced){
        const passed=totals[0]>=tally.needed
        const verdict=passed?'ELECTED':totals[0]===totals[1]?'TIE · REJECTED':'REJECTED'
        display(verdict,passed?'#97eac4':'#ff8057','#141b18')
        announced=true
      }
      if(!tally.done&&(tally.shown!==counted||done)){
        tally.shown=counted
        tally.done=done
        tally.report(counted,done)
      }
      return !done
    }
  }
  function finishCount(){
    if(!countFrame||live.tally.done)return
    countFrame(0,true)
    renderer.shadowMap.needsUpdate=true
    invalidate()
  }
  function gameBoard(model){
    dynamic.clear()
    animations=[];interactive.length=0;hover=null;countFrame=null
    const mobile=w/h<.86,n=model.players.length
    if(model.cards?.[0]?.seat!==undefined){
      if(!mobile)stack(dynamic,-7.96,-.56,1.89,2.65,Math.max(1,model.left),.095).visible=model.left>0
      credential(dynamic,model,mobile)
      return
    }
    const board=group(dynamic,0,0,mobile?-.32:-.47)
    board.scale.setScalar(mobile?.906:1)
    shadow(board,.09,.13,7.83,4.77,.71,.057)
    shadow(board,.04,.06,7.63,4.48,.82,.055,.008)
    slab(board,0,.014,0,7.58,.252,4.53,.161,'#472818',.059)
    slab(board,0,.171,0,7.59,.052,4.53,.16,brass,.015)
    slab(board,0,.245,0,7.5,.064,4.45,.127,'#091716',.021)
    if(model.tally)face(board,0,.315,0,7.464,4.423,.108,'counter',Type.counter)
    else face(board,0,.315,0,7.464,4.423,.108,'scoreboard',Type.ledger)
    for(const x of [-3.338,3.338]){
      cylinder(board,x,.324,-1.77,.069,.027,brass,24)
      box(board,x,.338,-1.77,.098,.006,.018,'#55320b').rotation.y=x*.174
    }
    if(!model.tally)for(const side of [0,1]){
      for(let j=0;j<3;j++){
        const x=(472+j*284-720)/1440*7.464,z=(307+312*side-427)/854*4.423
        socket(board,x,z,side)
        if(j>=model.score[side])continue
        const tile=group(board,x,.322,z)
        shadow(board,x+.02,z+.03,1.26,1.33,.75,.03,.327)
        slab(tile,0,.007,0,1.192,.15,1.254,.044,side?'*#315947':'*#7c2016',.024)
        face(tile,0,.159,0,1.158,1.22,.029,'tile'+side,()=>Type.tile(side))
        if(model.impact&&model.land===side&&j===model.score[side]-1)animations.push({tile,y:tile.position.y})
      }
    }
    const pts=positions(n,mobile),roll=model.tally?[]:null
    const back=pts.reduce((a,b)=>a[1]<b[1]?a:b)
    const front=pts.reduce((a,b)=>a[1]>b[1]?a:b)
    boardEdges=[[back[1]-.15,1.58*back[2]],[front[1]+1.29*front[2],.065]]
    model.players.forEach((info,i)=>labels(dynamic,info,...pts[i],i,roll))
    if(roll)countFrame=makeCounter(board,model,roll)
    const pile=stack(dynamic,-7.96,-.56,1.89,2.65,Math.max(1,model.left),.095)
    pile.visible=!mobile&&model.left>0
    if(model.cards?.length){
      // Physical cards lift toward the viewer. The board stays beneath them.
      const count=model.cards.length
      const rack=group(dynamic,0,1.15,mobile?.15:-.29)
      const size=count===1?3.12:2.76
      for(let i=0;i<count;i++){
        const item=model.cards[i],s=count===1?0:i?1:-1
        const x=s*(size*.58)
          const shade=shadow(dynamic,x+.1,.41,size*1.16,size*1.52,.34,.14,.319)
        const hold=group(rack,x,.48,0,-s*.069)
        const a=card(hold,0,.003,0,size,size*1.4,0,item,'back',.056,false)
        a.rotation.order='YXZ'
        a.rotation.x=.302
          if(item.ballot!=null){
            signet(a,0,.032,-size*.1,size*.232,item.ballot?4:5)
            // Fan the two ballot cards from one packet. Keep the ray target
            // and shadow attached as the cards slide apart.
            animations.push({o:a,y:a.position.y,angle:a.rotation.x,h:.37+i*.49,
              delay:0,flip:.055,deal:{hold,shade,x,s}})
          }else drop(a,.66,i*68,item.flip?pi:.27)
        if(item.action){
          hit(hold,item.action);hold.userData.lift=a;hold.userData.defaultY=a.position.y
        }
      }
    }
  }
  function change(view){
    // A hidden tab may suspend animation frames. Cover the old canvas
    // synchronously until a complete replacement frame has been presented.
    if(view.cover){
      canvas.style.visibility='hidden'
      if(backup)backup.style.visibility='hidden'
    }
    live=view;focusKey=null;state.view='play';dynamic.visible=true;base.visible=false
    props.position.x=1.12
    const lastYaw=state.yaw
    if(!state.playing){state.playing=true;dealtAt=performance.now();reset()}
    else if(view.cards?.[0]?.stamp!==undefined||Math.abs(lastYaw)>.38||state.zoom>1.21||state.zoom<.79)reset()
    renderer.shadowMap.needsUpdate=true
    gameBoard(view);started=performance.now();invalidate()
  }
  function animate(t){
    const still=reduce.matches
    const elapsed=Math.max(0,t-started)
    let busy=countFrame?countFrame(elapsed,still):false
    if(dealtAt!==null){
      const u=still?1:T.MathUtils.clamp((t-dealtAt)/770,0,1)
      const mix=1-Math.pow(1-u,3)
      base.visible=u<1
      base.position.set(-mix*21,1.7*Math.sin(pi*u),mix*4)
      base.rotation.z=-mix*.23
      base.rotation.y=-mix*.12
      dynamic.scale.setScalar(.84+.16*mix)
      if(u<1)busy=true
      else dealtAt=null
    }
    for(const a of animations){
      if(a.tile){
        // A short fall followed by a smaller rebound. Trigger the impact on
        // the frame that reaches the socket, even on a slow renderer.
        const q=still?1:Math.min(1,elapsed/290)
        const bounce=still?1:T.MathUtils.clamp((elapsed-290)/118,0,1)
        const lift=1-q*q
        a.tile.position.y=a.y+2.16*lift+.37*bounce*(1-bounce)
        a.tile.rotation.x=.51*lift+.057*Math.sin(bounce*pi)
        a.tile.rotation.y=-.27*(1-q)**2
        if(q===1&&live.impact){
          if(!state.hq)live.impact()
          live.impact=null
        }
        if(bounce<1)busy=true
        continue
      }
      const q=still?1:T.MathUtils.clamp((elapsed-a.delay)/(a.deal?390:495),0,1)
      const f=1-Math.pow(1-q,3)
      if(a.deal){
        const {hold,shade,x,s}=a.deal
        hold.position.x=x*(.19+.81*f)
        hold.rotation.y=-s*(.069+.115*(1-f))
        shade.position.x=hold.position.x+.1
        shade.rotation.z=hold.rotation.y
      }
      a.o.rotation.x=a.angle+a.flip*(1-f)
      a.o.position.y=a.y+a.h*(1-f)+.077*Math.sin(q*pi)*Math.max(0,-Math.sin(q*5*pi))
      if(q<1)busy=true
    }
    if(!busy)animations=[]
    for(const o of interactive){
      const focused=focusKey===o.userData.do
      if(o.userData.keyFocus)o.userData.keyFocus.visible=focused
      const it=o.userData.lift
      if(!it||animations.some(a=>a.o===it))continue
      const held=!still&&drag?.held===o&&!drag.moved
      const elevation=held ? .32 : focused ? .25 : o===hover ? .19 : 0
      const delta=(o.userData.defaultY||0)+elevation-it.position.y
      if(Math.abs(delta)>.002){
        it.position.y+=delta*(still?1:.31)
        busy=true
      }
    }
    if(busy||state.moving)renderer.shadowMap.needsUpdate=true
    state.moving=busy
    return busy
  }
  const state={view:'home',yaw:.035,tilt:.765,zoom:1,width:0,height:0}
  let w=0,h=0,frame=0,drag,hover=null,dynamic=group(scene),boardEdges=null
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const reduce={get matches(){return renderer.cpu||motion.matches}}
  const v=new T.Vector3(),cursor=new T.Vector2(),ray=new T.Raycaster()
  // Keep the rendered pose separate from the destination. Grabbing the
  // board mid-move continues from the precise view underneath the pointer.
  const pose={yaw:state.yaw,tilt:state.tilt,zoom:1}
  const gallery=group(scene),walls=group(scene)
  gallery.visible=walls.visible=false
  // Test the shelf and each wall against the lens. A fixed tilt cutoff
  // pops the skyline out of view during the first upward drag on a phone.
  const lens=new T.Frustum(),projection=new T.Matrix4()
  const bounds3D=(x,z,right,front)=>new T.Box3(new T.Vector3(x,-.31,z),new T.Vector3(right,14,front))
  const exhibits=bounds3D(-22,-18.5,22,-10)
  const surround=[bounds3D(-22.1,-18.1,-21.3,22.1),bounds3D(21.3,-18.1,22.1,22.1),bounds3D(-22.1,21.3,22.1,22.1)]
  let hq=null,flight=null,tablePose=null
  // Keep the model tower beyond the box in portrait, and leave enough
  // elevation to read both motion cards over the front lip of the lid.
  const menuTilt=()=>w/h>=1.3?.275:w/h<.8?.48:.539
  const stations={
    overview:{x:0,y:1.84,angle:.024,tilt:.14,width:22.2,height:11.64},
    jensen:{x:-6.76,y:1.45,angle:.27,tilt:.211,width:6.97,height:7.19},
    tower:{x:0,y:2.34,angle:-.24,tilt:.192,width:6.91,height:9.5},
    sam:{x:6.76,y:1.58,angle:-.2,tilt:.221,width:6.48,height:7.48}
  }
  function furnish(){
    hq??=makeHQ({T,root:gallery,walls,group,mesh,box,slab,cylinder,texture,face,shadow,brass})
  }
  function visit(id){
    if(id==='overview'&&w/h<.92)id='tower'
    if(id&&!stations[id])return
    if(id)furnish()
    if(!state.hq)tablePose={...pose}
    flight=reduce.matches?null:{
      eye:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov,
      start:performance.now(),duration:state.hq&&id?630:885
    }
    state.hq=id
    lighting()
    key.target.position.z=id?-13:0
    key.position.z=key.target.position.z-4.5
    renderer.shadowMap.needsUpdate=true
    hover=null;travel=null;drag=null;fingers.clear()
    canvas.style.cursor='grab'
    if(id)Object.assign(state,{yaw:stations[id].angle,tilt:stations[id].tilt,zoom:1})
    else Object.assign(state,tablePose)
    invalidate()
    return id
  }
  function operate(){
    if(!state.hq)return
    const sound=hq.interact(state.hq,reduce.matches)
    lighting()
    invalidate()
    return sound
  }
  // Keep the tower's switch in effect on returning to the table. Reuse
  // the gallery spotlight for the lamp, with a cool fill from the windows.
  function lighting(){
    const station=stations[state.hq]
    const night=!!hq?.night,late=night&&!station
    scene.userData.lampPosition=late?warm.position:null
    lamp.glass.color.set(renderer.cpu?(late?0x12eb91:0x08794c):0x006238)
    lamp.glass.emissive.set(late?0x00a65e:0x001a0d)
    lamp.opal.color.set(late?0xfff7d4:0xe6d1a2)
    if(station)warm.position.set(station.x-2.5,5.1,-8.8)
    else if(late)warm.position.set(-7.86,2.07,-4.28)
    else warm.position.set(-4.5,5.1,-3)
    warm.color.set(late?0xffb358:0xffc680)
    warm.intensity=station?(night?17:34):late?32:17
    ambient.intensity=late?.79:.89
    key.intensity=night?(station?1.25:1.59):2.48
    key.color.set(late?0x9ac1ff:0xffefd9)
    fill.color.set(late?0xc6d9ff:0xc5ddfa)
    fill.intensity=late?.79:.49
    rim.intensity=night?1.24:.71
    rim.color.set(night?0x83b6ff:0xffc482)
  }
  function bounds(){
    if(state.hq==='overview')return [-.41,.41,.045,.39]
    if(state.hq)return [-.94,.94,.04,.82]
    return [-Infinity,Infinity,state.view==='home'?.245:.36,maxTilt()]
  }
  function orbit(yaw,tilt){
    const [left,right,down,up]=bounds()
    state.yaw=T.MathUtils.clamp(yaw,left,right)
    state.tilt=T.MathUtils.clamp(tilt,down,up)
  }
  let travel=null
  function glide(duration,from=pose){
    travel=reduce.matches?null:{...from,start:performance.now(),duration}
    invalidate()
  }
  function stopCamera(){
    if(travel)Object.assign(state,pose)
    travel=null
  }
  // Fit the resting view between the actual status strip and prompt. A
  // wrapped name may add a line on a small phone. First shift the lens,
  // only moving back if the available vertical space is too small.
  const status=document.querySelector('#status'),hud=document.querySelector('#hud')
  let headroom=0,footroom=0
  function measure(){
    if(state.hq)return
    headroom=status.getBoundingClientRect().bottom+6
    footroom=h-hud.getBoundingClientRect().top+7
    invalidate()
  }
  function fitTable(room,phone){
    if(!boardEdges||live?.cards?.[0]?.seat!=null||!footroom||(w>960&&h>600))return [room,0]
    const scale=.5/Math.tan(17.5*pi/180)
    const angle=.945+(phone?.087:0),s=Math.sin(angle),c=Math.cos(angle)
    const top=headroom,bottom=Math.max(top+h*.3,h-footroom)
    const project=([z,y])=>{
      z-=phone?1.21:.77;y-=.1
      return h*(.5+scale*(z*s-y*c)/(room*scale-z*c-y*s))
    }
    const [back,front]=boardEdges
    const span=project(front)-project(back)
    if(span>bottom-top)room*=span/(bottom-top)
    const low=project(front)-bottom,high=project(back)-top
    return [room,low>high?(low+high)/2:T.MathUtils.clamp(0,low,high)]
  }
  function coverOffset(room,narrow){
    // Project the nearest edge of the loose coin or motion card in the
    // resting pose. Move the lens up just enough to clear the play buttons.
    // User orbit and zoom remain independent of this framing correction.
    if(!footroom)return 0
    const a=menuTilt()+portraitTilt(),s=Math.sin(a),c=Math.cos(a)
    const peek=1-T.MathUtils.smootherstep(a,.265,.615)
    const z=narrow?5.65:3.27+peek*(h<600?.49:.96),y=(narrow?1.2:.55)+peek
    const front=.5+(z*s+y*c)/(room-(z*c-y*s)*2*Math.tan(17.5*pi/180))
    return Math.max(0,h*(front-1)+footroom+5)
  }
  function updateCamera(t){
    const f=travel&&!reduce.matches?Math.pow(T.MathUtils.clamp(1-(t-travel.start)/travel.duration,0,1),3):0
    if(!f)travel=null
    for(const k of ['yaw','tilt','zoom'])pose[k]=state[k]+(travel?(travel[k]-state[k])*f:0)
    const narrow=w/h<.8
    const home=state.view==='home'
    const boardPhone=w/h<.86
    const count=live?.players.length||5
    // Keep the front nameplates clear of a wrapped tally and the back row
    // below the toolbar on short screens. Preserve the close-up folio view.
    const safeHeight=boardPhone?(count>6?12.25:9.1)/Math.max(.52,1-230/h):7.92/Math.max(.54,1-137/h)
    const normalHeight=boardPhone?Math.max(8.85/(w/h),count>6?17.4:13.49):Math.max(11.54,15.8/(w/h))
    const baseHeight=live?.cards?.[0]?.seat!=null?normalHeight:Math.max(normalHeight,safeHeight)
    const station=stations[state.hq]
    const [playHeight,lift]=home||station?[baseHeight,0]:fitTable(baseHeight,boardPhone)
    const a=station?pose.tilt:Math.min(1.545,pose.tilt+portraitTilt())
    const peek=home&&!station?1-T.MathUtils.smootherstep(a,.265,.615):0
    const room=station?Math.max(station.height*(h<600&&w>h?1.23:1),station.width/(w/h)):
      home?(narrow?Math.max(14.5,8.48/(w/h)):Math.max(10.55,(15.9+2.2*peek)/(w/h))):playHeight
    const offset=home&&!station?coverOffset(room,narrow):lift
    let fov=station?Math.max(37,Math.atan(room/43)*360/pi):35
    const d=room/(2*Math.tan(fov*pi/360))*pose.zoom
    const ang=station?pose.yaw:pose.yaw-(home&&narrow?.056:0)
    const centerX=station?.x||0,centerY=station?station.y:home?.55+peek+(narrow?.65:0):.1
    const centerZ=station?-13.32:home?(narrow?.25:.56)-peek*(h<600?.49:.96):(boardPhone?1.21:.77)
    camera.position.set(centerX+d*Math.cos(a)*Math.sin(ang),centerY+d*Math.sin(a),centerZ+d*Math.cos(a)*Math.cos(ang))
    camera.lookAt(centerX,centerY,centerZ)
    if(flight){
      const progress=reduce.matches?1:T.MathUtils.smootherstep(t-flight.start,0,flight.duration)
      camera.position.lerp(flight.eye,1-progress)
      camera.quaternion.slerp(flight.rotation,1-progress)
      fov=T.MathUtils.lerp(flight.fov,fov,progress)
      if(progress===1)flight=null
    }
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    if(offset)camera.setViewOffset(w,h,0,offset,w,h)
    else if(camera.view?.enabled)camera.clearViewOffset()
    // A shallow view from the box can see and select the same displays
    // directly. Defer the scenic geometry until someone looks up or visits.
    const away=!!(station||flight)
    camera.updateMatrixWorld()
    lens.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const across=camera.position.z>-9.7&&lens.intersectsBox(exhibits)
    walls.visible=(!station||!!flight)&&surround.some(bounds=>lens.intersectsBox(bounds))
    if(across||walls.visible)furnish()
    if(walls.visible)hq.surround(camera.position)
    if((away||across)!==gallery.visible)renderer.shadowMap.needsUpdate=true
    gallery.visible=away||across
    plank.geometry=gallery.visible?windowTop:fullTop
    // Do not show private cards, votes or any other turn data from the gallery.
    dynamic.visible=!!live&&!away
  }
  function draw(t){
    frame=0
    updateCamera(t)
    const playing=animate(t),turning=state.hq&&hq.animate(t)
    renderer.render(scene,camera)
    if(canvas.style.visibility)canvas.style.visibility=''
    if(backup?.style.visibility)backup.style.visibility=''
    if(playing||travel||flight||turning)invalidate()
  }
  function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
  function sizeRenderer(){
    renderer.shadowMap.needsUpdate=true
    renderer.setPixelRatio(Math.min(1.8,window.devicePixelRatio||1,2030/w))
    renderer.setSize(w,h,false)
  }
  function resize(){
    const startTilt=menuTilt()
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    if(state.view==='home'&&startTilt!==menuTilt()){
      const resting=state.hq?tablePose:state
      if(resting.tilt===startTilt)resting.tilt=menuTilt()
    }
    const mobile=w/h<.8
    lid.position.set(mobile?-.54:-2.64,.008,mobile?-2.59:-.24)
    lid.scale.setScalar(mobile?.938:1)
    drawing.position.set(mobile?3.63:2.42,.006,mobile?-3.66:-2.492)
    drawing.scale.setScalar(mobile?.75:1)
    scarlet.position.set(mobile?-2.76:4.73,0,mobile?3.08:-2.51)
    cream.position.set(mobile?3.34:5.93,0,mobile?-.34:-1.55)
    onyx.position.set(mobile?-1.44:1.27,0,mobile?2.93:.49)
    fan.scale.setScalar(mobile?.79:1)
    fan.position.set(mobile?-2.42:0,0,mobile?2.6:0)
    coins.position.set(mobile?-3.92:0,0,mobile?2.29:0)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    sizeRenderer()
    state.width=w;state.height=h
    if(live)gameBoard(live)
    measure()
    if(state.hq==='overview'&&w/h<.92)notify('tower')
    invalidate()
  }
  function toScreen(obj){
    obj.getWorldPosition(v);v.project(camera)
    return [(v.x+1)*w/2,(1-v.y)*h/2]
  }
  function pick(e){
    if(flight)return
    const r=canvas.getBoundingClientRect()
    cursor.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
    ray.setFromCamera(cursor,camera)
    const targets=state.hq?hq.targets:interactive.slice()
    if(!state.hq&&state.view==='home'){
      if(gallery.visible)targets.push(...hq.targets)
      if(walls.visible)for(const frame of hq.frames)if(frame.parent.visible)targets.push(frame)
    }
    for(const hit of ray.intersectObjects(targets,true)){
      if(hit.object.material.transparent)continue
      let p=hit.object
      while(p&&!p.userData.do)p=p.parent
      if(p)return p
    }
  }
  const fingers=new Map()
  const gap=()=>{const [p,q]=[...fingers.values()];return Math.hypot(q.x-p.x,q.y-p.y)||1}
  function cancelGesture(){
    fingers.clear()
    drag=hover=null
    invalidate()
  }
  window.addEventListener('blur',cancelGesture)
  window.addEventListener('pagehide',cancelGesture)
  // Keep the same scene, camera and input canvas if the browser reclaims
  // WebGL. A canvas can't change context type, so draw into a second layer
  // until Three has restored its resources. No need to re-deal the turn.
  if(context){
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      if(backup)return
      // Detach the old WebGL texture handles while that context is lost.
      // Keep the source canvases for software and the restored renderer.
      // Otherwise releasing nameplates later also deletes obsolete handles.
      for(const map of textures.values())map.dispose()
      backup=document.createElement('canvas')
      backup.id='software-view'
      backup.setAttribute('aria-hidden','true')
      canvas.after(backup)
      canvas.style.opacity='0'
      canvas.dataset.renderer='Software 3D'
      renderer=softwareTable(backup)
      sizeRenderer()
      lighting()
      cancelGesture()
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      if(!backup)return
      backup.remove()
      backup=null
      renderer=primary
      canvas.style.opacity=''
      canvas.dataset.renderer='WebGL'
      renderer.setClearColor(0x12100e)
      sizeRenderer()
      lighting()
      invalidate()
    })
  }
  canvas.onpointerdown=e=>{
    if(flight||e.button!==0)return
    stopCamera()
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    drag={x:e.clientX,y:e.clientY,a:state.yaw,t:state.tilt,moved:false,
      threshold:e.pointerType==='touch'?9:5,held:fingers.size===1?pick(e):null}
    canvas.setPointerCapture(e.pointerId)
    invalidate()
  }
  canvas.onpointerup=e=>{
    if(!fingers.delete(e.pointerId))return
    // Lifting a card can move its edge away from the pointer. Keep the
    // original target until release, unless the view or gesture changed.
    const item=drag&&!drag.moved&&!fingers.size?drag.held:null
    drag=null
    if(item&&(interactive.includes(item)||hq?.targets.includes(item)||hq?.frames.includes(item)))notify(item.userData.do)
    invalidate()
  }
  canvas.onpointerleave=()=>{hover=null;invalidate()}
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(fingers.has(e.pointerId))cancelGesture()}
  canvas.onpointermove=e=>{
    if(fingers.has(e.pointerId)){
      const old=fingers.size===2?gap():0
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(old){drag=null;zoom(old/gap(),false);return}
    }
    if(drag){
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      if(Math.hypot(x,y)>drag.threshold)drag.moved=true
      if(drag.moved){
        orbit(drag.a-x/w*2.45,drag.t+y/h*1.68)
        invalidate()
      }
    }else{
      const next=pick(e)
      if(hover!==next){hover=next;canvas.style.cursor=next?'pointer':'grab';invalidate()}
    }
  }
  function portraitTilt(){
    if(state.view==='home')return w/h<.8?.115:0
    return w/h<.86?.087:0
  }
  function maxTilt(){return 1.545-portraitTilt()}
  function zoom(d,smooth=true){
    const menu=state.view==='home'&&!state.hq
    state.zoom=T.MathUtils.clamp(state.zoom*d,state.hq?.62:.53,menu?1.55:1.32)
    if(smooth)glide(180)
    else invalidate()
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.sign(e.deltaY)*.072))}
  function reset(){
    if(state.hq){
      const s=stations[state.hq]
      Object.assign(state,{yaw:s.angle,tilt:s.tilt,zoom:1})
      glide(380)
      return
    }
    const home=state.view==='home'
    // Take the shortest path home even after several rotations.
    const yaw=home?.035:0
    state.yaw=yaw
    state.tilt=home?menuTilt():.945
    state.zoom=1
    glide(420,{...pose,yaw:yaw+Math.atan2(Math.sin(pose.yaw-yaw),Math.cos(pose.yaw-yaw))})
  }
  function hit(o,action){o.userData.do=action;interactive.push(o);return o}
  function clearRoster(){
    dynamic.clear()
    // Each director can generate several large prints. Their text depends
    // on this roster, while the box art and generic pieces can be reused.
    for(const [key,map] of textures){
      if(!/^(seat|owner|ally|voteTitle):/.test(key))continue
      const print='print'+key
      cache.get(print)?.dispose()
      cache.delete(print)
      map.dispose()
      textures.delete(key)
    }
  }
  function home(){
    countFrame=null
    if(live)clearRoster()
    live=null;dealtAt=null;state.playing=false;hover=null;animations=[];started=performance.now();props.position.x=0
    base.position.set(0,0,0);base.rotation.set(0,0,0)
    state.view='home';base.visible=true;dynamic.visible=false;interactive.length=0
    hit(lid,'solo');hit(fireCard,'solo');hit(payCard,'local')
    for(const obj of [lid,fireCard,payCard]){
      obj.userData.lift=obj
      obj.userData.defaultY??=obj.position.y
      obj.position.y=obj.userData.defaultY
    }
    reset()
    glide(1550,w/h>=1.3?{yaw:.21,tilt:.194,zoom:1.145}:{yaw:.47,tilt:.52,zoom:.9})
    renderer.shadowMap.needsUpdate=true
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas)
  const ui=new ResizeObserver(measure);ui.observe(hud);ui.observe(status)
  lighting();resize();home()
  function nudge(key){
    if(key==='ArrowRight')state.yaw+=.16
    if(key==='ArrowLeft')state.yaw-=.16
    if(key==='ArrowDown')state.tilt-=.1
    if(key==='ArrowUp')state.tilt+=.1
    orbit(state.yaw,state.tilt)
    glide(210)
  }
  return {home,reset,zoom,toScreen,state,interactive,change,nudge,visit,operate,speaker,finishCount,focusPiece,hqAction:()=>hq?.action(state.hq)}
}
