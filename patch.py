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
edit('apktool.yml',('versionCode: 12','versionCode: 28'),('0.6.0-beta',"'1.10'"))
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
# About dialog signature
edit(K+'MainActivity.smali',('    iget-object v2, v2, Landroid/content/pm/PackageInfo;->versionName:Ljava/lang/String;\n\n    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;\n',
 '    iget-object v2, v2, Landroid/content/pm/PackageInfo;->versionName:Ljava/lang/String;\n\n    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;\n\n    const-string v2, "\\nModified By JisuPark"\n\n    invoke-virtual {v1, v2}, Ljava/lang/StringBuilder;->append(Ljava/lang/String;)Ljava/lang/StringBuilder;\n'))

# Both pages are written anew. They keep the names that the native side calls: showStep, receive, showHome and so on.
part=lambda n:open('design/'+n,encoding='utf-8').read()
version=re.search(r"versionName: '?([\d.]+)",open(f'{R}/apktool.yml').read())[1]
notices=open(f'{R}/assets/notices.txt',encoding='utf-8').read()
assert '</script' not in notices
def fill(t):
    for a,b in (('/*@SCRIPT@*/',part('page.js')),('/*@PHONE@*/',part('phones.js')),('<!--HELP-->',part('help.txt')),('<!--PRIVACY-->',part('privacy.txt')),
     ('<!--NOTICES-->',notices),('<!--VERSION-->',version),('<!--LOGO-->',part('logo.svg').strip()),
     ('<!--BACK-->','<button class="bk" onclick="back()" aria-label="뒤로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>'),
     ('<!--CHECK-->','<span class="ck"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.500 3.500L13 4.500"/></svg></span>')): t=t.replace(a,b)
    assert '<!--' not in t and '@*/' not in t.replace('/*@THEME@*/','').replace('/*@STYLES@*/','')
    return t
for f in ('index.html','setup.html'): open(f'{R}/assets/{f}','w',encoding='utf-8').write(fill(part(f)))
shutil.copy('design/look.css',f'{R}/assets/theme.css'); shutil.copy('design/privacy.txt',f'{R}/assets/privacy.txt')
for f in ('notification','icon_back'): shutil.copy(f'design/{f}.xml',f'{R}/res/drawable/{f}.xml')
shutil.copy('design/icon.xml',f'{R}/res/drawable/mark.xml')
edit('res/mipmap-anydpi/ic_launcher.xml',('@color/icon_bg','@drawable/icon_back'))
edit(K+'MainActivity.smali',(esc('히든테크의 갤럭시 애니메이션 조절 도구입니다.'),esc('갤럭시 설정 도구입니다.')),
 (esc('간편 설정의 움직임'),esc('애니메이션 탭의 움직임')))

# New name everywhere, with the Korean particle that fits it
def rename(t):
    for a,b in (('으로','로'),('이 ','가 '),('을','를'),('과','와'),('은','는')):
        for n in ('모션랩','Motion Lab'): t=t.replace(n+a,'갤럭시MOD'+b)
    return t.replace('모션랩','갤럭시MOD').replace('Motion Lab','갤럭시MOD').replace('Motion\u00a0Lab','Motion Lab')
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

# Native dialogs, notification and messages in the words and colours of the pages
def say(f,texts):
    p=f'{R}/smali/kr/galaxymod/{f}.smali'; t=open(p,encoding='utf-8').read(); left=dict(texts)
    def line(m):
        s=re.sub(r'\\u([0-9a-f]{4})',lambda u:chr(int(u[1],16)),m[2])
        if s not in texts: return m[0]
        left.pop(s,None); return m[1]+esc(texts[s])+'"'
    t=re.sub(r'(const-string(?:/jumbo)? \w+, ")(.*)"',line,t); assert not left,(f,left)
    open(p,'w',encoding='utf-8').write(t)
