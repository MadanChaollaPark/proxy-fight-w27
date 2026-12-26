// All type, emblems, engraving and print layers on the physical components.
const Print=(()=>{
  const ink='#102322', night='#0c2023',bone='#f7eacd',red='#e54529',sea='#116660', gold='#c79856'
  function rng(s){return ()=>{s=Math.imul(s,1664525)+1013904223|0;return (s>>>0)/4294967296}}
  function print(w,h,bg,fn,grain=10){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d',{willReadFrequently:true})
    const r=rng(5027)
    const fill=(a,b,d,e,f)=>{c.fillStyle=f;c.fillRect(a,b,d,e)}
    const box=(x,y,w,h,color=ink,l=2)=>{c.lineWidth=l;c.strokeStyle=color;c.strokeRect(x,y,w,h)}
    function path(coords,color,stroke=0){
      c.beginPath()
      for(let i=0;i<coords.length;i+=2)c[i?'lineTo':'moveTo'](coords[i],coords[i+1])
      if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}else{c.closePath();c.fillStyle=color;c.fill()}
    }
    const circle=(x,y,rad,col,l=0)=>{
      c.beginPath();c.arc(x,y,rad,0,2*Math.PI)
      if(!l){c.fillStyle=col;c.fill()}else{c.lineWidth=l;c.strokeStyle=col;c.stroke()}
    }
    function text(str,x,y,size,color=ink,font='Plex',align='center',max=w*.92,spacing=0){
      c.fillStyle=color;c.font=size+'px '+font;c.textAlign=align;c.textBaseline='middle'
      if('letterSpacing' in c)c.letterSpacing=spacing+'px'
      c.fillText(String(str),x,y,max)
    }
    const rays=(x,y,start,end,n,col,line=2,turn=0)=>{
      for(let i=0;i<n;i++){
        const a=i/n*Math.PI*2+turn,dx=Math.cos(a),dy=Math.sin(a)
        path([x+dx*start,y+dy*start,x+dx*end,y+dy*end],col,line)
      }
    }
    function flame(x,y,sz,color=red,cut=ink){
      c.save();c.translate(x,y);c.scale(sz/100,sz/100)
      path([-4,-58,20,-29,18,-10,34,-25,45,9,36,32,17,46,-15,46,-35,33,-43,12,-39,-17,-28,-7,-18,-16],color)
      path([-14,46,-20,26,-4,-4,0,13,9,7,19,26,13,46],cut)
      c.restore()
    }
    function chip(x,y,sz,col=bone,cut=ink){
      c.save();c.translate(x,y);c.scale(sz/100,sz/100)
      for(let n=0;n<4;n++){for(let j=-3;j<=3;j++)fill(j*10-2,-51,4,14,col);c.rotate(Math.PI/2)}
      fill(-40,-40,80,80,col);fill(-32,-32,64,64,cut)
      text('$',1,1,60,col,'Anton','center',50)
      c.restore()
    }
    function person(x,y,sz,col,cut){
      c.save();c.translate(x,y);c.scale(sz/100,sz/100)
      circle(0,-20,22,col);path([-45,43,-37,10,-18,1,0,26,18,1,37,10,45,43],col)
      path([-6,3,6,3,3,10,8,26,0,36,-8,26,-3,10],col);c.restore()
    }
    function tower(x,y,sz,color,detail){
      c.save();c.translate(x,y);c.scale(sz/100,sz/100)
      path([-38,50,-38,1,-23,1,-23,-19,-12,-19,-12,-36,0,-53,12,-36,12,-19,23,-19,23,1,38,1,38,50],color)
      for(let i=-3;i<=3;i++)fill(i*10-1,Math.abs(i)*14-33,2,74-Math.abs(i)*14,detail)
      c.restore()
    }
    fill(0,0,w,h,bg)
    fn({c,w,h,r,fill,box,path,circle,text,rays,flame,chip,person,tower})
    if(grain){
      const p=c.getImageData(0,0,w,h)
      for(let i=0;i<p.data.length;i+=4){
        const t=(r()+r()-1)*grain*1.7+(r()>.998?-48:0)
        for(let j=i;j<i+3;j++)p.data[j]+=t
      }
      c.putImageData(p,0,0)
    }
    return canvas
  }
  function cover(){
    return print(1260,1500,'#101e20',({c,w,h,r,fill,box,path,circle,text,rays,flame,tower})=>{
      const ivory='#f8e8c5',orange='#ff522c'
      box(33,33,w-66,h-66,'#dbaa65',3);box(43,43,w-86,h-86,'#846f4e',1)
      for(const x of [33,w-33])for(const y of [33,h-33])circle(x,y,9,'#dbaa65')
      text('A   B O A R D R O O M   C O N S P I R A C Y',630,85,26,ivory,'Plex')
      // Oversized two-colour letterpress.
      function title(s,y,sz,col){
        c.save();c.font=sz+'px Anton';c.letterSpacing='0px'
        const wd=c.measureText(s).width
        c.translate(630,y);c.scale(1070/wd,1)
        text(s,0,0,sz,col,'Anton','center',1800)
        c.restore()
      }
      title('FOUNDER',307,325,ivory)
      title('KILLER',664,390,orange)
      c.save();c.beginPath();c.rect(54,845,1152,600);c.clip()
      // City at the last board meeting, cut from two inks and a foil plate.
      circle(633,1262,377,'#f05c2f')
      for(let y=946;y<1480;y+=14){
        const half=Math.sqrt(Math.max(0,377**2-(y-1262)**2))
        fill(633-half,y,half*2,Math.min(12,(y-940)*.032),'#151f20')
      }
      rays(633,1262,388,790,129,'#b7894a',1.4)
      for(let j=0;j<32;j++){
        const x=j*39,y=1155+Math.sin(j*.9)*58+r()*150
        fill(x,y,43,460,'#c58546')
      }
      for(const s of [-1,1]){
        c.save();c.translate(630,0);c.scale(s,1)
        for(let j=0;j<7;j++){
          const x=95+j*78,top=[1129,1195,1000,1135,1085,1220,1195][j]+(s<0?r()*92:0)
          path([x,top,x+60,top-33,x+82,top-16,x+82,1470,x,1470],'#112024')
          path([x+60,top-33,x+82,top-16,x+82,1470,x+60,1470],'#4e4234')
          for(let k=0;k<4;k++)for(let y=0;y<15;y++)if(r()>.47)fill(x+8+k*12,top+9+y*20-k*6,5,10,'#edab57')
        }
        c.restore()
      }
      // A skyscraper cut to the shape of a necktie.
      path([518,1418,518,1092,557,1076,557,993,599,979,630,873,661,979,703,993,703,1076,742,1092,742,1418],'#0b1a1e')
      for(let j=-5;j<=5;j++){
        const t=Math.abs(j),y=t>=4?1107:t>=2?1018:981
        fill(629+j*19,y,5,1410-y,t%2?'#d9984c':'#f6d195')
      }
      path([54,1418,54,1302,150,1323,313,1343,510,1292,630,1350,750,1292,952,1343,1206,1302,1206,1460,54,1460],'#101e20')
      c.restore()
      text('WINTER  /  W27',90,1391,27,ivory,'Plex','left')
      text('SILICON VALLEY',1170,1391,27,ivory,'Plex','right')
      flame(630,1401,66,orange,ink)
    },16)
  }
  function card(title,type,sub='BOARD RESOLUTION'){
    const a=type==='fire',mid=type==='hidden',col=mid?'#303b40':a?'#d83d25':'#116353'
    return print(600,840,mid?ink:bone,({c,fill,box,path,circle,text,rays,flame,chip,tower,person})=>{
      if(mid){
        box(21,21,558,798,'#d6ab6d',4);box(34,34,532,772,'#b48a58',1.6)
        for(let k=0;k<10;k++)box(47+k*8,47+k*8,506-k*16,746-k*16,'#846647',1)
        for(const x of [87,513])for(const y of [91,749])circle(x,y,10,'#d6ab6d')
        rays(300,420,132,219,86,'#deb374',2)
        circle(300,420,129,'#dbb371',4);circle(300,420,118,'#b68b54',2)
        tower(300,415,168,'#dbb371',ink)
        text('F O U N D E R',300,186,30,'#dfbd85','Plex')
        text('K I L L E R',300,656,30,'#dfbd85','Plex')
        return
      }
      box(24,24,552,792,col,5);box(36,36,528,768,col,1.7)
      fill(43,44,514,88,col);text(sub,300,89,29,bone,'Plex','center',470,1)
      const glyph=type==='role'?person:a?flame:chip
      for(const x of [75,525])for(const y of [173,752])circle(x,y,7,col)
      rays(300,374,151,215,77,col,2)
      circle(300,374,143,col,3);circle(300,374,131,col)
      glyph(300,374,167,bone,col)
      text(title.toUpperCase(),300,676,136,col,'Anton','center',454)
      fill(132,765,336,3,col)
    },13)
  }
  function wood(){
    return print(1024,1024,'#513125',({c,r,fill})=>{
      for(let j=0;j<5;j++){
        const y=j*205,g=c.createLinearGradient(0,y,0,y+205)
        g.addColorStop(0,'#130a0955')
        g.addColorStop(.24,'#ffb76d0c')
        g.addColorStop(.68,'#ff9d5400')
        g.addColorStop(1,'#16080830')
        fill(0,y,1024,205,g)
      }
      for(let j=0;j<7200;j++){
        const y=r()*1024
        c.beginPath()
        for(let x=0;x<=1024;x+=16){
          const h=y+1.4*Math.sin(x*.01227+y*.039)+2*Math.sin(x*.0184+y*.011)+.7*r()
          c.lineTo(x,h)
        }
        c.strokeStyle=r()<.45?'#170d0b21':'#bb78501e';c.lineWidth=r()*.81;c.stroke()
      }
      for(let j=0;j<5;j++){fill(0,j*205,1024,2,'#271309');fill(0,j*205+2,1024,1,'#a46b42')}
    },7)
  }
  function mat(){
    return print(1944,1296,'#15483f',({c,w,h,r,circle,path,fill})=>{
      const pool=c.createRadialGradient(840,478,92,900,567,1110)
      pool.addColorStop(0,'#1b554a');pool.addColorStop(.56,'#154a40');pool.addColorStop(1,'#0c322c')
      fill(0,0,w,h,pool)
      for(let j=0;j<32000;j++){
        const x=r()*w,y=r()*h
        path([x,y,x+4*r()-2,y+3],r()<.5?'#94b29a2c':'#061a1b55',.9)
      }
      c.save()
      c.lineCap='round';c.setLineDash([7,6])
      for(const [dy,color] of [[1.8,'#031513'],[0,'#608070']]){
        c.beginPath();c.roundRect(12,12+dy,w-24,h-24,104)
        c.lineWidth=2.2;c.strokeStyle=color;c.stroke()
      }
      c.restore()
      for(const [inset,line] of [[29,2.7],[39,1.4],[68,1]]){
        c.beginPath();c.roundRect(inset,inset,w-inset*2,h-inset*2,116-inset)
        c.lineWidth=line;c.strokeStyle='#cba06299';c.stroke()
      }
      for(const x of [117,w-117])for(const y of [117,h-117]){
        circle(x,y,27,'#b6965f',2);circle(x,y,21,'#b6965f',1);circle(x,y,5,'#b6965f')
        const s=x<500?1:-1,t=y<500?1:-1
        for(let k=0;k<3;k++){
          const p=156+k*25
          path([x+45*s,y+s*0+k*t*6,x+p*s,y+k*t*6,x+(p+13)*s,y+(-13+k*6)*t,x+(p+100)*s,y+(-13+k*6)*t],'#b6965fa6',1.5)
          circle(x+(p+100)*s,y+(-13+k*6)*t,4,'#b6965f')
        }
      }
    },14)
  }
  function espresso(){
    return print(384,384,'#3a1409',({c,circle,r})=>{
      const g=c.createRadialGradient(170,172,10,192,192,192)
      for(const [t,col] of [[0,'#210a07'],[.66,'#361208'],[.85,'#6d2d0c'],[.94,'#d07b32'],[1,'#57210a']])g.addColorStop(t,col)
      circle(192,192,192,g)
      for(let i=0;i<36;i++){
        const a=r()*Math.PI*2,rad=158+r()*26
        c.beginPath();c.arc(192+r()*5,192+r()*4,rad,a,a+.2+r()*1.2)
        c.lineWidth=.8+r()*3;c.strokeStyle=i%2?'#ffe89d66':'#431b0a77';c.stroke()
      }
      for(let j=0;j<510;j++){
        const a=r()*Math.PI*2,t=181-(.5+.5*Math.cos(a*3.0))*r()**3*26
        const x=192+Math.cos(a)*t,y=192+Math.sin(a)*t,rad=.4+r()**5*4.2
        circle(x,y,rad,'#ffda93ae');circle(x,y-.5,rad*.75,'#5f250ace')
      }
    },5)
  }
  function documentPage(){
    return print(700,950,'#e9d4ad',({c,r,fill,text,box,tower,circle})=>{
      const rule='#927f61',stamp='#aa3420'
      text('BOARD OF DIRECTORS',55,83,55,ink,'Anton','left',488)
      text('COMPENSATION  /  SERIES B',55,146,22,ink,'Plex','left')
      tower(604,103,94,ink,'#e9d4ad')
      fill(55,184,590,5,ink);fill(55,195,590,1,ink)
      text('JENSEN HUANG',55,247,36,ink,'Anton','left')
      text('PROPOSED GRANT',645,250,20,ink,'Plex','right')
      text('$50B',55,329,96,'#194d40','Anton','left',206)
      text('USD  50,000,000,000',645,338,27,'#194d40','Plex','right',336)
      fill(55,393,590,2,rule)
      for(const [i,label,value] of [[0,'FORM','RESTRICTED STOCK'],[1,'VESTING','ON BOARD APPROVAL'],[2,'STATUS','VOTE PENDING']]){
        const y=437+64*i
        text(label,55,y,22,ink,'Plex','left')
        text(value,645,y,23,ink,'Plex','right')
        fill(55,y+31,590,1,rule)
      }
      c.save();c.translate(377,683);c.rotate(-.144)
      box(-251,-62,502,124,stamp,8);box(-241,-52,482,104,stamp,2)
      text('CONFIDENTIAL',0,2,76,stamp,'Anton')
      for(let j=0;j<1580;j++)fill(r()*504-252,r()*128-64,r()*4,2,'#ead4ae89')
      c.restore()
      circle(593,825,49,rule,3);circle(593,825,42,rule,1)
      tower(593,825,58,rule,'#e9d4ad')
      text('FOUNDER HQ',55,822,26,ink,'Anton','left')
      text('W27   /   DRAFT  03',55,864,20,ink,'Plex','left')
      fill(55,897,590,3,ink)
    },15)
  }
  return {ink,night,bone,red,sea,gold,print,cover,card,wood,mat,espresso,documentPage}
})()
