import re,shutil,sys,os
R='mod'
shutil.rmtree(R,ignore_errors=True); shutil.copytree('orig',R,ignore=shutil.ignore_patterns('build'))
def edit(p,*pairs):
    s=open(f'{R}/{p}',encoding='utf-8').read()
    for a,b,*n in pairs:
        n=n[0] if n else 1
        assert s.count(a)==n,(p,a[:70],s.count(a))
        s=s.replace(a,b)
    open(f'{R}/{p}','w',encoding='utf-8').write(s)
esc=lambda t:''.join(c if ord(c)<128 else '\\u%04x'%ord(c) for c in t)
K='smali/kr/hiddentech/motionlab/'; N='kr.hiddentech.motionlab'; P='kr.galaxymod'
for f in ('OnDevice','Identity'): os.remove(f'{R}/{K}{f}.smali')
edit('AndroidManifest.xml',
 (f'package="{N}"',f'package="{P}"'),
 ('android:name=".MainActivity"',f'android:name="{P}.MainActivity"'),
 ('android:name=".SetupActivity"',f'android:name="{P}.SetupActivity"'),
 ('android:label="Motion Lab"','android:label="갤럭시MOD"'),
 ('    <uses-permission android:name="android.permission.INTERNET"/>\n','    <uses-permission android:name="android.permission.INTERNET"/>\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>\n'),
 ('        <receiver android:exported="false" android:name=".PairReply" android:process=":setup"/>',
  f'''        <receiver android:exported="false" android:name="{P}.PairReply" android:process=":setup"/>
        <service android:exported="true" android:icon="@drawable/tile_usb" android:label="USB 디버깅" android:name="{P}.UsbTile" android:permission="android.permission.BIND_QUICK_SETTINGS_TILE">
            <intent-filter>
                <action android:name="android.service.quicksettings.action.QS_TILE"/>
            </intent-filter>
        </service>
        <service android:exported="false" android:name="{P}.WirelessReturn" android:permission="android.permission.BIND_JOB_SERVICE"/>'''))
edit('AndroidManifest.xml',('        <package android:name="com.samsung.android.goodlock"/>\n','        <package android:name="com.samsung.android.goodlock"/>\n        <package android:name="android.com.ericswpark.camsung"/>\n'))
edit('apktool.yml',('versionCode: 12','versionCode: 23'),('0.6.0-beta','1.7'))
# Bundled unchanged, so it keeps the signature of its author
shutil.copy('camsung.apk',f'{R}/assets/camsung.apk')
n=open(f'{R}/assets/notices.txt',encoding='utf-8').read()
open(f'{R}/assets/notices.txt','w',encoding='utf-8').write('camsung 1.2.1\nCopyright Eric Park\nGNU General Public License v3.0\n수정하지 않은 원본 APK를 함께 담았습니다.\n소스: https://github.com/ericswpark/camsung\n라이선스: https://www.gnu.org/licenses/gpl-3.0.txt\n\n'+n.replace('Motion Lab · 오픈소스 고지','갤럭시MOD · 오픈소스 고지'))
open(f'{R}/res/drawable/tile_usb.xml','w').write('''<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#ffffffff" android:pathData="M15,7v4h1v2h-3V5h2l-3,-4 -3,4h2v8H8v-2.07c0.7,-0.37 1.2,-1.08 1.2,-1.93 0,-1.21 -0.99,-2.2 -2.2,-2.2s-2.2,0.99 -2.2,2.2c0,0.85 0.5,1.56 1.2,1.93V13c0,1.11 0.89,2 2,2h3v3.05c-0.71,0.37 -1.2,1.1 -1.2,1.95a2.2,2.2 0,0 0,4.4 0c0,-0.85 -0.49,-1.58 -1.2,-1.95V15h3c1.11,0 2,-0.89 2,-2v-2h1V7h-4z"/>
</vector>
''')
L='Lkr/hiddentech/motionlab/'
edit(K+'MainActivity.smali',(f'    invoke-super {{p0, p1}}, {L}BaseScreen;->onCreate(Landroid/os/Bundle;)V\n',
 f'    invoke-super {{p0, p1}}, {L}BaseScreen;->onCreate(Landroid/os/Bundle;)V\n\n    invoke-static {{p0}}, {L}WirelessReturn;->resume(Landroid/content/Context;)V\n'))
edit(K+'SetupSession.smali',
 (f'    invoke-direct {{v1}}, {L}OnDevice;-><init>()V',
  f'    iget-object v2, p0, {L}SetupSession;->app:Landroid/content/Context;\n\n    invoke-direct {{v1, v2}}, {L}OnDevice;-><init>(Landroid/content/Context;)V'),
 (f'{L}ScaleStore;->ready(',f'{L}DeviceLink;->ready(',3))
