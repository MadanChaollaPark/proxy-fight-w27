// Short, original mono samples. Synthesize on first use, then reuse the
// buffer. Paper grain has its own seed and never advances the game RNG.
const TableSound=(()=>{
  const rate=24000,tau=Math.PI*2
  function synth(key){
    const data=new Float32Array(rate)
    let end=0,seed=34135
    function layer(at,duration,amp,generate){
      const offset=Math.round(rate*at),n=Math.round(rate*duration)
      end=Math.max(end,offset+n)
      for(let j=0;j<n;j++){
        const t=j/rate,u=j/(n-1)
        const edge=Math.min(1,j/22,(n-1-j)/90)
        data[j+offset]+=amp*edge*generate(t,u)
      }
    }
    // Damped resonances with a little downward pitch travel at impact.
    function ring(at,hz,duration,amp,bend=0){
      layer(at,duration,amp,(t,u)=>Math.exp(-6*u)*Math.sin(tau*hz*(t+bend*.008*(1-Math.exp(-125*t)))))
    }
    function grain(at,duration,amp,bright,swipe=false){
      let low=0,high=0
      layer(at,duration,amp,(t,u)=>{
        seed=Math.imul(seed,1664525)+1013904223|0
        low+=(seed/2147483648-low)*bright
        high+=(low-high)*.19
        const envelope=swipe?Math.sin(Math.PI*u)**2*(.8+.2*Math.sin(t*310)):Math.exp(-6*u)
        return (low-high)*envelope
      })
    }
    function timber(at,pitch,gain){
      grain(at,.033,.55*gain,.8)
      ring(at,pitch,.115,.52*gain,.17)
      ring(at,pitch*2.74,.071,.29*gain,.08)
      ring(at,pitch*5.17,.045,.17*gain)
    }
    function paper(at,gain){
      grain(at,.115,.36*gain,.62,true)
      grain(at+.045,.085,.12*gain,.94,true)
      timber(at+.094,476,.34*gain)
    }
    function bell(at,hz,gain){
      ring(at,hz,.46,.42*gain)
      ring(at,hz*2.012,.29,.19*gain)
      ring(at,hz*3.78,.18,.09*gain)
    }
    switch(key){
      case 'paper':paper(0,1);break
      case 'deal':paper(0,.95);paper(.071,.86);paper(.142,.76);timber(.26,184,.53);break
      case 'pawn':timber(0,367,.76);timber(.035,411,.15);break
      case 'seal':grain(0,.075,.21,.76,true);timber(.049,223,.86);ring(.05,1090,.12,.092);break
      case 'flap':timber(0,815,.27);timber(.026,536,.2);break
      case 'approved':case 'rejected':
        timber(0,306,.5)
        bell(.014,659,.57);bell(.1,key==='approved'?988:440,.62)
        break
      case 'pay':case 'fire':
        timber(0,162,.98);timber(.04,311,.39)
        ring(.005,1273,.16,.127);bell(.072,key==='pay'?784:392,.63)
        break
      case 'paid':case 'fired':{
        timber(0,242,.63)
        const notes=key==='paid'?[392,494,587,988]:[659,587,440,330]
        notes.forEach((hz,k)=>bell(.055+.106*k,hz,.72))
        break
      }
      case 'boost':case 'coast':{
        const up=key==='boost'
        timber(0,535,.48)
        grain(.035,.58,.27,.35,true)
        layer(.012,.64,.09,(t,u)=>{
          const phase=tau*t*(up?87+94*u:275-94*u)
          return Math.sin(Math.PI*u)**1.6*(Math.sin(phase)+.38*Math.sin(phase*3))
        })
        break
      }
      case 'lights':case 'sunset':
        timber(0,472,.72);timber(.041,357,.56)
        if(key==='lights'){bell(.09,988,.36);bell(.16,1318,.27)}
        break
      case 'mail':timber(0,528,.55);timber(.043,634,.36);bell(.076,1175,.42);break
      default:throw Error('Unknown table sound '+key)
    }
    return data.slice(0,end)
  }
  function create(){
    const Audio=window.AudioContext||window.webkitAudioContext
    const samples=new Map(),active=new Set()
    let ctx,master,volume=0,previous=65,haptics=false,available=!!Audio
    const canVibrate=typeof navigator.vibrate==='function'
    function stop(){
      for(const source of active)source.stop()
      active.clear()
    }
    function vibrate(length){
      if(!haptics||document.hidden)return
      try{navigator.vibrate(length)}catch{}
    }
    function quiet(){
      stop()
      vibrate(0)
    }
    function level(value){
      volume=available?Math.max(0,Math.min(100,value)):0
      if(!volume){stop();return}
      try{
        if(!ctx){
          ctx=new Audio()
          master=ctx.createGain()
          master.gain.value=0
          master.connect(ctx.destination)
        }
        previous=volume
        master.gain.setTargetAtTime(.76*(volume/100)**1.5,ctx.currentTime,.006)
        if(ctx.state!=='running')ctx.resume().catch(stop)
      }catch{available=false;volume=0}
    }
    function cue(key){
      if(document.hidden)return
      // A private press always has the same response, regardless of the
      // identity, vote, dossier, suspect or folder that was selected.
      if(key==='pawn'||key==='seal')vibrate(9)
      if(key==='pay'||key==='fire'||key==='approved'||key==='rejected')vibrate(17)
      if(!volume)return
      try{
        if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(stop)
        let buffer=samples.get(key)
        if(!buffer){
          const data=synth(key)
          buffer=ctx.createBuffer(1,data.length,rate)
          buffer.getChannelData(0).set(data)
          samples.set(key,buffer)
        }
        const source=ctx.createBufferSource()
        source.buffer=buffer
        source.connect(master)
        source.onended=()=>{active.delete(source);source.disconnect()}
        if(active.size>=5){
          const oldest=active.values().next().value
          oldest.stop();active.delete(oldest)
        }
        source.start()
        active.add(source)
      }catch{stop()}
    }
    return {cue,quiet,level,canVibrate,
      toggle(){level(volume?0:previous);if(volume)cue('pawn')},
      vibrate(on){if(haptics)vibrate(0);haptics=!!on&&canVibrate;if(haptics)vibrate(12)},
      get available(){return available},get volume(){return volume},get haptics(){return haptics}}
  }
  return {create,synth,rate}
})()
if(typeof module!=='undefined')module.exports=TableSound
