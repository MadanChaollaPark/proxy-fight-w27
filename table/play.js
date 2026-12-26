'use strict'
const $=s=>document.querySelector(s),hud=$('#hud'),modal=$('#modal'),statusBar=$('#status')
const R=Rules,fire='<b class="red">Fire</b>',pay='<b class="green">Pay</b>'
const policy=i=>i?pay:fire
const majority=n=>Math.floor(n/2)+1
const xml=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&#39;','"':'&quot;'}[c]))
const icon=(path)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const book=icon('M5 3h14v18H5zM9 8h6M9 12h6M9 16h4')
const next=icon('M4 12h16m-7-7 7 7-7 7')
let desk,g,actions={},activePhase='',currentPlayer=0,baseCount=5,lastMode=true
const soloNames=R.names.slice(),sharedNames=R.names.slice()
let resumeTurn=null
const privateTurns=new Set(['role','peek','vote','offer','claim','review','guess'])
const name=i=>xml(g.roster[i])
// An old cached page or an incomplete offline copy can lack the sound file.
// Keep the table playable and make the unavailable controls inert.
const effects=typeof TableSound==='undefined'
  ? {available:false,volume:0,cue(){},quiet(){},toggle(){}}
  : TableSound.create()
function audioIcon(){
  const a=$('[data-act=audio]')
  const voice=effects.volume>0
  a.innerHTML=icon('M3 9h4l5-4v14l-5-4H3z'+(voice?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'))
  a.disabled=!effects.available
  a.setAttribute('aria-pressed',String(voice))
  a.title=a.disabled?'Sound unavailable':(voice?'Mute':'Enable sound')+' · Adjust volume in How to play'
  const level=$('#soundLevel')
  if(level){
    level.disabled=a.disabled
    level.value=effects.volume
    $('#soundValue').textContent=a.disabled?'N/A':voice?effects.volume+'%':'Off'
  }
}
function soundControls(){
  const level=$('#soundLevel'),buzz=$('#vibrate')
  audioIcon()
  level.oninput=()=>{effects.level(+level.value);audioIcon()}
  level.onchange=()=>effects.cue('paper')
  if(!effects.canVibrate)return
  buzz.checked=effects.haptics
  buzz.onchange=()=>effects.vibrate(buzz.checked)
}
function popup(title,content,style=''){
  modal.className=style
  modal.innerHTML=`<div class="dialogTop"><h2 id="dialogtitle">${title}</h2><button class="tool" data-act="close" aria-label="Close">${icon('m6 6 12 12M18 6 6 18')}</button></div>${content}`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function rules(){
  popup('How to play',`<p>Jensen has a seat on the board under a false name. Win three resolutions or expose him before his pay package goes through.</p>
   <div class="effects">
    <label for="soundLevel">Sound</label><input type="range" min="0" max="100" step="5" id="soundLevel"><output id="soundValue" for="soundLevel"></output>
    <label class="buzz" ${effects.canVibrate?'':'hidden'}><input type="checkbox" id="vibrate">Vibration <span>On supported devices</span></label>
   </div>
   <h3>Pick a side in secret</h3><p>The majority, the ${fire} faction called the Fascists, wants Jensen fired. The Founders and the hidden CEO want ${pay}. Founders know their allies. Jensen only knows his own role.</p>
   <h3>Elect a finance chief</h3><p>The chair nominates a CFO. The last elected CFO can still vote and take the chair, but can’t be nominated again until someone else is elected. Everyone votes. More than half must vote Yes. Two rejections in a row put the top motion straight onto the board.</p>
   <h3>Sign or switch</h3><p>The chair privately reads two motions, recommends one and announces what it says. They may lie. The CFO sees the announcement and the sealed backs. They can sign the recommendation or switch to the other motion. The unused motion stays secret.</p>
   <h3>Name the CEO</h3><p>Once both sides have a resolution, everyone gets one anonymous guess. Pick someone other than yourself. A majority naming Jensen fires him on the spot. Otherwise play continues until one side has three resolutions.</p>
   <h3>At the table</h3><p>Choose a pawn or nameplate to nominate. On phones, Browse seats shows one name at a time. Use the arrows to change your pick before you confirm it. Tap cards to play them.</p>
   <p>Drag the table to rotate, scroll or pinch to zoom and use the center camera control to reset. Open Vote history to review meetings or compare directors in the voting grid.</p>
   <h3>Keyboard</h3><p>Tab to a director and use ← or → to move between seats. Press Enter to choose, then confirm your nomination or suspect. Number keys 1–9 and 0 (seat 10) also choose a director. You can ask about votes and inspect revealed roles the same way.</p>
   <p>Outside the seat controls, arrow keys turn the table. Use + and − to zoom, Home to reset the view and Escape to hide a private card.</p>
   <p>Play solo against simulated directors or share one device. Keep it facing away from the group during private turns. The deck has five Fire cards and five Pay cards, plus one extra Pay card with five or six players.</p>
   <h3>Read the room</h3><p>In solo play, tap another pawn after the count to hear that director defend their vote. They can bluff. If a signed recommendation contradicts the claim, the chair lied. If the CFO switched, nobody else can verify what the chair offered.</p>
   <h3>Private roles</h3><p>Pawn colors identify seats. Your card and seal show your allegiance. Founders can match the smaller pawns in their folio to the CEO and other allies. Use My role to check your card in solo play or on your private turn. Hide it before handing over a shared device. Everyone’s seals appear together at the end.</p>
   <h3>Explore HQ</h3><p>Use the compass or press E to visit the exhibits. From the main menu you can also orbit the box and tap a framed sign. Pick an exhibit and tap it again to try it. Light up the city at HQ Tower to play by lamplight.</p>
   <p>Keys 1–3 move between exhibits. Escape returns to the same turn. A shared device will ask the current player to reopen a private turn.</p>
   <p class="fine">Founder Killer is fictional startup satire. Unaffiliated with YC or NVIDIA.</p><button class="btn hot" data-act="close">Back to table</button>`)
  soundControls()
}
// Only completed public events belong in either view of the minutes.
function meetings(history){
  const rows=[]
  for(const event of history){
    if(event.kind==='election'){
      const yes=event.votes.filter(Boolean).length
      rows.push({id:rows.length+1,vote:event,yes,no:event.votes.length-yes})
    }else if(rows.length)rows.at(-1)[event.kind]=event
  }
  return rows.reverse()
}
function outcome({vote,yes,no}){
  return vote.pass?'Elected':yes===no?'Tie · rejected':'Rejected'
}
function resolutionNote(r){
  if(!r)return ''
  let reason='Blind draw after two rejections.'
  if(r.slot!==null){
    const pick=r.slot?'switched folders':'signed the recommendation'
    const proof=r.slot?'The original card stays secret.':r.claim!==r.policy?'The chair bluffed.':'The claim matched.'
    reason=`${name(r.chair)} claimed ${policy(r.claim)}. ${name(r.nominee)} ${pick}. ${proof}`
  }
  return `<div class="note"><strong>${policy(r.policy)} motion</strong><div>${reason}</div></div>`
}
function inquiryNote(r){
  if(!r)return ''
  const result=r.pick===-1?'No majority':name(r.pick)+(r.success?' was Jensen':' was cleared')
  const counts=r.counts.map((v,i)=>v?`<span>${name(i)} <b>${v}</b></span>`:'').join('')
  return `<div class="note"><strong>CEO inquiry · ${result}</strong><div>Anonymous totals</div><div class="totals">${counts}</div></div>`
}
function minutes(row,latest){
  const {id,vote,yes,no,resolution,inquiry}=row
  const voters=side=>vote.votes.map((v,i)=>v===side?name(i):'').filter(Boolean).join(', ')||'—'
  return `<details class="meeting" data-meeting="${id}" ${latest?'open':''}>
    <summary><span class="number">${String(id).padStart(2,'0')}</span>
      <span class="candidate">${name(vote.nominee)} for CFO<small>Chair · ${name(vote.chair)}</small></span>
      <span class="decision ${vote.pass?'aye':'nay'}">${outcome(row)}<small>${yes} yes · ${no} no</small></span>
      <i aria-hidden="true"></i></summary>
    <div class="distribution"><b class="aye">✓ Yes · ${yes}</b><span>${voters(true)}</span>
      <b class="nay">× No · ${no}</b><span>${voters(false)}</span></div>
    ${resolutionNote(resolution)}${inquiryNote(inquiry)}
  </details>`
}
function votingGrid(rows){
  const columns=fn=>rows.map(fn).join('')
  const head=columns(({id,vote})=>`<th scope="col"><button data-jump="${id}" aria-label="Meeting ${id}, ${name(vote.nominee)} for CFO">${String(id).padStart(2,'0')}</button></th>`)
  const body=rows[0].vote.votes.map((_,i)=>{
    const cells=columns(({vote})=>vote.votes[i]?
      '<td class="aye"><span aria-hidden="true">✓</span><span class="visuallyhidden">Yes</span></td>':
      '<td class="nay"><span aria-hidden="true">×</span><span class="visuallyhidden">No</span></td>')
    return `<tr><th scope="row">${name(i)}</th>${cells}</tr>`
  }).join('')
  return `<div class="gridHint"><span><b class="aye">✓ Yes</b>　<b class="nay">× No</b></span>Choose a meeting number for details.</div>
    <div class="panGrid" hidden><button aria-label="Later meetings">← Newer</button><button aria-label="Earlier meetings">Older →</button></div>
    <div class="voteScroll" tabindex="0" role="region" aria-label="Votes by director">
    <table aria-label="Director votes by meeting"><thead><tr><th scope="col">Meeting</th>${head}</tr></thead>
    <tbody>${body}</tbody><tfoot><tr><th scope="row">Yes–No</th>
      ${columns(row=>`<td class="${row.vote.pass?'aye':'nay'}">${row.yes}–${row.no}</td>`)}</tr></tfoot></table></div>`
}
function log(){
  const rows=meetings(g.history)
  if(!rows.length)return popup('Vote history','<p>No votes have been counted yet.</p><p class="fine">Only public results appear here.</p>')
  popup('Vote history',`<div class="recordModes" role="group" aria-label="View">
    <button data-view="meetings" aria-pressed="true">Meetings</button>
    <button data-view="grid" aria-pressed="false">Voting grid</button></div>
    <div class="pages"><section id="meetings">${rows.map((r,k)=>minutes(r,k===0)).join('')}</section>
    <section id="grid" hidden>${votingGrid(rows)}</section></div>`,'record')
  const modes=modal.querySelectorAll('[data-view]')
  const grid=modal.querySelector('.voteScroll')
  const pan=modal.querySelector('.panGrid')
  const [newer,older]=pan.children
  function fitGrid(){
    const width=grid.scrollWidth-grid.clientWidth
    pan.hidden=width<1
    newer.disabled=grid.scrollLeft<1
    older.disabled=grid.scrollLeft>=width-1
  }
  grid.onscroll=fitGrid
  newer.onclick=()=>grid.scrollBy(-grid.clientWidth*.6,0)
  older.onclick=()=>grid.scrollBy(grid.clientWidth*.6,0)
  const observer=new ResizeObserver(fitGrid)
  observer.observe(grid)
  modal.addEventListener('close',()=>observer.disconnect(),{once:true})
  function show(view){
    for(const b of modes){
      const visible=b.dataset.view===view
      b.setAttribute('aria-pressed',String(visible))
      modal.querySelector('#'+b.dataset.view).hidden=!visible
    }
    modal.querySelector('.pages').scrollTop=0
    if(view==='grid')fitGrid()
  }
  for(const b of modes)b.onclick=()=>show(b.dataset.view)
  for(const b of modal.querySelectorAll('[data-jump]'))b.onclick=()=>{
    show('meetings')
    const row=modal.querySelector('[data-meeting="'+b.dataset.jump+'"]')
    row.open=true
    row.querySelector('summary').focus({preventScroll:true})
    row.scrollIntoView({block:'start'})
  }
}
function intro(){
  effects.quiet()
  actions={};g=null;activePhase='menu';resumeTurn=null
  statusBar.replaceChildren()
  document.body.className='menu';delete document.body.dataset.step
  statusBar.hidden=true;$('[data-act=log]').hidden=true
  hud.innerHTML=`<h1 class="visuallyhidden">Founder Killer</h1><div class="row"><button class="btn hot" data-act="solo"><svg viewBox="0 0 24 24"><path fill="currentColor" d="m6 4 14 8-14 8Z"/></svg>Play solo</button><button class="btn dark" data-act="local"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.3"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5q5 3 0 6M18 14q4 1 4 6"/></svg>Pass &amp; play</button></div><div class="sub">Hidden roles　 /　 5–10 seats　 /　 3D tabletop</div>`
  desk.home()
}
// The brass nameplates use capitals. Reject collisions there and in the
// handoff prompt without changing how a player spells their name.
function seatLabel(n){
  return n.normalize('NFKC').replace(/\p{Default_Ignorable_Code_Point}/gu,'').replace(/\s+/gu,' ').trim().toUpperCase()
}
function setup(solo,restore){
  lastMode=solo
  const customNames=solo?soloNames:sharedNames
  const names=Array.from({length:baseCount},(_,i)=>`<label><span style="background:${['#d69838','#3a7991','#bc3320','#e8d8ac','#6653a8','#428660','#b54e79','#62707c','#df7e36','#80a1a5'][i]}"></span><input required autocomplete="off" maxlength="12" value="${xml(customNames[i])}" aria-label="Seat ${i+1}" ${solo&&i?'disabled':''}>${solo?(i?'CPU':'You'):String(i+1).padStart(2,'0')}</label>`).join('')
  popup(solo?'Solo table':'Pass & play',`<p>${solo?'Take the chair against '+(baseCount-1)+' simulated directors.':'Enter names in seating order. Pass one device for private ballots.'}</p>
    <div class="adjust">Directors <button class="tool" data-act="less" aria-label="Remove seat" ${baseCount<=5?'disabled':''}>−</button><b tabindex="-1" aria-label="${baseCount} directors">${baseCount}</b><button class="tool" data-act="more" aria-label="Add seat" ${baseCount>=10?'disabled':''}>+</button></div>
    <form id="lineup"><div id="names">${names}</div><small role="alert"></small><button type="submit" class="btn hot">Deal roles ${next}</button></form>`)
  if(restore){
    const button=modal.querySelector('[data-act='+restore+']')
    const target=button.disabled?modal.querySelector('.adjust b'):button
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'nearest'})
  }
  $('#lineup').onsubmit=e=>{
    e.preventDefault();saveNames()
    const roster=customNames.slice(0,baseCount)
    const labels=roster.map(seatLabel)
    const bad=labels.findIndex((n,i)=>!n||labels.indexOf(n)!==i)
    if(bad!==-1){
      $('#lineup small').textContent=labels[bad]
        ? `Seats ${labels.indexOf(labels[bad])+1} and ${bad+1} need different names.`
        : `Enter a visible name for seat ${bad+1}.`
      $('#names').querySelectorAll('input')[solo?0:bad].select()
      return
    }
    modal.close();start(solo,roster)
  }
}
function saveNames(){
  const customNames=lastMode?soloNames:sharedNames
  document.querySelectorAll('#names input').forEach((a,i)=>customNames[i]=a.value.replace(/\p{Bidi_Control}/gu,'').trim())
}
function start(solo,roster){
  effects.quiet()
  g=R.create(roster,solo)
  currentPlayer=0
  document.body.className='playing'
  statusBar.hidden=false;$('[data-act=log]').hidden=false
  effects.cue('deal')
  if(solo)showRole(0);else transfer(0,'Role card',()=>showRole(0))
}
function btn(key,title,fn,kind='hot'){
  actions[key]=fn
  return `<button data-act="${key}" class="btn ${kind}">${title}</button>`
}
// Only one seat belongs to the tab order. The other buttons stay available
// to assistive technology without covering the 3D pieces when focused.
function seatArrow(direction){
  const prev=direction<0
  return `<button class="stepSeat" data-cycle="${direction}" aria-label="${prev?'Previous':'Next'} director" tabindex="-1">${icon(prev?'m15 5-7 7 7 7':'m9 5 7 7-7 7')}</button>`
}
function seatKeys(seats,verb,select,selected=null){
  const buttons=seats.map(i=>{
    const key=(verb==='Inspect'?'inspect':'pick')+i
    actions[key]=()=>select(i)
    const order=i===(selected??seats[0])?0:-1
    return `<button class="btn seatKey" data-act="${key}" tabindex="${order}" aria-keyshortcuts="${(i+1)%10}" aria-label="${verb} ${name(i)}, seat ${i+1}"><span>${String(i+1).padStart(2,'0')}</span>${verb==='Choose'?'':verb+' '}${name(i)}</button>`
  })
  const browse=verb==='Choose'&&selected===null?'<button class="browse" tabindex="-1">Browse seats</button>':''
  return `<div class="keys" role="toolbar" aria-label="Directors, use left and right arrows">${seatArrow(-1)}${buttons.join('')}${seatArrow(1)}</div>${browse}`
}
const confirmation=button=>button?seatArrow(-1)+button+seatArrow(1):''
function focusSeat(el){
  const list=hud.querySelectorAll('.seatKey')
  for(const item of list)item.tabIndex=item===el?0:-1
  el.focus({preventScroll:true})
}
function cycleSeat(direction,revise=false){
  const seats=[...hud.querySelectorAll('.seatKey')]
  const i=seats.findIndex(el=>el.tabIndex===0)
  const target=seats[(i+direction+seats.length)%seats.length]
  if(revise)act(target.dataset.act)
  else focusSeat(target)
}
// Keep the current director focused while tapping either side of the picker.
hud.addEventListener('pointerdown',e=>{if(e.target.closest('.stepSeat'))e.preventDefault()})
hud.addEventListener('click',e=>{
  const step=e.target.closest('.stepSeat')
  if(step)cycleSeat(+step.dataset.cycle,!step.closest('.keys'))
  if(e.target.closest('.browse'))cycleSeat(0)
})
hud.addEventListener('focusin',e=>desk?.focusPiece(e.target.dataset.act))
hud.addEventListener('focusout',()=>desk?.focusPiece())
function players(opts){
  return g.seats.map(i=>{
    const chair=i===g.chair,chief=i===g.nominee,you=g.solo&&i===0
    let status=chair?'CHAIR':chief?'CFO':g.prev===i&&g.phase==='nominate'?'NOT FOR CFO':'DIRECTOR'
    let tone=chair?'#855322':chief?'#285260':'#253234'
    if(opts.end){
      status=R.titles[g.roles[i]].toUpperCase()
      tone=['#ad341f','#115d4e','#282335'][g.roles[i]]
    }else if(opts.count){
      status=g.votes[i]?'YES':'NO';tone=g.votes[i]?'#126051':'#ae3420'
    }else if(opts.suspects){
      status=opts.suspects[i]+' VOTE'+(opts.suspects[i]===1?'':'S')
    }else if(opts.selected===i){status='SELECTED';tone='#95411c'}
    else if(opts.available?.includes(i)){status=opts.hunt?'SUSPECT':'NOMINATE';tone='#25564c'}
    if(you)status='YOU · '+status
    return {name:g.roster[i],tone,status,mark:!opts.end&&chair,selected:opts.selected===i,
      ...(opts.end?{revealed:g.roles[i]}:{}),
      choice:opts.available?.includes(i)||(opts.count&&g.solo&&!you)?'pick'+i:null,voted:opts.count?g.votes[i]:null}
  })
}
// All inputs are mirrored in the DOM. Canvas targets and keyboard actions share callbacks.
function render(id,title,desc,controls,opts={}){
  const cover=privateTurns.has(activePhase)
  const handlers=actions
  resumeTurn=()=>{actions=handlers;render(id,title,desc,controls,opts)}
  document.body.dataset.step=id
  activePhase=id
  const list=players(opts)
  const rounds=1+g.history.filter(h=>h.kind==='election').length-(['rollcall','recommend','review','signed','inquiry','finding','end'].includes(g.phase)?1:0)
  const canCheck=(g.solo||privateTurns.has(id))&&!['role','peek','inspect','end','transfer'].includes(id)
  const top=canCheck?`<button data-act="mine" aria-label="My role"><span>${name(currentPlayer)} · </span>My role</button>`:`<span>Table of ${list.length}</span>`
  const tally=opts.tally
  const counting=tally&&!tally.sealed&&!tally.done
  const blocked=g.failed+'/2 blocked'
  statusBar.innerHTML=`${top}<i></i><span>Meeting ${rounds}</span><i></i><span>${counting?'Counting':blocked}</span>`
  function cue(title,desc,controls){
    hud.innerHTML=`<div class="cue"><h2 tabindex="-1">${title}</h2><p>${desc}</p></div><div class="row">${controls}</div>`
    hud.querySelector('h2').focus({preventScroll:true})
  }
  if(counting){
    cue('Counting votes',name(g.nominee)+' needs '+tally.needed+' yes votes.','<button class="btn dark" data-act="skip">Show result</button>')
    const progress=statusBar.lastElementChild
    tally.report=(count,done)=>{
      if(!done){
        progress.textContent=count+' of '+list.length+' read'
        effects.cue('flap')
        return
      }
      progress.textContent=blocked
      cue(title,desc,controls)
      effects.cue(tally.passed?'approved':'rejected')
    }
  }else cue(title,desc,controls)
  desk.change({players:list,cards:opts.cards,land:opts.land,impact:opts.impact,score:[...g.score],left:g.deck.length,cover,tally})
  // Reopening the same turn after checking a role is not another landing.
  opts.impact=null
}
function sealed(action){return {key:'sealed',draw:()=>Print.card('','hidden'),action}}
function transfer(i,label,callback){
  actions={};currentPlayer=i
  // No private face or 3D action exists on the handoff. Ignore a second
  // tap landing on the next button when someone closes their card.
  render('transfer','Pass to '+name(i),'Seat '+(i+1)+' · '+label+' · Keep the next move private.',btn('private','I’m '+name(i),callback),{cards:[{key:'sleeve',draw:Type.sleeve,stamp:3,seat:i}]})
  guardHandoff('private')
}
function guardHandoff(action){
  const confirm=$('[data-act='+action+']')
  confirm.disabled=true
  setTimeout(()=>{confirm.disabled=false},400)
}
function coverSharedTurn(){
  if(!g||g.solo||!privateTurns.has(activePhase))return
  if(modal.open)modal.close()
  transfer(currentPlayer,'Private turn',resumeTurn)
}
function leavePage(){
  effects.quiet()
  coverSharedTurn()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leavePage()})
