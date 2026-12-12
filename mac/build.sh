#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
node build.mjs
OUT="CartoVena.app/Contents"
mkdir -p "$OUT/MacOS" "$OUT/Resources"
cp mac/Info.plist "$OUT/"
cp CartoVena.html THIRD_PARTY.txt "$OUT/Resources/"
mkdir -p tmp/CartoVena.iconset
swift mac/icon.swift tmp/CartoVena.iconset
iconutil -c icns tmp/CartoVena.iconset -o "$OUT/Resources/CartoVena.icns"
swiftc -O -target "$(uname -m)-apple-macosx13.0" mac/main.swift -o "$OUT/MacOS/CartoVena"
codesign --force --sign - CartoVena.app
codesign --verify --strict CartoVena.app
