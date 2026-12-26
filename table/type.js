const Type=(()=>{
  const {print,bone,ink,red,sea,gold}=Print
  function ledger(){
    return print(1440,854,'#121f20',({c,fill,path,box,circle,rays,chip,flame,text})=>{
      box(16,16,1408,822,gold,4);box(27,27,1386,800,gold,1)
      fill(36,36,1368,99,'#192b2b')
      text('BOARD   RESOLUTIONS',721,85,55,bone,'Anton','center',1040,5)
      for(let i of [0,1]){
        const y=307+312*i
        const col=i?'#69c9b4':'#ff6440'
        fill(41,y-146,1358,292,i?'#153e38':'#492622')
        rays(182,y-34,72,91,46,col,2)
        circle(182,y-34,66,col)
        ;(i?chip:flame)(182,y-34,86,i?'#173830':'#432622',col)
        text(i?'PAY':'FIRE',182,y+81,86,col,'Anton')
        for(let k=0;k<3;k++){
          const x=472+k*284
          box(x-121,y-125,242,250,col,2)
          box(x-113,y-117,226,234,col+'7c',1.5)
          circle(x,y,55,col+'8a',2)
          text(['I','II','III'][k],x,y+4,48,col+'bc','Plex')
        }
        path([1188,y-89,1188,y+90],col,2)
        text(i?'$50B':'OUT',1291,y-9,70,bone,'Anton')
        text('GOAL',1290,y+71,30,col,'Plex')
      }
      for(const x of [78,1362])circle(x,85,10,gold)
    },11)
  }
  function tile(v){
    return print(480,500,v?'#9ae1c4':'#fa6941',({box,circle,rays,text,chip,flame})=>{
      box(13,13,454,474,ink,6);box(24,24,432,452,ink,2)
      circle(240,197,105,ink);rays(240,197,116,146,60,ink,2)
      ;(v?chip:flame)(240,197,142,bone,ink)
      text(v?'PAY':'FIRE',240,399,112,ink,'Anton')
    })
  }
  function badge(title,subtitle,color,selected){
    return print(548,208,selected?'#f1bd64':'#f4e9ce',({box,fill,text})=>{
      box(7,7,534,194,ink,3)
      fill(15,128,518,65,color)
      text(title,274,71,92,ink,'Anton','center',495)
      text(subtitle,274,160,42,'#ffefd8','Plex','center',470,2)
    })
  }
  // The same stamped emblem appears on the private credential and the
  // final reveal. The fourth seal belongs to every closed envelope.
  const enamel=['#c72e19','#006458','#20212b','#9c241a','#085142','#982813']
  const foil=['#ffb975','#99e7bf','#f9ca70','#ffd47d','#9ce6cf','#ffc787']
  function seal(i){
    return print(384,384,enamel[i],({c,fill,circle,rays,chip,flame,tower,text,path})=>{
      const metal=c.createLinearGradient(27,26,300,355)
      metal.addColorStop(0,'#fffadf');metal.addColorStop(.5,i===2?'#ffda8d':'#fff0c8');metal.addColorStop(1,foil[i])
      circle(192,192,179,metal,6)
      rays(192,192,156,171,76,metal,3)
      circle(192,192,148,metal,2)
      if(i===4||i===5){
        for(const [y,tint] of [[11,'#08110e6b'],[0,metal]]){
          if(i===4)path([96,186+y,168,253+y,290,126+y],tint,45)
          else{
            path([118,118+y,266,266+y],tint,41)
            path([118,266+y,266,118+y],tint,41)
          }
        }
      }else if(i===3){
        text('27',192,199,193,metal,'Anton')
      }else{
        const stamp=[flame,chip,tower][i]
        stamp(192,207,225,'#0c0c1459',enamel[i])
        stamp(192,199,225,metal,enamel[i])
      }
    },8)
  }
  function role(i){
    const paper=['#882014','#043d36','#111929'][i],edge=foil[i]
    return print(720,1008,paper,({c,box,rays,fill,text,circle,path})=>{
      const shine=c.createRadialGradient(330,290,40,350,410,567)
      shine.addColorStop(0,['#ff6731','#1dae82','#524272'][i])
      shine.addColorStop(.7,enamel[i]);shine.addColorStop(1,paper)
      fill(0,0,720,1008,shine)
      box(15,15,690,978,edge,6);box(26,26,668,956,edge,2)
      for(const x of [29,691])for(const y of [29,979]){
        circle(x,y,14,paper);circle(x,y,10,edge)
      }
      text('S E C R E T   R O L E',360,81,34,bone,'Plex')
      for(const y of [129,660,861]){
        fill(52,y,616,3,edge)
        path([342,y,360,y-9,378,y,360,y+9],edge)
      }
      // A separate engraved field for each office, with space for the
      // metal-mounted enamel seal centred at (360, 408).
      c.save();c.beginPath();c.rect(45,140,630,506);c.clip()
      rays(360,408,171,446,149,edge+'86',2)
      circle(360,408,222,edge,2)
      for(const side of [1,-1]){
        c.save();c.translate(360,408);c.scale(side,1)
        if(i===0){
          // A fiery plume and a fan of clipped feathers.
          for(let n=0;n<6;n++){
            const y=-180+52*n,x=314-n*20
            path([98,y+54,x,y-21,x-28,y+33,100,y+97],paper)
            path([97,y+52,x,y-29,x-31,y+16,100,y+84],n%2?edge:bone)
          }
          for(let n=0;n<5;n++){
            const a=n*.22
            path([147*Math.sin(a),143*Math.cos(a),8+n*36,266-n*13,175*Math.sin(a+.21),143*Math.cos(a+.21)],edge)
          }
        }else if(i===1){
          // A network of bond wires leads to the processor.
          for(let n=-4;n<=4;n++){
            const y=37*n,bend=31*Math.sign(n),x=302-11*Math.abs(n)
            path([107,y,200,y,231,y+bend,x,y+bend],paper,14)
            path([107,y,200,y,231,y+bend,x,y+bend],edge,6)
            circle(x,y+bend,10,bone);circle(x,y+bend,4,paper)
          }
          for(let n=0;n<4;n++){
            const x=n*33+16
            for(const s of [-1,1]){
              path([x,118*s,x,214*s],edge,5)
              circle(x,214*s,8,bone)
            }
          }
        }else{
          for(let n=0;n<7;n++){
            const x=n*40,top=-158+25*n
            path([x,228,x,top,x+32,top-20,x+39,top-10,x+39,228],paper)
            fill(x+32,top-17,6,225-top,edge)
            for(let row=0;row<7;row++)fill(x+9,top+13+row*53,11,23,edge)
          }
          path([0,-164,0,-245,54,-193,114,-228,97,-137,0,-136],edge)
        }
        c.restore()
      }
      circle(360,408,175,paper)
      circle(360,408,163,edge,6)
      c.restore()
      text(['FASCIST','FOUNDER','CEO'][i],360,768,189,bone,'Anton','center',598)
      text(['FIRE JENSEN','PROTECT JENSEN','STAY HIDDEN'][i],360,917,47,edge,'Plex','center',600,2)
    },12)
  }
  function sleeve(){
    return print(720,1008,'#102829',({box,fill,path,text,circle,rays})=>{
      box(18,18,684,972,gold,5);box(30,30,660,948,gold,2)
      for(let i=0;i<16;i++)box(42+i*6,42+i*6,636-i*12,924-i*12,'#947546',1)
      rays(360,408,136,210,94,gold,2)
      path([44,48,676,48,676,234,360,424,44,234],'#1c3734')
      path([44,232,360,425,676,232],gold,5)
      path([44,222,360,415,676,222],gold,1)
      text('F O U N D E R   H Q',360,162,34,bone,'Plex')
      circle(360,408,154,'#112222')
      text('SEALED',360,716,154,bone,'Anton','center',514)
      fill(163,811,394,2,gold)
      text('EYES ONLY',360,864,42,gold,'Plex','center',415,6)
    },9)
  }
  function contact(name,chief,aspect){
    return print(Math.round(164*aspect),164,chief?'#222133':'#083d35',({w,text,fill})=>{
      const edge=chief?'#ffd681':'#a9edc4'
      text(chief?'CEO':'ALLY',w/2,34,48,edge,'Plex','center',w-12,2)
      fill(w*.1,62,w*.8,2,edge)
      text(name,w/2,111,81,bone,'Anton','center',w-12)
    },5)
  }
  function folio(contacts=false){
    return print(1640,1220,'#0d2424',({c,r,fill,path,box,circle,text,rays})=>{
      // Stitched dark leather with a padded edge and a recessed hinge.
      for(const x of [8,842]){
        const gradient=c.createLinearGradient(x,0,x+790,0)
        for(const [at,tone] of [[0,'#071717'],[.045,'#27423c'],[.089,'#152e2a'],[.91,'#122826'],[.96,'#233c37'],[1,'#081919']])gradient.addColorStop(at,tone)
        fill(x,0,790,1220,gradient)
        c.setLineDash([9,7])
        box(x+16,17,758,1186,'#bd9263',2)
        c.setLineDash([])
        box(x+38,38,714,1144,gold,3)
        box(x+47,47,696,1126,'#886b43',1)
        for(const a of [x+38,x+752])for(const b of [38,1182])circle(a,b,8,gold)
      }
      for(let j=0;j<120;j++)fill(798+r()*43,0,.64,1220,'#00000014')
      rays(405,520,208,325,104,'#d1a15271',2)
      circle(405,520,337,'#94784b',2)
      circle(405,520,349,'#94784b',1)
      if(contacts)return
      for(const s of [-1,1]){
        const x=405+s*273
        path([x,1076,x-116*s,1076,x-138*s,1098],gold,3)
        circle(x,1076,7,gold)
      }
      text('W 2 7',405,1080,51,'#dbb275','Plex','center',230)
    },10)
  }
  function ballot(v){
    return print(600,840,v?'#105c4a':'#c73520',({box,path,text,rays,circle,fill})=>{
      box(18,18,564,804,bone,4);box(31,31,538,778,bone,1.5)
      text('BOARD BALLOT',300,105,38,bone,'Plex','center',500,2)
      rays(300,360,148,201,74,bone,1.8);circle(300,360,134,bone,5)
      if(v)path([211,350,278,411,389,295],bone,42)
      else{path([230,290,370,430],bone,36);path([230,430,370,290],bone,36)}
      text(v?'YES':'NO',300,676,211,bone,'Anton')
    })
  }
  function voteMark(v){
    // A bolder face for the little cards beside each pawn.
    return print(240,336,v?'#08604e':'#c03421',({box,circle,path,text})=>{
      box(10,10,220,316,bone,6)
      circle(120,137,88,bone)
      const ink=v?'#095441':'#b42e1b'
      if(v)path([64,135,108,179,177,97],ink,26)
      else{
        path([77,94,163,180],ink,25)
        path([77,180,163,94],ink,25)
      }
      text(v?'YES':'NO',120,276,64,bone,'Anton')
    },4)
  }
  function counter(){
    return print(1440,854,'#112625',({c,fill,box,path,circle,text,rays})=>{
      box(16,16,1408,822,gold,5);box(27,27,1386,800,gold,2)
      for(const s of [-1,1]){
        const yes=s<0,mid=720+s*503,x=yes?44:735
        const tone=yes?'#9feccd':'#ff997c'
        const g=c.createLinearGradient(0,172,0,630)
        g.addColorStop(0,yes?'#17634f':'#933724')
        g.addColorStop(1,yes?'#07392f':'#541d15')
        fill(x,166,661,459,g)
        box(x+8,174,645,443,tone,3)
        box(x+15,181,631,429,tone+'77',2)
        rays(mid,337,94,128,60,tone,3)
        circle(mid,337,81,tone,5)
        if(yes)path([mid-47,332,mid-9,372,mid+51,298],bone,21)
        else{
          path([mid-39,298,mid+39,376],bone,21)
          path([mid-39,376,mid+39,298],bone,21)
        }
        text(yes?'YES':'NO',mid,531,117,bone,'Anton','center',245,5)
        for(const h of [89,108]){
          path([720+s*577,h,720+s*438,h,720+s*412,h+17],gold,3)
        }
        circle(720+s*577,89,7,gold)
      }
      fill(45,644,1350,164,'#0a1719')
      box(45,644,1350,164,gold,3)
    },7)
  }
  function inscription(str,ink,paper,w=800,h=154){
    return print(w,h,paper,({text})=>{
      text(str,w/2,h*.53,h*.72,ink,'Anton','center',w*.94,4)
    },5)
  }
  function flap(value,bottom){
    // Two printed halves meet on the axle of a split-flap display.
    return print(308,181,'#121519',({c,fill,text})=>{
      const g=c.createLinearGradient(0,0,0,181)
      g.addColorStop(0,bottom?'#151819':'#363a39')
      g.addColorStop(1,bottom?'#232729':'#1b1e1f')
      fill(0,0,308,181,g)
      text(String(value).padStart(2,'0'),154,205-(bottom?181:0),276,bone,'Anton','center',264,5)
      fill(0,bottom?0:176,308,5,'#080b0c')
    },3)
  }
  function folder(a){
    return print(600,840,'#ecdbb4',({box,text,fill,circle,rays,path})=>{
      box(17,17,566,806,ink,4);box(28,28,544,784,ink,1)
      fill(40,41,520,104,ink)
      text('SEALED MOTION',300,94,43,bone,'Plex','center',492,3)
      rays(300,382,132,212,100,red,2)
      circle(300,382,125,red);circle(300,382,111,'#ef8a4b',4)
      text(a?'B':'A',300,389,151,bone,'Anton')
      text(a?'SWITCH':'SIGN',300,674,127,ink,'Anton')
      text(a?'ALTERNATIVE':'CHAIR’S PICK',300,775,32,red,'Plex','center',500,1)
    })
  }
  return {ledger,tile,badge,role,seal,sleeve,folio,contact,ballot,voteMark,counter,inscription,flap,folder}
})()
