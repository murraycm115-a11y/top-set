#!/bin/bash
# Puts Top Set on a plugged-in iPhone or iPad. Double-click it again each week: free Apple signing lasts 7 days.
cd "$(dirname "$0")" || exit 1
export EXPO_NO_TELEMETRY=1
stop() { echo; echo "STOPPED: $1"; echo; read -r -p "Press Return to close."; exit 1; }
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
echo "Top Set installer"
xcodebuild -version >/dev/null 2>&1 || stop "Xcode isn't ready. Install Xcode from the App Store, open it once, then run this again."
command -v node >/dev/null || stop "Node isn't installed. Get the LTS version from https://nodejs.org, then run this again."
git pull --ff-only 2>/dev/null || echo "(Using the copy already on this Mac.)"
npm ci --no-audit --no-fund || stop "The app's parts didn't download. Check your internet and run this again."
if ! grep -qE "DEVELOPMENT_TEAM = \"?[A-Z0-9]+" ios/*.xcodeproj/project.pbxproj 2>/dev/null; then
  [ -d ios ] || npx expo prebuild -p ios || stop "The iPhone project didn't build."
  open ios/*.xcworkspace 2>/dev/null || open ios/*.xcodeproj
  echo
  echo "ONE-TIME SETUP, in the Xcode window that just opened:"
  echo "  1. Xcode menu > Settings > Accounts: add your Apple Account."
  echo "  2. Click TopSet at the top of the left sidebar, then Signing & Capabilities."
  echo "  3. Tick 'Automatically manage signing' and choose your name under Team."
  echo
  read -r -p "Then come back here and press Return. "
fi
echo; echo "Plug in and unlock your iPhone. Pick it from the list if asked."; echo
npx expo run:ios --device --configuration Release --no-bundler || stop "It didn't install. Copy the last lines above into Claude."
echo; echo "Done. Top Set is on your phone. Your workouts were not touched."
read -r -p "Press Return to close."
