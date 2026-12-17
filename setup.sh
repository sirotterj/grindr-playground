#!/bin/sh
# No account, package manager, downloads or API keys are needed to launch.
set -eu
cd "$(dirname "$0")"
target=${1:---ios}
check_seed() {
  python3 -B Tests/verify.py
}
swift_tool() {
  mkdir -p build/ModuleCache
  xcrun swiftc -warnings-as-errors -parse-as-library -swift-version 5 \
    -module-cache-path "$PWD/build/ModuleCache" "${3:-Native/Portraits.swift}" "$1" -o "build/$2"
  "build/$2"
}
case "$target" in
  --ios)
    check_seed
    exec ./build-simulator.sh --run
    ;;
  --mac)
    check_seed
    ./build-mac.sh
    open 'build/Grindr Playground.app'
    ;;
  --check)
    check_seed
    node Tests/model.js
    node Tests/for-you.cjs
    node Tests/conversations.cjs
    node Tests/experiments.cjs
    node Tests/availability.cjs
    node Tests/activity.cjs
    node Tests/handoff.cjs
    swift_tool Tests/CheckSessionStore.swift CheckSessionStore Native/SessionStore.swift
    swift_tool Tests/CheckPortraits.swift CheckPortraits
    ;;
  --reinstall-test)
    check_seed
    exec python3 -B Tests/reinstall.py
    ;;
  --render-tests)
    check_seed
    exec ./Tests/run-simulator.sh
    ;;
  --reseed)
    python3 -B Database/seed.py
    swift_tool Tools/RenderPreviews.swift RenderPreviews
    check_seed
    ;;
  *)
    echo "Usage: ./setup.sh [--ios|--mac|--check|--render-tests|--reinstall-test|--reseed]" >&2
    exit 2
    ;;
esac
