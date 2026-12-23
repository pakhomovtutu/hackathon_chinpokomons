'use strict';

const genitive = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const locative = 'январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре'.split(' ');
const weekdays = ['вс','пн','вт','ср','чт','пт','сб'];
const party = {mom:2, friends:4, whale:1, love:2, altai:1, solo:1, home:1};
const pad = n => String(n).padStart(2,'0');
const dayOfWeek = (i,d) => new Date(Date.UTC(2027,i,d)).getUTCDay();
const daysIn = i => new Date(Date.UTC(2027,i+1,0)).getUTCDate();
const suggestedDay = i => 8+(5-dayOfWeek(i,8)+7)%7;
const dateText = (i,d) => d+' '+genitive[i]+', '+weekdays[dayOfWeek(i,d)];
function ticketLink(id,i,d,age) {
  const url = new URL(stories[id].url);
  if (id==='altai') {
    url.searchParams.set('class','Y');
    url.searchParams.set('travelers','1');
    url.searchParams.set('route[0]','491-'+pad(d)+pad(i+1)+'2027-10105');
  } else {
    url.searchParams.set('date',[pad(d),pad(i+1),'2027'].join('.'));
    url.searchParams.set('travelers',id==='whale'?'1.'+age:String(party[id]));
  }
  return url.href;
}

function cleanYear(id) {
  return {id, i:null, kind:'calendar', trip:null, waited:[], alternate:false, first:null,
    dates:months.map((_,i)=>suggestedDay(i)), age:7};
}

// A calendar tap always brings up the ticket offer. Only “Позже” starts
// the conversation. A point in a story can be revisited without losing it.
function offerFor(s,i) {
  const resume = s.kind==='offer' ? s.resume : s.kind!=='calendar' ? s : null;
  const waited = s.trip==null ? s.waited.filter(n=>n<i) : [];
  return {...cleanYear(s.id),kind:'offer',i,dates:s.dates,age:s.age,waited,
          resume: resume && bookingMonth(resume)===i ? resume : null};
}
function bookingMonth(s){
  if (s.kind==='went'||s.kind==='stayed') return s.previous;
  return s.trip??s.i;
}
function startScene(s) {
  if(s.resume) return {...s.resume,dates:s.dates,age:s.age};
  const {resume,...clean}=s;
  return {...clean,first:s.waited[0]??s.i,kind:'ask'};
}

function advance(s,action){
  const {i,kind,trip,waited}=s;
  if(action==='later')return startScene(s);
  if(action==='backToTickets')return offerFor(s,bookingMonth(s));
  if(action==='go')return {...s,kind:'trip',trip:i,previous:i};
  if(action==='wait'){
    const next={...s,waited:[...waited,i],trip:null,kind:'later',previous:s.first};
    return i===11?{...next,kind:'stayed'}:next;
  }
  if(action==='redo'){
    return {...s,i:trip??i,kind:'ask',trip:null,waited:waited.filter(k=>k<(trip??i))};
  }
  if(action==='next'){
    const next=nextBeat(s);
    if(kind==='later')return {...s,i:next,kind:next===11?'stayed':'ask'};
    return {...s,i:next,kind:next===11?'went':'trip'};
  }
  if(action==='compare'){
    const went=kind==='stayed';
    return {...s,kind:went?'went':'stayed',trip:went?s.previous:null,alternate:!s.alternate};
  }
  return s;
}
