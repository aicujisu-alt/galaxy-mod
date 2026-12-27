const $=id=>document.getElementById(id);
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
const tick='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg>';
const dots='<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
const words=(title,small='')=>'<span class="tx"><b>'+title+'</b><small>'+small+'</small></span>';
const put=(el,text)=>{if(el.textContent!==text)el.textContent=text};
const same=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const list=(s,by=';')=>s?s.split(by).map(Number):null;
const times=v=>(Math.round(v*100)/100===v?'':'약 ')+v.toFixed(2)+'배';
const sec=ms=>(ms/1000).toFixed(2)+'초';
const unit=v=>Math.max(0,Math.min(v,1));

// ---- Values. The three styles come from the same native constants that are written.
const speeds=['창 애니메이션','화면 전환','애니메이터 길이'];
const sets=[['추천',[1,1.05,1.1]],['기본',[1,1,1]],['빠르게',[.5,.5,.5]]];
const profiles=(/*@STYLES@*/[]).map(([title,open,close,scales])=>({title,open:list(open),close:list(close),scales:list(scales,',')}));
const about=['앱이 빠르게 열리고 배경은 천천히 멈춰요','기본 속도 그대로, 홈 복귀만 다듬어요','열 때도 돌아올 때도 짧게 끝나요'];
// Without Home Up only the three speeds change.
const aboutSpeed=['화면 전환과 효과가 조금 길어져요','폰의 기본 속도예요','모든 동작이 조금 짧아져요'];
const plain={open:[650,250,.02,.15,800,800,.2,.94,.05,1],close:[.8,.8,155,200,1,.75,300,.5,1.2,350]};
let current=null,saved=null,draft=sets[0][1].slice(),ready=false,install='';
let busy=false,huBusy=false,rcBusy=false,started=false,dirty=false;
// picked: a style was tapped, so its Home Up values are wanted too, not only the three speeds.
let styleAt=0,picked=false,undoFrom=null;
const homeReady=()=>install==='READY';
const homeLimited=()=>install==='MISSING'||install==='VERSION';
const styleOf=v=>profiles.findIndex(p=>same(p.scales,v));
const nameOf=v=>{const i=styleOf(v);return i>=0?profiles[i].title:(sets.find(s=>same(s[1],v))||['직접 조절'])[0]};

// ---- Pages. The first entry is the open tab, the rest are the pages opened from it.
const tabs=['debug','motion','camera'],trail=['debug'];
const here=()=>trail[trail.length-1];
function show(way){
 const at=here(),root=trail.length<2;
 for(const el of document.querySelectorAll('.pg')){
  el.hidden=el.id!==(root?'root':at);
  el.classList.remove('go','come');
  if(!el.hidden&&way)el.classList.add(way);
 }
 for(const id of tabs){$(id).hidden=id!==trail[0];$('tab-'+id).setAttribute('aria-selected',String(id===trail[0]))}
 $('tabs').hidden=!root;
 update();readDevice();syncDemo();
}
function tab(at){
 if(busy||here()===at)return;
 trail.splice(0,9,at);
 $('root').scrollTop=0;
 show();
}
function go(at){
 if(busy||here()===at)return;
 trail.push(at);
 $(at).scrollTop=0;
 show('go');
}
function back(){
 if(busy||huBusy||rcBusy)return true;
 if(trail.length<2)return false;
 if(trail.pop()==='join')Motion.home('guide:done');
 show('come');
 return true;
}
window.dismissTop=()=>{
 if($('modal').open){$('modal').close();return true}
 return back();
};
function read(name){
 $('textTitle').textContent={help:'사용 방법과 권한',privacy:'개인정보처리방침',notices:'오픈소스 고지'}[name];
 $('words').textContent=$('t-'+name).textContent.trim();
 $('words').classList.toggle('legal',name==='notices');
 go('text');
}
function wait(button,label){button.disabled=true;button.dataset.wait='';button.textContent=label}
function rest(button){delete button.dataset.wait;button.disabled=false}
let toastTimer;
function toast(text,ms=3200){
 clearTimeout(toastTimer);
 $('toast').textContent=text;$('toast').hidden=false;
 const bar=!!document.querySelector('.bar:not([hidden])'),tabbed=trail.length<2;
 $('toast').className=bar&&tabbed?'top':bar||tabbed?'high':'';
 toastTimer=setTimeout(()=>$('toast').hidden=true,ms);
}
let submit;
function ask(title,text,ok,action,value){
 $('title').textContent=title;$('message').textContent=text;$('message').className='';$('ok').textContent=ok;submit=action;
 const input=$('value');
 input.hidden=value===undefined;input.value=input.hidden?'':value;
 $('modal').showModal();
 if(!input.hidden){input.setAttribute('aria-label',title);input.focus();input.select()}
}
$('form').onsubmit=e=>{e.preventDefault();if(submit()!==false)$('modal').close()};

// ---- Speeds
$('sets').innerHTML=sets.map((s,i)=>'<button onclick="choose('+i+')">'+s[0]+'</button>').join('');
const slider=(id,name,max,less,more,input,min=0)=>'<div class="t"><button aria-label="'+name+' 줄이기" onclick="'+less+'"><svg viewBox="0 0 16 16"><path d="M2 8h12"/></svg></button><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="1" aria-label="'+name+'" oninput="'+input+'"><button aria-label="'+name+' 늘리기" onclick="'+more+'"><svg viewBox="0 0 16 16"><path d="M2 8h12M8 2v12"/></svg></button></div>';
const slide=(r,v,text)=>{r.value=v;r.style.setProperty('--f',(r.value-r.min)/(r.max-r.min));r.setAttribute('aria-valuetext',text)};
$('sliders').innerHTML=speeds.map((name,i)=>'<div class="sl"><div class="n"><span>'+name+'<small id="was'+i+'"></small></span><button id="val'+i+'" onclick="edit('+i+')"></button></div>'+
 slider('range'+i,name,200,'nudge('+i+',-1)','nudge('+i+',1)','setSpeed('+i+',this.value/100)')+'</div>').join('');
