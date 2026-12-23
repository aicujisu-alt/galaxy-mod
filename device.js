// Device tab. The page only shows values that the phone has reported back.
const deviceRows={
 usb:['rowUsb','USB 디버깅'],wireless:['rowWireless','무선 디버깅'],shutter:['rowShutter','무음·진동일 때 셔터음 끄기']
};
for(const [key,[id,name]] of Object.entries(deviceRows))$(id).innerHTML=
 '<button class="item devSwitch" role="switch" aria-checked="false" disabled onclick="deviceTap(\''+key+'\')"><span><b>'+name+'</b><small></small></span>'+
 '<svg class="motion-ring" viewBox="0 0 24 24" aria-hidden="true"><circle class="rail-circle" cx="12" cy="12" r="9.5"/><circle class="arc" cx="12" cy="12" r="9.5" pathLength="100"/></svg><span class="knob" aria-hidden="true"></span></button>'+
 '<div class="devIssue" role="alert" hidden><span></span><button></button></div>';
const deviceIssues={
 NO_WIFI:['Wi-Fi에 연결한 뒤 다시 눌러 주세요.','Wi-Fi 열기','wifi'],
 WIFI_REFUSED:['무선 디버깅이 켜지지 않았어요. 다시 누르고 시스템 창에서 이 네트워크를 허용해 주세요.'],
 BLOCKED:['시스템이 변경을 막았어요. 보안 위험 자동 차단이 켜져 있는지 확인하세요.'],
 PAIR:['처음 한 번 페어링이 필요해요. 오래 쓰지 않아 연결이 풀렸을 때도 다시 연결하세요.','연결하기','pair'],
 NO_PORT:['이 폰의 무선 디버깅을 찾지 못했어요. 잠시 후 다시 눌러 주세요.'],
 NO_CONNECT:['연결하지 못했어요. 다시 눌러도 안 되면 페어링을 새로 하세요.','다시 연결','pair'],
 REJECTED:['이 폰에서는 설정이 바뀌지 않았어요.'],
 INSTALL_BLOCKED:['시스템이 설치를 막았어요. 보안 위험 자동 차단과 Play 프로텍트를 확인한 뒤 다시 눌러 주세요.'],
 INSTALL_FAILED:['설치하지 못했어요. 저장 공간을 확인한 뒤 다시 눌러 주세요.'],
 PERMISSION:['먼저 권한을 연결하세요.']
};
let deviceTab=false,device=null,deviceProblem=null;
function deviceSet(action){
 if(!device||device.busy)return;
 deviceProblem=null;
 Motion.device(action);
}
function deviceTap(key){
 if(!device||device.busy)return;
 const next=!device[key];
 if(key==='usb'&&!next&&device.cable)
  modal('USB 디버깅을 끌까요?','지금 USB로 연결돼 있어요. PC에서 진행 중인 작업이 끊길 수 있어요.','끄기',()=>deviceSet('usb:off'));
 else deviceSet(key+(next?':on':':off'));
}
function camsungTap(){
 if(!device||device.busy)return;
 if(device.camsung)Motion.device('camsung');else deviceSet('camsung:install');
}
function drawIssue(issue,key){
 const problem=deviceProblem&&deviceProblem[0]===key?deviceIssues[deviceProblem[1]]||deviceIssues.BLOCKED:null;
 issue.hidden=!problem;
 if(problem&&issue.dataset.code!==deviceProblem[1]){
  issue.dataset.code=deviceProblem[1];
  issue.querySelector('span').textContent=problem[0];
  const fix=issue.querySelector('button');
  fix.hidden=!problem[1];fix.textContent=problem[1]||'';fix.onclick=()=>Motion.device(problem[2]);
 }
}
function drawDevice(){
 const d=device,busy=d.busy,shell=busy==='shutter'||busy==='camsung',ringer=['무음','진동','소리'][d.ringer]||'소리';
 const text={
  usb:'PC와 케이블로 연결할 때 사용해요.',
  wireless:shell?'카메라 설정에 잠시 사용하는 중이에요.':'Wi-Fi 연결이 필요해요.',
  shutter:busy==='shutter'?'이 폰에 연결해 바꾸는 중이에요. 몇 초 걸려요.':
   '지금은 '+ringer+' 모드예요. '+(!d.shutter?'켜면 무음·진동일 때 셔터음을 꺼요.':d.ringer===2?'소리 모드에서는 셔터음이 나요.':'셔터음이 나지 않아요.')
 };
 for(const [key,[id]] of Object.entries(deviceRows)){
  const row=$(id),button=row.querySelector('.devSwitch'),issue=row.querySelector('.devIssue');
  button.disabled=!d.ready||!!busy;
  // The shutter change switches wireless debugging on for a moment. Do not show that as a user choice.
  if(!(key==='wireless'&&shell))button.setAttribute('aria-checked',String(d[key]));
  if(busy===key)button.setAttribute('aria-busy','true');else button.removeAttribute('aria-busy');
  const small=button.querySelector('small');
  if(small.textContent!==text[key])small.textContent=text[key];
  drawIssue(issue,key);
 }
 const cam=$('rowCamsung'),go=cam.querySelector('.devSwitch'),adding=busy==='camsung';
 go.disabled=!!busy||(!d.ready&&!d.camsung);
 go.setAttribute('aria-busy',String(adding));
 go.querySelector('b').textContent=d.camsung?'캠성 열기':'캠성 설치';
 const about=adding?'이 폰에 연결해 설치하는 중이에요. 창이 뜨면 설치를 허용하세요.':d.camsung?'설치돼 있어요.':'부팅할 때마다 셔터음을 꺼 주는 앱이에요.';
 if(go.querySelector('small').textContent!==about)go.querySelector('small').textContent=about;
 drawIssue(cam.querySelector('.devIssue'),'camsung');
 // Read from the phone each time, so a reset by a system update shows up here.
 const state=$('shutterState');
 state.textContent=busy==='shutter'?'변경 중':!d.shutterReadable?(d.shutter?'무음 설정됨 (마지막 변경 기준)':'확인할 수 없음'):d.shutter?'무음 설정됨':'무음 설정 안 됨';
 state.classList.toggle('on',busy!=='shutter'&&d.shutter);
 $('devAccess').hidden=d.ready;
 $('allOff').disabled=!d.ready||!!busy||(!d.usb&&!d.wireless);
 $('addTile').hidden=!d.tile;
 $('cameraCard').hidden=!d.samsung;
}
window.deviceState=state=>{
 device=state;
 if(state.result==='OK'){
  deviceProblem=null;
  toast({usb:'USB 디버깅을 '+(state.usb?'켰어요.':'껐어요.'),wireless:'무선 디버깅을 '+(state.wireless?'켰어요.':'껐어요.'),
   all:'디버깅을 모두 껐어요.',camsung:'캠성을 설치했어요. 열어서 스위치와 자물쇠를 켜세요.',shutter:state.shutter?'설정했어요. 카메라를 열어 소리를 확인하세요.':'셔터음 설정을 원래대로 되돌렸어요.'}[state.row]);
 }else if(state.result)deviceProblem=[state.row==='all'?(state.usb?'usb':'wireless'):state.row,state.result];
 if(deviceProblem&&deviceProblem[0]==='camsung'&&state.camsung)deviceProblem=null;
 // A change made elsewhere can settle an earlier problem.
 if(deviceProblem&&deviceProblem[0]==='wireless'&&state.wireless)deviceProblem=null;
 drawDevice();
};
function readDevice(){if(deviceTab&&demoActive&&!document.hidden)Motion.device('read')}
// Catches the volume keys, the Quick Settings tile and system dialogs while the tab is open.
setInterval(readDevice,2000);

