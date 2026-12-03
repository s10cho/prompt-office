'use strict';
(()=>{
const by=id=>document.getElementById(id),repo='https://github.com/s10cho/prompt-office',api='https://api.github.com/repos/s10cho/prompt-office',catalog=window.OFFICE_CATALOG,books=catalog.flatMap(r=>r.books.map(b=>({...b,room:r})));
const dlg=by('operations'),body=by('ops-body'),tabs=by('ops-tabs'),notice=by('ops-notice');
const defs=[['workshop','PROMPT WORKSHOP','프롬프트 공방','조사 요청 · 조합 · 신규 문서 작성'],['review','REVIEW DESK','검토 데스크','로컬 후보 검토 · Markdown 내보내기'],['automation','CONTROL CENTER','자동화 관제실','스케줄 · 실제 실행 기록 · 수집 자료']];
let mode='workshop',returnTo=null,selected=new Set(),editId=null,queryText='',report=null,reportError='',runList=null,runError='',loading=false,requestVersion=0;
const safeRead=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
let drafts=safeRead('office-drafts-v1',[]);if(!Array.isArray(drafts))drafts=[];
function store(){try{localStorage.setItem('office-drafts-v1',JSON.stringify(drafts));return true}catch{say('브라우저 저장 실패. Markdown으로 내보내세요.');return false}}
function node(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function say(s){notice.textContent=s}
function btn(t,fn,primary=false){let e=node('button',primary?'primary':'subtle',t);e.type='button';e.onclick=fn;return e}
function link(t,url){const e=node('a','ops-link',t);e.href=url;e.target='_blank';e.rel='noopener noreferrer';return e}
function field(label,type,value='',options=[]){let wrap=node('label','ops-field',label),e=node(type==='textarea'?'textarea':type==='select'?'select':'input');if(type==='textarea')e.rows=3;else if(type==='select')for(const [v,l] of options){const o=node('option','',l);o.value=v;e.append(o)}else e.type=type;e.value=value;wrap.append(e);return [wrap,e]}
function card(t){let e=node('div','ops-card');e.append(node('h3','',t));return e}
function actions(...children){const e=node('div','ops-actions');e.append(...children);return e}
async function copy(s){try{await navigator.clipboard.writeText(s);say('복사되었습니다.')}catch{const t=node('textarea');t.value=s;dlg.append(t);t.select();const ok=document.execCommand('copy');t.remove();say(ok?'복사되었습니다.':'복사 실패: 직접 선택해 주세요.')}}
function download(name,s){const u=URL.createObjectURL(new Blob([s],{type:'text/markdown;charset=utf-8'})),a=node('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);say('Markdown 파일을 내보냈습니다.')}
function md(d){return '# '+d.title+'\n\n## 한 줄 프롬프트\n\n'+d.prompt+'\n\n## 활용 상황\n\n'+d.when+'\n\n## 적용 예시\n\n'+d.example+'\n\n## 출처\n\n'+(d.source||'출처 미확인')+'\n\n## 검증 상태\n\n'+(d.status==='reviewed'?'검토 완료 (효과 실험 미수행)':'검토 대기')+'\n\n## 검증 원칙\n\n실제 결과는 독립적인 근거와 테스트로 검증해야 합니다.\n'}
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');
function duplicate(d){return books.find(b=>norm(b.title)===norm(d.title)||norm(b.prompt)===norm(d.prompt))||drafts.find(x=>x.id!==d.id&&(norm(x.title)===norm(d.title)||norm(x.prompt)===norm(d.prompt)))}
function open(which){if(by('library').open)by('back').click();if(!dlg.open){returnTo=document.activeElement;dlg.showModal()}mode=which;say('');render();if(which==='automation'&&!loading&&runList===null)load()}
function close(){if(dlg.open)dlg.close();if(returnTo?.isConnected)returnTo.focus({preventScroll:true})}
function render(){const def=defs.find(x=>x[0]===mode);by('ops-title').textContent=def[2];by('ops-subtitle').textContent=def[3];tabs.replaceChildren();defs.forEach(x=>{const b=btn(x[2],()=>open(x[0]));b.setAttribute('aria-pressed',String(x[0]===mode));tabs.append(b)});body.replaceChildren();if(mode==='workshop')workshop();else if(mode==='review')review();else automation()}
function workshop(){
 const grid=node('div','ops-grid'),research=card('01 · 조사 요청'),compose=card('02 · 프롬프트 조합'),editor=card('03 · 새 문서 작성');
 const [qWrap,q]=field('조사 주제','textarea',queryText||'새로운 AI 개발 및 검증 기법');q.oninput=()=>queryText=q.value;
 const [catWrap,cat]=field('대상 분야','select','all',[['all','전체'],...catalog.map(r=>[r.id,r.name])]);
 const out=node('pre','ops-output');out.hidden=true;
 function request(){return 'Prompt Office 신규 프롬프트 조사\n주제: '+q.value.trim()+'\n대상: '+(catalog.find(r=>r.id===cat.value)?.name||'전체')+'\n공식 문서·논문·기술 자료를 조사하고 기존 '+books.length+'개 프롬프트와 중복을 확인하세요. 기존 제목: '+books.map(b=>b.title).join(', ')+'\n후보마다 제목, 한 줄 프롬프트, 활용 상황, 적용 예시, 원본 URL, 한계와 검증 방법을 제시하세요. 효과를 실험하지 않았다면 미검증으로 표시하세요.'}
 research.append(qWrap,catWrap,actions(btn('조사 요청 생성',()=>{if(!q.value.trim())return say('주제를 입력하세요.');out.textContent=request();out.hidden=false;copy(out.textContent)},true),link('ChatGPT에서 조사','https://chatgpt.com/')),out,node('small','ops-muted','요청문을 복사해 ChatGPT 또는 AI CLI에서 실행합니다. 이 공개 사이트는 AI API 키를 보관하지 않습니다.'));
 const [filterWrap,filter]=field('문서 검색','search','');const picks=node('div','ops-picks'),combined=node('pre','ops-output');
 function update(){combined.textContent=books.filter(b=>selected.has(b.id)).map(b=>b.prompt).join('\n\n')||'문서를 선택하면 조합된 프롬프트가 표시됩니다.'}
 function list(){picks.replaceChildren();const s=filter.value.toLowerCase();books.filter(b=>!s||[b.title,b.prompt,b.room.name].join(' ').toLowerCase().includes(s)).forEach(b=>{const l=node('label','ops-check'),c=node('input');c.type='checkbox';c.checked=selected.has(b.id);c.onchange=()=>{c.checked?selected.add(b.id):selected.delete(b.id);update()};l.append(c,node('span','',b.title+' · '+b.room.name));picks.append(l)})}
 picks.style.maxHeight='200px';picks.style.overflow='auto';filter.oninput=list;list();update();
 compose.append(filterWrap,picks,combined,actions(btn('조합 복사',()=>{if(!selected.size)return say('문서를 선택하세요.');copy(combined.textContent)},true),btn('초기화',()=>{selected.clear();list();update()})));
 const d=drafts.find(x=>x.id===editId)||{};
 const fields={};for(const [key,label,type] of [['room','공간','select'],['title','제목','text'],['prompt','한 줄 프롬프트','textarea'],['when','활용 상황','textarea'],['example','적용 예시','textarea'],['source','출처 URL (선택)','url']]){
 const [w,e]=field(label,type,d[key]||(key==='room'?catalog[0].id:''),catalog.map(r=>[r.id,r.name]));fields[key]=e;editor.append(w)}
 editor.append(actions(btn(editId?'수정 저장':'검토 후보 저장',()=>{let v=Object.fromEntries(Object.entries(fields).map(([k,e])=>[k,e.value.trim()]));if(!v.title||!v.prompt||!v.when||!v.example)return say('제목, 프롬프트, 활용 상황, 적용 예시를 입력하세요.');if(v.title.includes('\n'))return say('제목은 한 줄로 입력하세요.');if(v.source){try{if(!['https:','http:'].includes(new URL(v.source).protocol))throw 0}catch{return say('유효한 HTTP(S) 출처 URL을 입력하세요.')}}const candidate={...v,id:editId||crypto.randomUUID(),status:'pending',updated:new Date().toISOString()};const dup=duplicate(candidate);if(dup)return say('제목 또는 문장이 중복됩니다: '+dup.title);drafts=drafts.filter(x=>x.id!==candidate.id);drafts.unshift(candidate);if(!store())return;editId=null;open('review');say('브라우저에 검토 후보를 저장했습니다.')},true),btn('새로 작성',()=>{editId=null;render()})));
 grid.append(research,compose,editor);body.append(grid)
}
function review(){
 const grid=node('div','ops-grid'),local=card('로컬 검토 후보 · '+drafts.length+'개'),remote=card('자동 조사 자료');
 local.append(node('p','','이 브라우저에만 저장됩니다. 검토 완료는 실제 효과 검증이나 GitHub 발행을 의미하지 않습니다.'));
 if(!drafts.length)local.append(node('p','','프롬프트 공방에서 새 후보를 작성하세요.'));
 for(const d of drafts){const row=node('div','ops-item');row.append(node('strong','',d.title),node('small','',(catalog.find(r=>r.id===d.room)?.name||d.room)+' · '+(d.status==='reviewed'?'검토 완료 / 미발행':'검토 대기')),node('p','',d.prompt));if(d.source)row.append(node('small','',d.source));const slug=(d.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'prompt')+'-'+d.id.slice(0,8)+'.md';
 row.append(actions(btn('편집',()=>{editId=d.id;open('workshop')}),btn('검토 완료',()=>{if(!d.source)return say('출처를 입력한 뒤 검토하세요.');d.status='reviewed';if(store()){render();say('검토 상태를 저장했습니다.')} }),btn('Markdown 복사',()=>copy(md(d))),btn('파일 저장',()=>download(slug,md(d))),btn('삭제',()=>{if(confirm('이 로컬 후보를 삭제할까요?')){drafts=drafts.filter(x=>x.id!==d.id);store();render()}})));
 if(d.status==='reviewed'){row.append(node('small','','발행 경로: knowledge/'+d.room+'/'+slug),link('GitHub에서 신규 문서 작성',repo+'/new/main/knowledge/'+encodeURIComponent(d.room)+'?filename='+encodeURIComponent(slug)),link('검토 요청 이슈 작성',repo+'/issues/new?title='+encodeURIComponent('Prompt candidate: '+d.title)+'&body='+encodeURIComponent(md(d).slice(0,3500))))}
 local.append(row)}
 remote.append(node('p','','예약 수집 결과는 자동화 관제실에서 불러옵니다. 원본 자료는 후보이며 검증된 프롬프트 문서가 아닙니다.'),btn('자동화 관제실 열기',()=>open('automation')));
 if(report?.items)for(const item of report.items.slice(0,12)){const row=node('div','ops-item');row.append(node('strong','',item.title),node('small','',item.source),link('원본 자료',item.url));remote.append(row)}
 grid.append(local,remote);body.append(grid)
}
function automation(){
 const grid=node('div','ops-grid'),schedule=card('예약 작업'),runs=card('실행 기록'),results=card('최근 수집 자료');
 schedule.append(node('strong','','매일 07:17 KST · 공식 자료 및 최신 논문 수집'),node('p','','GitHub Actions 예약 실행은 지연될 수 있습니다. AI API 없이 공개 자료를 수집하고, 정식 문서는 자동 발행하지 않습니다.'),actions(link('GitHub Actions 수동 실행',repo+'/actions/workflows/research.yml'),link('워크플로 설정',repo+'/blob/main/.github/workflows/research.yml'),btn('상태 새로고침',load,true)));
 if(loading)runs.append(node('p','','불러오는 중…'));else if(runError)runs.append(node('p','',runError));else if(!runList?.length)runs.append(node('p','','확인된 실행 기록이 없습니다.'));else for(const run of runList){const row=node('div','ops-item');row.append(node('strong','',run.name+' · '+(run.conclusion||run.status)),node('small','',new Date(run.created_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST · '+run.event),link('실행 상세',run.html_url));runs.append(row)}
 if(reportError)results.append(node('p','',reportError));else if(!report)results.append(node('p','','아직 게시된 조사 결과가 없습니다. 최초 예약 실행 또는 수동 실행 후 확인할 수 있습니다.'));else{results.append(node('small','',new Date(report.generated_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST · '+report.items.length+'개'));for(const item of report.items){const row=node('div','ops-item');row.append(node('strong','',item.title),node('small','',item.source+' · '+(item.published||'')),link('원본 자료',item.url),btn('후보 작성',()=>{editId=null;open('workshop');const input=[...body.querySelectorAll('.ops-field')].find(x=>x.firstChild?.textContent==='출처 URL (선택)')?.querySelector('input');if(input)input.value=item.url;say('원본 URL을 채웠습니다. 프롬프트는 출처를 검토한 후 작성하세요.')}));results.append(row)}for(const e of report.errors||[])results.append(node('small','',e.source+': '+e.error))}
 grid.append(schedule,runs,results);body.append(grid)
}
async function load(){if(loading)return;loading=true;runError='';reportError='';const v=++requestVersion;if(mode==='automation')render();const result=await Promise.allSettled([fetch(api+'/actions/workflows/research.yml/runs?per_page=5',{headers:{Accept:'application/vnd.github+json'}}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}),fetch('https://raw.githubusercontent.com/s10cho/prompt-office/research-reports/reports/latest.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})]);if(v!==requestVersion)return;loading=false;if(result[0].status==='fulfilled')runList=result[0].value.workflow_runs||[];else runError='실행 기록을 불러오지 못했습니다. GitHub Actions에서 확인하세요.';if(result[1].status==='fulfilled'&&Array.isArray(result[1].value.items))report=result[1].value;else reportError='게시된 조사 결과를 확인할 수 없습니다. 최초 실행 또는 권한·네트워크 상태를 확인하세요.';if(dlg.open&&(mode==='automation'||mode==='review'))render()}
for(const d of defs){const b=node('button','ops-entry');b.append(node('small','',d[1]),node('strong','',d[2]),node('span','',d[3]));b.onclick=()=>open(d[0]);by('office-dock').append(b)}
by('ops-close').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close()});dlg.addEventListener('click',e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
document.addEventListener('keydown',e=>{if(dlg.open&&e.key==='Escape'&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();close()}},true);
function theme(t){document.body.dataset.officeTheme=t;by('theme-toggle').textContent=t==='night'?'주간':'야간';try{localStorage.setItem('office-theme',t)}catch{}}
let stored='day';try{stored=localStorage.getItem('office-theme')||'day'}catch{}theme(stored==='night'?'night':'day');by('theme-toggle').onclick=()=>theme(document.body.dataset.officeTheme==='night'?'day':'night');
by('focus-toggle').onclick=()=>{const on=document.body.classList.toggle('office-focus');by('focus-toggle').setAttribute('aria-pressed',String(on));by('focus-toggle').textContent=on?'기본 모드':'몰입 모드'};
})();