$('styles').innerHTML=profiles.map((p,i)=>'<button class="r" role="radio" aria-checked="false" onclick="pickStyle('+i+')"><span class="ra"></span>'+words(p.title)+'</button>').join('');
function settle(){
 picked=false;
 const i=styleOf(draft);
 if(i>=0)styleAt=i;
}
function pickStyle(i){
 if(busy)return;
 styleAt=i;draft=profiles[i].scales.slice();picked=dirty=true;base=false;
 update();replay();
 $('styles').children[i].scrollIntoView({block:'nearest'});
}
function choose(i){if(busy)return;draft=sets[i][1].slice();picked=false;dirty=true;update();replay()}
function setSpeed(i,v){if(busy)return;draft[i]=Math.round(Math.min(10,Math.max(0,v))*100)/100;picked=false;dirty=true;update()}
function nudge(i,n){setSpeed(i,draft[i]+n/100)}
function cancelChange(){if(busy||!current)return;draft=current.slice();dirty=false;settle();update();replay()}
function edit(i){
 ask(speeds[i],'0부터 10까지, 소수점 두 자리까지 적을 수 있어요. 0을 적으면 애니메이션이 꺼져요.','확인',()=>{
  const raw=$('value').value.trim().replace(',','.');
  if(!/^(?:[0-9]{1,2}(?:[.][0-9]{0,2})?|[.][0-9]{1,2})$/.test(raw)||Number(raw)>10){
   $('message').textContent='0에서 10 사이의 숫자로 적어 주세요.';$('message').className='bad';
   $('value').focus();$('value').select();return false;
  }
  setSpeed(i,Number(raw));
 },draft[i].toFixed(2));
}
function applyChange(){
 if(busy||!current)return;
 if(picked&&homeReady())beginStyle();
 else if(!ready)Motion.setup();
 else send(draft.slice(),true);
}
function send(targets,undoable){
 undoFrom=undoable?current.slice():null;
 busy=true;update();
 wait($('apply'),'적용하는 중');
 Motion.change(current.join(','),targets.join(','),false);
}
// Undo writes the values that were active just before. The first backup stays in its own place.
function offerUndo(){
 const from=undoFrom;undoFrom=null;
 if(!from){$('toast').textContent='이전 값으로 되돌렸어요';return}
 if(from.some(v=>Math.round(v*100)/100!==v))return;
 const b=document.createElement('button');
 b.textContent='되돌리기';
 b.onclick=()=>{if(busy)return;$('toast').hidden=true;send(from,false)};
 $('toast').append(b);
}
const results={APPLIED:'적용했어요',RESTORED:'처음 값으로 되돌렸어요',SAME:'지금 값과 같아요',STALE:'그사이 폰의 값이 바뀌었어요. 확인하고 다시 적용하세요.',
 NO_BACKUP:'저장해 둔 값이 없어요',ROLLED_BACK:'적용하지 못해서 이전 값으로 돌려놨어요',PARTIAL:'일부만 바뀌었어요. 백업 및 복원에서 처음 값으로 되돌릴 수 있어요.',
 UNAVAILABLE:'권한이나 지금 값을 확인하지 못해서 바꾸지 않았어요'};
window.receive=(now,old,allowed,result)=>{
 const before=current,linked=ready;
 rest($('apply'));
 current=list(now,',');saved=list(old,',');ready=allowed;busy=false;
 window.reduceMotion(nativeReduced);
 if(['COMBINED','APPLIED','RESTORED','SAME'].includes(result)){draft=current?current.slice():draft;dirty=false}
 else if(!dirty&&current&&(!started||!same(current,before)))draft=current.slice();
 if(!dirty)settle();
 const first=!started;started=true;
 update();
 if(!current)toast('애니메이션 속도를 읽지 못했어요. 개발자 옵션에서 확인해 주세요.',6000);
 else if(results[result]){
  toast(results[result],result==='PARTIAL'?9000:result==='APPLIED'?7000:3500);
  if(result==='APPLIED')offerUndo();
 }else if(!first&&!result&&allowed&&!linked&&!waitingForAccess&&!['join','tune','back'].includes(here()))toast('연결됐어요. 이제 모든 기능을 쓸 수 있어요.');
 syncDemo();
};
function update(){
 const at=here(),i=styleOf(draft),own=i!==styleAt,full=homeReady()&&!own;
 const count=current?draft.filter((v,k)=>v!==current[k]).length:0;
 // The three tabs
 put($('link'),ready?'이 폰에 연결됨':started?'아직 연결하지 않았어요':'연결 상태를 확인하고 있어요');
 $('link').className=ready?'on':'';
 $('joinCard').hidden=ready||!started||at==='motion';$('again').hidden=!ready;
 put($('joinText'),install==='MISSING'?'설치하면 앱 열기와 홈 복귀까지 바꿀 수 있어요':install==='VERSION'?'Home Up 18.0.00.42에서만 쓸 수 있어요':'앱 열기와 홈 복귀까지 바꿔요');
 put($('backText'),saved?'처음 값이 저장돼 있어요':'처음 바꿀 때 원래 값을 저장해요');
 for(const id of ['toJoin','toBack'])$(id).disabled=busy;
 // Movement
 [...$('styles').children].forEach((b,k)=>{
  const on=!own&&k===styleAt;
  b.setAttribute('aria-checked',String(on));
  put(b.querySelector('small'),(homeReady()?about:aboutSpeed)[k]+(on&&full?'\n앱 열기 '+sec(profiles[k].open[0])+', 홈 복귀 '+sec(profiles[k].close[9]):''));
 });
 put($('fineText'),current||!started?draft.map(times).join('  '):'지금 값을 읽지 못했어요');
 $('toTune').hidden=homeLimited();
 put($('seeMine'),own?nameOf(draft):profiles[styleAt].title);
 $('seeMine').setAttribute('aria-pressed',String(!base));$('seeBase').setAttribute('aria-pressed',String(base));
 // Fine adjustment
 [...$('sets').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(same(sets[k][1],draft))));
 speeds.forEach((name,k)=>{
  const r=$('range'+k),top=Math.max(200,Math.ceil(draft[k])*100);
  put($('val'+k),times(draft[k]));$('val'+k).setAttribute('aria-label',name+' '+times(draft[k])+' 직접 입력');
  put($('was'+k),!current?'지금 값을 모름':current[k]===draft[k]?'':'지금 '+times(current[k]));
  r.max=document.activeElement===r?Math.max(top,Number(r.max)):top;
  slide(r,Math.round(draft[k]*100),times(draft[k]));
 });
 $('save').hidden=!(at==='motion'||at==='fine')||!(busy||count||(current&&picked&&homeReady()));
 if(!busy)put($('apply'),ready?'적용':'연결하고 적용');
 $('apply').disabled=$('cancel').disabled=busy;
 $('tuneBar').hidden=at!=='tune';$('backBar').hidden=at!=='back';
}

