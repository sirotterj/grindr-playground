#!/bin/sh
set -eu
cd "$(dirname "$0")"
DEST="${1:-build/Grindr Playground.app}"
mkdir -p "$DEST/Contents/MacOS" "$DEST/Contents/Resources" build/ModuleCache
/usr/bin/rsync -a --delete --exclude=.DS_Store Web/ "$DEST/Contents/Resources/Web/"
cp Native/Mac.plist "$DEST/Contents/Info.plist"
cp Native/Playground.icns "$DEST/Contents/Resources/Playground.icns"
/usr/bin/xcrun swiftc -O -parse-as-library -swift-version 5 -module-cache-path "$PWD/build/ModuleCache" Native/Playground.swift Native/SessionStore.swift Native/Portraits.swift -o "$DEST/Contents/MacOS/Playground" -lsqlite3
/usr/bin/codesign --force --sign - "$DEST"
/usr/bin/codesign --verify --deep --strict "$DEST"
printf 'Built %s\n' "$DEST"

