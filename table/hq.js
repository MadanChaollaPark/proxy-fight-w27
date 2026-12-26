// The three displays share the board's scene and camera. Nothing here reads
// roles, ballots or the motion deck. All messages are fictional game props.
function makeHQ({T,root,walls,group,mesh,box,slab,cylinder,texture,face,shadow,brass,cpu}){
  const {print}=Print,pi=Math.PI,tau=pi*2
  const ink='#0b1c1c',walnut='#41251c',gold='#f2c481',ivory='#ffedc6'
  const targets=[],rotors=[],nightLights=[]
  let night=false,boost=false,message=0,spinStart=null
  const glowing=color=>new T.MeshBasicMaterial({color})
  function picture(g,x,y,z,w,h,key,draw,lit=true,r=.01){
    const panel=face(g,x,y,z,w,h,r,'hq-'+key,draw)
    panel.rotation.x=0
    if(lit)panel.material=new T.MeshBasicMaterial({map:panel.material.map})
    return panel
  }
  // The other three sides of the boardroom come into view on an orbit.
  // The prints share the exhibits' destinations, never any player data.
  const frames=[]
  function paneling(){
    return print(1536,512,'#271814',({c,r,fill})=>{
      for(let i=0;i<96;i++){
        const x=i*16
        fill(x,0,14,512,i%2?'#543026':'#4d2c21')
        fill(x,0,1.6,512,'#81503b')
        for(let k=0;k<12;k++)fill(x+r()*14,r()*512,.8,80+r()*256,r()>.5?'#be876019':'#0e000419')
      }
      for(const x of [384,1152]){
        const g=c.createRadialGradient(x,373,10,x,373,249)
        g.addColorStop(0,'#ffc46c92');g.addColorStop(.35,'#ffa04c30');g.addColorStop(1,'#fd8c4000')
        fill(x-250,0,500,512,g)
      }
      for(const x of [64,256,512,1024,1280,1472]){
        fill(x-5,0,10,512,'#1a1612')
        fill(x-4,0,2,512,'#ad763c')
      }
      for(const y of [72,459,475,502])fill(0,y,1536,3,'#ba874c')
    },6)
  }
  function art(id){
    const [title,caption,accent]={
      jensen:['HARDWARE LAB','JENSEN HUANG','#a0cc62'],
      tower:['FOUNDER HQ','WINTER   /   W27','#ff7641'],
      sam:['RESEARCH LAB','SAM ALTMAN','#7cccb6']
    }[id]
    return print(1000,420,'#0c2225',({c,box,fill,text,path,chip,tower,rays,circle})=>{
      box(16,16,968,388,gold,4);box(26,26,948,368,'#86643f',2)
      for(const x of [16,984])for(const y of [16,404])circle(x,y,6,gold)
      rays(193,211,111,144,72,gold,2)
      circle(193,211,103,accent,3)
      if(id==='jensen'){
        chip(193,211,134,accent,ink)
        fill(158,177,70,68,ink)
        for(let i=0;i<3;i++)for(let j=0;j<3;j++)fill(165+20*i,183+20*j,16,16,accent)
      }else if(id==='sam'){
        box(124,160,138,88,accent,9);fill(183,252,20,11,accent);fill(152,263,83,6,accent)
        path([145,185,165,204,145,222],accent,8);fill(177,217,30,6,accent)
      }else tower(193,210,150,accent,ink)
      text('F L O O R   2 7',629,95,34,gold,'Plex')
      text(title,629,206,111,ivory,'Anton','center',540)
      fill(367,283,524,2,gold)
      text(caption,629,333,39,accent,'Plex','center',537,4)
    },8)
  }
  function wing(x,z,turn,id,width){
    const wall=group(walls,x,0,z,turn)
    const panel=picture(wall,0,6.8,0,width,14.2,'walnut',paneling)
    if(cpu)panel.geometry=new T.PlaneGeometry(width,14.2,24,4)
    for(const y of [.32,1.02,12.13])box(wall,0,y,.09,width,.126,.224,brass)
    for(const s of [-1,1]){
      const lamp=group(wall,s*width*.25,3.55,.11)
      box(lamp,0,0,0,1.18,4.5,.38,ink)
      for(const dx of [-.33,0,.33])cylinder(lamp,dx,0,.28,.129,3.79,light,12)
      for(const y of [-1.98,1.98])box(lamp,0,y,.21,1.19,.22,.53,brass)
    }
    const frame=group(wall,0,3.95,.19)
    frame.userData.do=id
    box(frame,0,0,0,10.1,4.37,.34,ink)
    box(frame,0,0,.17,9.94,4.22,.113,brass)
    picture(frame,0,0,.234,9.74,4.091,'frame-'+id,()=>art(id))
    wall.traverse(o=>{o.castShadow=o.receiveShadow=false})
    frames.push(frame)
  }
  function surround(camera){
    if(!frames.length){
      wing(-22,2,pi/2,'jensen',40.2)
      wing(22,2,-pi/2,'sam',40.2)
      wing(0,22,pi,'tower',44.2)
    }
    // A long lens can move outside the room. Cut away the wall behind it.
    walls.children[0].visible=camera.x>-20
    walls.children[1].visible=camera.x<20
    walls.children[2].visible=camera.z<20
  }
  function bay(afterDark){
    return print(3000,1000,'#213855',({c,r,path,fill,circle})=>{
      const grad=(a,b,colors)=>{
        const g=c.createLinearGradient(0,a,0,b)
        colors.forEach(([p,color])=>g.addColorStop(p,color))
        return g
      }
      const x0=1401,y0=437
      fill(0,0,3000,1000,grad(90,586,afterDark?
        [[0,'#060d25'],[.52,'#153258'],[.83,'#37648a'],[1,'#f0a273']]:
        [[0,'#37566f'],[.46,'#bd6c6c'],[.7,'#ff8e57'],[.9,'#ffca73'],[1,'#ffebae']]))
      const glow=c.createRadialGradient(x0,y0,5,x0,y0,365)
      glow.addColorStop(0,afterDark?'#9bcfff99':'#ffe582')
      glow.addColorStop(1,afterDark?'#4166a100':'#fe8f3000')
      fill(0,0,3000,800,glow)
      for(let i=0;i<1700;i++){
        const x=r()*3000,y=r()*502,s=r()**6*1.5+.14
        if(afterDark)circle(x,y,s,'#fffddade')
      }
      circle(x0,y0,afterDark?34:53,afterDark?'#fff6da':'#fffbd0')
      for(let i=0;i<145;i++){
        const x=r()*3000,y=270+240*r(),w=12+r()**3*250
        path([x,y,x+w*.22,y-2,x+w*.6,y-1,x+w,y+2,x+w*.3,y+2],afterDark?'#a9c1e815':'#ffe09445')
      }
      for(let j=0;j<3;j++){
        const pts=[0,625]
        for(let x=0;x<=3000;x+=10){
          const y=504+31*j+24*Math.sin(.013*x+j)+12*Math.cos(.03*x-j)-r()*6
          pts.push(x,y)
        }
        path([...pts,3000,625],(afterDark?['#395176','#233e59','#182d40']:['#d57c56','#a55d54','#6c4a4e'])[j])
      }
      fill(0,590,3000,410,grad(590,800,[[0,afterDark?'#243958':'#f49460'],[1,'#102334']]))
      for(let i=0;i<1500;i++){
        const x=r()*3000,y=590+r()*118
        fill(x,y,4+r()*52,.6+r(),Math.abs(x-x0)<115?(afterDark?'#d5edff88':'#ffdf95af'):'#16293950')
      }
      // Suspension bridge and the smaller lit windows across the water.
      const cable=afterDark?'#101a2b':'#84382e'
      for(const x of [1015,1240]){
        for(const dx of [-7,6])fill(x+dx,440,5,182,cable)
        for(let i=0;i<5;i++)fill(x-5,442+i*27,15,5,cable)
        circle(x+1,436,2.9,'#ff6547')
      }
      const sag=x=>x<1015?450+.37*(1015-x):x>1240?450+.42*(x-1240):450+87*(1-((x-1127.5)/112.5)**2)
      for(let x=795;x<1460;x+=9){
        const y=sag(x)
        path([x,y,x+9,sag(x+9)],cable,2.5)
        path([x,y,x,554],cable,1)
        circle(x,550,1.5,'#fff9ae')
      }
      fill(770,553,740,6,cable)
      for(let i=0;i<150;i++){
        const x=r()*3000,w=14+r()*50,y=630-r()*70-(x>1510?90:0)*r()
        fill(x,y,w,800-y,afterDark?'#192a43':'#513b43')
        for(let a=x+3;a<x+w-2;a+=5)for(let b=y+6;b<723;b+=7)if(r()<.24)fill(a,b,2,2,'#ffd380ac')
      }
    },3)
  }
  // Separate foreground towers give real parallax when inspecting a display.
  const sky=picture(root,0,7,-43,132,44,'bay',()=>bay(false))
  if(cpu)sky.geometry=new T.PlaneGeometry(132,44,20,4)
  const city=group(root)
  function windows(){
    return print(200,540,'#1a2430',({fill,r})=>{
      for(let i=0;i<9;i++)for(let j=0;j<30;j++){
        const a=r()
        fill(6+i*21,6+j*18,15,10,a<.07?'#ffd18c':a<.26?'#ac775a':a<.7?'#38414f':'#273542')
      }
    },4)
  }
  for(let i=-13;i<=13;i++){
    const x=i*2.22,top=2.5+1.5*Math.sin(i*19.6)+.74*Math.cos(i*8.5)+(i>1?2.3:0)
    const z=-34+2.4*Math.cos(i),w=2.12+Math.sin(i*3)*.4
    box(city,x,top-5,z,w,10,1.88,'#162532')
    picture(city,x,top-5,z+.943,w-.055,9.99,'windows',windows)
    box(city,x,top+.12,z,w*.58,.24,1.12,'#1b2937')
    if(i%4===0){
      cylinder(city,x,top+.77,z,.035,1.45,'#182432',8)
      cylinder(city,x,top+1.5,z,.058,.08,glowing('#ff6440'),8)
    }
  }
  // Wrap the window band with walnut, brushed metal and light strips.
  const room=group(root)
  const light=glowing('#ffda97')
  for(const x of [-29,-20,-12,-3.72,3.72,12,20,29]){
    box(room,x,7,-18,.31,23,.44,'*#172023')
    box(room,x-.11,7,-17.76,.034,23,.03,brass)
    box(room,x+.11,7,-17.76,.034,23,.03,'#724828')
  }
  box(room,0,.04,-17.85,75,.7,.69,ink)
  box(room,0,.43,-17.85,75,.11,.71,brass)
  box(room,0,13,-18,74,.22,.34,ink)
  for(const s of [-1,1]){
    const wing=group(room,s*13.1,0,-15.25,-s*.28)
    box(wing,0,4,-1.5,5.28,9,.4,walnut)
    for(let i=-9;i<=9;i++)box(wing,i*.276,4,-1.25,.192,9,.15,'#71412a')
    for(const x of [-2.65,2.65])box(wing,x,4,-1.15,.06,9,.08,brass)
    box(wing,0,3.4,-1.03,.92,3.53,.25,ink)
    for(const x of [-.22,0,.22])cylinder(wing,x,3.4,-.83,.085,3.02,light,12)
    for(const y of [1.88,4.92])box(wing,0,y,-.82,.82,.15,.33,brass)
  }
  const counter=group(root,0,-.2,-13.4)
  slab(counter,0,0,0,32,.34,6.55,.26,walnut,.055)
  slab(counter,0,.17,0,32.03,.045,6.57,.26,brass)
  slab(counter,0,.34,0,31.98,.09,6.53,.255,'*#1a2928',.03)
  for(const x of [-10.15,-3.28,3.28,10.15])box(counter,x,.432,0,.023,.008,6.44,brass)
  for(const z of [-3.07,3.07])box(counter,0,.432,z,31.7,.009,.033,brass)
  function display(id,x,title,small,accent){
    const base=group(counter,x,.43,.08)
    shadow(base,.08,.11,6.04,4.72,.83,.1)
    slab(base,0,.03,0,5.9,.41,4.53,.23,ink,.066)
    slab(base,0,.11,0,5.93,.046,4.56,.23,brass,.013)
    slab(base,0,.43,0,5.82,.06,4.46,.2,'#204038',.02)
    const plate=group(base,0,.388,2.456)
    plate.rotation.x=-.53
    box(plate,0,0,0,3.96,.708,.14,brass)
    picture(plate,0,0,.08,3.9,.665,id,()=>print(780,154,'#102221',({text,box,circle})=>{
      box(6,6,768,142,'#cca35e',2)
      for(const x of [34,746])circle(x,77,7,gold)
      text(title,390,60,78,ivory,'Anton')
      text(small,390,123,24,accent,'Plex','center',660,4)
    }))
    base.userData.do=id
    targets.push(base)
    return group(base,0,.494,0)
  }
  const lab=display('jensen',-6.76,'JENSEN HUANG','HARDWARE  /  01','#b6e985')
  const tower=display('tower',0,'FOUNDER HQ','WINTER  /  W27','#ff9e6d')
  const terminal=display('sam',6.76,'SAM ALTMAN','RESEARCH  /  03','#9ae2da')
  // The accelerator stands on a small brass test bench, exposing the edge
  // connector, cooling fins and the two independently mounted fan rotors.
  const green=glowing('#98c961'),graphite='*#242c32',silver='+#a1abad'
  const gpu=group(lab,0,0,-.07,.085)
  shadow(gpu,.05,.05,5.12,2.05,.86,.18)
  slab(gpu,0,0,0,4.89,.18,1.78,.16,graphite,.045)
  for(const s of [-1,1]){
    cylinder(gpu,1.74*s,.47,0,.102,.67,brass)
    cylinder(gpu,1.74*s,.23,0,.23,.11,brass)
    cylinder(gpu,1.74*s,.62,0,.186,.12,ink)
  }
  const panel=group(gpu,0,1.79,0)
  panel.rotation.x=-.09
  box(panel,0,0,-.39,5.11,2.34,.13,'#132c27')
  for(let i=0;i<40;i++)box(panel,(i-19.5)*.124,0,0,.044,2.233,.82,'#4d5553')
  box(panel,0,0,.407,5.22,2.36,.19,graphite)
  box(panel,0,0,.51,5.12,2.265,.039,'#0c1317')
  for(const s of [-1,1]){
    box(panel,0,s*1.166,.485,5.24,.104,.23,silver)
    box(panel,s*2.562,0,.48,.114,2.38,.219,silver)
    box(panel,s*2.47,0,.561,.043,1.31,.044,green)
    for(const t of [-1,1]){
      const screw=cylinder(panel,s*2.42,t*1,.56,.061,.043,brass,8)
      screw.rotation.x=pi/2
    }
  }
  box(panel,-.21,-1.278,.12,3.13,.24,.08,'#173a32')
  for(let i=0;i<32;i++)if(i!==9)box(panel,-1.71+i*.096,-1.303,.17,.064,.15,.031,brass)
  for(const s of [-1,1]){
    const mount=group(panel,s*1.24,0,.554)
    for(const [r,tube,z,color] of [[1.034,.069,.04,graphite],[1.024,.022,.102,green],[.944,.021,.043,silver]]){
      mesh(mount,new T.TorusGeometry(r,tube,8,56),color,0,0,z)
    }
    const hub=group(mount,0,0,.073)
    rotors.push(hub)
    const blade=new T.Shape()
    blade.moveTo(.108,-.157)
    blade.quadraticCurveTo(.53,-.31,.935,-.048)
    blade.lineTo(.882,.273)
    blade.quadraticCurveTo(.53,.12,.155,.096)
    const fin=new T.ExtrudeGeometry(blade,{depth:.034,bevelSegments:1,bevelSize:.01,bevelThickness:.008,curveSegments:5})
    for(let i=0;i<11;i++){
      const arm=group(hub)
      arm.rotation.z=i*tau/11
      mesh(arm,fin,'*#444c53').rotation.x=-.29
    }
    for(const [r,z,color] of [[.316,.07,graphite],[.265,.112,brass],[.227,.154,ink]]){
      cylinder(hub,0,0,z,r,.06,color,32).rotation.x=pi/2
    }
    box(hub,0,0,.193,.259,.041,.012,green).rotation.z=.7
  }
  picture(panel,0,1.005,.572,1.22,.195,'gpu-logo',()=>print(488,78,'#0c141a',({text})=>text('JH  /  50B',244,41,59,'#e1e4de','Plex','center',440,5)))
  box(gpu,0,.286,.872,2.83,.318,.057,graphite)
  for(const x of [-1.288,1.288])box(gpu,x,.288,.905,.143,.059,.012,green)
  const meter=picture(gpu,0,.284,.908,2.35,.307,'power',powerReadout)
  function powerReadout(){
    return print(620,96,'#0b1412',({text,fill})=>{
      text(boost?'BOOST   1.21 GW':'IDLE    500 W',30,48,47,boost?'#dcff84':'#b6cca0','Plex','left',375)
      for(let i=0;i<8;i++)fill(419+i*23,26,17,44,i<(boost?8:2)?'#aeef45':'#2c382c')
    })
  }
  // The model echoes the silhouette printed on the box. Its window strips
  // use a second set of lights after dark, including the beacon on the roof.
  shadow(tower,0,.18,5.38,3.77,.81,.08)
  slab(tower,0,0,0,5.29,.114,3.75,.14,'#a07849',.026)
  slab(tower,0,.114,0,5.09,.08,3.61,.08,'#2a4137',.022)
  function facade(lit){
    return print(240,480,lit?'#0c2539':'#223d42',({fill,r})=>{
      for(let i=0;i<6;i++)for(let j=0;j<12;j++){
        const v=r(),x=6+i*39,y=9+j*39
        const pane=lit?(v<.41?'#23425d':v<.7?'#ffc560':'#fff8ca'):(v<.6?'#456161':v<.92?'#71817b':'#f3be69')
        fill(x,y,31,25,pane)
        fill(x,y+20,31,5,'#14242e41')
        fill(x+14,y,2,25,'#17232d78')
      }
    },5)
  }
  function block(x,z,w,h,d){
    const level=group(tower,x,.195,z)
    box(level,0,h/2,0,w,h,d,'#122829')
    for(let i=0;i<4;i++){
      const edge=group(level,0,0,0,i*pi/2),span=i%2?d:w
      const skin=picture(edge,0,h/2,(i%2?w:d)/2+.004,span-.035,h-.05,'offices',()=>facade(false))
      nightLights.push(skin)
      for(let k=-1;k<=1;k++){
        box(edge,k*(span/2-.037),h/2,(i%2?w:d)/2+.011,.054,h,.056,brass)
      }
    }
    box(level,0,h,0,w+.11,.084,d+.11,brass)
    box(level,0,h+.08,0,w+.029,.082,d+.029,ink)
  }
  for(const s of [-1,1]){
    block(s*1.69,-.08,.71,1.16,1.19)
    block(s*1.09,-.11,.74,2.18,1.47)
  }
  block(0,-.09,1.62,3.48,1.89)
  block(0,-.09,1.08,4,1.09)
  box(tower,0,4.41,-.09,.6,.45,.63,brass)
  cylinder(tower,0,4.84,-.09,.034,.63,brass,12)
  const beacon=glowing('#ff6433')
  mesh(tower,new T.SphereGeometry(.073,12,8),beacon,0,5.16,-.09)
  // The after-hours sign shares power with the accelerator. Sam's last
  // message gives the clue, but the sign can also be found by experimenting.
  const sign=group(tower,0,4.312,.758)
  sign.visible=false
  for(const x of [-.62,.62])box(sign,x,-.37,0,.051,.72,.058,brass)
  box(sign,0,0,0,2.36,.68,.109,ink)
  picture(sign,0,0,.06,2.312,.641,'neon',()=>print(672,188,'#101523',({c,text,box})=>{
    c.shadowBlur=19;c.shadowColor='#ff4716'
    box(9,9,654,170,'#ff6547',7)
    text('SHIP IT',336,94,134,'#ff5c22','Anton','center',568,14)
    text('SHIP IT',336,94,134,'#ffefad','Anton','center',568,14)
  }))
  box(tower,0,2.86,.92,1.01,1.01,.16,brass)
  picture(tower,0,2.86,1.007,.952,.952,'batch',()=>print(260,260,'#f35723',({text})=>text('Y',130,132,199,'#fff7dd','Space')))
  for(let i=0;i<4;i++)box(tower,0,.215+i*.077,1.5-i*.145,1.29-i*.08,.112,.332,'#cdb388')
  box(tower,0,.799,.92,.922,.77,.102,ink)
  for(const s of [-1,1])box(tower,.185*s,.804,.975,.303,.583,.022,glowing('#ffda83'))
  for(const x of [-2.15,-1.59,-1.04,1.04,1.59,2.15]){
    cylinder(tower,x,.41,1.21,.035,.44,walnut,7)
    mesh(tower,new T.IcosahedronGeometry(.205,1),'#428461',x,.659,1.21).scale.y=1.45
  }
  // An ivory workstation, raised keycaps, and a CRT carrying a small inbox.
  const shell='#ecdbb7',keys='#d4c5a8'
  const monitor=group(terminal,-.22,0,-.665,-.082)
  shadow(monitor,.02,.14,3.69,2.31,.9)
  slab(monitor,0,0,0,3.68,.43,2.02,.143,shell,.048)
  box(monitor,.634,.247,1.012,1.74,.096,.027,'#172524')
  box(monitor,-1.368,.247,1.012,.212,.082,.027,glowing('#abf764'))
  slab(monitor,0,.43,-.05,2.52,.24,1.49,.14,graphite,.07)
  slab(monitor,0,.643,-.12,3.29,2.607,1.94,.226,'#aa9576',.117)
  slab(monitor,0,.635,.769,3.53,2.66,.633,.155,shell,.094)
  const glass=group(monitor,0,2.086,1.098)
  glass.rotation.x=pi/2
  slab(glass,0,-.05,0,3.167,.166,1.996,.2,graphite,.054)
  const mail=[
    ['DEMO DAY','Jensen wants 50B.','I asked the model','for a counteroffer.','It asked for GPUs.'],
    ['SERVER LOG','A single vote used','the entire compute','budget. Please vote','more efficiently.'],
    ['BOARD MINUTES','Motion to replace','the CFO with a bot','failed. The bot','requested a recount.'],
    ['FOUNDER MODE','The pitch deck is','ready. Now we need','a company to go','with it.'],
    ['ROOFTOP SIGN','Boost Jensen’s GPU.','Then light up HQ','after dark. Check','the roof.']
  ]
  function inbox(){
    const [subject,...body]=mail[message]
    return print(810,492,'#072322',({c,fill,text})=>{
      const wash=c.createRadialGradient(386,227,24,386,227,483)
      wash.addColorStop(0,'#174639');wash.addColorStop(1,'#061718')
      fill(0,0,810,492,wash)
      const fg='#a6f3bc'
      text('SAM@HQ    INBOX   0'+(message+1)+'/0'+mail.length,57,53,39,fg,'Plex','left',696)
      fill(54,89,698,2,fg)
      text('> '+subject,55,138,43,'#ffce7d','Plex','left')
      body.forEach((line,i)=>text(line,55,210+i*64,51,fg,'Plex','left',694))
      for(let y=0;y<492;y+=5)fill(0,y,810,2,'#020e1e35')
    },5)
  }
  const screen=picture(monitor,0,2.086,1.222,2.982,1.815,'inbox',inbox,true,.169)
  for(let j=0;j<13;j++)box(monitor,-1.414+j*.093,.904,1.097,.043,.145,.012,'#665d4b')
  for(let j=0;j<3;j++)cylinder(monitor,1.047+j*.192,.918,1.104,.061,.07,j?keys:glowing('#6bc896'),16).rotation.x=pi/2
  const keyboard=group(terminal,-.24,.024,1.139,-.069)
  shadow(keyboard,0,0,3.43,1.18,.87,.18,-.016)
  slab(keyboard,0,0,0,3.29,.154,1.046,.071,keys,.018)
  for(let i=0;i<4;i++)for(let j=0;j<13;j++){
    if(i===3&&j>3&&j<=9)continue
    const space=i===3&&j===3
    box(keyboard,space?0:(j-6)*.241,.184,(i-1.5)*.231,space?1.659:.211,.112,.197,
      (!i&&!j)||(i===2&&j===12)?'#e85025':(j===12||j===0||i===3)&&!space?'#77736a':shell)
  }
  const binder=group(terminal,2.05,0,.057,-.21)
  for(let i=0;i<3;i++){
    const book=group(binder,0,.187*i,0,.054*i)
    slab(book,0,0,0,1.154,.183,1.61,.04,['#e36638','#f1cea0','#224851'][i],.024)
    box(book,0,.099,.803,.99,.109,.013,'#e9d8af')
  }
  face(binder,0,.565,0,1.085,1.49,.02,'hq-notes',()=>print(290,400,'#214352',({box,text,tower})=>{
    box(10,10,270,380,gold,3);tower(145,132,119,gold,ink)
    text('PLAN B',145,264,74,ivory,'Anton');text('PRIVATE',145,333,26,gold)
  }))
  function interact(id,still){
    if(id==='tower'){
      night=!night
      sky.material.map=texture(night?'hq-night':'hq-bay',()=>bay(night))
      const panes=texture(night?'hq-lit':'hq-offices',()=>facade(night))
      for(const wall of nightLights)wall.material.map=panes
      beacon.color.set(night?'#fff8ae':'#ff6433')
      light.color.set(night?'#ffb457':'#ffda97')
    }else if(id==='jensen'){
      boost=!boost
      green.color.set(boost?'#beff24':'#98c961')
      meter.material.map=texture(boost?'hq-boost':'hq-power',powerReadout)
      spinStart=still?null:performance.now()
    }else if(id==='sam'){
      message=(message+1)%mail.length
      screen.material.map=texture(message?'hq-mail'+message:'hq-inbox',inbox)
    }
    sign.visible=night&&boost
    if(id==='tower')return night?'lights':'sunset'
    if(id==='jensen')return boost?'boost':'coast'
    if(id==='sam')return 'mail'
  }
  function animate(t){
    if(spinStart===null)return false
    const u=Math.min(1,Math.max(0,(t-spinStart)/(boost?2450:1050)))
    const angle=(boost?5:2)*tau*u*u*(3-2*u)
    rotors.forEach(hub=>hub.rotation.z=angle)
    if(u===1)spinStart=null
    return u<1
  }
  function action(id){
    if(id==='tower')return night?'Bring back sunset':'Light up the city'
    if(id==='jensen')return boost?'Power down':'Boost the GPU'
    if(id==='sam')return 'Next message · '+(message+1)+' / '+mail.length
  }
  // The scenery beyond the glass must not cast shadows into the room.
  for(const layer of [room,city])layer.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
  return {targets,frames,surround,interact,animate,action,get night(){return night}}
}