// ---- Preview
/*@PHONE@*/
$('phone').innerHTML='<span class="wall">'+shot.wall+'</span><span class="desk">'+shot.home+'</span><span class="win">'+shot.app+'</span><span class="ico" style="left:'+iconBox[0]/3.6+'%;top:'+iconBox[1]/7.8+'%;width:'+iconBox[2]/3.6+'%">'+shot.icon+'</span>';
const [wall,desk,win,ico]=$('phone').children;
function easeAt(t,curve){
 if(t<=0||t>=1)return unit(t);
 // Find the point of the curve that belongs to this time, then read its position.
 const cubic=(a,b,u)=>3*u*(1-u)*((1-u)*a+u*b)+u*u*u;
 let lo=0,hi=1;
 for(let j=0;j<15;j++){const u=(lo+hi)/2;if(cubic(curve[6],curve[8],u)<t)lo=u;else hi=u}
 return cubic(curve[7],curve[9],(lo+hi)/2);
}
function spring(t,damping,stiffness){
 const w=Math.sqrt(stiffness),s=t/1000;
 if(damping>=1)return (1+w*s)*Math.exp(-w*s);
 const b=w*Math.sqrt(1-damping*damping);
 return Math.exp(-damping*w*s)*(Math.cos(b*s)+damping*w/b*Math.sin(b*s));
}
function draw(p,t,closeAt){
 const [ix,iy,is]=iconBox,dx=(ix+is/2-180)/3.6,dy=(iy+is/2-390)/7.8,sx=is/360,sy=is/780,a=p.open,h=p.close;
 const closing=t>=closeAt,d=Math.max(0,t-closeAt),part=unit(t/a[0]),open=easeAt(part,a);
 const x=closing?spring(d,h[0],h[2]):open,y=closing?spring(d,h[1],h[3]):open,z=closing?spring(d,h[5],h[6]):open;
 const far=closing?Math.pow(1-unit(d/h[9]),3):1-Math.pow(1-unit(t/a[4]),3),grid=closing?unit(z):1-Math.pow(1-unit(t/a[5]),3);
 wall.style.transform='scale('+(1+far*(h[8]-1))+')';
 desk.style.transform='scale('+(1-grid*.15)+')';desk.style.opacity=1-grid*.8;
 // The window grows out of the gallery icon, and both keep the same round corners on the way.
 const w=sx+(1-sx)*z,h2=sy+(1-sy)*z,round=18+36*unit(z);
 win.style.transform='translate('+dx*(1-x)+'%,'+dy*(1-y)+'%) scale('+w+','+h2+')';
 win.style.borderRadius=round/3.6/w+'% / '+round/7.8/h2+'%';
 win.style.opacity=closing?unit(z*5):1-Math.pow(1-unit(t/a[1]),4);
 ico.style.opacity=1-(closing?unit(z*4):unit((part-a[2])/(a[3]-a[2])));
 ico.style.transform='translate('+-dx*x/sx+'%,'+-dy*y/sy+'%) scale('+(1+unit(z)*(1/sx-1))+')';
}
// Without Home Up only the speeds change, so the preview stretches the normal movement by them.
function shown(){
 if(base)return plain;
 if(homeReady()&&styleOf(draft)===styleAt)return profiles[styleAt];
 const pace=i=>Math.min(3,Math.max(.02,draft[i])),a=pace(0),b=pace(1);
 return {open:plain.open.map((v,i)=>[0,1,4,5].includes(i)?v*a:v),close:plain.close.map((v,i)=>[2,3,6].includes(i)?v/b/b:i===9?v*b:v)};
}
const media=matchMedia('(prefers-reduced-motion: reduce)');
const still=()=>media.matches||document.documentElement.dataset.reduced==='true';
let nativeReduced=false,active=true,visible=false,paused=false,slow=false,base=false,frame=0,pause=0,clock=0,last=null;
function stopDemo(){cancelAnimationFrame(frame);clearTimeout(pause);frame=pause=0;last=null;$('phone').classList.remove('moving')}
function replay(){stopDemo();clock=0;draw(shown(),0,1);syncDemo()}
function play(now){
 if(last!==null)clock+=(now-last)*(slow?.5:1);
 last=now;
 const p=shown(),stop=Math.max(p.open[5],plain.open[5])+270,end=stop+Math.max(p.close[9],850*(base?1:Math.max(1,Math.min(3,draft[1]))));
 if(clock>=end){
  stopDemo();clock=0;draw(p,0,1);
  pause=setTimeout(()=>{pause=0;syncDemo()},650);
  return;
 }
 draw(p,clock,stop);
 frame=requestAnimationFrame(play);
}
function syncDemo(){
 if(!started||here()!=='motion'||paused||!active||!visible||still()||document.hidden||$('modal').open){stopDemo();return}
 if(frame||pause)return;
 $('phone').classList.add('moving');
 frame=requestAnimationFrame(play);
}
function toggleDemo(){
 if(still())return;
 paused=!paused;$('held').hidden=!paused;
 $('stage').setAttribute('aria-label',paused?'미리보기 다시 재생':'미리보기 멈추기');
 syncDemo();
}
function toggleSlow(){
 slow=!slow;
 $('slow').setAttribute('aria-pressed',String(slow));$('slow').textContent=slow?'원래 속도로':'느리게';
}
function see(normal){base=normal;update();replay()}
function syncMotion(){
 const off=still();
 if($('stage').disabled!==off)replay();
 $('stage').disabled=off;$('slow').hidden=off;
 $('held').hidden=!off&&!paused;$('held').textContent=off?'애니메이션 줄이기 사용 중':'멈춤';
 syncDemo();
}
window.setDemoActive=on=>{active=on;syncMotion();readDevice()};
window.stopMotion=()=>window.setDemoActive(false);
window.reduceMotion=flag=>{
 nativeReduced=flag;
 document.documentElement.dataset.reduced=String(flag||!!(current&&current[2]===0));
 syncMotion();
};
media.addEventListener('change',syncMotion);
document.addEventListener('visibilitychange',()=>{syncMotion();readDevice()});
$('modal').addEventListener('close',syncDemo);
new IntersectionObserver(seen=>{visible=seen[seen.length-1].isIntersecting;syncDemo()}).observe($('stage'));

// ---- Home Up: getting ready
const needsTuning=code=>code==='MODE'||code==='OFF';
let waitingForAccess=false,joinCodes=['CHECK','CHECK'];
function showIntro(){
 if(huBusy||busy||rcBusy)return;
 renderJoin('CHECK','CHECK');
 if(here()!=='join')go('join');
 if(homeReady()&&ready)Motion.home('guide:check');
}
function leaveJoin(at){
 if(here()!=='join')return;
 Motion.home('guide:done');
 trail.splice(0,9,'motion');
 if(at==='fine')trail.push(at);
 $('root').scrollTop=$('fine').scrollTop=0;
 show('go');
}
const joinActions={
 store:()=>Motion.home('store'),open:()=>Motion.home('open'),connect:()=>Motion.home('connect'),
 refresh:()=>Motion.home('guide:refresh'),style:()=>leaveJoin('motion'),speed:()=>leaveJoin('fine')
};
function renderJoin(open,home){
 joinCodes=[open,home];
 const installed=homeReady(),linked=ready&&open!=='PERMISSION'&&home!=='PERMISSION',checked=installed&&linked;
 const loading=checked&&open==='CHECK',done=checked&&open==='READY'&&home==='READY',needs=needsTuning(open)||needsTuning(home);
 const at=!installed?0:!linked?1:done?3:2;
 const act=(name,label,kind='pill')=>'<button class="'+kind+'" onclick="joinActions.'+name+'()">'+label+'</button>';
 const speed=act('speed','홈업 없이 속도만 바꾸기','txt');
 const status={READY:'켜져 있어요',OFF:'꺼져 있어요',MODE:'고급 튜닝을 골라 주세요',CHECK:'확인하는 중'};
 const menu=(name,code)=>'<div class="menu'+(code==='READY'?' ok':code==='CHECK'?' idle':'')+'"><span>'+name+'</span><i>'+(status[code]||'확인하지 못했어요')+'</i></div>';
 let first='';
 if(install==='MISSING')first='<p>갤럭시 스토어에서 받을 수 있어요. 이 앱은 Home Up 18.0.00.42에 맞춰져 있어요.</p>'+act('store','갤럭시 스토어 열기')+speed;
 else if(install==='VERSION')first='<p>지금 설치된 홈업은 버전이 달라요. Home Up 18.0.00.42에서만 홈업 값을 바꿀 수 있어요. 속도 3가지는 지금도 바꿀 수 있어요.</p>'+act('speed','속도만 바꾸기');
 else first='<p>홈업이 설치돼 있는지 확인하지 못했어요.</p>'+act('refresh','다시 확인')+speed;
 const second='<p>PC 없이 Wi-Fi로 연결해요. 직접 적용하기 전에는 아무 값도 바뀌지 않아요.</p>'+act('connect','연결하기')+speed;
 let third='<p>'+(!needs?'홈업의 두 메뉴를 확인해요.':open==='READY'||home==='READY'?'하나만 더 켜면 끝나요. 홈업에서 ‘제스처 설정’을 열고 남은 메뉴에서 ‘고급 튜닝’을 고르세요.':
  '홈업에서 ‘제스처 설정’을 열고, 아래 두 메뉴를 켠 뒤 각각 ‘고급 튜닝’을 고르세요. 숫자는 적지 않아도 돼요.')+'</p>'+menu('앱 실행 애니메이션 튜닝',open)+menu('홈 제스처 애니메이션 튜닝',home);
 if(!loading)third+=needs?act('open','홈업 열기')+act('refresh','다시 확인','txt'):act('refresh','다시 확인')+act('open','홈업 열기','txt');
 const last=current?'<p>이제 움직임을 고르면 홈업 값까지 함께 바뀌어요.</p>'+act('style','움직임 고르러 가기'):'<p>홈업은 준비됐지만 폰의 애니메이션 속도를 읽지 못했어요.</p>'+act('refresh','다시 확인');
 const steps=[[install==='VERSION'?'홈업 버전 맞추기':'삼성 홈업 설치',first],['이 폰에 연결',second],['홈업에서 고급 튜닝 켜기',third]];
 $('joinList').innerHTML=steps.map(([name,body],i)=>'<div class="st '+(i<at?'ok':i===at?'now':'')+'"><span class="k" aria-label="'+(i<at?'끝남':i+1+'단계')+'">'+(i<at?tick:i+1)+'</span><div><b>'+name+'</b>'+(i===at?body:'')+'</div></div>').join('')+
  (done?'<div class="st now"><div><b>준비가 끝났어요</b>'+last+'</div></div>':'');
 $('joinLater').hidden=done;
}
window.guideStatus=([open,home])=>{if(here()==='join'&&homeReady()&&ready)renderJoin(open,home)};
window.homeAvailability=(code,firstRun)=>{
 const first=!install;
 install=code;update();
 if((first&&firstRun)||here()==='join')showIntro();
 if(waitingForAccess){
  waitingForAccess=false;
  if(ready&&['motion','fine'].includes(here())&&!$('modal').open)startHome(true,true);
 }
};

