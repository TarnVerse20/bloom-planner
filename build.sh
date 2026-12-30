#!/bin/zsh
# Builds "Bloom Planner.app" and installs it in /Applications.
set -e
SRC="${0:A:h}"
TMP="$HOME/Library/Caches/BloomPlannerBuild"
APP="$TMP/Bloom Planner.app"
rm -rf "$TMP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
swiftc -O -swift-version 5 -target arm64-apple-macos14.0 -framework AppKit -framework WebKit \
  "$SRC/main.swift" -o "$APP/Contents/MacOS/BloomPlanner"
cp "$SRC/Info.plist" "$APP/Contents/Info.plist"
cp "$SRC/AppIcon.icns" "$APP/Contents/Resources/AppIcon.icns"
ditto "$SRC/web" "$APP/Contents/Resources/web"
codesign --force --sign - --timestamp=none "$APP"
rm -rf "/Applications/Bloom Planner.app"; ditto "$APP" "/Applications/Bloom Planner.app"
echo "Installed: /Applications/Bloom Planner.app"
