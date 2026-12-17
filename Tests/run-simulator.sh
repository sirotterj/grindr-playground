#!/bin/sh
# Build a second, disposable target. Never replace the demo's app container.
set -eu
cd "$(dirname "$0")/.."
device=$(sh Tools/simulator-device.sh)
sdk=$(xcrun --sdk iphonesimulator --show-sdk-path)
app=build/Checks/Rendering.app
bundle=local.hackathon.grindrplayground.rendercheck
mkdir -p "$app" build/ModuleCache
xcrun --sdk iphonesimulator swiftc -warnings-as-errors -parse-as-library -swift-version 5 \
  -target "$(uname -m)-apple-ios17.0-simulator" -sdk "$sdk" -module-cache-path "$PWD/build/ModuleCache" \
  Native/Portraits.swift Tests/SimulatorCheck.swift -o "$app/Playground"
/usr/bin/rsync -a --delete --exclude=.DS_Store Web/ "$app/Web/"
cp Tests/rendering.js "$app/"
cp Native/Simulator.plist "$app/Info.plist"
plutil -replace CFBundleIdentifier -string "$bundle" "$app/Info.plist"
plutil -replace CFBundleDisplayName -string "Rendering Tests" "$app/Info.plist"
codesign --force --sign - "$app"
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$app"
folder=$(xcrun simctl get_app_container "$device" "$bundle" data)/Documents
mkdir -p build/TestReports
touch build/TestReports/started
xcrun simctl launch --terminate-running-process "$device" "$bundle"
for attempt in $(seq 1 145); do
  if test "$folder/checks.txt" -nt build/TestReports/started; then
    ditto "$folder" build/TestReports
    head -n 6 build/TestReports/checks.txt
    grep -q '^PASS' build/TestReports/checks.txt
    exit
  fi
  sleep 1
done
echo 'Rendering tests did not finish within 145 seconds.' >&2
exit 1