// ---- Home Up: values. Six of the ten opening values can be edited, the curve belongs to the styles.
const openNames=['창 위치 시간','창 투명도 시간','아이콘 투명도 시작','아이콘 투명도 끝','배경 화면 시간','홈 화면 시간'];
const openFields=openNames.concat(['창 위치 곡선 X1','창 위치 곡선 Y1','창 위치 곡선 X2','창 위치 곡선 Y2']);
const closeFields=['움직임 감쇠 X','움직임 감쇠 Y','움직임 강성 X','움직임 강성 Y','마찰','아이콘 크기 감쇠','아이콘 크기 강성','아이콘 추적 위치','배경 화면 스케일','배경 화면 시간'];
const closeGoal=[1,.9,402,175,.1,1,274,.89,1.35,1200],scaleGoal='1,1.05,1.1';
const openSets=profiles.map(p=>p.open.slice(0,6)),fade=i=>i===2||i===3;
const openNum=(v,i)=>i>=6?String(v):fade(i)?v.toFixed(2):sec(v),closeNum=(v,i)=>i===9?sec(v):[2,3,6].includes(i)?String(v):String(Number(v.toFixed(4)));
let opening=false,quick=false,quickNext='',huNow=null,huOld=null,huScale='',huCode='',looking=false;
let openNow=null,openDraft=null,returnNow=null,askedReturn=false,askedScale=false;
$('launchPicks').innerHTML=['부드럽게','기본','빠르게','지금 값'].map((n,i)=>'<button onclick="pickOpen('+i+')">'+n+'</button>').join('');
$('launchLines').innerHTML=openNames.map((name,i)=>'<div class="sl"><div class="n"><span>'+name+'<small id="openWas'+i+'"></small></span><output id="openOut'+i+'"></output></div>'+
 slider('open'+i,name,fade(i)?100:200,'nudgeOpen('+i+',-1)','nudgeOpen('+i+',1)','editOpen('+i+',Number(this.value))',i===1?1:0)+'</div>').join('');
$('quickPanel').innerHTML=[1,2,3].map(i=>'<div class="st" id="q'+i+'"><span class="k"></span><div><b></b><p></p></div></div>').join('');
function pickOpen(i){if(huBusy||!huNow)return;openDraft=(i===3?huNow:openSets[i]).slice();drawOpen();homeButtons()}
function nudgeOpen(i,n){editOpen(i,Number($('open'+i).value)+n)}
function editOpen(i,at){
 if(huBusy||!openDraft)return;
 const r=$('open'+i),v=Math.max(Number(r.min),Math.min(at,Number(r.max))),x=openDraft;
 x[i]=fade(i)?v/100:v*10;
 // The window cannot fade longer than it moves, and a fade cannot end before it starts.
 if(i===0||i===1)x[1]=Math.min(x[1],Math.max(10,x[0]));
 if(i===2)x[3]=Math.max(x[3],x[2]);
 if(i===3)x[2]=Math.min(x[2],x[3]);
 drawOpen();homeButtons();
}
function drawOpen(){
 const at=openSets.findIndex(p=>same(p,openDraft)),chosen=at>=0?at:same(openDraft,huNow)?3:-1;
 [...$('launchPicks').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)));
 openDraft.forEach((v,i)=>{
  slide($('open'+i),Math.round(fade(i)?v*100:v/10),openNum(v,i));
  put($('openOut'+i),openNum(v,i));put($('openWas'+i),v===huNow[i]?'':'지금 '+openNum(huNow[i],i));
 });
}
const table=(names,from,to,num,last,group='항목')=>'<table class="tb"><tr><th>'+group+'</th><th>지금</th><th>'+last+'</th></tr>'+
 names.map((n,i)=>'<tr><td>'+n+'</td><td>'+(from?num(from[i],i):'모름')+'</td><td>'+num(to[i],i)+'</td></tr>').join('')+'</table>';