say('SetupActivity',{'설정 변경에 동의할까요?':'설정을 바꿀 권한을 줄까요?',
 '무선 디버깅을 통해 시스템 보안 설정 변경 권한을 갤럭시MOD에 부여해요. 이 권한으로 다른 보안 설정도 바꿀 수 있어요.\\n\\n갤럭시MOD는 애니메이션 설정과, 직접 누른 디버깅·카메라 셔터음 스위치, 캠성 설치에만 사용해요. 다음에 다시 페어링하지 않도록 연결용 키를 이 폰의 앱 전용 저장공간에 보관해요.\\n\\n디버깅을 꺼도 권한은 유지돼요. 앱을 삭제하면 권한이 사라져요.':
 '갤럭시MOD가 무선 디버깅으로 시스템 보안 설정 변경 권한을 받아요. 이 권한이 있으면 다른 보안 설정도 바꿀 수 있어요.\\n\\n갤럭시MOD는 애니메이션, 직접 누른 디버깅과 셔터음 스위치, 캠성 설치에만 써요. 다시 연결하지 않아도 되도록 연결용 키를 이 폰의 앱 전용 공간에 보관해요.\\n\\n디버깅을 꺼도 권한은 남아 있고, 앱을 지우면 사라져요.',
 '동의하고 계속':'동의','설정에서 ‘개발자 옵션’을 검색해 주세요.':'설정에서 ‘개발자 옵션’을 찾아 주세요.','설정 앱을 직접 열어 주세요.':'설정을 직접 열어 주세요.'})
say('SetupSession',{'처음 연결':'이 폰에 연결','연결 완료':'연결됐어요','연결 중…':'확인하는 중','입력 시간 종료':'3분이 지났어요','연결을 마쳐 주세요':'마지막 확인만 남았어요','다시 확인해 주세요':'숫자를 다시 확인해 주세요',
 '6자리 코드 입력':'숫자 6개를 적어 주세요','페어링 코드 열기':'코드를 띄워 주세요','무선 디버깅 켜기':'무선 디버깅을 켜 주세요','무선 디버깅을 끄고 갤럭시MOD로 돌아오세요.':'무선 디버깅을 끄고 갤럭시MOD로 돌아오면 돼요.',
 '이 폰의 연결 권한을 확인하고 있어요.':'숫자가 맞는지 보고 권한을 확인하고 있어요.','알림을 눌러 갤럭시MOD에서 다시 시작하세요.':'이 알림을 누르면 다시 시작할 수 있어요.',
 '알림을 눌러 갤럭시MOD에서 연결을 마치세요. 코드는 다시 입력하지 않아도 돼요.':'이 알림을 눌러 연결을 끝내 주세요. 숫자는 다시 적지 않아도 돼요.','이 기기의 페어링 코드 6자리':'코드 창에 뜬 숫자 6개','코드 입력':'숫자 적기'})
