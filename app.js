'use strict';
const rooms=window.OFFICE_CATALOG,$=id=>document.getElementById(id),all=rooms.flatMap(room=>room.books.map(b=>({...b,room})));let current=null,active='home',toastTimer;
let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('office-favorites')||'[]'))}catch{}
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const zones=[[4,1,31,27],[65,1,33,28],[1,30,32,30],[67,29,32,29],[0,60,34,36],[66,59,34,37]];
function go(route,replace=false){const hash='#'+route;if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',hash);render()}
function navButton(label,route,room){const b=make('button','nav-btn',undefined);b.dataset.route=route;const d=make('i','dot');if(room)b.style.setProperty('--room',room.color);b.append(d,make('span','',label));if(room)b.append(make('span','','10'));b.onclick=()=>go(route);$('nav').append(b)}
navButton('오피스 홈','home');navButton('전체 도서관','all');navButton('즐겨찾기','favorites');rooms.forEach((r,i)=>{navButton(r.name,r.id,r);const b=make('button','hotspot');b.setAttribute('aria-label',r.name+' 열기');const [x,y,w,h]=zones[i];Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});b.append(make('span','',r.name+' · 10권 →'));b.onclick=()=>go(r.id);$('hotspots').append(b);const tile=make('button','room-tile');tile.style.setProperty('--room',r.color);tile.append(make('span','tile-num','ROOM '+r.num),make('b','',r.name),make('small','',r.en+' · 10권'));tile.onclick=()=>go(r.id);$('room-strip').append(tile)});

const panel=$('library'),reader=$('reader'),panelInput=$('panel-search');let returnFocus=null;
function routeHash(){try{return decodeURIComponent(location.hash.slice(1)||'home')}catch{return 'home'}}
function updateFavorite(){if(current)$('favorite').textContent=favorites.has(current.id)?'★ 즐겨찾기 해제':'☆ 즐겨찾기'}
function render(){
 const hash=routeHash(),target=hash.startsWith('book/')?all.find(b=>b.id===hash.slice(5)):null;
 let next=target?(active!=='home'&&panel.open?active:target.room.id):hash;
 if(!rooms.some(r=>r.id===next)&&!['home','all','favorites','search','guide'].includes(next))next='home';
 active=next;const r=rooms.find(r=>r.id===active);
 $('home').hidden=false;
 document.querySelectorAll('.nav-btn').forEach(b=>{b.classList.toggle('active',b.dataset.route===active);b.setAttribute('aria-current',b.dataset.route===active?'page':'false')});
 if(active==='home'){
  current=null;reader.hidden=true;document.querySelector('.panel-content').classList.remove('reading');
  if(panel.open)panel.close();return;
 }
 if(!panel.open){returnFocus=document.activeElement;panel.showModal()}
 let list=r?all.filter(b=>b.room.id===r.id):active==='favorites'?all.filter(b=>favorites.has(b.id)):all;
 const query=panelInput.value.trim().toLowerCase(),isSearch=active==='search';
 if(isSearch)list=list.filter(b=>[b.title,b.prompt,b.when,b.room.name,b.room.en].join(' ').toLowerCase().includes(query));
 $('room-kicker').textContent=r?'ROOM '+r.num+' / '+r.en.toUpperCase():'KNOWLEDGE LIBRARY';
 $('room-title').textContent=r?r.name:({favorites:'즐겨찾기',search:'검색 결과',guide:'활용 가이드'}[active]||'전체 도서관');
 $('room-description').textContent=r?r.desc:active==='guide'?'프롬프트 부스터를 기존 요청에 2~4개만 조합하고, 완료 조건과 외부 검증을 정의하세요.':active==='favorites'?'이 브라우저에 저장된 문서':isSearch?'제목, 문장, 공간 이름으로 검색':'6개 공간의 프롬프트 지식';
 $('count').textContent=list.length+'권';
 const grid=$('book-grid');grid.replaceChildren();
 if(!list.length)grid.append(make('p','','일치하는 문서가 없습니다.'));
 for(const b of list){
  const btn=make('button','book');btn.dataset.book=b.id;btn.setAttribute('aria-pressed',String(target?.id===b.id));btn.style.setProperty('--room',b.room.color);
  btn.append(make('small','',b.room.en.toUpperCase()+' · '+b.id.slice(-2)),make('b','',b.title),make('span','',b.prompt),make('span','open','문서 열기 →'));
  btn.onclick=()=>openBook(b);grid.append(btn);
 }
 current=target||null;reader.hidden=!target;document.querySelector('.panel-content').classList.toggle('reading',Boolean(target));
 if(target){$('doc-room').textContent=target.room.name+' / '+target.id.slice(-2);$('doc-title').textContent=target.title;$('doc-prompt').textContent=target.prompt;$('doc-when').textContent=target.when;$('doc-example').textContent=target.example;$('doc-source').href=target.path;updateFavorite();reader.scrollTop=0}
}
function openBook(b){go('book/'+b.id);$('close').focus({preventScroll:true})}
function closeBook(){const id=current?.id;go(active,true);const b=[...document.querySelectorAll('.book')].find(x=>x.dataset.book===id);(b||panelInput).focus({preventScroll:true})}
function closePanel(){panelInput.value='';$('search').value='';go('home');if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})}
function notify(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800)}
panel.addEventListener('cancel',e=>{e.preventDefault();if(current)closeBook();else closePanel()});
panel.addEventListener('close',()=>{if(active!=='home')go('home',true)});
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()}});
$('back').onclick=closePanel;$('close').onclick=closeBook;
$('copy').onclick=async()=>{if(!current)return;const prompt=current.prompt;try{await navigator.clipboard.writeText(prompt);notify('프롬프트가 복사되었습니다.')}catch{const t=make('textarea');t.value=prompt;reader.append(t);t.select();const ok=document.execCommand('copy');t.remove();notify(ok?'프롬프트가 복사되었습니다.':'복사 실패: 문장을 직접 선택해 주세요.')}};
$('favorite').onclick=()=>{if(!current)return;const id=current.id;if(favorites.has(id))favorites.delete(id);else favorites.add(id);try{localStorage.setItem('office-favorites',JSON.stringify([...favorites]))}catch{notify('브라우저 저장소를 사용할 수 없습니다.')}updateFavorite();if(active==='favorites')render()};
panelInput.addEventListener('input',()=>{go(panelInput.value.trim()?'search':'all',true);panelInput.focus({preventScroll:true})});
$('search').addEventListener('input',e=>{panelInput.value=e.target.value;go(panelInput.value.trim()?'search':'all');panelInput.focus()});
$('all').onclick=()=>{panelInput.value='';go('all')};
$('guide').onclick=()=>go('guide');$('favorites-link').onclick=()=>go('favorites');
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!panel.open){go('all')}panelInput.focus()}});
window.addEventListener('hashchange',render);window.addEventListener('popstate',render);render();