const homeText={
 PERMISSION:'먼저 이 폰에 연결해 주세요. 연결하면 지금 값을 읽을 수 있어요.',
 READY:'지금 값을 읽었어요. 적용하기 전에는 바뀌지 않아요.',
 OFF:'홈업에서 홈 제스처 애니메이션 튜닝이 꺼져 있거나, 이 폰에서 쓸 수 없어요.',
 MODE:'홈업에서 먼저 ‘고급 튜닝’을 골라 주세요.',
 EMPTY:'홈업이 값을 보내 주지 않았어요. 잠시 뒤 다시 읽어 보세요.',
 MISSING:'삼성 홈업이 설치돼 있어야 해요.',
 VERSION:'삼성이 서명한 Home Up 18.0.00.42에서만 쓸 수 있어요. 다른 버전의 값은 건드리지 않아요.',
 FORMAT:'홈업이 보낸 값이 예상과 달라서 멈췄어요. 바뀐 것은 없어요.',
 DENIED:'홈업이 연결을 받아 주지 않았어요. 권한과 홈업 버전을 확인해 주세요.',
 UNAVAILABLE:'홈업과 연결하지 못했어요. 홈업을 한 번 열었다가 다시 읽어 보세요.',
 STORAGE:'지금 값을 저장해 둘 수 없어서 멈췄어요. 바뀐 것은 없어요.',
 STALE:'다른 곳에서 값이 바뀌었어요. 아래 값을 다시 확인하세요.',
 MATCH:'이미 추천값과 같아요.',
 APPLIED:'홈 복귀 10개를 바꾸고 확인까지 마쳤어요.',
 BOTH:'홈 복귀 10개와 속도 3가지를 바꾸고 확인까지 마쳤어요.',
 RESTORED:'홈 복귀 10개를 처음 값으로 되돌렸어요.',
 REJECTED:'홈업 값이 바뀌지 않았어요. 속도도 그대로예요.',
 UNDO:'일부만 바뀌어서 이전 값으로 돌려놨어요.',
 UNCERTAIN:'바뀌었는지 확인하지 못했어요. 지금 값과 저장한 값을 비교해 보세요.',
 SCALE_FAILURE:'속도를 바꾸지 못했어요. 홈업 값은 그대로예요.',
 PARTIAL:'일부만 바뀌었을 수 있어요. 백업 및 복원에서 확인해 주세요.'
};
const openText={
 READY:'지금 값을 읽었어요. 적용하기 전에는 바뀌지 않아요.',
 OFF:'홈업에서 앱 실행 애니메이션 튜닝이 꺼져 있거나, 이 폰에서 쓸 수 없어요.',
 MODE:'홈업의 앱 실행 애니메이션 튜닝에서 먼저 ‘고급 튜닝’을 골라 주세요.',
 MATCH:'고른 값이 지금 값과 같아요.',RESTORED:'앱 열기 값을 처음 값으로 되돌렸어요.',REJECTED:'앱 열기 값이 바뀌지 않았어요.',
 PARTIAL:'일부만 바뀌었을 수 있어요. 백업 및 복원에서 앱 열기, 홈 복귀, 속도를 확인해 주세요.'
};
const pathText=menu=>'Good Lock → Home Up → 제스처 설정 → '+menu+' 애니메이션 튜닝 → 고급 튜닝\n\n홈업과 제스처 설정을 켜고 ‘고급 튜닝’을 한 번만 고르면 돼요. 숫자는 적지 않아도 돼요.';
const say=(id,text,kind='')=>{$(id).textContent=text;$(id).className='say '+kind};
function beginStyle(){
 if(busy||huBusy||rcBusy)return;
 if(homeReady()&&!ready){waitingForAccess=true;Motion.home('connect');return}
 startHome(true,true);
}
function startHome(open=false,all=false){
 if(huBusy||busy)return;
 opening=open;quick=all;quickNext='';
 if(homeLimited()){showIntro();return}
 huNow=huOld=openNow=openDraft=returnNow=null;huScale=huCode='';looking=false;
 $('withScale').checked=$('withReturn').checked=false;
 for(const id of ['quickPanel','quickDetails','launchEditor','huList','extras','returnTable','huLinks','huGuide'])$(id).hidden=true;
 $('quickDetails').open=$('returnTable').open=false;
 $('huNote').textContent='';
 $('tuneTitle').textContent=quick?profiles[styleAt].title+' 적용하기':'홈업 값';
 $('kinds').hidden=quick;
 [...$('kinds').children].forEach((b,i)=>b.setAttribute('aria-pressed',String((i===0)===opening)));
 if(here()!=='tune')go('tune');
 homeRun('inspect');
}
function homeRun(action){
 if(huBusy||busy)return;
 huBusy=true;
 $('tune').scrollTop=0;
 const checking=action==='inspect',restoring=action==='restore';
 say('huState',checking?'홈업에서 지금 값을 읽고 있어요.':restoring?'처음 값으로 되돌리고 있어요.':'값을 바꾸고, 제대로 바뀌었는지 다시 읽어 볼게요.');
 homeButtons();
 wait($(restoring?'huRestore':'huApply'),checking?'읽는 중':restoring?'되돌리는 중':'적용하는 중');
 Motion.home((opening?'launch:':'')+action);
}
window.showHome=(code,now,old,scale,otherCode='',other='')=>{
 rest($('huApply'));rest($('huRestore'));
 huBusy=false;huCode=code;huNow=list(now);huOld=list(old);huScale=scale;looking=false;
 const good=['APPLIED','BOTH','RESTORED','MATCH'].includes(code);
 if(opening){
  openNow=huNow;huNow=openNow&&openNow.slice(0,6);
  if(!openDraft)openDraft=openSets[0].slice();
  if(huNow&&good)openDraft=huNow.slice();
  returnNow=list(other);
  $('withReturn').checked=false;$('returnTable').open=false;
  $('returnHint').textContent=!returnNow?(needsTuning(otherCode)?'홈업의 홈 제스처 애니메이션 튜닝에서 ‘고급 튜닝’을 켜면 함께 바꿀 수 있어요':'홈 복귀 값을 읽지 못해서 함께 바꿀 수 없어요'):same(returnNow,closeGoal)?'이미 추천값이에요':'처음 값은 따로 저장해 둬요';
  $('returnList').innerHTML=returnNow?table(closeFields,returnNow,closeGoal,closeNum,'추천'):'';
 }
 if(opening||code==='BOTH'||!huNow||scale===scaleGoal)$('withScale').checked=false;
 const setup=['MODE','OFF','MISSING','PERMISSION'].includes(code),name=opening?'앱 열기':'홈 복귀';
 const changed='앱 열기 6개'+(askedReturn?', 홈 복귀 10개':'')+(askedScale?', 속도 3가지':'')+'를 바꾸고 확인까지 마쳤어요.';
 say('huState',(opening&&(['APPLIED','BOTH'].includes(code)?changed:openText[code]))||homeText[code]||homeText.UNAVAILABLE,good?'good':setup||code==='READY'?'':'bad');
 $('huGuide').hidden=!setup||code==='MISSING';
 $('huGuide').textContent=code==='PERMISSION'?'연결한 뒤 홈업에서 ‘고급 튜닝’을 켜면 돼요.':pathText(opening?'앱 실행':'홈 제스처');
 $('huGuide').style.whiteSpace='pre-line';
 $('huAgain').hidden=code==='PERMISSION'||(!setup&&!huNow);$('huOpen').hidden=setup;
 $('huBackup').hidden=!huOld;$('qBackup').hidden=true;
 $('huNote').textContent=(huOld?'처음 바꾸기 전의 '+name+' 값을 저장해 뒀어요.':'처음 바꾸기 전의 '+name+' 값을 이 폰에 저장해요.')+
  (huOld&&!huNow?' 지금은 자동으로 되돌릴 수 없지만 저장한 값은 볼 수 있어요.':' 앱 열기, 홈 복귀, 속도는 따로 되돌릴 수 있어요.')+' Home Up 18.0.00.42 전용 실험 기능이에요.';
 if(quick)quickView(code,otherCode);else{huTable();homeButtons()}
 $('huLinks').hidden=![...$('huLinks').children].some(b=>!b.hidden);
 $('tune').scrollTop=0;
};
function huTable(){
 const editing=opening&&huNow&&!looking;
 $('launchEditor').hidden=!editing;
 $('huList').hidden=!(looking||(!opening&&huNow));
 if(editing)drawOpen();
 if(looking)$('huList').innerHTML=opening?table(openFields.slice(0,huOld.length),openNow,huOld,openNum,'처음 값'):table(closeFields,huNow,huOld,closeNum,'처음 값');
 else if(!opening&&huNow)$('huList').innerHTML=table(closeFields,huNow,closeGoal,closeNum,'추천');
 $('huBackup').innerHTML=words(looking?(opening?'조절 화면으로 돌아가기':'추천값과 비교하기'):'처음 저장한 값과 비교하기');
}
function viewOriginal(){if(!huOld||huBusy)return;looking=!looking;huTable();homeButtons();$('tune').scrollTop=0}
function homeButtons(){
 const action=$('huApply'),undo=$('huRestore'),editable=!quick&&huNow&&!looking;
 const equal=same(huNow,opening?openDraft:closeGoal),matched=huScale===scaleGoal;
 const can=huOld&&huNow&&!same(huOld,(opening?openNow:huNow).slice(0,huOld.length));
 undo.hidden=quick||!can;undo.disabled=huBusy;
 $('launchEditor').disabled=huBusy;
 [...$('kinds').children,...$('huLinks').children].forEach(b=>b.disabled=huBusy);
 $('addReturn').hidden=!opening;$('addScale').hidden=!huScale;
 $('extras').hidden=!editable||(!opening&&!huScale);
 $('returnTable').hidden=!editable||!opening||!returnNow;
 $('withReturn').disabled=huBusy||!returnNow||same(returnNow,closeGoal);
 $('withScale').disabled=huBusy||matched||!huScale;
 action.disabled=huBusy;
 if(huBusy||quick)return;
 const both=$('withScale').checked&&!$('withScale').disabled,pair=opening&&$('withReturn').checked&&!$('withReturn').disabled;
 if(huCode==='PERMISSION'){action.textContent='연결하기';return}
 if(!huNow){action.textContent=huCode==='MISSING'?'갤럭시 스토어 열기':needsTuning(huCode)?'홈업 열기':'다시 읽기';return}
 if(looking){action.textContent=opening?'조절 화면으로':'추천값 보기';return}
 action.disabled=equal&&!both&&!pair;
 const count=(opening?6:10)+(pair?10:0)+(both?3:0);
 action.textContent=action.disabled?(opening?'지금 값과 같아요':'추천값과 같아요'):count+'개 적용';
}
function homeSubmit(){
 if(huBusy)return;
 if(quick){quickSubmit();return}
 if(huCode==='PERMISSION'){Motion.home('connect');return}
 if(!huNow){if(huCode==='MISSING')Motion.home('store');else if(needsTuning(huCode))Motion.home('open');else homeRun('inspect');return}
 if(looking){viewOriginal();return}
 askedScale=$('withScale').checked&&!$('withScale').disabled;
 askedReturn=opening&&$('withReturn').checked&&!$('withReturn').disabled;
 const verb=askedReturn?(askedScale?'all':'return'):(askedScale?'both':'apply');
 if(!opening){homeRun(verb);return}
 const command=verb+':'+openDraft.join(';');
 ask('이 값으로 바꿀까요?',openNames.map((n,i)=>n+'  '+openNum(huNow[i],i)+' → '+openNum(openDraft[i],i)).join('\n')+
  (askedReturn?'\n\n홈 복귀 10개도 추천값으로 바꿔요.':'')+(askedScale?'\n\n속도는 1.00배, 1.05배, 1.10배로 바꿔요.':'')+
  '\n\n처음 바꾸기 전의 값은 저장해 둬요.','적용',()=>homeRun(command));
}
function homeRestore(){
 if(huBusy||!huOld||!huNow)return;
 const group=opening?'앱 열기 '+huOld.length+'개':'홈 복귀 10개';
 ask('처음 값으로 되돌릴까요?',group+'만 처음 값으로 되돌려요. 되돌리고 나면 저장한 값은 지워지고, 다른 설정은 그대로예요.','되돌리기',()=>homeRun('restore'));
}
// One style at once: 3 speeds, 10 opening values and 10 values for the way home.
function quickView(code,otherCode){
 const p=profiles[styleAt],match=[same(list(huScale,','),p.scales),same(openNow,p.open),same(returnNow,p.close)],button=$('huApply');
 const all=!!(openNow&&openNow.length===10&&returnNow&&huScale),link=code==='PERMISSION',needOpen=needsTuning(code),needHome=needsTuning(otherCode);
 const row=(i,name,text,ok)=>{
  // Before everything is readable the marks mean "ready", after that they mean "already has this value".
  const el=$('q'+i);
  el.classList.toggle('ok',ok);
  el.querySelector('.k').innerHTML=ok?tick:i;el.querySelector('b').textContent=name;el.querySelector('p').textContent=text;
 };
 const speed=list(huScale,',');
 row(1,'속도 3가지',link?'이 폰에 연결해야 읽을 수 있어요':speed?(all?p.scales:speed).map((v,i)=>['창 ','화면 ','길이 '][i]+times(v)).join(', '):'읽지 못했어요',all?match[0]:!!speed);
 row(2,'앱 열기 10개',huNow&&!all?'고급 튜닝이 켜져 있어요':huNow?'창이 '+sec(p.open[0])+' 만에 열려요':code==='EMPTY'?'홈업이 값을 보내 주지 않았어요':needOpen?'홈업의 앱 실행 애니메이션 튜닝에서 고급 튜닝을 켜세요':'앱을 열 때의 움직임',all?match[1]:!!huNow);
 row(3,'홈 복귀 10개',returnNow&&!all?'고급 튜닝이 켜져 있어요':returnNow?'배경이 '+sec(p.close[9])+' 동안 움직여요':otherCode==='EMPTY'?'홈업이 값을 보내 주지 않았어요':needHome?'홈업의 홈 제스처 애니메이션 튜닝에서 고급 튜닝을 켜세요':'홈으로 돌아올 때의 움직임',all?match[2]:!!returnNow);
 homeButtons();
 for(const id of ['launchEditor','huList','extras','returnTable','huBackup','huGuide'])$(id).hidden=true;
 $('quickPanel').hidden=false;$('quickDetails').hidden=!all;$('quickDetails').open=false;
 $('quickValues').innerHTML=all?table(speeds,speed,p.scales,times,'바꿀 값','속도')+table(openFields,openNow,p.open,openNum,'바꿀 값','앱 열기')+table(closeFields,returnNow,p.close,closeNum,'바꿀 값','홈 복귀'):'';
 $('huOpen').hidden=link||code==='MISSING'||all;$('huAgain').hidden=link||code==='MISSING';$('qBackup').hidden=!all;
 $('huNote').textContent=all?'처음 바꾸기 전의 값은 저장해 둬요. 속도, 앱 열기, 홈 복귀를 따로 되돌릴 수 있어요.':'';
 const next=(to,label)=>{
  quickNext=to;button.textContent=label;button.disabled=false;
  if(to==='open')$('huOpen').hidden=true;
  if(to==='inspect')$('huAgain').hidden=true;
 };
 if(match.every(Boolean)&&['READY','MATCH','BOTH'].includes(code)){
  say('huState',code==='BOTH'?p.title+' 움직임으로 바꿨어요. 23개 값을 모두 확인했어요.':'이미 '+p.title+' 움직임이에요. 23개 값이 모두 같아요.','good');
  settle();dirty=false;update();
  next('close','확인');
 }else if(['VERSION','MISSING','DENIED'].includes(code))next(code==='MISSING'?'store':'close',code==='MISSING'?'갤럭시 스토어 열기':'닫기');
 else if(link)next('connect','연결하기');
 else if(needOpen||needHome){
  say('huState',needOpen&&needHome?'홈업의 ‘제스처 설정’에서 두 메뉴 모두 ‘고급 튜닝’을 켜 주세요.':'거의 다 됐어요. 홈업의 ‘제스처 설정’에서 '+(needOpen?'앱 실행':'홈 제스처')+' 애니메이션 튜닝만 ‘고급 튜닝’으로 켜면 돼요.');
  next('open','홈업 열기');
 }else if(!all||['UNCERTAIN','PARTIAL'].includes(code)){
  if(code==='READY')say('huState',homeText[otherCode==='READY'?'UNAVAILABLE':otherCode]||homeText.UNAVAILABLE,'bad');
  next('inspect','다시 확인');
 }else if(code==='READY'&&otherCode==='READY'&&match[0]&&match[2]&&same(openNow.slice(1),p.open.slice(1))){
  say('huState','창이 열리는 시간만 바뀌어요. 나머지 22개는 이미 같아요.');
  $('q2').querySelector('p').textContent='창이 열리는 시간 '+sec(openNow[0])+' → '+sec(p.open[0]);
  next('all','1개 적용');
 }else{
  if(code==='READY')say('huState','체크되지 않은 항목만 바뀌어요. 적용하기 전에는 그대로예요.'+(speed.includes(0)?' 꺼 둔 애니메이션도 다시 켜져요.':''));
  next('all','23개 적용');
 }
}
function quickSubmit(){
 if(quickNext==='all'){askedScale=askedReturn=true;homeRun('profile:'+styleAt)}
 else if(quickNext==='close')back();
 else if(quickNext==='inspect')homeRun('inspect');
 else if(quickNext)Motion.home(quickNext);
}
window.recheckHome=()=>{if(here()==='back'&&!rcBusy)recover();else if(here()==='tune'&&!huBusy)homeRun('inspect')};