say('SetupFlow',{'연결 기능을 시작할 수 없어요. 앱을 닫았다가 다시 열어 주세요.':'연결 기능이 켜지지 않아요. 앱을 닫았다가 다시 열어 주세요.',
 '권한이 확인되지 않았어요. 무선 디버깅을 켠 상태에서 연결을 다시 시도하세요.':'아직 권한을 받지 못했어요. 무선 디버깅을 켜 둔 채 다시 시도하세요.',
 '자동 연결에 실패하면 무선 디버깅 첫 화면의 ‘IP 주소 및 포트’에서 맨 끝 숫자를 직접 입력하세요.':'자동으로 연결되지 않으면 무선 디버깅 첫 화면의 ‘IP 주소 및 포트’에서 맨 끝 숫자를 직접 적어 주세요.',
 '연결 시간이 지났어요. Wi-Fi와 무선 디버깅을 확인하고 다시 시도하세요.':'응답이 없어요. Wi-Fi와 무선 디버깅이 켜져 있는지 보고 다시 시도하세요.',
 '코드를 확인하지 못했어요. 설정에서 새 코드를 띄우고 창을 열어 둔 채 다시 입력하세요.':'숫자가 맞지 않아요. 코드 창을 새로 띄우고, 닫지 않은 채 다시 적어 주세요.',
 '설정에서 페어링 코드 창을 열어 둔 채 다시 시도하세요. 계속 안 되면 분할 화면에서 직접 입력하세요.':'코드 창을 열어 둔 채 다시 시도하세요. 계속 안 되면 화면을 나눠 직접 적어 주세요.',
 '현재 코드 창에 표시된 숫자 6자리만 입력하세요.':'지금 코드 창에 보이는 숫자 6개만 적어 주세요.','입력 시간이 지났어요. 설정에서 페어링 코드를 다시 열어 주세요.':'시간이 지났어요. 코드 창을 새로 띄워 주세요.',
 '알림을 사용할 수 없어요. 알림을 허용하거나 분할 화면에서 직접 입력하세요.':'알림이 꺼져 있어요. 알림을 켜거나 화면을 나눠 직접 적어 주세요.',
 '설정 창을 닫지 마세요. 이 알림을 펼쳐 ‘코드 입력’을 누르고 페어링 코드 6자리를 보내세요.':'코드 창은 그대로 두고, 이 알림의 ‘숫자 적기’에 숫자 6개를 적어 보내세요.',
 '왼쪽 ‘무선 디버깅’ 이름을 눌러 ‘페어링 코드로 기기 페어링’을 선택하세요. 코드가 뜨면 알림을 펼치세요.':'‘무선 디버깅’ 글자를 누르고 ‘페어링 코드로 기기 페어링’을 고르세요. 숫자가 뜨면 이 알림을 펼치세요.',
 '오른쪽 스위치를 켜고 왼쪽 ‘무선 디버깅’ 이름을 누르세요. ‘페어링 코드로 기기 페어링’을 선택하세요.':'스위치를 켠 뒤 ‘무선 디버깅’ 글자를 누르고 ‘페어링 코드로 기기 페어링’을 고르세요.'})
say('ManualInput',{'숫자 6자리를 입력하세요.':'숫자 6개를 모두 적어 주세요.','코드 창에서 포트를 확인하세요.':'코드 창에 있는 포트 숫자를 확인해 주세요.','무선 디버깅 첫 화면의 포트를 확인하세요.':'무선 디버깅 첫 화면의 포트 숫자를 확인해 주세요.',
 '페어링 코드 6자리':'코드 창의 숫자 6개','자동으로 찾지 못하면 포트 입력':'연결이 안 되면 포트도 적기','무선 디버깅 첫 화면의 ‘IP 주소 및 포트’에서 맨 끝 숫자를 입력하세요.':'무선 디버깅 첫 화면의 ‘IP 주소 및 포트’에서 맨 끝 숫자를 적어 주세요.',
 '각 주소의 맨 끝 숫자만 입력하세요. 자동으로 찾은 칸은 비워 두세요.':'주소의 맨 끝 숫자만 적어 주세요. 자동으로 찾은 칸은 비워 둬도 돼요.','페어링 포트 자동 감지':'코드 창 포트 (자동으로 찾음)','코드 창의 페어링 포트':'코드 창 포트',
 '연결 포트 자동 감지':'첫 화면 포트 (자동으로 찾음)','무선 디버깅 첫 화면의 연결 포트':'무선 디버깅 첫 화면 포트','연결 포트 입력':'포트 적기','코드 입력':'숫자 적기','연결하기':'확인'})
