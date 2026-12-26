/* Votes are sealed until the tally. The director strategy receives just its own
   role, its tips and audited ballots, plus the public meeting minutes. */
const Board = (() => {
  const people = [
    ['Ari','Operations'],['Bo','Venture capital'],['Cy','Engineering'],['Dee','Legal'],['Eli','Finance']
  ]
  const seats = [0,1,2,3,4]
  const FIRE = 0, PAY = 1
  function pick(items){ return items[Math.floor(Math.random()*items.length)] }
  function shuffle(items){
    const a = [...items]
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  function start(solo){
    const roles=shuffle([FIRE,FIRE,FIRE,PAY,PAY])
    const tips=seats.map(i=>{
      const pairs=[]
      for(const a of seats)for(const b of seats){
        if(i!==a && i!==b && a<b) pairs.push({a,b,same:roles[a]===roles[b]})
      }
      return shuffle(pairs).slice(0,3)
    })
    // Bots announce a public position before seeing any votes.
    const claims=Array.from({length:3},()=>roles.map((role,i)=>{
      if(!solo||i===0)return null
      return Math.random()<[0,.67,.73,.62,.58][i]?role:1-role
    }))
    return {solo,roles,tips,claims,ballots:[],score:[0,0],rounds:[],audits:seats.map(()=>[])}
  }
  function choices(g,i){
    const prev=g.rounds.at(-1)?.links[i]
    return seats.filter(j=>j!==i && j!==prev)
  }
  function inspect(g,i,target){
    const round=g.rounds.length-1
    if(round<0 || target===i || !seats.includes(target) || g.audits[i].some(a=>a.round===round))return false
    g.audits[i].push({target,round,vote:g.rounds[round].votes[target]})
    return true
  }
  function vote(g,proxy,v){
    const i=g.ballots.length
    if(g.score.includes(2)||!choices(g,i).includes(proxy)||![FIRE,PAY].includes(v))throw Error('Invalid ballot')
    g.ballots.push({proxy,v})
    if(g.ballots.length<5)return null
    const votes=g.ballots.map(b=>b.v), links=g.ballots.map(b=>b.proxy)
    const pay=votes.reduce((sum,v,i)=>sum+v+votes[links[i]],0)
    const winner=pay>=4?PAY:FIRE
    const result={votes,links,claims:[...g.claims[g.rounds.length]],totals:[10-pay,pay],winner}
    g.score[winner]++
    g.rounds.push(result)
    g.ballots=[]
    return result
  }
  // Enumerate the ten possible teams. Private leaks rule out impossible teams.
  // Ballots can be bluffs, so audit and endorsement evidence is probabilistic.
  function beliefs(i,role,tips,minutes,audits,claims=[]){
    const weights=seats.map(()=>0)
    let total=0
    for(const x of seats)for(const y of seats){
      if(x>=y)continue
      const team=seats.map(k=>Number(k===x||k===y))
      if(team[i]!==role || tips.some(t=>(team[t.a]===team[t.b])!==t.same))continue
      let w=1
      for(const k of seats){
        if(k===i||claims[k]==null)continue
        const caught=audits.some(a=>a.target===k&&minutes[a.round].claims?.[k]!=null&&minutes[a.round].claims[k]!==a.vote)
        const strength=caught ? .81 : 1.52
        if(claims[k]===team[k])w*=strength
      }
      for(const a of audits)w*=team[a.target]===a.vote?9:1
      for(const {links,totals} of minutes){
        let pay=2
        links.forEach((j,k)=>{
          pay+=team[j]
          if(team[j]===team[k])w*=1.2
        })
        w*=Math.pow(.26,Math.abs(totals[PAY]-pay))
      }
      total+=w
      for(const k of seats)if(team[k]===role)weights[k]+=w
    }
    return weights.map(n=>n/total)
  }
  function bot(g,i){
    const role=g.roles[i],options=choices(g,i)
    const tips=g.tips[i].slice(0,g.rounds.length+1)
    if(g.rounds.length)inspect(g,i,pick(options))
    const minutes=g.rounds.map(({links,totals,claims})=>({links,totals,claims}))
    const trust=beliefs(i,role,tips,minutes,g.audits[i],g.claims[g.rounds.length])
    const max=Math.max(...options.map(j=>trust[j]))
    const best=options.filter(j=>trust[j]>=max-.001)
    const candidate=Math.random()<.16?pick(options):pick(best)
    const bluff=!g.score.includes(1)&&Math.random()<.045
    return {proxy:candidate,v:bluff?1-role:role}
  }
  return {people,seats,start,choices,inspect,vote,bot,beliefs}
})()
if(typeof module!=='undefined')module.exports=Board