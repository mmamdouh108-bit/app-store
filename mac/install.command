#!/bin/bash
# Installs El-Rayés into Applications and lets macOS open it (the app is not from the App Store).
cd "$(dirname "$0")"
echo "جاري تثبيت El-Rayés..."
if [ -d "/Applications/Egy Drugs.app" ]; then
  echo "بيشيل النسخة القديمة (Egy Drugs)..."
  osascript -e 'quit app "Egy Drugs"' 2>/dev/null
  mv "/Applications/Egy Drugs.app" ~/.Trash/ 2>/dev/null
fi
osascript -e 'quit app "El-Rayes"' 2>/dev/null
ditto "El-Rayes.app" "/Applications/El-Rayes.app" || { echo "حصلت مشكلة في النسخ"; read -n1; exit 1; }
xattr -cr "/Applications/El-Rayes.app"
codesign --force --deep --sign - "/Applications/El-Rayes.app" 2>/dev/null
# make Finder and the Dock show the new icon (macOS keeps old icons in a cache)
touch "/Applications/El-Rayes.app"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "/Applications/El-Rayes.app" 2>/dev/null
killall Dock 2>/dev/null
echo "تم التثبيت ✓  البرنامج موجود في Applications باسم El-Rayés"
open "/Applications/El-Rayes.app"
