// The engine owns private information. A seat sees its own dossier, the public
// record and only the document faces it is authorized to read.
const Rules=(()=>{
  const FIRE=0,PAY=1
  const names=['Ari','Bo','Cy','Dee','Eli','Gia','Max','Lou','Kim','Sol']
  const titles=['Fascist','Founder','CEO']
  function shuffle(list,rnd){
    const out=[...list]
    for(let k=out.length-1;k>0;k--){
      const j=Math.floor(rnd()*(k+1));[out[j],out[k]]=[out[k],out[j]]
    }
    return out
  }
  function requireMove(check){if(!check)throw Error('Invalid move')}
  function create(roster,solo,rnd=Math.random){
    const n=roster.length
    requireMove(n>=5&&n<=10)
    const seats=Array.from({length:n},(_,i)=>i)
    const roles=shuffle(seats.map(i=>i===0?2:i<Math.floor((n-1)/2)?1:0),rnd)
    const deck=shuffle([FIRE,FIRE,FIRE,FIRE,FIRE,PAY,PAY,PAY,PAY,PAY,...(n<=6?[PAY]:[])],rnd)
    const game={roster:[...roster],seats,roles,solo,deck,history:[],score:[0,0],
      chair:0,nominee:null,phase:'nominate',votes:[],failed:0,pair:null,
      claim:null,checked:false,finish:null,winner:null,prev:null,rnd}
    return game
  }
  function eligible(g){
    return g.seats.filter(j=>j!==g.chair&&j!==g.prev)
  }
  function nominate(g,j){
    requireMove(g.phase==='nominate'&&eligible(g).includes(j))
    g.nominee=j;g.phase='vote';g.votes=[]
  }
  function cast(g,yes){
    requireMove(g.phase==='vote'&&typeof yes==='boolean')
    g.votes.push(yes)
    if(g.votes.length<g.seats.length)return
    const pass=g.votes.filter(Boolean).length>g.seats.length/2
    g.history.push({kind:'election',chair:g.chair,nominee:g.nominee,votes:g.votes.slice(),pass})
    g.phase='rollcall'
    g.failed=pass?0:g.failed+1
  }
  function rotate(g){
    g.chair=(g.chair+1)%g.seats.length
    g.nominee=g.pair=g.claim=null
    g.votes=[]
    g.phase='nominate'
  }
  function open(g){
    requireMove(g.phase==='rollcall')
    if(g.history.at(-1).pass){
      g.prev=g.nominee
      g.pair=[g.deck.pop(),g.deck.pop()]
      g.phase='recommend'
    }else if(g.failed===2){
      g.failed=0
      sign(g,g.deck.pop(),null)
    }else rotate(g)
  }
  function recommend(g,slot,claim){
    requireMove(g.phase==='recommend'&&[0,1].includes(slot)&&[0,1].includes(claim))
    if(slot===1)g.pair.reverse()
    g.claim=claim;g.phase='review'
  }
  function review(g,slot){
    requireMove(g.phase==='review'&&[0,1].includes(slot))
    sign(g,g.pair[slot],slot)
  }
  function sign(g,policy,slot){
    g.score[policy]++
    g.history.push({kind:'resolution',policy,slot,claim:g.claim,chair:g.chair,nominee:g.nominee})
    g.phase='signed'
    g.pair=null
    if(g.score[policy]>=3){g.winner=policy;g.finish='resolutions'}
  }
  function next(g){
    requireMove(g.phase==='signed'||g.phase==='finding')
    if(g.winner!==null)g.phase='end'
    else if(!g.checked&&g.score.every(v=>v>0)){
      g.checked=true;g.phase='inquiry';g.votes=[]
    }else rotate(g)
  }
  function accuse(g,target){
    requireMove(g.phase==='inquiry'&&g.seats.includes(target)&&target!==g.votes.length)
    g.votes.push(target)
    if(g.votes.length!==g.seats.length)return
    const counts=g.seats.map(i=>g.votes.filter(v=>v===i).length)
    const pick=counts.findIndex(n=>n>g.seats.length/2)
    const success=pick!==-1&&g.roles[pick]===2
    // The inquiry is anonymous. Keep the tally, never the list of who
    // suspected whom in the public record or the views used by bots.
    g.history.push({kind:'inquiry',counts,pick,success})
    g.votes=[]
    g.phase='finding'
    if(success){g.winner=FIRE;g.finish='inquiry'}
  }
  function view(g,i){
    const role=g.roles[i]
    return {i,role,team:Number(role>0),seats:g.seats,chair:g.chair,nominee:g.nominee,claim:g.claim,
      ceo:role===1?g.roles.indexOf(2):null,
      pair:g.phase==='recommend'&&i===g.chair?g.pair.slice():null,
      allies:role===1?g.seats.filter(j=>j!==i&&g.roles[j]>0):[],
      history:g.history,score:g.score.slice(),eligible:eligible(g),failed:g.failed}
  }
  // A bot never reads the undealt deck, the current ballots or an unseen hand.
  function bot(v,rnd=Math.random){
    const suspicion=v.seats.map(()=>0)
    for(const r of v.history){
      if(r.kind==='resolution'&&r.slot!==null){
        const direction=r.policy===PAY?1:-1
        suspicion[r.nominee]+=direction*(r.slot===0?.52:.72)
        suspicion[r.chair]+=direction*(r.slot===0?1.12:-.24)
        if(r.slot===0&&r.policy!==r.claim)suspicion[r.chair]+=.72
      }
      if(r.kind==='election'){
        const affinity=suspicion[r.nominee]
        r.votes.forEach((yes,i)=>{suspicion[i]+=(yes?1:-1)*affinity*.12})
      }
    }
    const risk=i=>v.allies.includes(i)?(v.team?2.6:-2.6):suspicion[i]*(v.team?1:-1)
    const favorite=(list,score)=>list.map(i=>[i,score(i)+rnd()*1.9]).sort((a,b)=>b[1]-a[1])[0][0]
    return {
      nominate:()=>favorite(v.eligible,risk),
      vote:()=>{
        if([v.chair,v.nominee].includes(v.i))return true
        const trust=risk(v.nominee)+risk(v.chair)*.66
        return rnd()<Math.min(.91,Math.max(.12,.53+trust*.2+(v.failed?.1:0)))
      },
      offer:()=>{
        const mixed=v.pair[0]!==v.pair[1]
        const otherWillSwitch=risk(v.nominee)<-.55
        const best=mixed?v.pair.indexOf(v.team):0
        const chosen=mixed&&(rnd()<(otherWillSwitch?.65:.16))?1-best:best
        const claim=v.team===PAY&&rnd()<.66?FIRE:v.pair[chosen]
        return [chosen,claim]
      },
      decide:()=>{
        const believes=(v.claim===v.team?1:-1)*.14
        return rnd()<Math.min(.88,Math.max(.14,.54+believes+risk(v.chair)*.18))?0:1
      },
      accuse:()=>favorite(v.seats.filter(j=>j!==v.i&&!v.allies.includes(j)),k=>v.team?-suspicion[k]:suspicion[k])
    }
  }
  return {create,eligible,nominate,cast,open,recommend,review,next,accuse,view,bot,names,titles,FIRE,PAY}
})()
if(typeof module!=='undefined')module.exports=Rules