edit(K+'MainActivity$Controls.smali',('.method public info()V',f'''.method public device(Ljava/lang/String;)V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, {L}MainActivity$Controls;->this$0:{L}MainActivity;

    new-instance v1, {L}DeviceCall;

    invoke-direct {{v1, v0, p1}}, {L}DeviceCall;-><init>({L}MainActivity;Ljava/lang/String;)V

    invoke-virtual {{v0, v1}}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method

.method public info()V'''))
edit(K+'SetupActivity.smali',(esc('모션랩은 선택한 배율과 홈업 설정을 적용하고 복원할 때만 사용해요.'),
  esc('모션랩은 애니메이션 설정과, 직접 누른 디버깅·카메라 셔터음 스위치, 캠성 설치에만 사용해요. 다음에 다시 페어링하지 않도록 연결용 키를 이 폰의 앱 전용 저장공간에 보관해요.')))
edit(K+'MainActivity.smali',(esc('연결할 때만 무선 디버깅을 사용합니다.'),esc('연결하거나 카메라 셔터음 설정을 바꾸거나 캠성을 설치할 때만 무선 디버깅을 사용합니다.')))
edit('assets/privacy.txt',
 ('Motion Lab 개인정보처리방침\n','갤럭시MOD 개인정보처리방침\nModified By JisuPark\n'),
 ('히든테크 · 2026년 12월 17일','2026년 12월 24일'),
 ('인스타그램 @hiddentech.kr로 보내 주세요.','GitHub의 aicujisu-alt/galaxy-mod 저장소 Issues에 남겨 주세요.'),
 ('Motion Lab은 선택한 배율과 홈업 설정을 적용하고 복원하는 데 사용합니다.','Motion Lab은 선택한 배율과 홈업 설정을 적용하고 복원할 때, 그리고 사용자가 누른 USB·무선 디버깅 및 카메라 셔터음 스위치를 바꿀 때 사용합니다.'),
 ('알림이나 직접 입력 창으로 받은 페어링 코드와 연결용 임시 키를 앱의 파일이나 로그에 저장하지 않습니다.','페어링 코드는 앱의 파일이나 로그에 저장하지 않습니다. 연결용 키는 다시 페어링하지 않도록 앱 전용 저장공간에 보관하며, 카메라 셔터음 설정을 바꾸거나 캠성을 설치할 때만 사용합니다. 이때 무선 디버깅이 잠시 켜졌다가 원래 상태로 돌아갑니다.'),
 ('앱 데이터 삭제 또는 앱 제거 시 남은 백업과 안내 기록이 삭제됩니다.','처음 바꾸기 전의 셔터음 설정도 함께 보관합니다. 앱 데이터 삭제 또는 앱 제거 시 남은 백업과 안내 기록, 연결용 키가 삭제됩니다.'))
html,js=(open('device.'+x,encoding='utf-8').read() for x in ('html','js'))
edit('assets/index.html',
 (' <button id="detailTab" aria-pressed="false" onclick="mode(true)">세부 조절</button>\n',
  ' <button id="detailTab" aria-pressed="false" onclick="mode(true)">세부 조절</button>\n <button id="deviceTab" aria-pressed="false" onclick="mode(false,true)">기기 설정</button>\n'),
 ('</div></main>\n<footer>',html+'</div></main>\n<footer>'),
 ("function mode(detail){\n if(busy||huBusy||rcBusy)return;\n detailed=detail;",
  "function mode(detail,tab=false){\n if(busy||huBusy||rcBusy)return;\n detailed=detail;deviceTab=tab;"),
 (" document.querySelector('.modes').classList.toggle('detail',detail);\n $('basicPane').hidden=$('quickFoot').hidden=detail;",
  " document.querySelector('.modes').classList.toggle('detail',detail);\n document.querySelector('.modes').classList.toggle('device',tab);\n $('devicePane').hidden=!tab;\n $('basicPane').hidden=$('quickFoot').hidden=detail||tab;"),
 (" $('basicTab').setAttribute('aria-pressed',String(!detail));"," $('basicTab').setAttribute('aria-pressed',String(!detail&&!tab));\n $('deviceTab').setAttribute('aria-pressed',String(tab));"),
 (" if(detail)preview(false);else cancelAnimationFrame(frame);\n syncDemo();"," if(detail)preview(false);else cancelAnimationFrame(frame);\n readDevice();\n syncDemo();"),
 ("if(!started||detailed||demoPaused","if(!started||detailed||deviceTab||demoPaused"),
 ("window.setDemoActive=active=>{demoActive=active;syncMotion()};","window.setDemoActive=active=>{demoActive=active;syncMotion();readDevice()};"),
 ("pickStyle(0,false);update();preview(false);\n</script>",js+"pickStyle(0,false);update();preview(false);\n</script>"))

