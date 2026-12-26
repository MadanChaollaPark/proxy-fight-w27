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
    // An independent temperament stays with each director for this match.
    const boldness=seats.map(()=>2*rnd()-1)
    const game={roster:[...roster],seats,roles,solo,deck,boldness,history:[],score:[0,0],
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
  // Views share completed entries. Seal the arrays as well as the objects,
  // especially the outcome that open() consults after a public roll call.
  function record(g,event){
    if(event.votes)Object.freeze(event.votes)
    if(event.counts)Object.freeze(event.counts)
    g.history.push(Object.freeze(event))
  }
  function cast(g,yes){
    requireMove(g.phase==='vote'&&typeof yes==='boolean')
    g.votes.push(yes)
    if(g.votes.length<g.seats.length)return
    const pass=g.votes.filter(Boolean).length>g.seats.length/2
    record(g,{kind:'election',chair:g.chair,nominee:g.nominee,votes:g.votes.slice(),pass})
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
    record(g,{kind:'resolution',policy,slot,claim:g.claim,chair:g.chair,nominee:g.nominee})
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
    record(g,{kind:'inquiry',counts,pick,success})
    g.votes=[]
    g.phase='finding'
    if(success){g.winner=FIRE;g.finish='inquiry'}
  }
  function view(g,i){
    requireMove(g.seats.includes(i))
    const role=g.roles[i]
    return {i,role,team:Number(role>0),seats:g.seats.slice(),chair:g.chair,nominee:g.nominee,claim:g.claim,
      ceo:role===1?g.roles.indexOf(2):null,
      pair:g.phase==='recommend'&&i===g.chair?g.pair.slice():null,
      allies:role===1?g.seats.filter(j=>j!==i&&g.roles[j]>0):[],
      boldness:g.boldness[i],history:g.history.slice(),score:g.score.slice(),eligible:eligible(g),failed:g.failed}
  }
  const limit=(x,min=-1,max=1)=>Math.max(min,Math.min(max,x))
  const side=policy=>policy===PAY?1:-1
  function readBoard(v){
    const record=v.seats.map(()=>({lean:0,kept:0,broken:0,agreement:0,backing:0,switches:0,signs:0}))
    // A chair's credibility and apparent allegiance are different questions.
    // Switching never reveals what was in the recommended folder. A CFO can
    // only act on the claim, even if the signed motion later contradicts it.
    for(const r of v.history){
      if(r.kind!=='resolution'||r.slot===null)continue
      const chair=record[r.chair],cfo=record[r.nominee]
      if(r.slot===0){
        if(r.claim===r.policy)chair.kept++
        else chair.broken++
        chair.lean+=side(r.policy)*.88
        cfo.lean+=side(r.claim)*.47
        cfo.signs++
      }else{
        chair.lean+=side(r.claim)*.18
        cfo.lean-=side(r.claim)*.54
        cfo.switches++
      }
    }
    // Revisit early votes in light of later evidence. An unusual vote says
    // more than a unanimous one. No recursive propagation through a bloc.
    for(const r of v.history){
      if(r.kind!=='election')continue
      const chair=record[r.chair],cfo=record[r.nominee]
      const ticket=limit(.55*chair.lean+.8*cfo.lean)
      const share=r.votes.filter(Boolean).length/r.votes.length
      cfo.backing+=.32*limit(chair.lean)
      for(const [i,yes] of r.votes.entries()){
        if(i===r.chair||i===r.nominee)continue
        const weight=yes?1-share:share
        record[i].backing+=(yes?1:-1)*weight*ticket*.46
        record[i].agreement+=(yes===r.votes[v.i]?1:-1)*weight
      }
    }
    return record
  }
  // The bot receives a seat view, never the game, deck or open ballot box.
  function bot(v,rnd=Math.random){
    const record=readBoard(v),bold=v.boldness??0
    const close=v.score.includes(2)
    const cover=!v.history.some(r=>r.kind==='inquiry')
    // Multiple allies give Founders space to split their votes and keep
    // someone in reserve. They take fewer chances at match point.
    const discretion=Math.max(0,v.allies.length-1)*(close ? .18 : .35)
    const ally=i=>v.allies.includes(i)
    const leaning=i=>limit(record[i].lean+record[i].backing,-1.6,1.6)
    const trust=i=>{
      if(ally(i))return 1.35
      if(v.role===1)return -.69
      return side(v.team)*leaning(i)+.23*limit(record[i].agreement)
    }
    // Weighted preferences leave room to try an untested director.
    function favorite(list,score){
      const weights=list.map(i=>Math.exp(score(i)))
      let roll=rnd()*weights.reduce((a,b)=>a+b)
      return list.find((i,k)=>(roll-=weights[k])<0)??list.at(-1)
    }
    return {
      nominate:()=>favorite(v.eligible,i=>{
        const last=v.history.at(-1)
        const rejected=last?.kind==='election'&&!last.pass&&last.nominee===i
        // Don't keep putting the CEO in the spotlight before the inquiry.
        const spotlight=cover&&i===v.ceo&&!close ? .96-.27*bold : 0
        const scrutiny=ally(i)&&cover ? Math.max(0,leaning(i)) : 0
        return trust(i)*(close?1.25:.92)*(1-discretion)-spotlight-scrutiny-.47*record[i].broken-(rejected?1.3:0)
      }),
      vote:()=>{
        if(v.i===v.chair)return true
        const chair=record[v.chair]
        const credibility=limit(.05*chair.kept-.2*chair.broken,-.32,.1)
        const self=v.i===v.nominee
        const confidence=(trust(v.chair)*.81+(self?0:trust(v.nominee)))*(1-discretion)
        // After a rejection, weigh this ticket against a blind draw. A
        // nominee can still refuse a chair with a record of false claims.
        const urgency=v.failed?(confidence<-.85?-.08:.13):0
        const chance=(self ? .92 : .54)+.085*bold+credibility+urgency+confidence*(close ? .23 : .17)
        return rnd()<limit(chance,.07,self ? .99 : .93)
      },
      offer:()=>{
        const cfo=record[v.nominee],friendly=trust(v.nominee)
        const mixed=v.pair[0]!==v.pair[1],known=ally(v.nominee)
        const best=mixed?v.pair.indexOf(v.team):0
        // Against a habitual switcher, sometimes put the desired motion
        // second. An ally is worth a straight recommendation.
        const bait=.06-.24*friendly+.22*limit(cfo.switches-cfo.signs)+.08*bold
        const chosen=mixed&&!known&&rnd()<limit(bait,.03,.72)?1-best:best
        const card=v.pair[chosen]
        const bluff=known ? .025 : (v.team===PAY&&card===PAY&&cover ? .44 : .055)
        const risk=bluff+.09*bold-.13*record[v.i].broken+(close&&mixed ? .05 : 0)
        return [chosen,rnd()<limit(risk,.015,.72)?1-card:card]
      },
      decide:()=>{
        const chair=record[v.chair]
        const credibility=limit(.22+.055*chair.kept-.36*chair.broken,-.21,.31)
        const message=(v.claim===v.team?1:-1)*credibility
        const sign=.54+(message+.17*trust(v.chair))*(close?1.18:1)-.065*bold
        return rnd()<limit(sign,.07,.94)?0:1
      },
      accuse:()=>favorite(v.seats.filter(i=>i!==v.i&&!ally(i)),i=>{
        // Look for a beneficiary of Pay supporters as well as a signer.
        // The CEO has no list of allies. Founders avoid naming their own.
        if(v.team===PAY)return -.83*leaning(i)
        return (leaning(i)+.38*record[i].backing+.21*record[i].broken)*(3+v.seats.length*.34+.58*bold)
      })
    }
  }
  return {create,eligible,nominate,cast,open,recommend,review,next,accuse,view,bot,names,titles,FIRE,PAY}
})()
if(typeof module!=='undefined')module.exports=Rules