// ---- Back to the first values
let rcRows=[];
const rcNames=['앱 열기','홈 복귀','애니메이션 속도'];
const rcText={NONE:'저장한 값이 없어요',SAME:'지금도 처음 값이에요',READY:'처음 값으로 되돌릴 수 있어요',PERMISSION:'이 폰에 먼저 연결해 주세요',
 VERSION:'홈업 버전이 달라서 되돌릴 수 없어요',MODE:'홈업에서 고급 튜닝을 켜야 해요',OFF:'홈업에서 튜닝을 켜야 해요',EMPTY:'홈업이 값을 보내 주지 않았어요',
 DENIED:'홈업이 연결을 받아 주지 않았어요',MISSING:'홈업이 설치돼 있어야 해요',FORMAT:'읽을 수 없는 값이에요',STALE:'그사이 값이 바뀌었어요. 다시 읽어 주세요'};
function recover(mask=0){
 if(rcBusy||huBusy||busy)return;
 if(here()!=='back')go('back');
 rcBusy=true;
 say('rcMessage',mask?'고른 항목을 되돌리고, 제대로 바뀌었는지 확인하고 있어요.':'저장한 값과 지금 값을 비교하고 있어요.');
 $('back').scrollTop=0;
 for(const id of ['rcAgain','rcFix','rcOffline'])$(id).disabled=true;
 wait($('rcAction'),mask?'되돌리는 중':'읽는 중');
 if(mask)$('rcList').querySelectorAll('input').forEach(box=>box.disabled=true);
 else{$('rcList').textContent='';$('rcFix').hidden=true}
 Motion.home(mask?'recover:'+mask:'recover');
}
const rcMask=()=>[...$('rcList').querySelectorAll('input:checked:not(:disabled)')].reduce((m,box)=>m|(1<<Number(box.value)),0);
function rcButtons(){
 const mask=rcMask(),count=rcRows.filter((r,i)=>mask&(1<<i)).length,any=rcRows.some(r=>r[0]==='READY');
 $('rcAction').disabled=any&&!count;
 $('rcAction').textContent=!any?'확인':count===3?'모두 되돌리기':count?count+'개 항목 되돌리기':'되돌릴 항목을 고르세요';
}
function askRecover(){
 if(rcBusy)return;
 const mask=rcMask();
 if(!mask){if(!rcRows.some(r=>r[0]==='READY'))back();return}
 ask('처음 값으로 되돌릴까요?',rcNames.filter((n,i)=>mask&(1<<i)).join(', ')+' 설정을 처음 값으로 되돌려요. 성공한 항목은 저장한 값이 지워져요.','되돌리기',()=>recover(mask));
}
window.showRecovery=rows=>{
 rest($('rcAction'));
 rcBusy=false;rcRows=rows;
 for(const id of ['rcAgain','rcFix','rcOffline'])$(id).disabled=false;
 const good=[],bad=[],tried=rows.some(r=>!!r[3]);
 $('rcList').innerHTML=rows.map(([state,now,old,result],i)=>{
  if(result==='RESTORED')good.push(rcNames[i]);else if(result)bad.push(rcNames[i]);
  const by=i===2?',':';',was=list(old,by),names=i===2?speeds:i===1?closeFields:openFields.slice(0,was?was.length:0);
  const text=result==='RESTORED'?'되돌렸어요':result==='STALE'?rcText.STALE:result?'되돌렸는지 확인하지 못했어요':rcText[state]||'지금 값을 읽지 못했어요';
  return '<div class="c"><label class="r"><input type="checkbox" value="'+i+'" onchange="rcButtons()" '+(state==='READY'?(tried?'':'checked'):'disabled')+'>'+words(rcNames[i],text)+'<span class="ck">'+tick+'</span></label>'+
   (was?'<details><summary>처음 값 보기</summary>'+table(names,list(now,by),was,i===2?times:i===1?closeNum:openNum,'처음 값')+'</details>':'')+'</div>';
 }).join('');
 const link=rows.some(r=>r[0]==='PERMISSION'),off=rows.some(r=>needsTuning(r[0]));
 $('rcFix').hidden=!link&&!off;
 $('rcFix').innerHTML=words(link?'이 폰에 연결하기':'홈업 열기');
 $('rcFix').onclick=()=>Motion.home(link?'connect':'open');
 say('rcMessage',bad.length?(good.length?good.join(', ')+' 값은 되돌렸어요.\n':'')+bad.join(', ')+' 값은 다시 확인해 주세요.':
  good.length?good.join(', ')+' 값을 처음으로 되돌렸어요.':
  rows.some(r=>r[0]==='READY')?'처음과 달라진 항목을 골라 뒀어요. 되돌릴 것만 남기세요.':
  rows.every(r=>r[0]==='NONE')?'아직 저장한 값이 없어요. 처음 바꿀 때 원래 값을 자동으로 저장해요.':
  rows.every(r=>r[0]==='NONE'||r[0]==='SAME')?'지금 모두 처음 값이에요. 되돌릴 것이 없어요.':
  rows.some(r=>r[2])?'지금은 자동으로 되돌릴 수 있는 항목이 없어요. 저장한 값은 볼 수 있어요.':'저장한 값을 읽지 못했어요. 다시 읽어 주세요.',
  bad.length?'bad':good.length?'good':'');
 $('back').scrollTop=0;
 rcButtons();
};

