#!/bin/sh
set -eu
cd "$(dirname "$0")"
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
ARCH=$(uname -m)
APP=build/Simulator/Playground.app
mkdir -p "$APP" build/ModuleCache
xcrun --sdk iphonesimulator swiftc -O -parse-as-library -swift-version 5 -target "${ARCH}-apple-ios17.0-simulator" -sdk "$SDK" -module-cache-path "$PWD/build/ModuleCache" Native/Playground.swift Native/SessionStore.swift Native/Portraits.swift -lsqlite3 -o "$APP/Playground"
/usr/bin/rsync -a --delete --exclude=.DS_Store Web/ "$APP/Web/"
cp Native/Simulator.plist "$APP/Info.plist"
# Match the Xcode target's icon and include its generated bundle keys.
xcrun actool Native/Assets.xcassets --compile "$APP" --app-icon AppIcon \
  --target-device iphone --platform iphonesimulator --minimum-deployment-target 17.0 \
  --output-partial-info-plist build/Simulator/Icon.plist --output-format human-readable-text
/usr/libexec/PlistBuddy -c "Merge build/Simulator/Icon.plist" "$APP/Info.plist"
codesign --force --sign - "$APP"
codesign --verify --deep --strict "$APP"
echo "Built $APP"
if [ "${1:-}" = "--run" ]; then
  DEVICE=$(sh Tools/simulator-device.sh)
  xcrun simctl bootstatus "$DEVICE" -b
  xcrun simctl install "$DEVICE" "$APP"
  xcrun simctl launch --terminate-running-process "$DEVICE" local.hackathon.grindrplayground
  open -a Simulator --args -CurrentDeviceUDID "$DEVICE"
fi
