'use strict';

const $ = selector => document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const calendar=$('#calendar'),picker=$('#picker'),reader=$('#reader');
const restart=$('#restart'),choose=$('#choose');
let state={id:null},columns,entries=[],rows=[],slots=[],active=null;
let layoutTimer,lastWidth=0,motionRun=0;
const storyMode = () => state.kind!=='calendar' && state.kind!=='offer';
const focus = el => el.focus({preventScroll:true});
const behavior = () => reduced.matches?'instant':'smooth';
function element(tag,cls,text){
  const node=document.createElement(tag);
  node.className=cls;
  if(text)node.textContent=text;
  return node;
}
function moving(node,from,to,ms=310,easing='cubic-bezier(.22,.67,.34,1)'){
  if(reduced.matches||ms===0)return;
  return node.animate([from,to],{duration:ms,easing});
}
function settleRows(follow=false){
  // Background tabs can delay the first animation frame. A clock alone
  // would release the moving rows before the ticket strip has opened.
  const ticket=++motionRun;
  const motions=slots.flatMap(slot=>slot.getAnimations().map(anim=>anim.finished));
  const controls=active?[...active.view.querySelectorAll('.body,.datebox .link')]:[];
  const inMotion=motions.length>0;
  calendar.classList.toggle('moving',inMotion);
  for(const node of controls)node.inert=inMotion;
  Promise.allSettled(motions).then(()=>{
    if(ticket!==motionRun)return;
    calendar.classList.remove('moving');
    if(follow&&active)keepInFrame();
    for(const node of controls)node.inert=false;
  });
}

function makeGrid(){
  calendar.replaceChildren();
  columns=Number(getComputedStyle(calendar).getPropertyValue('--columns'));
  rows=[]; entries=[]; slots=[]; active=null;
  for(let i=0;i<12;i++){
    if(i%columns===0){
      const row=element('div','months');
      row.setAttribute('role','group');
      row.setAttribute('aria-label',months[i]+' — '+months[i+columns-1]);
      const slot=element('div','slot');
      slot.id='story-'+slots.length;
      const strike=element('i','strike');
      strike.setAttribute('aria-hidden','true');
      row.append(strike);
      rows.push(row);
      slots.push(slot);
      calendar.append(row,slot);
    }
    const el=element('button','month');
    el.type='button';
    el.dataset.month=i;
    el.setAttribute('aria-controls',slots.at(-1).id);
    el.append(element('span','name',months[i]));
    rows.at(-1).append(el);
    entries.push(el);
    el.addEventListener('click',ev=>{
      if(state.i===i && state.kind==='offer')fold(ev.detail===0);
      else present(offerFor(state,i),ev.detail===0);
    });
    el.addEventListener('keydown',ev=>{
      const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-columns,ArrowDown:columns}[ev.key];
      if(delta){ev.preventDefault();entries[Math.min(11,Math.max(0,i+delta))].focus()}
    });
  }
}
function strikeThrough(count,animate){
  rows.forEach((row,n)=>{
    const start=n*columns;
    const howMany=Math.max(0,Math.min(columns,count-start));
    let fraction=howMany===columns?1:0;
    if(howMany&&howMany<columns) {
      const left=entries[start+howMany-1].firstElementChild.getBoundingClientRect();
      const right=entries[start+howMany].firstElementChild.getBoundingClientRect();
      const rowBox=row.getBoundingClientRect();
      fraction=((left.right+right.left)*.5-rowBox.left)/rowBox.width;
    }
    const strike=row.firstElementChild;
    strike.style.transitionDuration=animate?'':'0s';
    strike.style.transform='translateY(-46%) scaleX('+fraction+')';
  });
}
function draw(animate=true){
  const {kind,i,trip}=state;
  const cutoff=!storyMode()?0:kind==='stayed'?12:kind==='later'?i+1:trip??i;
  restart.hidden=!storyMode();
  $('#instruction').hidden=storyMode();
  entries.forEach((el,k)=>{
    el.classList.toggle('past',k<cutoff);
    el.classList.toggle('current',i===k);
    el.setAttribute('aria-expanded',String(i===k));
  });
  strikeThrough(cutoff,animate);
}