window.addEventListener('pagehide',leavePage)
$('#world').addEventListener('webglcontextlost',leavePage)
function roleDesc(i){
  const v=R.view(g,i)
  if(v.role===2)return 'You’re Jensen. Stay hidden and pass three Pay motions. You don’t know the other Founders.'
  if(v.role===0)return 'Expose the CEO or pass three Fire motions. Your teammates are hidden.'
  const peers=v.allies.filter(j=>j!==v.ceo).map(name)
  return 'Protect '+name(v.ceo)+' (CEO) and pass three Pay motions.'+(peers.length?' Your fellow '+(peers.length===1?'Founder is ':'Founders are ')+peers.join(' and ')+'.':'')
}
function identity(i,action){
  const {role,ceo,allies}=R.view(g,i)
  // Only a Founder receives contacts. The crowned contact is always first.
  const contacts=ceo===null?[]:[ceo,...allies.filter(j=>j!==ceo)]
  return {cards:[{key:'role'+role,draw:()=>Type.role(role),seat:i,stamp:role,contacts,flip:true,action}]}
}
function recall(){
  if(!$('[data-act=mine]'))return
  const i=currentPlayer,back=resumeTurn
  actions={}
  render('peek',name(i)+' · '+R.titles[R.view(g,i).role],roleDesc(i),btn('hide','Hide my role',back),identity(i,'hide'))
}
function showRole(i){
  actions={};currentPlayer=i
  const role=R.view(g,i).role
  const ok=()=>{
    if(!g.solo&&i+1<g.seats.length)transfer(i+1,'Role card',()=>showRole(i+1))
    else if(g.solo)nominate()
    else {actions={};render('start','Roles dealt','Bring everyone back to the table.',btn('continue','Start meeting',nominate))}
  }
  render('role',name(i)+' · '+R.titles[role],roleDesc(i),btn('ready',g.solo?'Take your seat':'Hide my role',ok),identity(i,'ready'))
}
function bot(i){return R.bot(R.view(g,i))}
function nominate(selected=null){
  actions={}
  if(g.solo&&g.chair!==0){R.nominate(g,bot(g.chair).nominate());return election()}
  const chair=g.solo?'You’re chair':name(g.chair)+' is chair'
  const options=R.eligible(g)
  const keys=seatKeys(options,'Choose',nominate,selected)
  const call=selected===null?'':btn('nominate','Nominate '+name(selected),()=>{R.nominate(g,selected);election()})
  render('nominate',chair+' · Pick a CFO',selected===null?'Choose a pawn to propose a finance chief. The board will vote on your pick.':'Choose another pawn or put this nomination to a vote.',
    keys+confirmation(call),{available:options,selected})
}
function election(){
  actions={}
  const prompt=name(g.chair)+' nominates '+name(g.nominee)
  if(g.solo)return vote(0)
  render('election',prompt,'Discuss the choice. A majority must approve the CFO.',btn('continue','Start voting',()=>transfer(0,'Election',()=>vote(0))))
}
function vote(i){
  actions={};currentPlayer=i
  const controls=btn('yes','Vote yes',()=>cast(true),'mint')+btn('no','Vote no',()=>cast(false),'hot')
  const cards=[true,false].map(v=>({key:'vote'+v,draw:()=>Type.ballot(v),action:v?'yes':'no',ballot:v}))
  const need=majority(g.seats.length)+' yes votes needed.'
  render('vote','Approve '+name(g.nominee)+' as CFO?',name(g.chair)+' is chair. '+(g.solo?'':'Private vote for '+name(i)+'. ')+need+(g.failed?' Rejection forces a blind draw.':''),controls,{cards})
}
function cast(v){
  // Keep the last ballot sealed until the device has been set down.
  // Counting it early also changes the public log and rejection counter.
  if(!g.solo&&g.votes.length===g.seats.length-1){
    actions={}
    render('public','Ballots sealed','Place the device where everyone can see it.',btn('show','Count votes',()=>{
      R.cast(g,v)
      rollcall()
    }),{tally:{sealed:true,nominee:g.nominee}})
    guardHandoff('show')
    return
  }
  R.cast(g,v)
  if(g.solo)while(g.phase==='vote')R.cast(g,bot(g.votes.length).vote())
  if(g.phase==='vote')return transfer(g.votes.length,'Election',()=>vote(g.votes.length))
  rollcall()
}
// Public statements can be spin. The only inputs are the minutes and the
// displayed names. Reading a comment never consumes game randomness.
function comments(history){
  const vote=history.at(-1),past=history.slice(0,-1)
  const {chair,nominee:nom}=vote
  const a=name(chair),b=name(nom)
  const last=past.at(-1)
  const blocked=last?.kind==='election'&&!last.pass
  const deals=past.filter(r=>r.kind==='resolution'&&r.slot!==null)
  const lie=deals.findLast(r=>r.chair===chair&&r.slot===0&&r.policy!==r.claim)
  const kept=deals.findLast(r=>r.chair===chair&&r.slot===0&&r.policy===r.claim)
  const track=deals.findLast(r=>r.nominee===nom)
  const used=new Set()
  return vote.votes.map((yes,i)=>{
    if(!i)return null
    if(i===chair){
      if(blocked)return `I preferred ${b} to a blind draw.`
      if(!vote.pass)return `I picked ${b} to keep me honest. I’d do it again.`
      if(track)return `I’ve seen ${b} ${track.slot?'switch folders':'sign a deal'}. That’s who I want.`
      return `I’ll pick the motion. ${b} can check my work.`
    }
    if(i===nom){
      if(!yes)return `I didn’t ask to sign off on ${a}’s deal.`
      if(lie)return `${a} bluffed before. I want the final say.`
      if(!vote.pass)return `I wanted a chance to check ${a}’s pitch.`
      return blocked?'I’d rather read the chair than draw blind.':`If I don’t buy ${a}’s pitch, I can switch.`
    }
    const reasons=[]
    if(lie){
      const evidence=`${a} said ${policy(lie.claim)}. We got ${policy(lie.policy)}.`
      reasons.push(evidence+(yes?` I’m betting on ${b}.`:' That cost my vote.'))
    }
    if(blocked){
      if(last.nominee===nom&&last.votes[i]!==yes)reasons.push(yes?`I’ve changed my mind. ${b} beats a blind draw.`:`I backed ${b} once. That was enough.`)
      reasons.push(yes?`Another no leaves it to the deck. I’ll take ${b}.`:`I’d risk a blind draw before trusting this pair.`)
    }
    const prev=past.findLast(r=>r.kind==='election'&&r.chair!==nom&&r.nominee!==nom&&r.nominee!==i)
    if(prev&&prev.votes[i]===prev.votes[nom]&&yes)reasons.push(`${b} and I both voted ${prev.votes[i]?'for':'against'} ${name(prev.nominee)}.`)
    if(prev&&prev.votes[i]!==prev.votes[nom]&&!yes)reasons.push(`${b} and I disagreed over ${name(prev.nominee)}. I’m still wary.`)
    if(track?.slot===1)reasons.push(yes?`${b} switched folders before. I like the nerve.`:`${b} switched us into ${policy(track.policy)}. Once was enough.`)
    if(kept&&yes)reasons.push(`${a} promised ${policy(kept.claim)} and delivered. Good enough for me.`)
    const lines=yes?[
      `I want to see what ${b} does with the pen.`,`Let ${a} make a pitch we can check.`,
      `I thought ${b} deserved a shot.`,`I’d trust ${b} to spot a bluff.`,
      `I’d rather get a motion on the books.`,`I want ${a} on the record before the chair rotates.`,
      `${b} can handle the pressure.`,`I’m holding them both to this vote.`
    ]:[
      `I’d rather hear the next chair’s pick.`,`I don’t trust ${b} to push back on ${a}.`,
      `I want someone else checking ${a}’s work.`,`I’m keeping ${b} away from the signature line.`,
      `I’d take ${b} under a different chair.`,`That’s a lot of trust to put in ${a}.`,
      `I don’t like those two working together.`,`I’d rather see ${b} run the meeting.`
    ]
    const start=(i+past.length)%lines.length
    const line=reasons.concat(lines.slice(start),lines.slice(0,start)).find(s=>!used.has(s))
    used.add(line)
    return line
  })
}
function rollcall(){
  actions={}
  const yes=g.votes.filter(Boolean).length,passed=g.history.at(-1).pass
  const no=g.seats.length-yes
  const msg=passed?'The chair reads two motions privately.':g.failed===2?'Two rejections. The deck decides the motion.':'One more rejection forces a blind draw.'
  const proceed=()=>{
    R.open(g)
    if(g.phase==='nominate')return nominate()
    if(g.phase==='signed')return result()
    if(!g.solo)return transfer(g.chair,'Private documents',()=>offer())
    if(g.chair===0)return offer()
    R.recommend(g,...bot(g.chair).offer());announcement()
  }
  let controls=btn('continue',passed?'Open the meeting':g.failed===2?'Draw a motion':'Next chair',proceed)
  controls+='<button class="btn dark" data-act="log">Vote history</button>'
  const prompt=msg+(g.solo?' Tap a director to ask about their vote.':'')
  if(g.solo){
    const statements=comments(g.history)
    const ask=i=>{
      desk.finishCount()
      const key=desk.speaker('pick'+i)
      const who=`<b class="speaker">${name(i)} · ${g.votes[i]?'Yes':'No'}</b>`
      hud.querySelector('.cue p').innerHTML=key?`${who} “${statements[i]}”`:prompt
      for(const button of hud.querySelectorAll('.seatKey'))button.setAttribute('aria-pressed',String(button.dataset.act===key))
    }
    controls+=seatKeys(g.seats.slice(1),'Ask',ask)
  }
  const verdict=passed?' elected':yes===no?' rejected on a tie':' rejected'
  const split=`<span class="split"><b class="green">${yes} Yes</b> · <b class="red">${no} No</b></span>`
  const tally={nominee:g.nominee,needed:majority(g.seats.length),passed,shown:0,done:false}
  render('rollcall',name(g.nominee)+verdict+' '+split,prompt,controls,{count:true,tally})
}
function offer(){
  actions={}
  const cards=g.pair.map((v,i)=>({key:'policy'+v,draw:()=>Print.card(v?'PAY':'FIRE',v?'pay':'fire','MOTION  /  '+(v?'02':'01')),action:'take'+i,flip:true}))
  const controls=g.pair.map((v,i)=>btn('take'+i,'Offer '+(v?'Pay':'Fire')+(g.pair[0]===g.pair[1]?(i?' B':' A'):''),()=>claim(i),v?'mint':'hot')).join('')
  render('offer',name(g.chair)+' · Choose a motion','Only you see both cards. The CFO can accept your pick or switch to the other.',controls,{cards})
}
function claim(slot){
  actions={}
  const submit=v=>{R.recommend(g,slot,v);announcement()}
  const v=g.pair[slot]
  render('claim','What will you tell the board?','Your pick is '+policy(v)+'. You can tell the truth or bluff. The CFO only hears your claim.',
    btn('claim0','Claim Fire',()=>submit(0))+btn('claim1','Claim Pay',()=>submit(1),'mint')+btn('back','Reselect',offer,'dark'),
    {cards:[{key:'policy'+v,draw:()=>Print.card(v?'PAY':'FIRE',v?'pay':'fire','MOTION  /  '+(v?'02':'01'))}]})
}
function announcement(){
  actions={}
  if(g.solo&&g.nominee===0)return review()
  const decide=()=>{if(g.solo){R.review(g,bot(g.nominee).decide());result()}else transfer(g.nominee,'CFO signature',review)}
  render('claimPublic',name(g.chair)+' claims '+policy(g.claim),'The cards are sealed. '+name(g.nominee)+' must sign the pick or switch to the other motion.',btn('continue',g.solo?'See CFO decision':'Pass to CFO',decide),{cards:[sealed(),sealed()]})
}
function review(){
  actions={}
  const choose=v=>{R.review(g,v);result()}
  const cards=[0,1].map(j=>({key:'folder'+j,draw:()=>Type.folder(j),action:'sign'+j}))
  render('review',name(g.chair)+' claims '+policy(g.claim),name(g.nominee)+', sign the chair’s recommendation or switch to the other sealed card.',btn('sign0','Sign it',()=>choose(0),'cream')+btn('sign1','Switch',()=>choose(1)),{cards})
}
function result(){
  actions={}
  const r=g.history.at(-1)
  const phrase=r.slot===null?'The board deadlocked. A motion was drawn blind.':name(r.chair)+' claimed '+policy(r.claim)+'. '+name(r.nominee)+(r.slot?' switched to the other motion.':' signed the recommendation.')
  const impact=()=>effects.cue(r.policy?'pay':'fire')
  render('signed',policy(r.policy)+' motion signed',phrase,btn('continue',g.finish?'Reveal roles':!g.checked&&g.score.every(Boolean)?'Open CEO inquiry':'Next chair',advance),{land:r.policy,impact})
}
function advance(){
  R.next(g)
  if(g.phase==='end')return finish()
  if(g.phase==='nominate')return nominate()
  actions={}
  render('inquiry','Who is the hidden CEO?','One chance. A majority naming Jensen fires him immediately. Otherwise the meetings continue.',btn('continue','Name a suspect',()=>g.solo?guess(0):transfer(0,'CEO inquiry',()=>guess(0))))
}
function guess(i,chosen=null){
  actions={};currentPlayer=i
  const opts=g.seats.filter(j=>i!==j)
  const picks=seatKeys(opts,'Choose',j=>guess(i,j),chosen)
  const controls=chosen===null?'':btn('suspect','Name '+name(chosen),()=>{
    R.accuse(g,chosen)
    if(g.solo)while(g.phase==='inquiry')R.accuse(g,bot(g.votes.length).accuse())
    if(g.phase==='inquiry')return transfer(g.votes.length,'CEO inquiry',()=>guess(g.votes.length))
    finding()
  })
  render('guess',name(i)+' · Name the CEO','Choose a suspect’s pawn. Only the totals will become public.',picks+confirmation(controls),{available:opts,hunt:true,selected:chosen})
}
function finding(){
  actions={}
  const r=g.history.at(-1)
  render('finding',r.success?'CEO exposed':r.pick===-1?'No majority':name(r.pick)+' is cleared',r.success?name(r.pick)+' was Jensen. The board fires him immediately.':'The inquiry is closed. Three matching resolutions decide the game.',btn('continue',r.success?'Reveal roles':'Next chair',advance),{suspects:r.counts})
}
function finish(){
  actions={}
  const victory=(g.roles[0]>0)===Boolean(g.winner)
  const ceo=g.roles.indexOf(2)
  const summary=(g.solo?(victory?'You won. ':'You lost. '):'')+name(ceo)+' was Jensen. '+(g.winner?'The Founders secure $50B.':'The Fascists take the board.')
  const inspect=seatKeys(g.seats,'Inspect',i=>{
    const back=resumeTurn
    const keyboard=document.activeElement?.classList.contains('seatKey')
    const close=()=>{
      back()
      if(keyboard)focusSeat(hud.querySelector('[data-act=inspect'+i+']'))
    }
    actions={}
    render('inspect',name(i)+' · '+R.titles[g.roles[i]],['Wanted Jensen fired.','Backed the pay package.','Jensen held this seat.'][g.roles[i]],btn('hide','Back to results',close),identity(i,'hide'))
  })
  render('end',g.winner?'Pay package approved':'Jensen fired',summary+' Tap a pawn to see its role.',btn('again','Play again',()=>start(g.solo,g.roster))+btn('menu','Main menu',intro,'dark')+inspect,{end:true})
  effects.cue(g.winner?'paid':'fired')
}
const stops=['jensen','tower','sam']
function tour(id){
  effects.quiet()
  if(id&&!desk.state.hq)coverSharedTurn()
  const focus=desk.visit(id)
  const touring=Boolean(focus)
  document.body.classList.toggle('touring',touring)
  $('#tour').hidden=!touring
  $('[data-act=return]').hidden=!touring
  $('#world').ariaLabel=touring?'3D exhibits. Drag to orbit and tap a model to inspect it.':'3D game table. Drag to rotate. Scroll to zoom.'
  if(!touring){
    $('[data-act=explore]').focus({preventScroll:true})
    return
  }
  for(const b of document.querySelectorAll('.stops button'))b.setAttribute('aria-pressed',String(b.dataset.act===focus))
  $('#hq-intro').hidden=focus!=='overview'
  const use=$('[data-act=operate]')
  use.hidden=focus==='overview'
  use.textContent=desk.hqAction()||''
  $('[data-act='+focus+']').focus({preventScroll:true})
}
function act(a){
  if(!desk)return
  if(a==='skip')return desk.finishCount()
  if(activePhase==='rollcall'&&['explore','mine','log','home','rules','continue'].includes(a))desk.finishCount()
  if(a==='explore')return tour('overview')
  if(!desk.state.hq&&stops.includes(a))return tour(a)
  if(desk.state.hq){
    if(a==='return')return tour(null)
    if(a==='operate'||(stops.includes(a)&&a===desk.state.hq)){
      const sound=desk.operate()
      $('[data-act=operate]').textContent=desk.hqAction()||''
      if(sound)effects.cue(sound)
      return
    }
    if(a==='overview'||stops.includes(a))return tour(a)
    if(!['plus','minus','reset','audio'].includes(a))return
  }
  if(a==='plus'||a==='minus')return desk.zoom(a==='plus'?.87:1.15)
  if(a==='reset')return desk.reset()
  if(a==='audio'){effects.toggle();audioIcon();return}
  if(a==='close')return modal.close()
  if(a==='rules')return rules()
  if(a==='log'&&g){effects.cue('paper');return log()}
  if(a==='mine'&&g){effects.cue('paper');return recall()}
  if(a==='home')return !g||activePhase==='end'?intro():popup('Leave this table?','<p>This ends the match and clears all secret roles.</p><div class="row"><button data-act="close" class="btn hot">Stay</button><button data-act="quit" class="btn dark">Leave</button></div>')
  if(a==='quit'){modal.close();return intro()}
  if(a==='more'||a==='less'){saveNames();baseCount=Math.min(10,Math.max(5,baseCount+(a==='more'?1:-1)));return setup(lastMode,a)}
  if(a==='solo'||a==='local'){effects.cue('paper');return setup(a==='solo')}
  if(!actions[a])return
  if(a.startsWith('pick'))effects.cue('pawn')
  else if(['yes','no','suspect','nominate','claim0','claim1','sign0','sign1'].includes(a))effects.cue('seal')
  else if(!['again','show','menu'].includes(a))effects.cue('paper')
  actions[a]()
}
function chooseByKey(action){
  if(activePhase==='rollcall')desk.finishCount()
  const seat=hud.querySelector('[data-act='+action+']')
  if(!seat)return
  focusSeat(seat)
  act(action)
  hud.querySelector('[data-act=nominate],[data-act=suspect],[data-act=continue]')?.focus({preventScroll:true})
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]')
  if(!a?.isConnected||a.disabled)return
  if(a.classList.contains('seatKey'))return chooseByKey(a.dataset.act)
  act(a.dataset.act)
})
window.addEventListener('keydown',e=>{
  if(e.repeat&&(e.key==='Enter'||e.key===' ')&&e.target.tagName==='BUTTON'){e.preventDefault();return}
  if(modal.open||e.ctrlKey||e.metaKey||e.altKey)return
  if(!e.repeat&&e.key.toLowerCase()==='e')return act(desk?.state.hq?'return':'explore')
  if(desk?.state.hq){
    if(e.key==='Escape')return act('return')
    if(/^[123]$/.test(e.key))return tour(stops[Number(e.key)-1])
  }
  if(e.key==='Escape'&&!desk?.state.hq){
    if(actions.hide)return act('hide')
    if(activePhase==='role')return act('ready')
    if(e.target.closest?.('.keys')&&(g.solo||!privateTurns.has(activePhase)))return hud.querySelector('h2').focus({preventScroll:true})
    return coverSharedTurn()
  }
  if(e.target.classList?.contains('seatKey')&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    cycleSeat(e.key==='ArrowLeft'?-1:1)
    return
  }
  if(!desk?.state.hq&&/^\d$/.test(e.key)){
    const action=(activePhase==='end'?'inspect':'pick')+((Number(e.key)+9)%10)
    if(actions[action]){
      if(!e.repeat)chooseByKey(action)
      return
    }
  }
  if(e.key==='0'||e.key==='Home'){e.preventDefault();desk?.reset()}
  if(e.key.startsWith('Arrow')){e.preventDefault();desk?.nudge(e.key)}
  if(e.key==='+'||e.key==='=')desk?.zoom(.89)
  if(e.key==='-')desk?.zoom(1.12)
})
audioIcon();$('[data-act=log]').innerHTML=book
Promise.all(['Anton','Plex','Space'].map(f=>document.fonts.load('32px '+f))).catch(()=>{}).then(()=>{desk=makeTable($('#world'),act);intro()})