# About dialog signature
edit(K+'MainActivity.smali',('    iget-object v2, v2, Landroid/content/pm/PackageInfo;->versionName:Ljava/lang/String;\n\n    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;\n',
 '    iget-object v2, v2, Landroid/content/pm/PackageInfo;->versionName:Ljava/lang/String;\n\n    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;\n\n    const-string v2, "\\nModified By JisuPark"\n\n    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;\n'))

# Own page: two tabs, flat surfaces, one accent
part=lambda n:open('design/'+n,encoding='utf-8').read()
page=lambda n:open(f'{R}/assets/{n}.html',encoding='utf-8').read()
def save(n,t): open(f'{R}/assets/{n}.html','w',encoding='utf-8').write(t)
def cut(t,a,b,new):
    assert t.count(a)==1,(a,t.count(a)); i=t.index(a); j=t.index(b,i); return t[:i]+new+t[j:]
logo=part('logo.svg').strip()
t=page('index')
# Drop the original layout rules of the parts that are replaced
gone=re.compile(r'#styles|#styleInfo|#measurements|#requirements|#previewPair|#speed|#playback|#progress|#tempo|#quickFoot|#basicPane|#detailPane|#controls|\.(previewCard|stylePanel|miniDisplay|devicePair|wall|weather|glyph|cloudIcon|miniLauncher|week|stageLine|progressTrack|speedSelect|modes|phone|app\b|sheet|scene|slot|icon\b|legend|rail\b|motionHero|demo|control|scale|panel|preset|choice|under|hu-start|grid\b|play\b)')
head,rest=t.split('</style>',1)
head=re.sub(r'[^{}]+\{[^{}]*\}',lambda m:'' if gone.search(m[0].split('{')[0].split('*/')[-1]) else m[0],head)
head=re.sub(r'@media[^{}]*\{\s*\}','',head)
t=head+part('clean.css')+'</style>'+rest
t=cut(t,'<section id="basicPane"','<section id="devicePane"',part('motion.html'))
i=t.index('<nav class="modes"'); j=t.index('</nav>\n',i)+7; t=t[:i]+t[j:]
t=cut(t,'<footer>','<div id="note"',part('footer.html'))
t,n=re.subn(r'<svg[^>]*viewBox="0 0 40 40"[^>]*>.*?</svg>',logo,t,flags=re.S); assert n==2,n
t=cut(t,"const icons='<svg","$('controls').innerHTML=",'')
t=cut(t,"$('controls').innerHTML=",'// Offline profile data','')
t=cut(t,'const sun=graphic(',"$('previewPair').innerHTML",part('phones.js'))
t=cut(t,'// Symbols for glide',"const unit=v=>","$('styles').innerHTML=profiles.map((p,i)=>'<button type=\"button\" onclick=\"pickStyle('+i+')\" aria-pressed=\"false\">'+p.title+'</button>').join('');\n")
# These functions are written anew in motion.js
for f in ('pickStyle','mode','showReadiness','update','commit','preview'): t=cut(t,f'function {f}(','\n}\n','').replace('\n\n}\n','\n',1)
for f in ('set','step','choose','reset'): t=re.sub(rf'^function {f}\(.*\n','',t,count=1,flags=re.M)
save('index',t)
edit('assets/index.html',
 ("querySelectorAll('.miniDisplay')","querySelectorAll('#previewPair .screen')"),
 ("el.querySelector('.weatherWindow'),el.querySelector('.cloudIcon')","el.querySelector('.appWindow'),el.querySelector('.appIcon'),...el.querySelectorAll('.bars')"),
 ("const [wall,launcher,win,icon]=nodes,","const [wall,launcher,win,icon,light,dark]=nodes,[ix,iy,is]=iconBox,dx=(ix+is/2-180)/3.6,dy=(iy+is/2-390)/7.8,sx=is/360,sy=is/780,"),
 # The window grows out of the gallery icon, and both keep the same round corners on the way
 (re.search(r" win\.style\.transform=.*\n win\.style\.borderRadius=.*\n",page('index'))[0],
  " const w=sx+(1-sx)*z,h2=sy+(1-sy)*z,round=18+30*unit(z);\n win.style.transform='translate('+dx*(1-x)+'%,'+dy*(1-y)+'%) scale('+w+','+h2+')';\n win.style.borderRadius=round/3.6/w+'% / '+round/7.8/h2+'%';\n"),
 (" icon.style.transform='scale('+(1+unit(z)*.6)+')';\n"," icon.style.transform='translate('+-dx*x/sx+'%,'+-dy*y/sy+'%) scale('+(1+unit(z)*(1/sx-1))+')';\n light.style.opacity=z>.8?0:1;dark.style.opacity=z>.8?1:0;\n"),
 ("renderDevice(devices[1],profiles[styleIndex],0,1)","renderDevice(devices[1],shownProfile(),0,1)"),
 ("const p=profiles[styleIndex],stop=Math.max(p.open[5],demoBase.open[5])+270;\n const end=stop+Math.max(p.close[9],850);","const p=shownProfile(),stop=Math.max(p.open[5],demoBase.open[5])+270;\n const end=stop+Math.max(p.close[9],850*Math.max(1,Math.min(3,draft[1])));"),
 ("   cancelAnimationFrame(frame);\n   if(detailed)preview(false);\n",""),
 # The page opens on the values of the phone, so nothing waits to be applied
 ("((!started&&saved)||(started&&!eq(current,prev)))","(!started||!eq(current,prev))"),
 (" const restored=endProgress($('restore'),!!now&&result==='RESTORED');\n",""),
 ("showVerified($('note'),applied||restored);\n }","showVerified($('note'),applied);\n   if(result==='APPLIED')offerUndo();\n }"),
 ("result==='PARTIAL'?9000:3500","result==='PARTIAL'?9000:result==='APPLIED'?7000:3500"),
 ("세 가지 배율을 적용하고 확인했어요.","적용했어요."),
 (" update();\n const animate=!started&&!reduced();\n preview(detailed&&animate);\n"," if(!dirty)settle();\n update();\n"),
 ("$('note').style.display='block'","$('note').style.display='flex'"),
 ("set(i,Number(raw));preview(true,i)","set(i,Number(raw));preview(true)"),
 ("installState=code;showReadiness();\n","installState=code;update();\n"),
 ("status.className='hu-message pass';\n   next('close','완료');","status.className='hu-message pass';\n   settle();dirty=false;update();\n   next('close','완료');"),
 ("배율만 조절하기","속도만 조절하기",2),
 ('히든테크 추천값','추천값'),
 ("' · 간편 설정'","' · 한 번에 설정'"),
 ("pickStyle(0,false);update();preview(false);\n</script>",part('motion.js')+"pickStyle(0,false);resetDemo();\n</script>"))
