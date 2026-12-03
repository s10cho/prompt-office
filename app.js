'use strict';
const rooms=window.OFFICE_CATALOG,$=id=>document.getElementById(id),all=rooms.flatMap(room=>room.books.map(b=>({...b,room})));let current=null,active='home',toastTimer;
let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('office-favorites')||'[]'))}catch{}
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const zones={
  "thinking": {
    "d": "M 91 87 Q 128 54 160 23 Q 181 6 218 0 L 333 0 Q 359 8 390 28 L 474 75 Q 485 82 481 100 L 459 139 Q 443 156 416 168 L 399 166 Q 338 148 283 146 Q 229 145 181 159 L 87 178 L 15 195 L 0 186 L 0 166 L 49 143 L 66 111 Z",
    "point": [
      255,
      106
    ]
  },
  "research": {
    "d": "M 985 94 Q 1023 69 1058 40 Q 1092 18 1134 11 Q 1178 8 1230 13 L 1519 75 L 1519 202 Q 1454 185 1389 172 Q 1324 158 1260 154 Q 1175 151 1105 167 L 1043 183 Q 1006 167 988 140 L 973 119 Z",
    "point": [
      1240,
      105
    ]
  },
  "quality": {
    "d": "M 0 229 Q 88 200 165 181 Q 218 166 271 168 Q 331 170 384 185 L 429 200 Q 405 224 397 249 L 376 296 L 371 326 L 383 357 Q 330 338 281 336 Q 238 335 191 350 L 76 386 L 0 404 Z",
    "point": [
      233,
      271
    ]
  },
  "engineering": {
    "d": "M 1067 202 Q 1131 180 1194 181 Q 1264 181 1327 192 L 1519 229 L 1519 396 L 1418 367 L 1312 338 Q 1261 325 1217 335 L 1142 356 Q 1112 332 1100 303 L 1086 255 Z",
    "point": [
      1290,
      274
    ]
  },
  "business": {
    "d": "M 0 445 Q 80 419 154 389 Q 219 360 267 366 Q 317 370 367 393 L 465 430 L 470 497 L 422 527 L 401 548 Q 374 569 344 586 L 304 616 Q 265 635 225 641 L 123 644 L 67 631 L 0 607 Z",
    "point": [
      245,
      488
    ]
  },
  "design": {
    "d": "M 1007 427 Q 1100 390 1178 361 Q 1227 348 1276 357 L 1519 418 L 1519 580 Q 1476 606 1437 622 L 1381 650 L 1237 648 L 1174 628 L 1111 602 L 1074 572 L 1031 549 L 1006 521 Z",
    "point": [
      1270,
      481
    ]
  }
};
const svgNS='http://www.w3.org/2000/svg',outline=$('scene-shade'),hint=$('scene-hint');
let hoverRoom=null,selectedRoom=null;
function paintRoom(){
 const id=selectedRoom||hoverRoom,room=rooms.find(r=>r.id===id);
 outline.setAttribute('d',room?'M 0 0 H 1519 V 662 H 0 Z '+zones[id].d:'');
 $('campus').classList.toggle('has-room',Boolean(room));
 for(const p of $('hotspots').querySelectorAll('.room-zone')){
  p.classList.toggle('highlight',p.dataset.room===id);
  p.setAttribute('aria-expanded',String(p.dataset.room===selectedRoom));
 }
 hint.textContent=room?room.name+' · '+room.books.length+'권 · '+(selectedRoom?'열람 중':'공간 열기 →'):'공간을 선택해 지식을 탐색하세요';
 hint.style.setProperty('--hint-color',room?.color||'#a2afbe');
}
function hover(id){hoverRoom=id;paintRoom()}
function selectRoom(id){
 selectedRoom=zones[id]?id:null;hoverRoom=null;paintRoom();
}
function roomZone(r){
 const p=document.createElementNS(svgNS,'path');
 p.setAttribute('d',zones[r.id].d);p.setAttribute('class','room-zone hotspot');p.dataset.room=r.id;
 p.setAttribute('role','button');p.setAttribute('tabindex','0');p.setAttribute('aria-label',r.name+' 열기');p.setAttribute('aria-haspopup','dialog');p.setAttribute('aria-controls','library');p.setAttribute('aria-expanded','false');p.style.setProperty('--room',r.color);
 p.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hover(r.id)});
 p.addEventListener('pointerleave',()=>{if(hoverRoom===r.id)hover(null)});
 p.addEventListener('focus',()=>{if(p.matches(':focus-visible'))hover(r.id)});
 p.addEventListener('blur',()=>{if(hoverRoom===r.id)hover(null)});
 p.addEventListener('click',()=>go(r.id));
 p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(r.id)}});
 $('hotspots').append(p);
}
function linkRoomHover(el,r){if(!r)return;el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hover(r.id)});el.addEventListener('pointerleave',()=>{if(hoverRoom===r.id)hover(null)});el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))hover(r.id)});el.addEventListener('blur',()=>{if(hoverRoom===r.id)hover(null)})}
function go(route,replace=false){const hash='#'+route;if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',hash);render()}
function navButton(label,route,room){const b=make('button','nav-btn',undefined);b.dataset.route=route;const d=make('i','dot');if(room)b.style.setProperty('--room',room.color);b.append(d,make('span','',label));if(room)b.append(make('span','',String(room.books.length)));b.onclick=()=>go(route);linkRoomHover(b,room);$('nav').append(b)}
navButton('오피스 홈','home');navButton('전체 도서관','all');navButton('즐겨찾기','favorites');rooms.forEach(r=>{navButton(r.name,r.id,r);roomZone(r);const tile=make('button','room-tile');tile.style.setProperty('--room',r.color);tile.append(make('span','tile-num','ROOM '+r.num),make('b','',r.name),make('small','',r.en+' · '+r.books.length+'권'));tile.onclick=()=>go(r.id);linkRoomHover(tile,r);$('room-strip').append(tile)});

const panel=$('library'),reader=$('reader'),panelInput=$('panel-search');let returnFocus=null;
const desktop=matchMedia('(min-width: 721px)');
function routeHash(){try{return decodeURIComponent(location.hash.slice(1)||'home')}catch{return 'home'}}
function updateFavorite(){if(current)$('favorite').textContent=favorites.has(current.id)?'★ 즐겨찾기 해제':'☆ 즐겨찾기'}
function render(){
 const hash=routeHash(),target=hash.startsWith('book/')?all.find(b=>b.id===hash.slice(5)):null;
 let next=target?(active!=='home'&&panel.open?active:target.room.id):hash;
 if(target&&rooms.some(r=>r.id===next)&&next!==target.room.id)next=target.room.id;
 if(!rooms.some(r=>r.id===next)&&!['home','all','favorites','search','guide'].includes(next))next='home';
 active=next;const r=rooms.find(r=>r.id===active);
 selectRoom(r?.id||target?.room.id||null);panel.style.setProperty('--panel-room',r?.color||target?.room.color||'#9ab6f2');const point=zones[r?.id||target?.room.id]?.point;panel.style.setProperty('--enter-x',point?((point[0]/1519-.5)*32)+'px':'0px');panel.style.setProperty('--enter-y',point?((point[1]/662-.5)*24)+'px':'10px');
 $('home').hidden=false;
 document.querySelectorAll('.nav-btn').forEach(b=>{b.classList.toggle('active',b.dataset.route===active);b.setAttribute('aria-current',b.dataset.route===active?'page':'false')});
 if(active==='home'){
  current=null;reader.hidden=true;$('reader-empty').hidden=true;document.querySelector('.panel-content').classList.remove('reading');
  if(panel.open)panel.close();return;
 }
 const opening=!panel.open;
 if(opening){returnFocus=document.activeElement;panel.showModal()}
 let list=r?all.filter(b=>b.room.id===r.id):active==='favorites'?all.filter(b=>favorites.has(b.id)):all;
 const query=panelInput.value.trim().toLowerCase(),isSearch=active==='search';
 if(isSearch)list=list.filter(b=>[b.title,b.prompt,b.when,b.room.name,b.room.en].join(' ').toLowerCase().includes(query));
 const selected=target&&list.some(b=>b.id===target.id)?target:(desktop.matches?list[0]||null:null);
 const previous=current?.id;
 $('list-count').textContent=String(list.length).padStart(2,'0');
 $('room-kicker').textContent=r?'ROOM '+r.num+' / '+r.en.toUpperCase():'KNOWLEDGE LIBRARY';
 $('room-title').textContent=r?r.name:({favorites:'즐겨찾기',search:'검색 결과',guide:'활용 가이드'}[active]||'전체 도서관');
 $('room-description').textContent=r?r.desc:active==='guide'?'프롬프트 부스터를 기존 요청에 2~4개만 조합하고, 완료 조건과 외부 검증을 정의하세요.':active==='favorites'?'이 브라우저에 저장된 문서':isSearch?'제목, 문장, 공간 이름으로 검색':'6개 공간의 프롬프트 지식';
 $('count').textContent=list.length+'권';
 const grid=$('book-grid'),oldScroll=grid.scrollTop,focusedBook=document.activeElement?.dataset?.book;grid.replaceChildren();
 if(!list.length)grid.append(make('p','','일치하는 문서가 없습니다.'));
 for(const b of list){
  const btn=make('button','book');btn.dataset.book=b.id;btn.setAttribute('aria-pressed',String(selected?.id===b.id));btn.style.setProperty('--room',b.room.color);
  btn.append(make('small','',b.room.en.toUpperCase()+' · '+b.id.slice(-2)),make('b','',b.title),make('span','open','›'));
  btn.setAttribute('aria-label',b.title+' 문서 열기');btn.onclick=()=>openBook(b);grid.append(btn);
 }
 grid.scrollTop=opening?0:oldScroll;
 current=selected;reader.hidden=!selected;$('reader-empty').hidden=Boolean(selected)||!desktop.matches;
 document.querySelector('.panel-content').classList.toggle('reading',Boolean(selected));
 if(focusedBook&&desktop.matches){[...grid.children].find(x=>x.dataset.book===focusedBook)?.focus({preventScroll:true})}
 if(selected){$('doc-room').textContent=selected.room.name+' / '+selected.id.slice(-2);$('doc-title').textContent=selected.title;$('doc-prompt').textContent=selected.prompt;$('doc-when').textContent=selected.when;$('doc-example').textContent=selected.example;$('doc-source').href=selected.path;updateFavorite();if(previous!==selected.id||opening)reader.scrollTop=0}
}
function openBook(b){go('book/'+b.id);if(!desktop.matches)$('close').focus({preventScroll:true})}
function closeBook(){const id=current?.id;go(active,true);const b=[...document.querySelectorAll('.book')].find(x=>x.dataset.book===id);(b||panelInput).focus({preventScroll:true})}
function closePanel(){panelInput.value='';$('search').value='';go('home');if(returnFocus?.isConnected&&returnFocus!==document.body)returnFocus.focus({preventScroll:true});else document.querySelector('.nav-btn[data-route="home"]')?.focus({preventScroll:true})}
function notify(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800)}
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
panel.addEventListener('close',()=>{if(!panel.open&&active!=='home')go('home',true)});
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()}});
$('back').onclick=closePanel;$('close').onclick=closeBook;
$('copy').onclick=async()=>{if(!current)return;const prompt=current.prompt;try{await navigator.clipboard.writeText(prompt);notify('프롬프트가 복사되었습니다.')}catch{const t=make('textarea');t.value=prompt;reader.append(t);t.select();const ok=document.execCommand('copy');t.remove();notify(ok?'프롬프트가 복사되었습니다.':'복사 실패: 문장을 직접 선택해 주세요.')}};
$('favorite').onclick=()=>{if(!current)return;const id=current.id;if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{localStorage.setItem('office-favorites',JSON.stringify([...favorites]))}catch{notify('브라우저 저장소를 사용할 수 없습니다.')}updateFavorite();if(active==='favorites')render()};
panelInput.addEventListener('input',()=>{go(panelInput.value.trim()?'search':'all',true);panelInput.focus({preventScroll:true})});
$('search').addEventListener('input',e=>{panelInput.value=e.target.value;go(panelInput.value.trim()?'search':'all');panelInput.focus()});
$('all').onclick=()=>{panelInput.value='';go('all')};
$('guide').onclick=()=>go('guide');$('favorites-link').onclick=()=>go('favorites');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.open&&!e.isComposing){e.preventDefault();e.stopPropagation();closePanel();return}if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!panel.open){go('all')}panelInput.focus()}},true);
desktop.addEventListener('change',()=>{if(panel.open)render()});
$('total-docs').textContent=all.length;$('total-rooms').textContent=String(rooms.length).padStart(2,'0');$('central-hub').onclick=()=>go('all');
window.addEventListener('hashchange',render);window.addEventListener('popstate',render);render();