function button(label,act,cls='link'){
  const b=element('button',cls,label);
  b.type='button'; b.dataset.act=act;
  return b;
}
function choice(label,choices,value,update){
  const wrap=element('label','inline-pick');
  const current=element('span','selected-value');
  current.setAttribute('aria-hidden','true');
  const field=element('select','pick');
  field.setAttribute('aria-label',label);
  for(const [k,v] of choices)field.add(new Option(v,k));
  field.value=String(value);
  current.textContent=field.selectedOptions[0].text;
  field.addEventListener('change',()=>{
    current.textContent=field.selectedOptions[0].text;
    update(Number(field.value));
    if(active)resizeHeight(active.slot,active.view.getBoundingClientRect().height,140);
  });
  wrap.append(current,field);
  return wrap;
}

function routeBar(view,data){
  const {id,kind}=state;
  const i=bookingMonth(state);
  const city=stories[id].city;
  const ticket=element('a','cta',party[id]===1&&id!=='whale'?'Забронировать билет':'Забронировать билеты');
  ticket.target='_blank';ticket.rel='noopener noreferrer';
  const details=view.querySelector('.details');
  const updateLink=()=>{
    ticket.href=ticketLink(id,i,state.dates[i],state.age);
    ticket.setAttribute('aria-label',ticket.textContent+' на Туту, Москва — '+city+', '+dateText(i,state.dates[i])+'. В новой вкладке');
  };
  const dates=Array.from({length:daysIn(i)},(_,k)=>[k+1,dateText(i,k+1)]);
  const day=choice('Дата отправления',dates,state.dates[i],d=>{
    state.dates=state.dates.slice();state.dates[i]=d;updateLink();remember(false);
    tripPlanner.selectDate(i,d);
  });
  details.append(day);
  const divider=element('span','divider','·');
  divider.setAttribute('aria-hidden','true');
  details.append(divider);
  if(id==='whale'){
    const ages=Array.from({length:12},(_,k)=>[k,k===0?'до года':k+' '+(k===1?'год':k<5?'года':'лет')]);
    details.append('Взрослый и ребёнок ',choice('Возраст ребёнка на дату отправления',ages,state.age,age=>{
      state.age=age;updateLink();remember(false);
    }));
  }else{
    const n=party[id];
    details.append(n+'\u00a0'+(n===1?'пассажир':'пассажира'));
  }
  view.querySelector('.route').textContent='Москва — '+city;
  const actions=view.querySelector('.actions');
  actions.append(ticket);
  if(kind==='offer'){
    const planButton=element('button','link','План и цены');
    planButton.type='button';
    planButton.addEventListener('click',tripPlanner.open);
    actions.append(planButton);
    actions.append(button('Позже','later'));
  }else{
    actions.append(button(...data.secondary));
  }
  updateLink();
}
function makePanel(){
  const data=chapter(state);
  const {kind,i}=state;
  const view=$('#open-row').content.firstElementChild.cloneNode(true);
  view.dataset.kind=kind;
  const box=view.querySelector('.datebox');
  const h=view.querySelector('h2');
  h.textContent=months[i];
  view.setAttribute('aria-label',h.textContent+(kind==='offer'?'. Билеты':'. История поездки'));
  const picture=view.querySelector('.photo');
  picture.src='./'+data.photo+'.jpg';
  picture.alt=photographs[data.photo][0];
  picture.title='Фото — '+photographs[data.photo][1]+' / Unsplash';
  if(kind!=='offer'){
    if(data.aside)box.append(element('p','aside',data.aside));
    if(data.echo)box.append(element('p','echo',data.echo));
    if(kind==='trip'&&data.edit)box.append(button('Ответить иначе','redo'));
    if(kind==='ask'||kind==='later')box.append(button('К билетам','backToTickets'));
    view.querySelector('.scene').hidden=false;
    const q=view.querySelector('.quote');
    if(data.highlight&&data.copy[0].includes(data.highlight)){
      const [a,b]=data.copy[0].split(data.highlight);
      q.append(a,element('strong','',data.highlight),b);
    }else q.textContent=data.copy[0];
    view.querySelector('.narration').textContent=data.copy[1];
  }
  if(kind==='ask'||kind==='later'){
    view.querySelector('.offer').remove();
    const answers=view.querySelector('.answers');
    if(kind==='ask'){
      answers.append(element('p','reply-title','Твой ответ'),button(...data.primary,'cta'),button(...data.secondary));
    }else {
      answers.append(button(...data.secondary,'cta'),button('Ответить иначе','redo'));
    }
  }else{
    view.querySelector('.answers').remove();
    routeBar(view,data);
  }
  view.addEventListener('click',ev=>{
    const action=ev.target.closest('[data-act]');
    if(action&&view===active?.view)present(advance(state,action.dataset.act),ev.detail===0);
  });
  return view;
}
function resizeHeight(slot,px,duration,fromValue){
  const h=fromValue??slot.getBoundingClientRect().height;
  slot.getAnimations().forEach(a=>a.cancel());
  slot.style.height=px+'px';
  if(Math.abs(h-px)>.2)moving(slot,{height:h+'px'},{height:px+'px'},duration);
}
function fly(label,btn,reverse,duration){
  const origin=btn.querySelector('.name').getBoundingClientRect();
  const target=label.getBoundingClientRect();
  const x=origin.left-target.left,y=origin.top+origin.height/2-target.top-target.height/2;
  const scale=origin.width/target.width;
  const home={transform:'translate('+x+'px,'+y+'px) scale('+scale+')',opacity:.25};
  const here={transform:'translate(0,0) scale(1)',opacity:1};
  return moving(label,reverse?here:home,reverse?home:here,duration);
}
function closePanel(ms,replaceSlot=null){
  if(!active)return;
  const {view,slot,origin}=active;
  active=null;
  view.classList.add('out');view.inert=true;
  if(ms===0||reduced.matches){view.remove();if(slot!==replaceSlot)resizeHeight(slot,0,0);return}
  if(slot!==replaceSlot)resizeHeight(slot,0,ms);
  const h=view.querySelector('h2');
  h.getAnimations().forEach(a=>a.cancel());
  if(!replaceSlot)fly(h,origin,true,ms);
  view.style.opacity='0';
  const leaving=moving(view,{opacity:1},{opacity:0},replaceSlot?100:ms,'ease-out');
  leaving.onfinish=()=>view.remove();
}
function keepInFrame(){
  if(!active)return;
  const bottom=active.view.getBoundingClientRect().bottom+22;
  const top=active.origin.getBoundingClientRect().top-14;
  if(bottom>innerHeight+1||top<0){
    const shift=Math.min(bottom-innerHeight,top);
    if(shift>0||top<0)window.scrollBy({top:top<0?top:shift,behavior:behavior()});
  }
}
function reveal(animate=true,follow=true,key=false){
  const idx=state.i;
  if(idx===null)return;
  const slot=slots[Math.floor(idx/columns)];
  const origin=entries[idx];
  const same=active?.slot===slot;
  const sameTitle=same&&origin===active?.origin;
  const ms=animate&&!reduced.matches?330:0;
  const previousHeight=slot.getBoundingClientRect().height;
  closePanel(ms?(same?140:ms):0,slot);
  const view=makePanel();slot.append(view);active={slot,view,origin};
  const height=view.getBoundingClientRect().height;
  resizeHeight(slot,height,ms,previousHeight);
  if(ms){
    const highlight=view.querySelector('strong');
    if(highlight)moving(highlight,{opacity:0},{opacity:1},780,'cubic-bezier(.68,0,.4,1)');
    // The outgoing words clear before the next reply is readable.
    if(same)view.animate([{opacity:0},{opacity:0,offset:.34},{opacity:1}],{duration:280,easing:'linear'});
    else moving(view,{opacity:0},{opacity:1},310,'ease-out');
    if(!sameTitle)fly(view.querySelector('h2'),origin,false,ms);
    if(state.kind==='ask'){
      moving(view.querySelector('.quote'),{transform:'translateY(7px)',opacity:0},{transform:'none',opacity:1},340);
      moving(view.querySelector('.answers'),{opacity:0},{opacity:1},460,'ease-in');
    }
  }
  $('#live').textContent=months[idx]+'. '+(state.kind==='offer'?view.querySelector('.route').textContent+', '+dateText(idx,state.dates[idx]):chapter(state).copy.join(' '));
  if(key)focus(view.querySelector('h2'));
  settleRows(follow);
}

