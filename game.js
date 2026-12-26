'use strict'
const $=s=>document.querySelector(s)
const app=$('#app'),modal=$('#modal'),people=Board.people,seats=Board.seats
let game,names,player,chosen,phase,sound=false,audio
const art={
  next:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  close:'m6 6 12 12M18 6 6 18',record:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
  off:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  on:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  eye:'M2 12Q12-2 22 12 12 26 2 12M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  check:'m4 12 5 5L20 6',edit:'M5 15 16 4l4 4L9 19l-5 1zM13 7l4 4',
  replay:'M4 11a8 8 0 1 1 2 7M4 4v7h7',fire:'M12 2q1 6-3 9L7 7c-9 10 5 20 11 12q5-6-1-12l-1 4q1-5-4-9zM11 21q-3-2 1-7 5 5 1 7',
  dollar:'M12 2v20M18 7c-1-5-12-4-12 1s12 3 12 8-11 6-12 1'
}
function icon(key){return `<svg class="sym" aria-hidden="true" viewBox="0 0 24 24"><path d="${art[key]}"/></svg>`}
function action(id,title,theme='orange',symbol='next'){
  return `<button class="action ${theme}" data-do="${id}">${title}${symbol?icon(symbol):''}</button>`
}
function soundSwitch(){
  const btn=$('[data-do=sound]')
  btn.innerHTML=icon(sound?'on':'off')
  btn.title=sound?'Mute sound':'Enable sound'
  btn.setAttribute('aria-pressed',String(sound))
}
function play(notes){
  if(!sound || !window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
  notes.forEach((hz,k)=>{
    const t=audio.currentTime+k*.076
    const wave=audio.createOscillator(),volume=audio.createGain()
    wave.type='triangle';wave.frequency.value=hz
    volume.gain.setValueAtTime(.001,t)
    volume.gain.exponentialRampToValueAtTime(.09,t+.009)
    volume.gain.exponentialRampToValueAtTime(.0001,t+.16)
    wave.connect(volume).connect(audio.destination)
    wave.start(t);wave.stop(t+.19)
  })
}
function portrait(i){return `<span aria-hidden="true" class="portrait" style="--pos:${i*25}%"></span>`}
function faction(i){return game.roles[i]?'Founder':'Fascist'}
function side(v){return v?'pay':'fire'}
function tag(v,label){return `<span class="${side(v)}">${label|| (v?'Pay':'Fire')}</span>`}
function escapeHTML(v){return v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function round(){return game.rounds.length+1}
function home(){
  Room.stop()
  Badge.stop()
  game=null;phase='home'
  document.body.className='title'
  app.innerHTML=$('#landing').innerHTML
  window.scrollTo(0,0)
}
function show(key,html){
  Room.stop()
  Badge.stop()
  phase=key
  document.body.className='in-game '+key
  app.innerHTML=`<section class="stage enter">${html}</section>`
  window.scrollTo(0,0)
  const h=app.querySelector('h2')
  if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
function popup(title,body){
  modal.innerHTML=`<div class="dialog-head"><h2 id="modal-title">${title}</h2><button class="iconbtn" data-do="close" aria-label="Close">${icon('close')}</button></div>${body}`
  if(!modal.open)modal.showModal()
}
function help(){
  popup('How to play',`<div class="guide">
  <p>Jensen wants a $50 billion pay package. The board can approve it or fire him. <b>Win two meetings</b> to make the decision final.</p>
  <h3>01　Keep your role secret</h3>
  <p>${tag(0,'Three Fascists')} want to fire Jensen. ${tag(1,'Two Founders')} want to keep him. Each player knows only their own role. Solo seats you with four simulated directors.</p>
  <h3>02　Give someone your proxy</h3>
  <p>You cast one ballot and give one extra vote to another director. It copies <b>their</b> ballot. You can’t pick yourself or the same director twice in a row. Several directors can back the same person.</p>
  <h3>03　Read the room</h3>
  <p>In solo play, a promise can win you proxies. It doesn’t bind your vote. Bots weigh promises and may distrust you if an audit catches a lie.</p><p>Each private leak tells the truth about a pair of directors. After the first meeting, you can also audit one ballot from the previous vote. People can bluff. Their votes may differ from their roles.</p>
  <h3>04　Reach seven or take the deal</h3>
  <p>There are ten votes. ${tag(0,'7 or more Fire votes')} win a dismissal point. Otherwise ${tag(1,'Pay wins')}, even at 6–4. Everyone sees who backed whom, but the individual ballots stay sealed until the end.</p>
  <p>In pass &amp; play, discuss before voting. Look away when someone else holds the device.</p></div>${action('close','Got it','orange','check')}`)
}
function minutes(){
  const over=phase==='end'
  popup('Meeting minutes',game.rounds.length?(over?'<p>Last column shows each director’s own ballot.</p>':'')+game.rounds.map((r,k)=>`<section class="minutes"><h3>Meeting 0${k+1}　${tag(0,r.totals[0]+' Fire')} · ${tag(1,r.totals[1]+' Pay')}</h3>${links(r,over)}</section>`).join(''):'<p>No ballots counted yet. Proxy assignments and totals will appear here.</p>')
}
function links(result,over=false){
  return `<div class="links ${game.solo?"solo":""} ${over?"open":""}">${result.links.map((to,i)=>`<div>${portrait(i)}<b>${names[i]}</b><em>backed</em><b>${names[to]}</b>${game.solo?tag(result.claims[i],result.claims[i]?"Said Pay":"Said Fire"):""}${over?tag(result.votes[i],result.votes[i]?'Pay':'Fire'):''}</div>`).join('')}</div>`
}
function score(n){
  const pips=v=>[0,1].map(k=>`<i class="${game.score[v]>k?'won':''}"></i>`).join('')
  return `<div class="score"><span class="fire">Fire ${pips(0)}</span><strong>Meeting 0${n} / 03</strong><span class="pay">${pips(1)} Pay</span></div>`
}
function begin(solo){
  names=people.map(p=>p[0])
  player=0;chosen=null
  game=Board.start(solo)
  if(solo)return badge()
  show('setup',`<div class="column"><div class="eyebrow">Pass &amp; play　/　5 directors</div>
  <h2>Take your seats</h2><p>Each player gets a private badge. Pass one device in the order below.</p>
  <form id="players">${seats.map(i=>`<label>${portrait(i)}<input autocomplete="off" spellcheck="false" aria-label="Player ${i+1}" maxlength="12" value="${names[i]}"><span>${people[i][1]}</span></label>`).join('')}<p class="error" role="alert"></p>
  <button class="action orange" type="submit">Deal secret roles ${icon('next')}</button></form></div>`)
  $('#players').onsubmit=e=>{
    e.preventDefault()
    const values=Array.from(app.querySelectorAll('input'),el=>el.value.trim()||el.defaultValue)
    if(new Set(values.map(v=>v.toLowerCase())).size<5){$('.error').textContent='Use five different names.';return}
    names=values.map(escapeHTML)
    pass('id')
  }
}
function pass(mode){
  show('pass',`<div class="column handoff">${portrait(player)}<div class="eyebrow">${mode==='id'?'Secret role':'Private ballot'}　/　0${player+1} of 05</div>
    <h2>Pass to ${names[player]}</h2><p>Everyone else, look away.</p>
    ${action(mode==='id'?'id':'open','I’m '+names[player],'orange','lock')}</div>`)
}
function badge(){
  const role=game.roles[player]
  show('role',`<div class="rolebox">
    <button id="badge" aria-label="Turn over my badge" title="Turn over my badge"></button>
    <div id="brief"><div class="eyebrow">Confidential　/　W27</div>
    <h2>Your secret role</h2>
    <p>${game.solo?'You’re '+names[player]+'. Four simulated directors are waiting.':'Only '+names[player]+' should see this.'} Flip your pass to find out whose side you’re on.</p>
    ${action('flip','Reveal role','orange','eye')}</div></div>`)
  const host=$('#badge')
  const reveal=()=>{
    host.setAttribute('aria-label','Secret role revealed')
    host.removeAttribute('title')
    host.disabled=true
    $('#brief').innerHTML=`<div class="eyebrow">${names[player]}　/　Secret faction</div>
    <h2>${tag(role,faction(player))}</h2>
    <p>${role?'You and one other Founder want to approve Jensen’s $50B deal. Get at least 4 Pay votes in two meetings.':'You and two other Fascists want Jensen fired. Get at least 7 Fire votes in two meetings.'}</p>
    <p>Keep your role secret. Your allies are hidden.</p>
    ${action('ready',game.solo?'Enter boardroom':'Hide role', 'orange',game.solo?'next':'lock')}`
    $('#brief h2').tabIndex=-1;$('#brief h2').focus({preventScroll:true})
    play([220,440,550])
  }
  const flip=$('[data-do=flip]')
  flip.disabled=true
  Badge.mount(host,{id:player,name:decode(names[player]),role},reveal).then(()=>{flip.disabled=false})
}
function decode(text){
  const node=document.createElement('textarea')
  node.innerHTML=text
  return node.value
}
function tipText(t){
  return `<b>${names[t.a]}</b> and <b>${names[t.b]}</b> are on ${t.same?'the same team':'opposite teams'}.`
}
const lines=[
  null,
  [
    ['That raise buys our entire next fund.','A moat is not a retirement plan.','I have a replacement on Sand Hill Road.'],
    ['Our LPs like the jacket.','Renew him. I already priced the next round.','Pay up. My carry depends on it.']
  ],
  [
    ['I want GPUs, not another keynote.','Even our interns ship more often.','We can run the company on a smaller model.'],
    ['He got our cluster power before Demo Day.','Who else can get us ten thousand GPUs?','Fine. But he takes pager duty.']
  ],
  [
    ['I checked. The jacket belongs to the company.','His vesting cliff is tonight.','My termination letter is already signed.'],
    ['We owe more if he walks.','The board already promised him the moon.','Pay him before someone reads clause eleven.']
  ],
  [
    ['His bonus is bigger than our TAM.','That’s twelve lifetimes of runway.','I can’t put a jacket on the balance sheet.'],
    ['The wire is queued. Don’t make me cancel it.','He doubled revenue. I checked twice.','Fine. All stock. No cash.']
  ]
]
// The 3D table replaces the portrait list when a WebGL context is available.
function seatScene(mode){
  const promise=mode==='floor'
  const options=Board.choices(game,player)
  const entries=seats.filter(i=>i!==player).map(i=>({i,ok:promise||options.includes(i)}))
  const stage=$('.stage')
  const el=document.createElement('div')
  el.className='room-view'
  el.setAttribute('aria-label',promise?'Select a director to hear their pitch':'Choose a director for your proxy')
  el.innerHTML=entries.map(({i,ok})=>`<button class="seat" data-seat="${i}" ${ok?'':'disabled'}><b>${names[i]}</b>
    <small>${ok?(game.solo?tag(game.claims[round()-1][i],game.claims[round()-1][i]?'Says Pay':'Says Fire'):people[i][1]):'Last proxy'}</small></button>`).join('')
  const area=promise?$('.transcript'):$('.candidates')
  area.before(el)
  document.body.classList.add('board')
  const hint=document.createElement('div')
  hint.className='room-hint'
  hint.innerHTML=`<span>↔　Drag to look around</span>`
  el.append(hint)
  const reply=document.createElement('div')
  reply.className='reply'
  reply.setAttribute('aria-live','polite')
  function hear(i){
    const k=round()-1,v=game.claims[k][i]
    reply.innerHTML=`${portrait(i)}<div><strong>${names[i]}</strong> <span>“${lines[i][v][k]}”</span></div>`
    el.querySelectorAll('.seat').forEach(b=>b.classList.toggle('talking',Number(b.dataset.seat)===i))
    play([246+i*35,336+i*55])
  }
  function select(i){
    if(promise)return hear(i)
    chosen=i;play([285,420]);confirmVote()
  }
  let loaded=false
  try{ loaded=Room.mount(el,entries,mode,select) }
  catch(e){console.warn('Using director cards',e)}
  if(!loaded){document.body.classList.remove('board');el.remove();return}
  area.hidden=true
  if(!promise)el.querySelectorAll('.seat').forEach(b=>b.dataset.do='choose')
  const panel=document.createElement('div')
  panel.className='console'
  const text=stage.querySelector('h2 + p')
  const heading=stage.querySelector('h2')
  const identity=stage.querySelector('.identity')
  const row=document.createElement('div')
  row.className='boardcopy'
  row.append(identity,heading,text)
  panel.append(row)
  if(promise){
    heading.textContent='What will you promise?'
    text.textContent='Pick a director to hear their pitch. Anyone can bluff.'
    const comms=document.createElement('div')
    comms.className='comms'
    comms.append(reply,stage.querySelector('.actions'))
    stage.querySelector('h3').remove()
    stage.querySelector('.pitchtip').remove()
    panel.append(comms)
    hear(1)
  }else{
    text.textContent='Pick a director above. They get an extra vote.'
    const intel=stage.querySelector('.intel')
    panel.append(intel)
    row.append(stage.querySelector('.hint'))
  }
  stage.append(panel)
}
function floor(){
  const k=game.rounds.length
  const speeches=game.claims[k].map((v,i)=>i?`<div class="speech">
    ${portrait(i)}<div><div class="speaker">${names[i]} <small>${people[i][1]}</small></div>
    <p>${lines[i][v][k]}</p></div>${tag(v)}</div>`:'').join('')
  show('floor',`${score(round())}${privateHeader()}
    <h2>Talk to the board</h2>
    <p>These are promises, not votes. Directors can lie.</p>
    <div class="transcript">${speeches}</div>
    <h3>What will you promise?</h3>
    <p class="pitchtip">Attract proxies with a promise. You can vote differently.</p>
    <div class="actions">${action('pledgeFire','Promise Fire','promise fire','fire')}${action('pledgePay','Promise Pay','promise pay','dollar')}</div>`)
  seatScene('floor')
}
function pledge(v){
  game.claims[game.rounds.length][0]=v
  proxy()
}
function said(i){
  if(!game.solo)return ''
  const v=game.claims[game.rounds.length][i]
  return `<span class="declared ${side(v)}">Says ${v?'Pay':'Fire'}</span>`
}
function auditLine(a){
  const v=game.rounds[a.round].claims[a.target]
  return `<p>Last meeting, <b>${names[a.target]}</b> ${v!==null?'promised '+tag(v)+' and ':''}voted ${tag(a.vote)}.</p>`
}
function meeting(){
  player=0;chosen=null
  if(game.solo)return floor()
  show('meeting',`${score(round())}<div class="column"><div class="pile">${seats.map(i=>portrait(i)).join('')}</div>
    <h2>Open the floor</h2><p>Ask for a proxy. Promise a vote. You’re free to bluff.</p>
    <p>${tag(0,'7 Fire votes')} win the meeting. Otherwise ${tag(1,'Pay wins')}. First to two wins decides Jensen’s fate.</p>
    ${action('ballot','Start private ballots')}</div>`)
}
function privateHeader(){
  return `<div class="identity">${portrait(player)}${names[player]} <em>/</em> ${tag(game.roles[player],faction(player))} ${icon('lock')}</div>`
}
function proxy(){
  const available=Board.choices(game,player)
  const tips=game.tips[player].slice(0,round())
  const audit=game.audits[player].find(a=>a.round===round()-2)
  const cards=seats.filter(i=>i!==player).map(i=>{
    const ok=available.includes(i)
    return `<button class="candidate" data-do="choose" data-seat="${i}" ${ok?'':'disabled'}>${portrait(i)}<span>${names[i]}</span>${game.solo&&ok?said(i):'<small>'+(ok?people[i][1]:'Last proxy')+'</small>'}</button>`
  }).join('')
  show('proxy',`${score(round())}${privateHeader()}<h2>Who gets your proxy?</h2>
    <p>Give a director an extra vote. It follows <b>their</b> ballot.</p>
    <div class="candidates">${cards}</div>
    <div class="intel"><div class="eyebrow">${icon('eye')} Private leaks</div>
    ${tips.map(t=>`<p>${tipText(t)}</p>`).join('')}
    ${audit?auditLine(audit):''}
    ${round()>1&&!audit?action('audit','Audit a past vote','secondary','record'):''}</div>
    <div class="hint">${game.roles[player]?'Back a Founder to secure 4 Pay votes.':'Back a Fascist to reach 7 Fire votes.'}</div>`)
  seatScene('proxy')
}
function auditMenu(){
  popup('Audit one ballot',`<p>See one vote from meeting 0${round()-1}. You can check just one director this meeting.</p>
    <div class="audits">${seats.filter(i=>i!==player).map(i=>`<button class="secondary action" data-do="inspect" data-seat="${i}">${portrait(i)}${names[i]}</button>`).join('')}</div>`)
}
function confirmVote(){
  show('vote',`${score(round())}${privateHeader()}<h2>Cast your ballot</h2>
    <p>${game.solo?"You promised "+tag(game.claims[round()-1][0])+". You can break that promise.":"Your vote is secret. Your choice of proxy will be public."}</p>
    <div class="delegation">${portrait(chosen)}<div><small>Your proxy</small><b>${names[chosen]}</b></div>
      <button class="iconbtn" data-do="change" aria-label="Change proxy">${icon('edit')}</button></div>
    <div class="slips">
      <button data-do="fire" class="slip fire">${icon('fire')}<b>Fire Jensen</b><span>7 votes needed</span></button>
      <button data-do="pay" class="slip pay">${icon('dollar')}<b>Approve pay</b><span>4 votes needed</span></button>
    </div>
    <div class="hint">Select a ballot to seal it.</div>`)
  Badge.disks($('.slips'))
}
function cast(v){
  Board.vote(game,chosen,v)
  chosen=null
  if(game.solo){
    for(let i=1;i<5;i++){
      const b=Board.bot(game,i)
      Board.vote(game,b.proxy,b.v)
    }
  }else if(game.ballots.length){
    player++
    return pass('vote')
  }
  player=0
  if(game.solo)return tally()
  show('sealed',`<div class="column"><span class="seal">${icon('lock')}</span><h2>All votes sealed</h2><p>Bring everyone back to the screen to count the votes.</p>${action('count','Reveal tally')}</div>`)
}
function tally(){
  const r=game.rounds.at(-1),done=game.score.includes(2)
  show('tally',`${score(round()-1)}<div class="column">
    <h2>${tag(r.winner,r.winner?'Pay wins':'Fire wins')}</h2>
    <div class="counts">${tag(0,r.totals[0]+' FIRE')}${tag(1,r.totals[1]+' PAY')}</div>
    <div class="meter">${seats.concat(seats).map((_,k)=>`<i class="${k<r.totals[0]?'f':'p'}" style="--k:${k}"></i>`).join('')}</div>
    <p>${r.winner?'Dismissal fell short of seven votes.':'The board reached the seven-vote threshold.'} ${done?'That decides the match.':'One more win seals the decision.'}</p>
    ${links(r)}
    ${action(done?'reveal':'next',done?'Reveal factions':'Next meeting')}</div>`)
  play([190,260,330,420])
}
function ending(){
  const win=game.score.indexOf(2),victory=game.roles[0]===win
  show('end',`<div class="eyebrow">${game.solo?(victory?'You won':'You lost'):'Final decision'}　/　${game.score[win]}–${game.score[1-win]}</div>
    <h2>${win?'Jensen gets $50B':'Jensen is fired'}</h2>
    <p>${tag(win,win?'The Founders':'The Fascists')} take the board. ${win?'The wire clears before lunch.':'His badge stopped working mid-keynote.'}</p>
    <div class="roster">${seats.map(i=>`<div>${portrait(i)}<b>${names[i]}</b>${tag(game.roles[i],faction(i))}</div>`).join('')}</div>
    <div class="actions">${action('again','Play again','orange','replay')}${action('minutes','Review votes','secondary','record')}${action('home','Main menu','secondary','back')}</div>`)
  play(game.solo&&!victory?[440,330,220]:[330,415,494,660])
}
function act(a,el){
  switch(a){
    case 'solo':return begin(true)
    case 'local':return begin(false)
    case 'sound':sound=!sound;soundSwitch();play([392,523]);return
    case 'help':return help()
    case 'minutes':return minutes()
    case 'exit':
      if(!game||phase==='end')return home()
      return popup('Leave this match?',`<p>Votes and private roles will be cleared.</p><div class="actions">${action('close','Keep playing','orange','')}${action('home','Leave','secondary','')}</div>`)
    case 'home':modal.close();return home()
    case 'close':return modal.close()
    case 'id':return badge()
    case 'flip':return $('#badge').click()
    case 'ready':
      if(!game.solo&&++player<5)return pass('id')
      return meeting()
    case 'next':return meeting()
    case 'ballot':return pass('vote')
    case 'open':case 'change':return proxy()
    case 'pledgeFire':case 'pledgePay':return pledge(Number(a==='pledgePay'))
    case 'audit':return auditMenu()
    case 'inspect':Board.inspect(game,player,Number(el.dataset.seat));modal.close();return proxy()
    case 'choose':chosen=Number(el.dataset.seat);return confirmVote()
    case 'fire':case 'pay':return cast(Number(a==='pay'))
    case 'count':return tally()
    case 'reveal':return ending()
    case 'again':return begin(game.solo)
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]')
  if(!el||!el.isConnected||el.disabled)return
  if(el.dataset.do!=='sound')play([315])
  act(el.dataset.do,el)
})
modal.addEventListener('click',e=>{
  if(e.target===modal&&e.offsetX>=0&&e.offsetY>=0&&e.offsetX<modal.clientWidth&&e.offsetY<modal.clientHeight)return
  if(e.target===modal)modal.close()
})
$('.record').innerHTML=icon('record')
soundSwitch()
home()