say('MainActivity',{'Good Lock에서 Home Up을 직접 열어 주세요.':'홈업을 열지 못했어요. Good Lock에서 Home Up을 열어 주세요.','갤럭시 스토어에서 Home Up을 검색해 주세요.':'갤럭시 스토어에서 Home Up을 찾아 주세요.'})
say('BackupText',{'저장된 값 없음\\n':'저장한 값이 없어요\\n','백업 값을 읽을 수 없어요.\\n':'저장한 값을 읽지 못했어요\\n','앱 삭제 시 백업도 지워집니다. 먼저 각 항목을 복원하세요.\\n\\n시스템 배율\\n':'앱을 지우면 이 값도 사라져요. 지우기 전에 먼저 되돌려 주세요.\\n\\n[애니메이션 속도]\\n',
 '× · 전환 ':'배, 화면 ','× · 애니메이터 ':'배, 길이 ','\\n앱 실행\\n':'\\n[앱 열기]\\n','\\n홈 복귀\\n':'\\n[홈 복귀]\\n',
 '\\n자동 복원이 안 되면 홈업 → 제스처 설정 → 앱 실행 또는 홈 제스처 애니메이션 튜닝 → 고급 튜닝에서 위 값을 입력하세요. 버전에 따라 메뉴가 다를 수 있어요. 배율은 개발자 옵션에 같은 값이 있을 때 직접 복원할 수 있어요.':
 '\\n[손으로 되돌리기]\\n홈업의 ‘제스처 설정’에서 앱 실행 또는 홈 제스처 애니메이션 튜닝을 열고, ‘고급 튜닝’에 위 숫자를 그대로 적어 주세요. 버전에 따라 메뉴 이름이 다를 수 있어요. 애니메이션 속도는 개발자 옵션에 같은 값이 있으면 직접 고를 수 있어요.'})
def smali(f,*pairs): edit(f'smali/kr/galaxymod/{f}.smali',*pairs)
# Values of the three styles. The first one is also the recommended value, which page.js repeats in sets, closeGoal and scaleGoal.
soft=('"1.0;0.9;402.0;175.0;0.1;1.0;274.0;0.89;1.35;1200"','"1.0;1.0;350.0;350.0;0.1;1.0;350.0;1.0;1.35;700"'),('"1,1.05,1.1"','"1,0.95,1"')
smali('MotionProfile',*soft,
 ('"440;280;0.02;0.18;880;880;0.22;0.76;0.18;1"','"440;280;0.02;0.18;700;700;0.32;0.94;0.14;1"'),
 ('"650;250;0.02;0.15;800;800;0.2;0.86;0.14;1"','"540;250;0.02;0.15;640;640;0.32;0.94;0.14;1"'),
 ('"1;0.92;420;200;0.1;1;300;0.89;1.3;950"','"1;1;380;380;0.1;1;380;1;1.3;550"'),
 ('"480;180;0.02;0.11;590;590;0.16;0.9;0.12;1"','"360;180;0.02;0.11;470;470;0.32;0.94;0.14;1"'),
 ('"1;0.96;490;250;0.1;1;360;0.89;1.25;700"','"1;1;460;460;0.1;1;460;1;1.25;410"'),
 ('"0.9,0.95,1"','"0.9,0.85,1"'))
smali('TuningBatch',*soft)
smali('HomeTuning',*((a,b,2) for a,b in soft))
smali('BaseScreen',('const v2, -0xf7f6f5','const/high16 v2, -0x1000000'),('const v2, -0xd0c0a','const v2, -0xd0d0e'))
for d,dark in (('values',0),('values-night',1)):
    edit(f'res/{d}/styles.xml',*((('#08090b','#000000'),) if dark else (('#f2f3f6','#f2f2f2'),)),
     ('    </style>',f'''        <item name="android:alertDialogTheme">@style/Ask</item>
    </style>
    <style name="Ask" parent="@android:style/Theme.Material{'' if dark else '.Light'}.Dialog.Alert">
        <item name="android:windowBackground">@drawable/ask</item>
        <item name="android:colorAccent">{'#97bcff' if dark else '#175ad9'}</item>
    </style>'''))
    os.makedirs(f'{R}/res/drawable'+('-night' if dark else ''),exist_ok=True)
    open(f'{R}/res/drawable'+('-night' if dark else '')+'/ask.xml','w').write(f'''<?xml version="1.0" encoding="utf-8"?>
<inset xmlns:android="http://schemas.android.com/apk/res/android" android:insetLeft="14dp" android:insetRight="14dp" android:insetTop="14dp" android:insetBottom="14dp">
    <shape android:shape="rectangle"><corners android:radius="27dp"/><solid android:color="{'#1b1b1b' if dark else '#ffffff'}"/></shape>
</inset>
''')