// Each step can also be undone with the browser's Back command.
function remember(push){
  try{history[push?'pushState':'replaceState']({tutu2027:state},'')}catch{}
}
function present(next,key=false,push=true){
  const previous=state;
  state=next;
  if(push)remember(true);
  if(!state.id){
    $('#live').textContent='';
    closePanel(0);settleRows();
    picker.hidden=false;reader.hidden=true;
    window.scrollTo(0,0);
    if(key)focus($('#start-title'));
    moving(picker,{opacity:.2},{opacity:1},200);
    return;
  }
  const changed=reader.hidden||state.id!==previous.id;
  tripPlanner.selectStory(state.id);
  if(state.i!==null){
    const month=bookingMonth(state);
    const previousMonth=previous.i==null?null:bookingMonth(previous);
    if(changed||month!==previousMonth||state.dates[month]!==previous.dates?.[month]){
      tripPlanner.selectDate(month,state.dates[month]);
    }
  }
  if(changed){
    closePanel(0);
    picker.hidden=true;reader.hidden=false;
    $('#promise').textContent=stories[state.id].title;
    window.scrollTo(0,0);makeGrid();
    moving(reader,{opacity:0},{opacity:1},255);
    lastWidth=document.documentElement.clientWidth;
    if(key)focus($('#title'));
  }
  draw(!changed);
  if(state.i===null){
    $('#live').textContent='';
    const current=active?.origin;
    closePanel(330);settleRows();
    if(key&&current)focus(current);
    if(!changed)window.scrollTo({top:0,behavior:behavior()});
  }else reveal(true,true,key);
}
function fold(key){
  present({...cleanYear(state.id),dates:state.dates,age:state.age},key);
}
function layout(){
  if(reader.hidden)return;
  const rebuild=columns!==Number(getComputedStyle(calendar).getPropertyValue('--columns'));
  if(rebuild)makeGrid();
  draw(false);
  if(rebuild&&state.i!==null)reveal(false,false);
  else if(active)resizeHeight(active.slot,active.view.getBoundingClientRect().height,0);
  lastWidth=document.documentElement.clientWidth;
}
window.addEventListener('resize',()=>{
  if(lastWidth===document.documentElement.clientWidth)return;
  cancelAnimationFrame(layoutTimer);layoutTimer=requestAnimationFrame(layout);
});
document.fonts.ready.then(layout);
document.addEventListener('keydown',ev=>{
  if(ev.key!=='Escape'||ev.target.matches('select')||reader.hidden)return;
  if(state.i===null)present({id:null},true);
  else fold(true);
});
restart.addEventListener('click',ev=>fold(ev.detail===0));
choose.addEventListener('click',ev=>present({id:null},ev.detail===0));
for(const [id,story] of Object.entries(stories)){
  const row=element('button','option');
  row.type='button';
  row.dataset.id=id;
  row.append(element('span','',story.title));
  row.addEventListener('click',ev=>present(cleanYear(id),ev.detail===0));
  $('#list').append(row);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
remember(false);
window.addEventListener('popstate',ev=>present(ev.state?.tutu2027||{id:null},false,false));
