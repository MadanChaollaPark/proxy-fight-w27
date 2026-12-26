/* The security pass is extruded geometry with a procedural two-sided print.
   One renderer is reused. Canvas fallback also works without WebGL. */
const Badge=(()=>{
  const portraits=new Image()
  portraits.src=location.protocol==='file:'?'data:image/png;base64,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':'assets/directors.png'
  const quiet=matchMedia('(prefers-reduced-motion: reduce)')
  let renderer,frame,dispose,disabled=false,active=null
  function paint(data,back){
    const {id,name,role}=data
    const c=document.createElement('canvas')
    c.width=600;c.height=860
    const ctx=c.getContext('2d')
    const ink='#171718',paper='#f7eccf',color=role?'#aeec80':'#ff5a29'
    const rect=(x,y,w,h,s)=>{ctx.fillStyle=s;ctx.fillRect(x,y,w,h)}
    const txt=(str,x,y,size,font,fill=ink,align='left',max=525)=>{
      ctx.fillStyle=fill;ctx.font=size+'px '+font;ctx.textAlign=align;ctx.fillText(str,x,y,max)
    }
    rect(0,0,600,860,paper)
    rect(0,0,600,126,ink)
    rect(0,111,600,15,back?color:'#fc5725')
    txt('W27',34,78,34,'Plex',paper)
    txt('0'+(id+1),565,78,34,'Plex',paper,'right')
    if(!back){
      ctx.imageSmoothingEnabled=false
      rect(91,159,418,418,ink)
      if(portraits.naturalWidth)ctx.drawImage(portraits,id*48,0,48,48,96,164,408,408)
      txt(name.toUpperCase(),300,686,99,'Anton',ink,'center',520)
      txt(Board.people[id][1].toUpperCase(),300,738,31,'Plex',ink,'center')
    }else{
      rect(0,126,600,624,color)
      txt('SECRET FACTION',300,217,35,'Plex',ink,'center')
      const glyph=role?['00011000','01111110','11011000','01111100','00011011','01111110','00011000']:['00010000','00011000','01011101','11111111','11101111','11000110','01111100']
      glyph.forEach((row,y)=>[...row].forEach((v,x)=>{if(+v)rect(164+x*34,267+y*34,34,34,ink)}))
      txt(role?'FOUNDER':'FASCIST',300,639,114,'Anton',ink,'center')
      txt(role?'KEEP THE CEO':'REMOVE THE CEO',300,705,34,'Plex',ink,'center')
    }
    for(let i=38;i<558;){
      const width=3+((i+id)*13)%8
      rect(i,773,width,53,ink)
      i+=width+4+(i%6)
    }
    return c
  }
  function stop(){
    active=null
    cancelAnimationFrame(frame)
    if(dispose)dispose()
    dispose=null
  }
  async function mount(host,info,onReveal){
    stop()
    active=host
    await Promise.all([document.fonts.load('40px Anton'),document.fonts.load('30px Plex'),portraits.decode()]).catch(()=>{})
    if(active!==host||!host.isConnected)return
    const front=paint(info,false),back=paint(info,true)
    let flipped=false,turn=0,dx=0,dy=0
    const fallback=()=>{
      host.replaceChildren(flipped?back:front)
      host.classList.add('flat')
      host.onclick=()=>{if(flipped)return;flipped=true;host.replaceChildren(back);onReveal()}
    }
    if(disabled||!window.THREE)return fallback()
    const T=window.THREE
    try{
      if(!renderer)renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
    }catch{disabled=true;return fallback()}
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,0.1,30)
    camera.position.z=9.7
    renderer.setSize(800,800,false)
    const group=new T.Group()
    scene.add(group)
    function shape(w,h,r){
      const a=w/2,b=h/2
      const s=new T.Shape()
      s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
      s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b)
      s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
      return s
    }
    function add(geom,mat,x=0,y=0,z=0){
      const m=new T.Mesh(geom,mat)
      m.position.set(x,y,z)
      group.add(m)
      return m
    }
    const rim=new T.MeshPhongMaterial({color:0xcfc8b2,shininess:24})
    const steel=new T.MeshPhongMaterial({color:0x666462,specular:0x777666,shininess:48})
    const plastic=new T.MeshPhongMaterial({color:0x171819,shininess:14})
    add(new T.ExtrudeGeometry(shape(3,4.3,.15),{depth:.078,bevelSize:.028,bevelThickness:.025,bevelSegments:4}),rim,0,-.1,-.039)
    ;[front,back].forEach((canvas,j)=>{
      const tex=new T.CanvasTexture(canvas)
      tex.colorSpace=T.SRGBColorSpace
      tex.anisotropy=4
      const m=new T.MeshPhongMaterial({map:tex,specular:0x24221c,shininess:28})
      const g=new T.ShapeGeometry(shape(3,4.3,.15))
      const {position,uv}=g.attributes
      for(let k=0;k<position.count;k++)uv.setXY(k,position.getX(k)/3+.5,position.getY(k)/4.3+.5)
      add(g,m,0,-.1,j?-.066:.066).rotation.y=j*Math.PI
    })
    add(new T.BoxGeometry(.57,.24,.19),plastic,0,1.79)
    add(new T.BoxGeometry(.371,.68,.25),steel,0,2.015)
    add(new T.BoxGeometry(.48,.18,.34),steel,0,2.225)
    add(new T.BoxGeometry(.297,.32,.275),plastic,0,2.41)
    const pin=add(new T.CylinderGeometry(.088,.088,.29,20),steel,0,1.9)
    pin.rotation.x=Math.PI/2
    scene.add(new T.AmbientLight(0xfff7eb,1.89))
    const key=new T.DirectionalLight(0xfff9ed,1.72)
    key.position.set(2,1,4);scene.add(key)
    const edge=new T.DirectionalLight(0xff9065,2.8)
    edge.position.set(-4,1,-1);scene.add(edge)
    host.replaceChildren(renderer.domElement)
    let last=0
    function draw(t){
      if(host!==active)return
      if(t-last<30&&!quiet.matches){frame=requestAnimationFrame(draw);return}
      last=t
      const idle=quiet.matches?0:1
      turn=quiet.matches?Number(flipped):turn+(Number(flipped)-turn)*.21
      group.rotation.order='ZXY'
      group.rotation.y=turn*Math.PI+idle*(.13*Math.sin(t/1050)+dx*.42)
      group.rotation.x=idle*(-.045+dy*.37+.038*Math.cos(t/880))
      group.rotation.z=idle*(.06+Math.sin(t/1100)*.049)
      renderer.render(scene,camera)
      if(!quiet.matches)frame=requestAnimationFrame(draw)
    }
    host.onpointermove=e=>{
      const r=host.getBoundingClientRect()
      dx=(e.clientX-r.left)/r.width-.5;dy=(e.clientY-r.top)/r.height-.5
    }
    host.onpointerleave=()=>dx=dy=0
    host.onclick=()=>{
      if(flipped)return
      flipped=true
      onReveal()
      if(quiet.matches)draw(0)
    }
    dispose=()=>{
      group.children.forEach(m=>{m.geometry.dispose();m.material.map?.dispose();m.material.dispose()})
      renderer.domElement.remove()
    }
    draw(performance.now())
  }
  // A pair of physical 3.5-inch ballot disks. HTML buttons above the canvas
  // supply focus targets and a readable fallback when acceleration is disabled.
  function disks(host){
    stop()
    if(!host||disabled||!window.THREE)return
    active=host
    const T=window.THREE
    try{
      if(!renderer)renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
    }catch{disabled=true;return}
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,2,0.1,30)
    camera.position.z=10
    const buttons=[...host.querySelectorAll('button')]
    const groups=[]
    const width=Math.min(1512,Math.max(750,Math.round(host.clientWidth*2)))
    renderer.setSize(width,Math.round(width/2),false)
    const rubber=new T.MeshPhongMaterial({color:0x191b1c,specular:0x404044,shininess:32})
    const steel=new T.MeshPhongMaterial({color:0xb6b8b4,specular:0xfefcfc,shininess:55})
    const black=new T.MeshPhongMaterial({color:0x0e0d0d,shininess:4})
    function decal(isPay){
      const c=document.createElement('canvas')
      c.width=800;c.height=460
      const ctx=c.getContext('2d')
      const ink=isPay?'#142a14':'#2c130b'
      const color=isPay?'#c6f599':'#ff7547'
      ctx.fillStyle=color
      ctx.fillRect(0,0,800,460)
      ctx.fillStyle=ink
      ctx.textAlign='center'
      ctx.font='35px Plex'
      ctx.fillText('BOARD  /  '+(isPay?'PAY–02':'FIRE–01'),400,63)
      ctx.fillRect(35,92,730,4)
      ctx.font='136px Anton'
      ctx.fillText(isPay?'APPROVE PAY':'FIRE JENSEN',400,286,723)
      ctx.fillRect(35,336,730,4)
      ctx.font='42px Plex'
      ctx.fillText((isPay?4:7)+' VOTES NEEDED',400,415)
      const pix=ctx.getImageData(0,0,c.width,c.height)
      for(let k=0;k<pix.data.length;k+=4){
        const delta=Math.random()*22-11
        for(let j=0;j<3;j++)pix.data[k+j]+=delta
      }
      ctx.putImageData(pix,0,0)
      const tex=new T.CanvasTexture(c)
      tex.colorSpace=T.SRGBColorSpace
      tex.anisotropy=4
      return new T.MeshPhongMaterial({map:tex,shininess:10,specular:0x111111})
    }
    for(let i=0;i<2;i++){
      const group=new T.Group()
      group.position.x=i?2:-2
      group.rotation.z=i?-.04:.04
      group.rotation.x=-.11
      scene.add(group);groups.push(group)
      function add(geo,mat,x,y,z){
        const o=new T.Mesh(geo,mat)
        o.position.set(x,y,z);group.add(o);return o
      }
      function box(x,y,z,w,h,d,m){return add(new T.BoxGeometry(w,h,d),m,x,y,z)}
      const body=new T.Shape()
      body.moveTo(-1.68,1.7);body.lineTo(1.38,1.7)
      body.lineTo(1.68,1.4);body.lineTo(1.68,-1.7);body.lineTo(-1.68,-1.7);body.closePath()
      const mat=new T.MeshPhongMaterial({color:i?0x86c659:0xe94b1d,specular:0x393330,shininess:24})
      add(new T.ExtrudeGeometry(body,{depth:.116,bevelThickness:.042,bevelSize:.042,bevelSegments:4}),mat,0,0,-.058)
      box(0,-.577,.105,2.95,1.95,.014,rubber)
      box(0,-.577,.118,2.927,1.93,.014,mat)
      add(new T.PlaneGeometry(2.826,1.78),decal(i),0,-.56,.132)
      box(-.085,1.142,.106,2.41,1.15,.016,rubber)
      box(.045,1.145,.122,1.84,1.13,.03,steel)
      box(.538,1.116,.14,.426,.89,.021,black)
      box(-.352,1.182,.14,.721,.036,.012,rubber)
      for(let j=0;j<8;j++)box(-.676+.082*j,.947,.14,.026,.16,.01,rubber)
      for(const x of [-1.57,1.57]){
        box(x,-1.418,.105,.146,.205,.018,black)
        box(x*.931,1.229,.125,.159,.047,.011,rubber)
        box(x*.931,1.326,.125,.159,.047,.011,rubber)
        const screw=add(new T.CylinderGeometry(.047,.047,.025,12),rubber,x,.56,.11)
        screw.rotation.x=Math.PI/2
      }
    }
    scene.add(new T.AmbientLight(0xfff8ed,1.76))
    const key=new T.DirectionalLight(0xfffcf7,1.8)
    key.position.set(-3,4,6);scene.add(key)
    const edge=new T.DirectionalLight(0xffbe9a,2.4)
    edge.position.set(4,-1,-2);scene.add(edge)
    host.prepend(renderer.domElement)
    host.classList.add('disks')
    const tilt=buttons.map(()=>({x:0,y:0,z:0}))
    let running=false
    function draw(){
      if(host!==active)return
      let moving=false
      for(let i=0;i<2;i++){
        const g=groups[i],t=tilt[i]
        const ease=quiet.matches?1:.19
        const dz=t.z-g.position.z,dx=t.x-.11-g.rotation.x,dy=t.y-g.rotation.y
        g.position.z+=dz*ease;g.rotation.x+=dx*ease;g.rotation.y+=dy*ease
        if(Math.abs(dz)+Math.abs(dx)+Math.abs(dy)>.002)moving=true
      }
      renderer.render(scene,camera)
      running=moving&&!quiet.matches
      if(running)frame=requestAnimationFrame(draw)
    }
    buttons.forEach((btn,i)=>{
      const set=(x,y,z)=>{tilt[i]={x,y,z};if(!running)draw()}
      btn.onpointermove=e=>{
        if(e.pointerType==='touch'||quiet.matches)return
        const r=btn.getBoundingClientRect()
        set(((e.clientY-r.top)/r.height-.5)*.48,((e.clientX-r.left)/r.width-.5)*.48,.57)
      }
      btn.onfocus=()=>{if(!quiet.matches)set(.07,0,.44)}
      btn.onpointerleave=btn.onblur=()=>set(0,0,0)
    })
    dispose=()=>{
      scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}})
      renderer.domElement.remove()
    }
    draw()
  }
  return {mount,stop,disks}
})()