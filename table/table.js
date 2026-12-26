// Physical components share one scene, camera and light rig throughout a game.
function makeTable(canvas,notify){
  const T=window.THREE,pi=Math.PI,tau=2*pi
  const opts={antialias:true,alpha:false,powerPreference:'high-performance'}
  const context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts)
  const renderer=context?new T.WebGLRenderer({canvas,context,...opts}):softwareTable(canvas)
  canvas.dataset.renderer=context?'WebGL':'Software 3D'
  renderer.setClearColor(0x12100e)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.25,94)
  const cache=new Map(),geo=new Map(),textures=new Map(),interactive=[]
  const get=(m,k,fn)=>{if(!m.has(k))m.set(k,fn());return m.get(k)}
  const env=new T.CubeTexture(Array.from({length:6},(_,i)=>{
    const can=document.createElement('canvas');can.width=can.height=128
    const c=can.getContext('2d'),g=c.createLinearGradient(0,0,0,128)
    g.addColorStop(0,'#f6e4c9');g.addColorStop(.35,'#826d4c');g.addColorStop(.61,'#1b1a1b');g.addColorStop(1,'#413424')
    c.fillStyle=i===2?'#b8b3a5':i===3?'#252928':g;c.fillRect(0,0,128,128)
    c.fillStyle='#fff6ec'
    if(i!==3){for(let j=0;j<3;j++)c.fillRect(14+j*18,1,13,69)}
    return can
  }))
  env.colorSpace=T.SRGBColorSpace;env.needsUpdate=true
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
      const m=new T.MeshPhongMaterial({color:metal||shiny?c.slice(1):c,shininess:metal?55:shiny?43:12,
        specular:metal?0xd9c3a7:shiny?0x776555:0x0d0d0d})
      if(metal||shiny){m.envMap=env;m.combine=T.MixOperation;m.reflectivity=metal?.39:.097}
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
  function face(g,x,y,z,w,d,r,key,make,back=false){
    const geometry=get(geo,['face',w,d,r].join('/'),()=>{
      const f=new T.ShapeGeometry(outline(w,d,r),8)
      const {position,uv}=f.attributes
      for(let k=0;k<position.count;k++)uv.setXY(k,position.getX(k)/w+.5,position.getY(k)/d+.5)
      return f
    })
    const mat=get(cache,'print'+key,()=>new T.MeshPhongMaterial({map:texture(key,make),specular:0x080807,shininess:22}))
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
  const brass='+#c88b35',satin='*#151b1e'
  const sceneBase=group(scene),props=group(scene)
  const surface=group(sceneBase,0,-.21)
  const plank=face(surface,0,0,0,84,68,.1,'wood',Print.wood)
  if(renderer.cpu)plank.geometry=new T.PlaneGeometry(84,68,36,30)
  plank.material.map.wrapS=plank.material.map.wrapT=T.RepeatWrapping
  plank.material.map.repeat.set(4,4)
  shadow(surface,.06,.09,19.45,12.82,.73,.06)
  slab(surface,0,.015,0,19.32,.16,12.92,1.21,'#102720',.05)
  slab(surface,0,.146,0,19.22,.063,12.82,1.17,'#224337',.022)
  face(surface,0,.21,0,19.18,12.78,1.16,'mat',Print.mat)
  scene.add(new T.HemisphereLight(0xfff3de,0xc6ad97,1.35))
  const key=new T.DirectionalLight(0xffebd1,1.61)
  key.position.set(-6.1,11,-4.1);scene.add(key)
  key.castShadow=true
  key.shadow.mapSize.set(2048,2048)
  Object.assign(key.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:.8,far:32})
  key.shadow.normalBias=.009;key.shadow.bias=-.00017;key.shadow.radius=3
  const fill=new T.DirectionalLight(0xbfcfde,.68)
  fill.position.set(4,5,8);scene.add(fill)
  const warm=new T.PointLight(0xffaa56,22,18,1.9)
  warm.position.set(-5,5,-6);scene.add(warm)
  function pawn(parent,x,z,color,size=1){
    const g=group(parent,x,0,z)
    g.scale.setScalar(size)
    shadow(g,.08,.05,1.25,1.24,.89,.5)
    shadow(g,.21,.17,1.35,1.38,.35,.5,.007)
    const lacquer='*'+color
    lathe(g,0,0,0,[[0,.02],[.49,.02],[.55,.06],[.56,.12],[.55,.17],[.49,.2],[.49,.24],[.46,.27],[.42,.28],[.405,.32],[.415,.35],[.377,.38],[.34,.41],[.268,.54],[.221,.71],[.219,.83],[.246,.88],[.312,.901],[.33,.952],[.301,1.006],[.225,1.027],[.154,1.14],[0,1.14]],lacquer,'pawn')
    lathe(g,0,0,0,[[.495,.18],[.51,.19],[.51,.235],[.487,.245]],brass,'ring')
    cylinder(g,0,1.021,0,.275,.04,brass)
    mesh(g,get(geo,'sphere',()=>new T.SphereGeometry(.363,40,26)),lacquer,0,1.352,0)
    return g
  }
  function coin(parent,x,y,z,color=brass,size=1){
    const g=group(parent,x,y,z)
    g.scale.setScalar(size)
    if(!y)shadow(g,.02,.02,1.08,1.05,.68,.5)
    cylinder(g,0,.055,0,.493,.096,color)
    lathe(g,0,0,0,[[.48,.094],[.47,.118],[.442,.137],[.42,.137],[.394,.105]],color,'rim')
    face(g,0,.108,0,.735,.735,.367,'token',()=>Print.print(210,210,'#daa351',({circle,text,rays})=>{
      circle(105,105,94,'#81521e',4);rays(105,105,74,88,45,'#855014',3)
      text('Y',105,109,112,'#724017','Anton')
    }))
    return g
  }
  function card(parent,x,y,z,w,d,angle,front,back='back',depth=.045,shade=true){
    const pivot=group(parent,x,y+depth/2,z,angle)
    if(shade)shadow(parent,x+.023,z+.027,w*1.015,d*1.02,.69,.055,Math.max(.004,y-.007)).rotation.z=angle
    slab(pivot,0,-depth/2,0,w,depth,d,.071,'#ead9b9',Math.min(depth*.27,.016))
    face(pivot,0,depth/2+.002,0,w-.012,d-.012,.069,front.key,front.draw)
    if(back)face(pivot,0,-depth/2-.002,0,w-.012,d-.012,.069,back,()=>Print.card('','hidden'),true)
    return pivot
  }
  function stack(parent,x,z,w,d,qty=12,angle=.1,type='hidden'){
    const g=group(parent,x,.005,z,angle)
    shadow(g,.057,.09,w*1.034,d*1.054,.69,.075)
    slab(g,0,.008,0,w,.046*qty,d,.07,'#cfb899',.014)
    for(let j=1;j<qty;j+=2)slab(g,0,j*.046,0,w+.009,.021,d+.009,.07,'#f9edd1').castShadow=false
    card(g,0,.046*qty+.012,0,w,d,-.027,{key:'deck'+type,draw:()=>Print.card(' ',type)},null,.044,false)
    return g
  }
  function coffee(parent,x,z){
    const g=group(parent,x,0,z,-.45)
    shadow(g,.12,.1,2.5,2.5,.79,.49)
    lathe(g,0,0,0,[[0,.01],[.7,.01],[.76,.1],[.82,.21],[.922,1.28],[.919,1.326],[.878,1.352],[.838,1.33],[.816,1.21],[.715,.22],[0,.22]],'*#f7e6c4','cup')
    cylinder(g,0,1.138,0,.825,.069,'*#2d1008')
    lathe(g,0,0,0,[[.83,1.168],[.82,1.193],[.78,1.179],[.75,1.171]],'#995936','crema')
    const a=mesh(g,get(geo,'handle',()=>new T.TorusGeometry(.417,.099,12,32)), '*#eadcc0',1,.74,0)
    a.scale.y=1.08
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
    pen(f,-1.37,1.33,-.299)
  }
  decor();penOnFolder()
  coffee(props,7.24,-4.32)
  const base=group(scene)
  function gameBox(){
    const g=group(base,-2.64,.008,-.24,-.102)
    shadow(g,.19,.18,6.65,7.75,.64,.033)
    shadow(g,.045,.05,6.29,7.48,.91,.023,.007)
    slab(g,0,.02,0,6.14,1.25,7.31,.106,'#172e2c',.039)
    slab(g,0,.177,0,6.154,.044,7.324,.106,'#bd8540',.01)
    slab(g,0,.31,0,6.245,1.059,7.425,.106,'#0a1b1e',.045)
    face(g,0,1.37,0,6.182,7.366,.071,'cover',Print.cover)
    const spine=face(g,0,.819,3.714,6.14,.938,.018,'spine',()=>Print.print(1092,168,'#14262b',({text,box,flame})=>{
      box(8,8,1076,152,'#d4914c',2)
      text('FOUNDER',519,87,99,'#f9e7bf','Anton','right',480)
      text('KILLER',538,87,99,'#fd552e','Anton','left',403)
      flame(103,82,85,'#fd552e','#14262b');text('W27',986,87,44,'#dfb780')
    }));spine.rotation.x=0
    return g
  }
  const lid=gameBox()
  const drawing=stack(base,2.42,-2.492,2.41,3.375,14,-.125)
  const fan=group(base)
  const fireCard=card(fan,3.45,.079,1.22,2.61,3.655,.152,{key:'coverfire',draw:()=>Print.card('FIRE','fire','MOTION  /  01')},'back',.074)
  const payCard=card(fan,5.69,.18,1.54,2.61,3.655,-.194,{key:'coverpay',draw:()=>Print.card('PAY','pay','MOTION  /  02')},'back',.074)
  const scarlet=pawn(base,4.73,-2.51,'#dc3e22',1.27)
  const cream=pawn(base,5.89,-1.43,'#d6af6e',1.11)
  const onyx=pawn(base,1.426,.49,'#171e27',1.13)
  const coins=group(base)
  for(let k=0;k<4;k++)coin(coins,1.56+.031*k,0.116*k,2.198+.024*k,brass,.94)
  coin(coins,2.34,.01,2.96,brass,.93)
  let live=null,started=performance.now(),animations=[],dealtAt=null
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
      row(front,2.52,front===2?2.25:3.07,.97,-.1)
      for(const dir of [-1,1])for(let j=0;j<side;j++)points.push([dir*5.36,side===1?-.54:-1.86+j*2.96,1.08])
      row(back,-4.19,back===2?2.19:3.28,1.053,.07)
    }
    return points
  }
  function labels(g,player,x,z,k,index){
    const p=group(g,x,0,z)
    p.scale.setScalar(k)
    const display=player.status||'DIRECTOR'
    const accent=player.tone||'#243131'
    const name=player.name.toUpperCase()
    const texkey='seat:'+name+':'+display+':'+accent+':'+Number(!!player.selected)
    const figure=pawn(p,0,0,playerColors[index],.86)
    const plate=group(p,0,.08,.814)
    plate.rotation.x=.29
    slab(plate,0,.002,0,2.217,.19,.861,.069,'#38211a',.038)
    slab(plate,0,.187,0,2.19,.041,.836,.048,brass,.011)
    face(plate,0,.231,0,2.135,.79,.031,texkey,()=>Type.badge(name,display,accent,player.selected))
    shadow(p,0,.855,2.38,.98,.7,.09)
    if(player.choice){
      hit(p,player.choice)
      const halo=mesh(p,get(geo,'ring',()=>new T.RingGeometry(.554,.603,48)),material('+#ffc666'),0,.015,0,false)
      halo.rotation.x=-pi/2
      p.userData.glow=halo;p.userData.lift=figure;p.userData.title=name
    }
    if(player.voted!==null&&player.voted!==undefined){
      const ballot=card(p,.736,.102,-.095,.72,1.032,-.16,{key:'vote'+player.voted,draw:()=>Type.ballot(player.voted)},'back',.04,false)
      ballot.rotation.x=.24
      drop(ballot,1.3,index*58,pi)
    }
    if(player.mark){
      const token=coin(p,-.74,.013,-.14,brass,.65)
      drop(token,1,.08)
    }
  }
  function gameBoard(model){
    dynamic.clear()
    animations=[];interactive.length=0;hover=null
    const mobile=w/h<.86,n=model.players.length
    const board=group(dynamic,0,0,mobile?-.32:-.47)
    board.scale.setScalar(mobile?.906:1)
    shadow(board,.09,.13,7.83,4.77,.71,.057)
    shadow(board,.04,.06,7.63,4.48,.82,.055,.008)
    slab(board,0,.014,0,7.58,.252,4.53,.161,'#472818',.059)
    slab(board,0,.171,0,7.59,.052,4.53,.16,brass,.015)
    slab(board,0,.245,0,7.5,.064,4.45,.127,'#091716',.021)
    face(board,0,.315,0,7.464,4.423,.108,'scoreboard',Type.ledger)
    for(const x of [-3.338,3.338])cylinder(board,x,.323,-1.77,.062,.026,brass)
    for(const side of [0,1]){
      for(let j=0;j<model.score[side];j++){
        const x=(472+j*284-720)/1440*7.464,z=(307+312*side-427)/854*4.423
        const tile=group(board,x,.322,z)
        shadow(tile,.02,.03,1.26,1.33,.75,.03)
        slab(tile,0,.007,0,1.192,.1,1.254,.044,side?'#315947':'#7c2016',.018)
        face(tile,0,.108,0,1.171,1.232,.029,'tile'+side,()=>Type.tile(side))
        if(model.land===side&&j===model.score[side]-1)drop(tile,3,35,pi*2)
      }
    }
    const pts=positions(n,mobile)
    model.players.forEach((info,i)=>labels(dynamic,info,...pts[i],i))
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
        shadow(dynamic,x+.1,.41,size*1.16,size*1.52,.56,.14,.445)
        const hold=group(rack,x,.48,0,-s*.069)
        const a=card(hold,0,.003,0,size,size*1.4,0,item,'back',.056,false)
        a.rotation.order='YXZ'
        a.rotation.x=.302
        drop(a,.66,i*68,item.flip?pi:.27)
        if(item.action){
          hit(hold,item.action);hold.userData.lift=a;hold.userData.defaultY=a.position.y
        }
      }
    }
  }
  function change(view){
    live=view;state.view='play';dynamic.visible=true;base.visible=false
    props.position.x=1.12
    const lastYaw=state.yaw
    if(!state.playing){state.playing=true;dealtAt=performance.now();reset()}
    else if(Math.abs(lastYaw)>.38||state.zoom>1.21||state.zoom<.79)reset()
    started=performance.now();renderer.shadowMap.needsUpdate=true
    gameBoard(view);invalidate()
  }
  function animate(t){
    const still=reduce.matches
    const elapsed=Math.max(0,t-started)
    let busy=false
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
      const q=still?1:T.MathUtils.clamp((elapsed-a.delay)/495,0,1)
      const f=1-Math.pow(1-q,3)
      a.o.rotation.x=a.angle+a.flip*(1-f)
      a.o.position.y=a.y+a.h*(1-f)+.077*Math.sin(q*pi)*Math.max(0,-Math.sin(q*5*pi))
      if(q<1)busy=true
    }
    if(!busy)animations=[]
    for(const o of interactive){
      const it=o.userData.lift
      if(!it||animations.some(a=>a.o===it))continue
      const delta=(o.userData.defaultY||0)+(o===hover?.19:0)-it.position.y
      if(Math.abs(delta)>.002){
        it.position.y+=delta*(still?1:.31)
        busy=true
      }
    }
    if(busy||state.moving)renderer.shadowMap.needsUpdate=true
    state.moving=busy
    return busy
  }
  const state={view:'home',yaw:-.055,tilt:.86,zoom:1,width:0,height:0}
  let w=0,h=0,frame=0,previous=0,drag,hover=null,dynamic=group(scene)
  const reduce=renderer.cpu?{matches:true}:matchMedia('(prefers-reduced-motion: reduce)')
  const v=new T.Vector3(),cursor=new T.Vector2(),ray=new T.Raycaster()
  function updateCamera(){
    const narrow=w/h<.8
    const home=state.view==='home'
    const boardPhone=w/h<.86
    const count=live?.players.length||5
    const playHeight=boardPhone?Math.max(8.85/(w/h),count>6?17.4:13.49):Math.max(11.95,15.8/(w/h))
    const room=home?(narrow?Math.max(13.3,8.2/(w/h)):Math.max(10.6,15.35/(w/h))):playHeight
    const d=room/(2*Math.tan(camera.fov*pi/360))*state.zoom
    const drift=home&&!reduce.matches?Math.pow(Math.max(0,1-(performance.now()-started)/1280),3):0
    const a=state.tilt-drift*.26,ang=state.yaw+.43*drift
    const centerY=home?.55:.1,centerZ=home?(narrow?.25:.64):(boardPhone?1.21:.82)
    camera.position.set(d*Math.cos(a)*Math.sin(ang),centerY+d*Math.sin(a),centerZ+d*Math.cos(a)*Math.cos(ang))
    camera.lookAt(0,centerY,centerZ)
    camera.updateMatrixWorld()
  }
  function draw(t){
    frame=0
    updateCamera()
    const playing=animate(t)
    renderer.render(scene,camera)
    if(playing||(state.view==='home'&&!reduce.matches&&t-started<1300))invalidate()
  }
  function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    const mobile=w/h<.8
    lid.position.set(mobile?-.29:-2.64,.008,mobile?-2.02:-.24)
    lid.scale.setScalar(mobile?.938:1)
    drawing.position.set(mobile?4.34:2.42,.006,mobile?-3.26:-2.492)
    scarlet.position.set(mobile?-2.67:4.73,0,mobile?2.15:-2.51)
    cream.position.set(mobile?3.07:5.93,0,mobile?.22:-1.55)
    onyx.position.set(mobile?-1.63:1.36,0,mobile?1.99:.49)
    fan.scale.setScalar(mobile?.79:1)
    fan.position.set(mobile?-2.62:0,0,mobile?2:0)
    coins.position.set(mobile?-4.21:0,0,mobile?1.41:0)
    renderer.shadowMap.needsUpdate=true
    camera.aspect=w/h;camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.8,window.devicePixelRatio||1,2030/w))
    renderer.setSize(w,h,false)
    state.width=w;state.height=h
    if(live)gameBoard(live)
    invalidate()
  }
  function toScreen(obj){
    obj.getWorldPosition(v);v.project(camera)
    return [(v.x+1)*w/2,(1-v.y)*h/2]
  }
  function pick(e){
    const r=canvas.getBoundingClientRect()
    cursor.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
    ray.setFromCamera(cursor,camera)
    for(const hit of ray.intersectObjects(interactive,true)){
      let p=hit.object
      while(p&&!p.userData.do)p=p.parent
      if(p)return p
    }
  }
  const fingers=new Map()
  const gap=()=>{const [p,q]=[...fingers.values()];return Math.hypot(q.x-p.x,q.y-p.y)||1}
  canvas.onpointerdown=e=>{
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    drag={x:e.clientX,y:e.clientY,a:state.yaw,t:state.tilt,moved:false}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointerup=e=>{
    fingers.delete(e.pointerId)
    const tap=drag&&!drag.moved&&!fingers.size
    drag=null
    if(tap){const item=pick(e);if(item)notify(item.userData.do)}
  }
  canvas.onpointerleave=()=>{hover=null;invalidate()}
  canvas.onpointercancel=e=>{fingers.delete(e.pointerId);drag=null}
  canvas.onpointermove=e=>{
    if(fingers.has(e.pointerId)){
      const old=fingers.size===2?gap():0
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(old){drag=null;zoom(old/gap());return}
    }
    if(drag){
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      if(Math.hypot(x,y)>5)drag.moved=true
      if(drag.moved){
        state.yaw=drag.a-x/w*2.45
        state.tilt=T.MathUtils.clamp(drag.t+y/h*1.68,.36,1.545)
        invalidate()
      }
    }else{
      const next=pick(e)
      if(hover!==next){hover=next;canvas.style.cursor=next?'pointer':'grab';invalidate()}
    }
  }
  function zoom(d){state.zoom=T.MathUtils.clamp(state.zoom*d,.53,1.32);invalidate()}
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.sign(e.deltaY)*.072))}
  function reset(){
    const home=state.view==='home'
    state.yaw=home?-.055:0
    state.tilt=home?.86:1.032
    state.zoom=1;invalidate()
  }
  function hit(o,action){o.userData.do=action;interactive.push(o);return o}
  function home(){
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
    renderer.shadowMap.needsUpdate=true
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas)
  resize();home()
  function nudge(key){
    if(key==='ArrowRight')state.yaw+=.16
    if(key==='ArrowLeft')state.yaw-=.16
    if(key==='ArrowDown')state.tilt=Math.max(.36,state.tilt-.1)
    if(key==='ArrowUp')state.tilt=Math.min(1.545,state.tilt+.1)
    invalidate()
  }
  return {home,reset,zoom,toScreen,state,interactive,change,nudge}
}