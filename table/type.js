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
  function role(i){
    const background=['#c93c23','#095d53','#282526'][i]
    const color=i===2?'#e4b860':bone
    return print(650,910,background,({box,rays,fill,text,circle,flame,chip,tower,path})=>{
      box(16,16,618,878,color,4);box(26,26,598,858,color,1.5)
      text('C O N F I D E N T I A L',325,84,29,color)
      fill(58,125,534,2,color)
      rays(325,385,197,248,107,color,2)
      circle(325,385,184,color,5);circle(325,385,174,color)
      ;([flame,chip,tower][i])(325,385,236,background,color)
      text(['FASCIST','FOUNDER','CEO'][i],325,716,151,color,'Anton','center',538)
      text(i?'PROTECT JENSEN':'FIRE JENSEN',325,838,37,color,'Plex','center',500,3)
    },12)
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
  return {ledger,tile,badge,role,ballot,folder}
})()