t=page('index'); t,n=re.subn(r" \$\('huCaption'\)\.textContent=\(\{.*?;\n",'',t,flags=re.S); assert n==1; save('index',t)
t=page('setup')
t=t.replace('</style>',part('clean.css')+'</style>',1)
t,n=re.subn(r'<svg class="nicon".*?</svg>',logo.replace('<svg ','<svg class="nicon" ',1),t); assert n==1
t=t.replace('#reply .nicon rect{stroke:none;fill:var(--btn)}\n','').replace('#reply .nicon path{stroke:white;stroke-width:3}\n','')
save('setup',t)
for f in ('notification','icon_back'): shutil.copy(f'design/{f}.xml',f'{R}/res/drawable/{f}.xml')
shutil.copy('design/icon.xml',f'{R}/res/drawable/mark.xml')
edit('res/mipmap-anydpi/ic_launcher.xml',('@color/icon_bg','@drawable/icon_back'))
edit(K+'MainActivity.smali',(esc('히든테크의 갤럭시 애니메이션 조절 도구입니다.'),esc('갤럭시 설정 도구입니다.')),
 (esc('간편 설정의 움직임'),esc('모션 화면의 움직임')))

# New name everywhere, with the Korean particle that fits it
def rename(t):
    for a,b in (('으로','로'),('이 ','가 '),('을','를'),('과','와'),('은','는')):
        for n in ('모션랩','Motion Lab'): t=t.replace(n+a,'갤럭시MOD'+b)
    return t.replace('모션랩','갤럭시MOD').replace('Motion Lab','갤럭시MOD').replace('Motion\u00a0Lab','Motion Lab')
for f in ('assets/index.html','assets/setup.html','assets/privacy.txt'):
    t=open(f'{R}/{f}',encoding='utf-8').read(); open(f'{R}/{f}','w',encoding='utf-8').write(rename(t))
for f in ('MainActivity','SetupActivity','SetupSession'):
    t=open(f'{R}/{K}{f}.smali',encoding='utf-8').read()
    def line(m): return esc(rename(re.sub(r'\\u([0-9a-f]{4})',lambda u:chr(int(u[1],16)),m[0])))
    t=re.sub(r'const-string(?:/jumbo)? .*(?:Motion Lab|\\ubaa8\\uc158\\ub7a9).*',line,t)
    open(f'{R}/{K}{f}.smali','w',encoding='utf-8').write(t)

# Own package name for the classes too; everything above still uses the original one
shutil.move(f'{R}/{K}',f'{R}/smali/kr/galaxymod'); os.rmdir(f'{R}/smali/kr/hiddentech')
for f in os.listdir(f'{R}/smali/kr/galaxymod'):
    p=f'{R}/smali/kr/galaxymod/{f}'; t=open(p,encoding='utf-8').read()
    open(p,'w',encoding='utf-8').write(t.replace(N.replace('.','/'),P.replace('.','/')))
