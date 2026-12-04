#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
SDK_DIR="${ANDROID_HOME:-/home/ubuntu/android-sdk-official}"
AAPT2_REAL="$SDK_DIR/build-tools/35.0.1/aapt2"
WRAPPER_DIR="$ANDROID_DIR/.gradle/qemu-aapt2"
WRAPPER_BIN="$WRAPPER_DIR/aapt2"
ARTIFACTS_DIR="$ROOT_DIR/artifacts"

mkdir -p "$WRAPPER_DIR" "$ARTIFACTS_DIR"
printf 'sdk.dir=%s\n' "$SDK_DIR" > "$ANDROID_DIR/local.properties"

GRADLE_ARGS=("-p" "$ANDROID_DIR" ":app:assembleDebug")

if [[ "$(uname -m)" == "aarch64" ]] && [[ -x /usr/bin/qemu-x86_64-static ]] && [[ -x "$AAPT2_REAL" ]]; then
  cat > "$WRAPPER_BIN" <<EOF
#!/usr/bin/env bash
exec /usr/bin/qemu-x86_64-static -L /home/ubuntu/.x86_64-sysroot "$AAPT2_REAL" "\$@"
EOF
  chmod +x "$WRAPPER_BIN"
  GRADLE_ARGS+=("-Pandroid.aapt2FromMavenOverride=$WRAPPER_BIN")
fi

# Prefer wrapper, explicit GRADLE_CMD, or cached Gradle 8.14+ (system apt gradle is 4.4.1)
if [[ -z "${GRADLE_CMD:-}" ]]; then
  if [[ -x "$ANDROID_DIR/gradlew" ]]; then
    GRADLE_CMD="$ANDROID_DIR/gradlew"
  else
    CACHED_GRADLE="$(find "$HOME/.gradle/wrapper/dists" -path '*/gradle-8.14*/bin/gradle' -type f 2>/dev/null | head -n 1 || true)"
    if [[ -n "$CACHED_GRADLE" && -x "$CACHED_GRADLE" ]]; then
      GRADLE_CMD="$CACHED_GRADLE"
    else
      GRADLE_CMD="gradle"
    fi
  fi
fi

"$GRADLE_CMD" "${GRADLE_ARGS[@]}" "$@"

APK_SRC="$ANDROID_DIR/app/build/outputs/apk/debug/app-debug.apk"
APK_DST="$ARTIFACTS_DIR/is-it-clean-debug.apk"
cp -f "$APK_SRC" "$APK_DST"
sha256sum "$APK_DST"
echo "Built APK: $APK_DST"
