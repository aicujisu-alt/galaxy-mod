$('controls').innerHTML=labels.map((name,i)=>`
<div class="control"><div class="row"><span><b>${name}</b><small id="actual${i}"></small></span><button class="value" id="val${i}" onclick="edit(${i})"></button></div>
<div class="track"><button class="step" aria-label="${name} 0.01 줄이기" onclick="step(${i},-1)"><svg viewBox="0 0 16 16"><path d="M2 8H14"/></svg></button>
<input type="range" min="0" max="200" step="1" aria-label="${name}" id="range${i}" oninput="set(${i},this.value/100)" onchange="preview(true)">
<button class="step" aria-label="${name} 0.01 늘리기" onclick="step(${i},1)"><svg viewBox="0 0 16 16"><path d="M2 8H14 M8 2V14"/></svg></button></div></div>`).join('');
// picked: a style was tapped, so its Home Up values are wanted too, not only the three scales.
let picked=false,undoFrom=null;
const homeReady=()=>installState==='READY';
const matching=()=>profiles.findIndex(p=>eq(p.scales,draft));
const ownName=()=>['히든테크 추천','기본','빠르게'][presets.findIndex(p=>eq(p,draft))]||'직접 조절';
const scaleNotes=['화면 전환과 효과가 조금 길어져요.','시스템 기본 속도예요.','모든 동작이 조금 짧아져요.'];
// Without Home Up only the scales change, so the example stretches the normal movement by them.
function shownProfile(){
 if(homeReady()&&matching()===styleIndex)return profiles[styleIndex];
 const pace=i=>Math.min(3,Math.max(.02,draft[i])),a=pace(0),b=pace(1);
 return {open:demoBase.open.map((v,i)=>[0,1,4,5].includes(i)?v*a:v),close:demoBase.close.map((v,i)=>[2,3,6].includes(i)?v/b/b:i===9?v*b:v)};
}
function settle(){
 picked=false;
 const i=matching();
 if(i>=0)styleIndex=i;
}
function describe(){
 const own=matching()!==styleIndex,full=homeReady()&&!own,p=profiles[styleIndex];
 [...$('styles').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(!own&&i===styleIndex)));
 // The scales are listed under the fine adjustment, so only the Home Up times are added here.
 $('styleSummary').hidden=$('measurements').hidden=!full;
 if($('styleSummary').textContent!==descriptions[styleIndex][0])$('styleSummary').textContent=descriptions[styleIndex][0];
 $('styleText').textContent=own?(ownName()==='직접 조절'?'직접 조절한 값이에요.':'세부 조절에서 고른 배율이에요.'):full?descriptions[styleIndex][1]:scaleNotes[styleIndex];
 $('compare1').textContent=own?ownName():p.title;
 $('openTime').textContent=sec(p.open[0]);$('closeTime').textContent=sec(p.close[9]);
 document.querySelectorAll('.ready button').forEach((b,i)=>b.setAttribute('aria-pressed',String(eq(presets[i],draft))));
 $('moreText').textContent=draft.map(fmt).join('  ·  ');
}
function pickStyle(i,animate=true){
 if(busy)return;
 styleIndex=i;draft=profiles[i].scales.slice();
 if(animate)picked=dirty=true;
 update();preview(animate);
}
function choose(i){if(busy)return;draft=presets[i].slice();picked=false;dirty=true;update();preview(true)}
function set(i,v){if(busy)return;draft[i]=Math.round(Math.min(10,Math.max(0,v))*100)/100;picked=false;dirty=true;update(i)}
function step(i,n){set(i,draft[i]+n/100)}
function cancelChange(){if(busy||!current)return;draft=current.slice();dirty=false;settle();update();preview(true)}
function preview(animate){if(animate){resetDemo();syncDemo()}}
function applyChange(){
 if(busy||!current)return;
 if(picked&&homeReady())beginStyle();
 else if(!ready)Motion.setup();
 else send(draft.slice(),true);
}
function send(targets,undoable){
 undoFrom=undoable?current.slice():null;
 const before=current.join(',');
 busy=true;update();
 showProgress($('apply'),'적용 중');
 Motion.change(before,targets.join(','),false);
}
// Undo writes the values that were active just before. The first backup stays in its own place.
function offerUndo(){
 const from=undoFrom;undoFrom=null;
 if(from&&from.some(v=>Math.round(v*100)/100!==v))return;
 if(!from){$('note').lastChild.textContent='이전 값으로 되돌렸어요.';return}
 const b=document.createElement('button');
 b.textContent='되돌리기';
 b.onclick=()=>{if(busy)return;$('note').style.display='none';send(from,false)};
 $('note').append(b);
}
function showDetail(open){
 $('detailPane').hidden=!open;
 $('more').setAttribute('aria-expanded',String(open));
 if(open)$('more').parentElement.scrollIntoView({block:'nearest',behavior:reduced()?'auto':'smooth'});
}
function mode(detail,tab=false){
 if(busy||huBusy||rcBusy)return;
 deviceTab=tab;
 $('devicePane').hidden=!tab;$('basicPane').hidden=tab;
 $('basicTab').setAttribute('aria-pressed',String(!tab));
 $('deviceTab').setAttribute('aria-pressed',String(tab));
 document.querySelector('main').scrollTop=0;
 if(detail){showDetail(true)}
 update();readDevice();syncDemo();
}
function showReadiness(){
 $('readyTitle').textContent=ready||homeLimited()?'홈업 연동':'권한 연결';
 $('readyText').textContent=installState==='MISSING'?'앱 실행과 홈 복귀까지 바꾸려면 설치하세요':
  installState==='VERSION'?'Home Up 18.0.00.42에서만 쓸 수 있어요':
  ready?'앱 실행과 홈 복귀도 함께 바꿔요':'처음 한 번만 연결하면 돼요';
 $('homeFine').hidden=homeLimited();
}
function update(changed=-1){
 labels.forEach((name,i)=>{
   if(changed!==-1&&changed!==i)return;
   const r=$('range'+i),v=$('val'+i),top=Math.max(200,Math.ceil(draft[i])*100);
   v.textContent=fmt(draft[i]);v.setAttribute('aria-label',name+' '+fmt(draft[i])+' 직접 입력');
   $('actual'+i).textContent=!current?'확인 불가':current[i]===draft[i]?'':'현재 '+fmt(current[i]);
   r.max=document.activeElement===r?Math.max(top,Number(r.max)):top;
   r.value=Math.round(draft[i]*100);r.style.setProperty('--fill',(100*r.value/r.max)+'%');r.setAttribute('aria-valuetext',fmt(draft[i]));
 });
 const count=current?draft.filter((v,i)=>v!==current[i]).length:0,full=picked&&homeReady(),own=matching()!==styleIndex;
 $('applyBar').hidden=deviceTab||!(busy||count||(current&&full));
 $('barTitle').textContent=own?ownName():profiles[styleIndex].title;
 $('barText').textContent=full?'홈업 값까지 함께':count+'개 값 변경';
 const label=ready?'적용':'연결하고 적용';
 if(!busy&&$('apply').textContent!==label)$('apply').textContent=label;
 $('apply').disabled=$('cancel').disabled=busy;
 describe();
 if(changed!==-1)return;
 $('tag').classList.toggle('on',ready);$('tag').textContent=ready?'연결됨':'연결하기';
 showReadiness();
 for(const id of ['tag','guideHelp','requirements','restoreCenter','launchStart','huStart'])$(id).disabled=busy;
 $('backup').textContent=saved?'처음 값  '+saved.map(fmt).join('  ·  '):'처음 적용할 때 원래 값을 자동으로 저장해요';
}