// ---- Phone switches. The page only shows values that the phone has reported back.
const switches={
 usb:['rowUsb','USB 디버깅','<path d="M12 21V4m0 0L9 7.500M12 4l3 3.500M12 17l-5-3v-3M12 14.500l5-2.500V9"/>'],
 wireless:['rowWireless','무선 디버깅','<path d="M3.500 9.500a13 13 0 0 1 17 0M6.500 13a8.500 8.500 0 0 1 11 0M9.500 16.500a4 4 0 0 1 5 0"/>'],
 shutter:['rowShutter','무음일 때 셔터음 끄기','<path d="M4 8.500h3L9 6h6l2 2.500h3V18H4z"/><circle cx="12" cy="13" r="3"/>']
};
const face=path=>'<span class="i" style="background:var(--tone)">'+icon(path)+'</span>';
const trouble='<div class="issue" role="alert" hidden><span></span><button></button></div>';
for(const [key,[id,name,path]] of Object.entries(switches))$(id).innerHTML=
 '<button class="r ic" role="switch" aria-checked="false" disabled onclick="deviceTap(\''+key+'\')">'+face(path)+words(name)+'<span class="sep"></span><span class="sw"></span>'+dots+'</button>'+trouble;
$('rowCamsung').innerHTML='<button class="r ic" disabled onclick="camsungTap()">'+face('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3.500V8h-4.500"/>')+words('캠성 설치')+dots+'</button>'+trouble;
const troubles={
 NO_WIFI:['Wi-Fi에 연결하고 다시 눌러 주세요.','Wi-Fi 열기','wifi'],
 WIFI_REFUSED:['무선 디버깅이 켜지지 않았어요. 다시 누르고, 뜨는 창에서 이 네트워크를 허용해 주세요.'],
 BLOCKED:['폰이 변경을 막았어요. 설정의 ‘보안 위험 자동 차단’이 켜져 있는지 확인해 주세요.'],
 PAIR:['이 폰과 연결이 필요해요. 오래 쓰지 않으면 연결이 풀릴 수 있어요.','연결하기','pair'],
 NO_PORT:['무선 디버깅 신호를 찾지 못했어요. 잠시 뒤 다시 눌러 주세요.'],
 NO_CONNECT:['연결하지 못했어요. 다시 눌러도 안 되면 연결을 새로 해 주세요.','다시 연결','pair'],
 REJECTED:['이 폰에서는 바뀌지 않았어요.'],
 INSTALL_BLOCKED:['폰이 설치를 막았어요. ‘보안 위험 자동 차단’과 Play 프로텍트를 확인하고 다시 눌러 주세요.'],
 INSTALL_FAILED:['설치하지 못했어요. 저장 공간을 확인하고 다시 눌러 주세요.'],
 PERMISSION:['먼저 이 폰에 연결해 주세요.']
};
let device=null,problem=null;
function deviceSet(action){
 if(!device||device.busy)return;
 problem=null;
 Motion.device(action);
}
function deviceTap(key){
 if(!device||device.busy)return;
 const next=!device[key];
 if(key==='usb'&&!next&&device.cable)ask('USB 디버깅을 끌까요?','지금 케이블로 연결돼 있어요. PC에서 하던 작업이 끊길 수 있어요.','끄기',()=>deviceSet('usb:off'));
 else deviceSet(key+(next?':on':':off'));
}
function camsungTap(){
 if(!device||device.busy)return;
 if(device.camsung)Motion.device('camsung');else deviceSet('camsung:install');
}
function drawIssue(row,key){
 const el=row.querySelector('.issue'),found=problem&&problem[0]===key?troubles[problem[1]]||troubles.BLOCKED:null;
 el.hidden=!found;
 if(!found||el.dataset.code===problem[1])return;
 el.dataset.code=problem[1];
 el.firstChild.textContent=found[0];
 el.lastChild.hidden=!found[1];el.lastChild.textContent=found[1]||'';el.lastChild.onclick=()=>Motion.device(found[2]);
}
function drawDevice(){
 const d=device,shell=d.busy==='shutter'||d.busy==='camsung',ringer=['무음','진동','소리'][d.ringer]||'소리';
 const text={usb:'PC와 케이블로 연결할 때',wireless:shell?'카메라 설정에 잠깐 쓰는 중이에요':'Wi-Fi로 연결할 때'};
 for(const [key,[id]] of Object.entries(switches)){
  const row=$(id),button=row.firstChild;
  button.disabled=!d.ready||!!d.busy;
  // The shutter change switches wireless debugging on for a moment. Do not show that as a choice of the user.
  if(!(key==='wireless'&&shell))button.setAttribute('aria-checked',String(d[key]));
  button.setAttribute('aria-busy',String(d.busy===key));
  if(text[key])put(button.querySelector('small'),text[key]);
  drawIssue(row,key);
 }
 // Read from the phone each time, so a reset by a system update shows up here.
 const state=d.busy==='shutter'?['','바꾸는 중이에요. 몇 초 걸려요']:
  !d.shutterReadable&&!d.shutter?['','지금 상태를 읽을 수 없어요']:
  d.shutter?[d.shutterReadable?'켜짐':'켜짐(마지막에 바꾼 값)',d.ringer===2?'지금은 소리 모드라 셔터음이 나요':'지금은 '+ringer+' 모드라 셔터음이 나지 않아요']:
  ['','꺼짐. 켜면 무음이나 진동일 때 셔터음을 꺼요'],small=$('rowShutter').querySelector('small'),html=(state[0]?'<em>'+state[0]+'</em> ':'')+state[1];
 if(small.innerHTML!==html)small.innerHTML=html;
 const row=$('rowCamsung'),button=row.firstChild;
 button.disabled=!!d.busy||(!d.ready&&!d.camsung);
 button.setAttribute('aria-busy',String(d.busy==='camsung'));
 put(button.querySelector('b'),d.camsung?'캠성 열기':'캠성 설치');
 put(button.querySelector('small'),d.busy==='camsung'?'설치하는 중이에요. 창이 뜨면 설치를 허용해 주세요':d.camsung?'설치돼 있어요':'폰을 다시 켜도 셔터음을 꺼 줘요');
 drawIssue(row,'camsung');
 $('allOff').disabled=!d.ready||!!d.busy||(!d.usb&&!d.wireless);
 $('addTile').hidden=!d.tile;$('cameraCard').hidden=!d.samsung;$('noCamera').hidden=d.samsung;
}
window.deviceState=state=>{
 device=state;
 if(state.result==='OK'){
  problem=null;
  toast({usb:'USB 디버깅을 '+(state.usb?'켰어요':'껐어요'),wireless:'무선 디버깅을 '+(state.wireless?'켰어요':'껐어요'),all:'디버깅을 모두 껐어요',
   camsung:'캠성을 설치했어요. 열어서 스위치와 자물쇠를 켜 주세요.',shutter:state.shutter?'셔터음을 껐어요. 카메라를 열어 확인해 보세요.':'셔터음을 원래 설정으로 되돌렸어요'}[state.row]);
 }else if(state.result)problem=[state.row==='all'?(state.usb?'usb':'wireless'):state.row,state.result];
 // A change made elsewhere can settle an earlier problem.
 if(problem&&((problem[0]==='camsung'&&state.camsung)||(problem[0]==='wireless'&&state.wireless)))problem=null;
 drawDevice();
};
function readDevice(){if((here()==='debug'||here()==='camera')&&active&&!document.hidden)Motion.device('read')}
// Catches the volume keys, the Quick Settings tile and system dialogs while one of the switch tabs is open.
setInterval(readDevice,2000);

draw(plain,0,1);show();
