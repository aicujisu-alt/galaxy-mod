#!/bin/bash
# Builds 갤럭시MOD from your own copy of the original app, saved here as MotionLab.apk.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK folder}"
: "${KEY_PASS:?Set KEY_PASS to a password for your own signing key (6 characters or more)}"
export KEY_PASS
B="$ANDROID_HOME/build-tools/36.0.0"; J="$ANDROID_HOME/platforms/android-36/android.jar"
sum() { shasum -a 256 "$1" | cut -d' ' -f1; }

[ "$(sum MotionLab.apk)" = ebf235b15c26a9018ef4e59ae3da206b15340267764ec17410e510e151a470d7 ] ||
  { echo "MotionLab.apk is not the supported version (0.6.0-beta)"; exit 1; }
[ -f camsung.apk ] || curl -fL -o camsung.apk https://github.com/ericswpark/camsung/releases/download/1.2.1/app-release.apk
[ "$(sum camsung.apk)" = c6e0087ee2e5af899e3245902a21a788d8a6ddcea137825b1e25c38871be38f5 ] ||
  { echo "camsung.apk does not match the official 1.2.1 release"; exit 1; }

[ -d orig ] || apktool d -o orig MotionLab.apk
[ -f orig.jar ] || { unzip -oq MotionLab.apk classes.dex; d2j-dex2jar -f -o orig.jar classes.dex; rm classes.dex; }
python3 patch.py

rm -rf cls un.apk && mkdir cls && python3 relocate.py orig.jar base.jar kr/hiddentech/motionlab kr/galaxymod
zip -qd base.jar kr/galaxymod/OnDevice.class kr/galaxymod/Identity.class
javac -nowarn --release 17 -cp "$J:base.jar" -d cls java/kr/galaxymod/*.java
"$B/d8" --release --min-api 30 --lib "$J" --classpath base.jar --output cls $(find cls -name '*.class')
apktool b mod -o un.apk
(cd cls && mv classes.dex classes2.dex && zip -q ../un.apk classes2.dex)
"$B/zipalign" -f -P 16 4 un.apk al.apk
[ -f my.jks ] || keytool -genkeypair -keystore my.jks -storepass:env KEY_PASS -alias mod -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Galaxy MOD self-built"
"$B/apksigner" sign --ks my.jks --ks-pass env:KEY_PASS --out GalaxyMOD.apk al.apk
"$B/apksigner" verify GalaxyMOD.apk
rm -f un.apk al.apk base.jar
echo "Done: GalaxyMOD.apk"
