/* Interactive boardroom. All five pixel portraits are rebuilt in depth using
   a surface mesh with raised frames, noses and hair. One pick target per seat. */
const Room=(()=>{
  let renderer,active,unavailable=false
  function stop(){if(active)active();active=null}
  function profile(T,id){
    const {colors,pixels}=Profiles[id],pos=[],norm=[],rgb=[]
    const palette=colors.map(c=>new T.Color(c))
    const darker=new T.Color(['#252438','#e6d4a4','#231e2d','#702e34','#443535'][id])
    const dz=.056,depth=[]
    for(let y=0;y<36;y++){
      const row=[]
      for(let x=0;x<33;x++){
        if(pixels[y][x]==='.'){row.push(0);continue}
        const hair=y<15||palette[parseInt(pixels[y][x],36)].r<.09
        const center=[19,13,19,13,19][id]
        const distance=Math.abs(x-center)
        const z=9-Math.floor(Math.max(0,Math.abs(x-16)-7)*.53)-Math.floor(Math.max(0,Math.abs(y-19)-10)*.65)
        row.push(Math.max(3,z+(hair?1:0)+(y>=21&&y<=25&&distance<2?2:0)+(y<14?1:0)))
      }
      depth.push(row)
    }
    function face(a,b,c,d,n,tint){
      for(const v of [a,b,c,a,c,d]){
        pos.push((v[0]-16.5)*dz,(18-v[1])*dz,v[2]*dz)
        norm.push(...n)
        rgb.push(tint.r,tint.g,tint.b)
      }
    }
    for(let y=0;y<36;y++)for(let x=0;x<33;x++){
      const z=depth[y][x]
      if(!z)continue
      const tint=palette[parseInt(pixels[y][x],36)],l=x,r=x+1,t=y,b=y+1
      const back=-Math.min(z,8)
      face([l,t,z],[l,b,z],[r,b,z],[r,t,z],[0,0,1],tint)
      face([l,t,back],[r,t,back],[r,b,back],[l,b,back],[0,0,-1],darker)
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
        const next=depth[y+dy]?.[x+dx]||0
        if(next>=z)continue
        const a=dx===1?r:l,aa=dy?r:a,bb=dy===1?b:t,bc=dx?b:bb
        const n=[dx,-dy,0]
        face([a,bb,next],[aa,bc,next],[aa,bc,z],[a,bb,z],n,tint)
        if(!next)face([a,bb,back],[aa,bc,back],[aa,bc,0],[a,bb,0],n,darker)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    return geo
  }
  function mount(el,entries,mode,select){
    stop()
    if(!window.THREE||unavailable)return false
    const T=window.THREE
    try{
      if(!renderer)renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'})
    }catch{unavailable=true;return false}
    renderer.setClearColor(0x321c27)
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate=false
    renderer.shadowMap.needsUpdate=true
    const canvas=renderer.domElement
    canvas.setAttribute('aria-hidden','true')
    el.prepend(canvas)
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,2,.15,80)
    const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
    const group=parent=>{const g=new T.Group();parent.add(g);return g}
    const cube=new T.BoxGeometry(1,1,1)
    const mats=new Map(),parts=new Map(),texs=[]
    let seed=912
    function random(){seed=seed*16807%2147483647;return seed/2147483647}
    function material(color){
      if(typeof color!=='string')return color
      if(!mats.has(color))mats.set(color,color[0]==='!'?new T.MeshBasicMaterial({color:color.slice(1)}):new T.MeshStandardMaterial({color,roughness:.76}))
      return mats.get(color)
    }
    function mesh(par,geo,mat,x,y,z,lit=true){
      const a=new T.Mesh(geo,material(mat))
      a.position.set(x,y,z);a.castShadow=a.receiveShadow=lit;par.add(a)
      return a
    }
    function box(par,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
      const a=new T.Object3D()
      a.position.set(x,y,z);a.rotation.set(rx,ry,rz);a.scale.set(w,h,d);a.updateMatrix()
      if(!parts.has(par))parts.set(par,[[],[]])
      parts.get(par)[c[0]==='!'?1:0].push([a.matrix,new T.Color(c[0]==='!'?c.slice(1):c)])
    }
    function build(){
      for(const [parent,layers] of parts)layers.forEach((arr,idx)=>{
        if(!arr.length)return
        const batch=new T.InstancedMesh(cube,material(idx?'!#ffffff':'#ffffff'),arr.length)
        arr.forEach(([mat,c],k)=>{batch.setMatrixAt(k,mat);batch.setColorAt(k,c)})
        batch.castShadow=batch.receiveShadow=!idx&&parent!==sky
        batch.frustumCulled=false
        parent.add(batch)
      })
    }
    function cyl(par,x,y,z,r,h,c,N=24){
      return mesh(par,new T.CylinderGeometry(r,r,h,N),c,x,y,z)
    }
    const sky=group(scene)
    const gradient=document.createElement('canvas')
    gradient.width=4;gradient.height=256
    const ctx=gradient.getContext('2d')
    const colors=ctx.createLinearGradient(0,0,0,256)
    for(const [p,c] of [[0,'#20203e'],[.34,'#7a4356'],[.55,'#fc7740'],[.7,'#ffc276'],[1,'#8e3944']])colors.addColorStop(p,c)
    ctx.fillStyle=colors;ctx.fillRect(0,0,4,256)
    const map=new T.CanvasTexture(gradient);map.colorSpace=T.SRGBColorSpace;texs.push(map)
    mesh(sky,new T.PlaneGeometry(90,28),new T.MeshBasicMaterial({map}),0,3,-26,false)
    mesh(sky,new T.CircleGeometry(1.98,64),'!#ffedb2',5,1.2,-22,false)
    for(let j=0;j<42;j++){
      const x=(j%21-10)*1.92+random(),y=random()*3.25-1.4,z=j<21?-18:-12
      const w=1.02+random()*1.5,shade=j<21?'!#b65545':'!#643444'
      box(sky,x,y-5,z,w,10,1.3,shade)
      box(sky,x,y+.23,z,w*.68,.46,1,shade)
      if(j%3===0)box(sky,x,y+.67,z,.045,1.3,.05,shade)
      for(let k=0;k<4;k++)for(let l=0;l<9;l++){
        if(random()<.52)box(sky,x+w*(k-1.5)*.215,y-.36-l*.47,z+.66,w*.137,.136,.035,random()>.22?'!#f1824d':'!#ffcc73')
      }
    }
    for(let i=-4;i<=4;i++){
      box(sky,2.1+i*4.2,3,-5.45,.14,13,.29,'#241c27')
      box(sky,2+i*4.2,3,-5.32,.027,13,.02,'!#ea7642')
    }
    for(let y=3.62;y<11;y+=.45)box(sky,0,y,-5.27,38,.065,.46,'#251d26',-.36)
    box(sky,0,-1.1,-5.42,38,2,.4,'#1f1d29')
    box(sky,0,-.08,-5.12,38,.12,.6,'#5e3d37')
    for(const sign of [-1,1]){
      box(sky,sign*10.65,2,-4.9,6.5,13,.63,'#392932')
      for(let k=0;k<13;k++)box(sky,sign*(7.52+k*.32),2,-4.5,.16,11,.2,'#6b4138')
      for(let j=0;j<1;j++){
        box(sky,sign*6.39,.25,-4.54,1.35,.58,.61,'#5d433e')
        for(let m=0;m<11;m++){
          const h=.68+random()*1.24
          box(sky,sign*(6.38+random()-.5),.57+h/2,-4.52+random()*.5,.16,h,.22,['#375746','#1f4134','#56703a'][m%3],random()-.5,0,random()-.5)
        }
      }
    }
    const light=new T.HemisphereLight(0xfff0dc,0xc69f91,1.64)
    scene.add(light)
    const sun=new T.DirectionalLight(0xffb073,2.4)
    sun.position.set(4,7,-3)
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
    Object.assign(sun.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.5,far:25})
    sun.shadow.normalBias=.017;sun.shadow.bias=-.00035;sun.shadow.radius=3
    scene.add(sun)
    const front=new T.DirectionalLight(0xffedde,1.62)
    front.position.set(-3,5,7);scene.add(front)
    // The oak apron and pedestal close off the lower view on tall displays.
    box(sky,0,-1.36,0,42,.28,26,'#39292c')
    box(sky,0,-.72,-4.98,39,1.37,.38,'#36272b')
    const table=group(scene)
    function tabletop(y,thick,rad,color){
      const a=cyl(table,0,y,0,rad,thick,color,80)
      a.scale.z=.606
      return a
    }
    tabletop(-.8,.88,3.57,'#281f22')
    tabletop(-.36,.52,4.55,'#3d272a')
    tabletop(-.109,.08,4.58,'#e29052')
    tabletop(-.04,.12,4.63,'#995038')
    tabletop(.017,.014,4.47,'#4c3030')
    tabletop(.027,.018,4.43,'#8a4c34')
    tabletop(.041,.018,4.25,'#452c29')
    tabletop(.052,.013,4.2,'#26403a')
    // A chip on a presentation plinth. The edge and traces echo the 3D ballot.
    const chip=group(table)
    chip.position.set(0,.08,.7);chip.rotation.y=-.15
    box(chip,0,.035,0,1.72,.09,1.14,'#1c1e26')
    box(chip,0,.105,0,1.59,.07,.99,'#336954')
    box(chip,0,.182,0,.7,.1,.7,'#151b1c')
    box(chip,0,.236,0,.43,.023,.43,'#acb8b1')
    for(let i=0;i<12;i++){
      box(chip,(i-5.5)*.1,.11,.53,.07,.032,.13,'#e6ac3d')
      if(i%2)for(const s of [-1,1])box(chip,s*.563,.156,(i-6)*.071,.205,.048,.108,'#172222')
    }
    const shade=document.createElement('canvas')
    shade.width=shade.height=96
    const sc=shade.getContext('2d'),radial=sc.createRadialGradient(48,48,3,48,48,48)
    radial.addColorStop(0,'rgba(0,0,0,.74)');radial.addColorStop(.42,'rgba(0,0,0,.45)');radial.addColorStop(1,'rgba(0,0,0,0)')
    sc.fillStyle=radial;sc.fillRect(0,0,96,96)
    const shadeMap=new T.CanvasTexture(shade);texs.push(shadeMap)
    const ao=new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false})
    function contact(g,x,z,w,d,y=.068){
      const o=mesh(g,new T.PlaneGeometry(w,d),ao,x,y,z,false)
      o.rotation.x=-Math.PI/2
    }
    contact(table,0,.68,3.37,2.19)
    for(const x of [-.7,.7])for(let k=0;k<4;k++)box(chip,x,.142,(k-1.5)*.17,.033,.026,.099,'#d5b866')
    for(let k=0;k<5;k++)box(chip,-.25+k*.12,.18,.41,.071,.017,.026,'!#aafa88')
    const people=[],targets=[],buttons=Array.from(el.querySelectorAll('.seat'))
    const skin=['#e89c6a','#f2b180','#b36a4b','#f4b591','#cc8051']
    const shirt=['#ac4028','#32466a','#362f54','#822932','#25504b']
    const headMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    for(const [j,entry] of entries.entries()){
      const i=entry.i,g=group(scene),head=group(g)
      contact(g,0,1.32,2.27,1.2,.077)
      const chair='#201c26'
      box(g,0,.51,-.45,1.82,1.85,.36,chair)
      box(g,0,1.37,-.45,1.55,.35,.36,chair)
      box(g,0,-.39,0,1.67,.18,1.4,chair)
      box(g,0,.12,0,1.29,1.25,.69,shirt[i])
      box(g,0,.66,0,.56,.61,.52,skin[i])
      box(g,0,.41,.34,.53,.58,.045,i===2?'#2e2539':'#fff1da')
      if(i===1||i===4)box(g,0,.36,.385,.17,.58,.055,'#bf4231')
      for(const side of [-1,1]){
        box(g,side*.4,.42,.39,.34,.765,.068,shirt[i],0,0,-side*.45)
        box(g,side*.748,.3,.226,.419,.76,.54,shirt[i],-.3,0,side*.16)
        box(g,side*.718,.22,.76,.405,.32,.84,shirt[i],.1,side*.15)
        box(g,side*.653,.192,1.195,.36,.258,.29,skin[i])
        box(g,side*.53,.296,1.16,.166,.132,.22,skin[i])
      }
      head.position.set(0,1.625,.12)
      mesh(head,profile(T,i),headMat,0,0,0)
      const target=mesh(g,new T.BoxGeometry(1.86,2.44,1.22),new T.MeshBasicMaterial({visible:false}),0,1.29,.17,false)
      target.userData.j=j;targets.push(target)
      box(g,0,.082,1.34,.91,.022,.62,'#f6e1bb',0,j%2?.12:-.03)
      for(let k=0;k<4;k++)box(g,0,.097,1.18+k*.08,.72,.009,.019,'#85796b')
      if(j%2===0){
        contact(g,-.883,1.415,.81,.74,.08)
        cyl(g,-.883,.317,1.415,.187,.48,'#e15123')
        cyl(g,-.883,.56,1.415,.158,.01,'#391e18')
        mesh(g,new T.TorusGeometry(.137,.035,8,16),'#e15123',-1.073,.33,1.415)
      }else{
        box(g,.49,.108,1.62,.09,.075,.68,'#f7ad26',0,-1.19)
      }
      people.push({g,head,button:buttons[j],entry})
    }
    build()
    let w=1,h=1,narrow=false,dist=10,elev=3.6,focus=-1,orbit=0,turn=0,drag=null,over=-1
    let frame=0,last=0
    const pointer=new T.Vector2(),ray=new T.Raycaster(),v=new T.Vector3()
    function resize(){
      w=el.clientWidth;h=el.clientHeight
      if(!w||!h)return
      cam.aspect=w/h
      narrow=cam.aspect<1.26
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65,1700/w))
      renderer.setSize(w,h,false)
      dist=narrow?10:10.6
      elev=narrow?6.1:3.42
      const targetWidth=narrow?8.45:11.82
      const vertical=Math.max(narrow?6.8:4.35,targetWidth/cam.aspect)
      cam.fov=360/Math.PI*Math.atan(vertical/(2*Math.hypot(dist,elev-1.1)))
      cam.updateProjectionMatrix()
      people.forEach(({g},j)=>{
        const x=narrow?[-2.7,-1.26,1.26,2.7]:[-3.82,-1.39,1.39,3.82]
        const z=narrow?[.55,-2.57,-2.57,.55]:[-1.14,-2.45,-2.45,-1.14]
        g.position.set(x[j],0,z[j]);g.rotation.y=-x[j]*(narrow?.243:.134)
        g.scale.setScalar(narrow?.89:1)
      })
      table.scale.x=narrow?.829:1
      table.scale.z=narrow?1.12:1
      renderer.shadowMap.needsUpdate=true
      render(performance.now(),true)
    }
    function render(t,force){
      if(!force&&t-last<40)return
      last=t
      turn=motion?turn+(orbit-turn)*.16:orbit
      cam.position.set(Math.sin(turn)*dist,elev,Math.cos(turn)*dist)
      cam.lookAt(0,narrow?.94:.96,0);cam.updateMatrixWorld()
      people.forEach(({g,head,button},j)=>{
        const chosen=focus===j||over===j
        head.rotation.y=-g.rotation.y*.44+turn*.69+(motion?.06*Math.sin(t*.0012+j*3):0)
        head.rotation.x=(narrow?-.24:-.065)+(motion?.033*Math.cos(t*.002+j):0)
        const y=1.625+(motion?.023*Math.sin(t*.002+j*4):0)+(chosen?.085:0)
        head.position.y+=(y-head.position.y)*(motion?.19:1)
        g.updateMatrixWorld()
        v.set(0,.23,.96).applyMatrix4(g.matrixWorld).project(cam)
        const col=(v.x*.5+.5)*w
        const mid=w*.5
        const gap=Math.min(46,w*.102)
        const x=narrow&&j===1?Math.min(mid-gap,col):narrow&&j===2?Math.max(mid+gap,col):col
        button.style.left=Math.max(gap,Math.min(w-gap,x))+'px'
        button.style.top=((-v.y*.5+.5)*h)+'px'
        button.classList.toggle('chosen',chosen)
      })
      renderer.render(scene,cam)
    }
    function animate(t){
      if(!document.hidden&&motion&&!document.querySelector('dialog[open]'))render(t)
      if(motion)frame=requestAnimationFrame(animate)
    }
    function at(e){
      const r=canvas.getBoundingClientRect()
      pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
      ray.setFromCamera(pointer,cam)
      return ray.intersectObjects(targets,false)[0]?.object.userData.j??-1
    }
    function activate(j){
      if(j<0||buttons[j].disabled)return
      focus=j;render(performance.now(),true)
      select(entries[j].i)
    }
    buttons.forEach((b,j)=>{b.onclick=()=>activate(j);b.onfocus=()=>{focus=j};b.onblur=()=>{focus=-1}})
    canvas.onpointerdown=e=>{
      drag={x:e.clientX,y:e.clientY,start:orbit,moved:false}
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(drag){
        const x=e.clientX-drag.x
        if(Math.abs(x)>5)drag.moved=true
        if(drag.moved){
          const limit=narrow?.147:.28
          orbit=T.MathUtils.clamp(drag.start-x/w*.9,-limit,limit)
          if(!motion)render(performance.now(),true)
        }
      }else{
        over=at(e)
        canvas.style.cursor=over>=0&&!buttons[over].disabled?'pointer':'grab'
      }
    }
    canvas.onpointerleave=()=>{over=-1}
    canvas.onpointerup=e=>{
      const tap=drag&&!drag.moved&&Math.abs(e.clientY-drag.y)<9
      drag=null
      if(tap)activate(at(e))
    }
    canvas.onpointercancel=()=>{drag=null}
    const observer=new ResizeObserver(resize)
    observer.observe(el);resize()
    if(motion)frame=requestAnimationFrame(animate)
    active=()=>{
      observer.disconnect();cancelAnimationFrame(frame)
      canvas.onpointermove=canvas.onpointerdown=canvas.onpointerup=canvas.onpointerleave=canvas.onpointercancel=null
      canvas.remove()
      const freed=new Set()
      scene.traverse(o=>{
        for(const a of [o.geometry,o.material,o.isInstancedMesh?o:null]){
          if(a&&!freed.has(a)){freed.add(a);a.dispose()}
        }
      })
      texs.forEach(t=>t.dispose())
      sun.shadow.dispose()
    }
    return true
  }
  return {mount,stop}
})()