#!/usr/bin/env bash
# Run from any directory after npm ci --prefix android.
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
bin="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
if [[ -z "$sdk" || ! -x "$bin/aapt2" || ! -f "$platform" ]]; then
    echo 'Set ANDROID_HOME and install platforms;android-35 and build-tools;35.0.0.' >&2
    exit 1
fi
apk=build/LastShore.apk
rm -rf build/{classes,dex,assets,check}
mkdir -p build/{classes,dex,assets,check}
rm -f "$apk" build/{aligned.apk,unsigned.apk,resources.zip}

node android/mobile.cjs
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -proc:none -g:none \
    -bootclasspath "$platform:$bin/core-lambda-stubs.jar" -d build/classes android/src/MainActivity.java
"$bin/d8" --release --min-api 26 --lib "$platform" --output build/dex \
    build/classes/io/ashin000/lastshore/kumari/*.class
"$bin/aapt2" compile --dir android/res -o build/resources.zip
"$bin/aapt2" link -I "$platform" -o build/unsigned.apk --manifest android/AndroidManifest.xml \
    -A build/assets --min-sdk-version 26 --target-sdk-version 35 build/resources.zip
zip -q -0 -j build/unsigned.apk build/dex/classes.dex
"$bin/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk

# Each preview build gets a temporary key. No signing keys are shipped or cached.
signing_dir="$(mktemp -d)"
trap 'rm -rf "$signing_dir"' EXIT
openssl rand -hex 32 > "$signing_dir/pass"
keytool -genkeypair -keystore "$signing_dir/preview.p12" -alias preview -storetype PKCS12 \
    -keyalg RSA -keysize 3072 -validity 10000 -sigalg SHA256withRSA -dname 'CN=Last Shore Preview' \
    -storepass:file "$signing_dir/pass" -keypass:file "$signing_dir/pass"
"$bin/apksigner" sign --ks "$signing_dir/preview.p12" --ks-key-alias preview \
    --ks-pass "file:$signing_dir/pass" --v1-signing-enabled true --v2-signing-enabled true \
    --v3-signing-enabled true --v4-signing-enabled false --out "$apk" build/aligned.apk
"$bin/zipalign" -c 4 "$apk"
"$bin/apksigner" verify --verbose --print-certs "$apk"
"$bin/aapt2" dump badging "$apk" > build/badging.txt
grep -F "package: name='io.ashin000.lastshore.kumari.crossroads'" build/badging.txt
grep -F "launchable-activity: name='io.ashin000.lastshore.kumari.MainActivity'" build/badging.txt
if [[ "$(grep '^uses-permission:' build/badging.txt)" != "uses-permission: name='android.permission.INTERNET'" ]]; then
    echo 'Only internet access is allowed for friend rooms.' >&2
    exit 1
fi
unzip -tq "$apk"
unzip -qo "$apk" 'assets/*' -d build/check
node android/smoke.cjs
(cd build && sha256sum LastShore.apk > LastShore.apk.sha256)
