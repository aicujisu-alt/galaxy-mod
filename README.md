<p align="center"><img src="docs/icon.svg" width="112" alt="갤럭시MOD 아이콘"></p>
<h1 align="center">갤럭시MOD</h1>
<p align="center">갤럭시의 애니메이션 속도, 디버깅 스위치, 카메라 셔터음 설정을 한 앱에서 바꿉니다.<br>루팅과 PC가 필요 없습니다.</p>
<p align="center"><a href="https://github.com/aicujisu-alt/galaxy-mod/releases/download/v1.2/GalaxyMOD_v1.2.apk"><b>⬇️ 갤럭시MOD v1.2 APK 다운로드</b></a><br>Android 11 이상 · 약 10MB · <a href="https://github.com/aicujisu-alt/galaxy-mod/releases/tag/v1.2">버전 정보</a></p>

![앱 화면](docs/screens.png)

> [!IMPORTANT]
> 히든테크의 **Motion Lab 0.6.0-beta**를 고친 **비공식 수정판**이며, **원작자 히든테크의 허락을 받아 배포합니다.** (2026년 12월 23일)
> 원본의 권리는 히든테크에 있습니다. 히든테크나 삼성전자가 만들거나 지원하는 앱이 아니니, 문의는 이 저장소의 Issues에 남겨 주세요.

## 설치하기

1. 휴대전화에서 위의 **APK 다운로드**를 누릅니다.
2. 받은 파일을 열고, 물어보면 이 출처의 앱 설치를 허용합니다. 삼성의 보안 위험 자동 차단이 켜져 있으면 설치가 막힐 수 있습니다.

## 기능

**모션**
- 부드럽게, 균형 있게, 빠르게 중에서 고르고 기본 동작과 나란히 비교합니다.
- 창, 화면 전환, 애니메이터 배율을 0.01 단위로 조절합니다. 히든테크 추천, 기본, 빠르게(0.5배) 버튼으로 한 번에 고를 수도 있습니다.
- 적용한 뒤 바로 되돌릴 수 있고, 처음 값은 자동으로 백업합니다.
- Home Up 18.0.00.42가 있으면 앱 실행과 홈 복귀 움직임도 함께 바꿉니다.

**기기**
- USB 디버깅과 무선 디버깅을 켜고 끕니다. USB 디버깅은 빠른 설정 타일로도 추가할 수 있습니다.
- 무음·진동 모드일 때 카메라 셔터음을 끄고, 현재 설정 상태를 보여줍니다.
- 재부팅할 때마다 셔터음 설정을 다시 적용하는 [camsung](https://github.com/ericswpark/camsung)을 앱 안에서 설치합니다.

## 원본에서 바뀐 점

- 기기 탭 전체(디버깅·셔터음 스위치, 상태 표시, camsung 설치)를 추가했습니다.
- 화면을 두 개의 탭으로 다시 디자인하고 아이콘을 바꿨습니다.
- 휴대전화 안에서 쓰는 ADB 연결용 키를 앱 전용 저장공간에 보관해, 페어링을 한 번만 하면 됩니다.
- 패키지 이름이 `kr.hiddentech.motionlab.mod`라서 원본과 함께 설치할 수 있습니다.

## 직접 빌드하기

준비물: macOS 또는 Linux, JDK 21, Python 3, [apktool](https://apktool.org), [dex2jar](https://github.com/pxb1988/dex2jar), Android SDK(`build-tools;36.0.0`, `platforms;android-36`)

1. 이 저장소를 내려받습니다.
2. 원본 APK를 `MotionLab.apk`라는 이름으로 폴더에 넣습니다. 지원 버전이 아니면 빌드가 멈춥니다.
3. 아래 명령을 실행합니다.

```bash
export ANDROID_HOME=~/Library/Android/sdk   # 내 SDK 위치
export KEY_PASS='내가 정한 비밀번호'
./build.sh
```

`GalaxyMOD.apk`가 만들어집니다. camsung은 공식 배포본을 내려받아 해시를 확인한 뒤 수정 없이 넣습니다. 서명 키 `my.jks`는 처음 빌드할 때 만들어지며, 같은 키로 서명해야 업데이트할 수 있으니 잘 보관하고 공개하지 마세요.

## 처음 사용하기

1. 휴대전화에서 개발자 옵션을 켜고 Wi-Fi에 연결합니다.
2. 앱 오른쪽 위의 **연결하기**를 누르고 안내에 따라 무선 디버깅 페어링 코드를 한 번 입력합니다.
3. 원하는 스타일이나 스위치를 고릅니다.

## 알아두세요

- Android 16 에뮬레이터에서 시험했습니다. **실제 갤럭시에서는 아직 검증하지 않았습니다.** 특히 셔터음과 Home Up 설정은 기종과 One UI 버전에 따라 동작하지 않을 수 있습니다.
- 앱은 `WRITE_SECURE_SETTINGS` 권한을 사용합니다. 이 권한으로 다른 보안 설정도 바꿀 수 있으니, 소스를 확인하고 직접 책임질 수 있을 때만 쓰세요.
- 앱을 지워도 바꾼 설정은 남을 수 있습니다. 지우기 전에 **백업 및 복원**에서 되돌리고 셔터음 스위치를 끄세요.
- 촬영할 때는 상대방의 동의를 받고 현지 법을 지키세요.

## 권리와 출처

- **Motion Lab** © 히든테크. 원본 앱의 코드와 자산은 이 저장소의 소스에 포함하지 않으며, 배포하는 APK에는 원작자의 허락을 받아 들어 있습니다. `patch.py`의 치환 문구와 `Identity.java`, `OnDevice.java`, `design/motion.js` 일부는 원본의 동작과 구조를 이어받았습니다. 권리자가 요청하면 해당 내용을 내리겠습니다.
- **camsung** © Eric Park, [GPL-3.0](https://github.com/ericswpark/camsung). 공식 1.2.1 APK를 수정 없이 넣었습니다. [소스](https://github.com/ericswpark/camsung/tree/1.2.1)
- Galaxy, One UI, Home Up은 삼성전자의 상표입니다.

별도의 오픈소스 라이선스는 지정하지 않았습니다.
