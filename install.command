#!/bin/bash
# Puts Top Set on a plugged-in iPhone or iPad. Double-click it again each week: free Apple signing lasts 7 days.
cd "$(dirname "$0")" || exit 1
export EXPO_NO_TELEMETRY=1 LANG="${LANG:-en_US.UTF-8}"
stop() { echo; echo "STOPPED: $1"; echo; read -r -p "Press Return to close."; exit 1; }
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"
export PATH="$PWD/tools:/opt/homebrew/bin:/usr/local/bin:$PATH"

# Get the newest version, then start over with it if this file itself may have changed.
if [ -z "$TOPSET_FRESH" ]; then
  echo "Top Set installer"
  git pull --ff-only 2>/dev/null || echo "(Using the copy already on this Mac.)"
  TOPSET_FRESH=1 exec /bin/bash ./install.command
fi

xcodebuild -version >/dev/null 2>&1 || stop "Xcode isn't ready. Install Xcode from the App Store, open it once, then run this again."
command -v node >/dev/null || stop "Node isn't installed. Get the LTS version from https://nodejs.org, then run this again."

# The iPhone project keeps generated files inside node_modules, so the two are always refreshed together, and only when needed.
team() { sed -nE 's/.*DEVELOPMENT_TEAM = "?([A-Z0-9]{10})"?;.*/\1/p' ios/*.xcodeproj/project.pbxproj 2>/dev/null | head -1; }
[ -n "$(team)" ] && team > .team
export TOPSET_TEAM="$(cat .team 2>/dev/null)"
want="$(cat package-lock.json app.json app.config.js plugins/*.js $(find modules targets -type f \( -name "*.swift" -o -name "*.podspec" -o -name "*.js" -o -name "*.json" \) | sort) | shasum | cut -d' ' -f1)"
if [ ! -d node_modules ] || [ ! -d ios/Pods ] || [ "$(cat ios/.topset-ready 2>/dev/null)" != "$want" ]; then
  npm ci --no-audit --no-fund || stop "The app's parts didn't download. Check your internet and run this again."
  # Safe on an existing project: it updates settings and puts the remembered signing team back.
  npx expo prebuild -p ios --no-install || stop "The iPhone project didn't build."
  if command -v pod >/dev/null; then (cd ios && pod install); else npx --yes pod-install ios; fi || stop "The iPhone parts didn't install. Copy the last lines above into Claude."
  # Xcode keeps broken leftovers from failed builds and reuses them. These are only caches; it rebuilds them.
  rm -rf "$HOME/Library/Developer/Xcode/DerivedData/ModuleCache.noindex" "$HOME"/Library/Developer/Xcode/DerivedData/TopSet-*
  echo "$want" > ios/.topset-ready
fi

if [ -z "$(team)" ]; then
  open ios/*.xcworkspace
  echo
  echo "ONE-TIME SETUP, in the Xcode window that just opened:"
  echo "  1. Xcode menu > Settings > Accounts: add your Apple Account."
  echo "  2. Click TopSet at the top of the left sidebar, then Signing & Capabilities."
  echo "  3. Tick 'Automatically manage signing' and choose your name under Team."
  echo
  read -r -p "Then come back here and press Return. "
  [ -n "$(team)" ] || stop "No Team is chosen in Xcode yet. Do step 3, then run this again."
  team > .team
fi
# Signs a scrap file first, so a missing permission shows up now and not after a long build.
id="$(security find-identity -v -p codesigning 2>/dev/null | grep "Apple Development" | grep -oE "[0-9A-F]{40}" | head -1)"
try_sign() { mkdir -p .expo && cp /bin/echo .expo/sign-test && codesign --force --sign "$id" .expo/sign-test 2>&1; }
if [ -n "$id" ]; then
  echo; echo "Checking your signing key. If a pop-up asks to use it, type your MAC LOGIN password and click ALWAYS ALLOW."
  if ! try_sign >/dev/null; then
    echo; echo "Your Mac is keeping the key locked. Type your Mac login password here and press Return."
    echo "(Nothing shows while you type. That's normal.)"
    security unlock-keychain "$HOME/Library/Keychains/login.keychain-db" || stop "That password didn't unlock the key. Run this again and use the password you log in to this Mac with."
    echo "Now watch for the pop-up: Mac login password, then ALWAYS ALLOW."
    try_sign || stop "Your Mac still won't let the app be signed. Copy the lines above into Claude."
  fi
  echo "Signing works."
fi

echo; echo "Plug in and unlock your iPhone. If asked for a device, pick it with the arrow keys and press Return."; echo
npx expo run:ios --device --configuration Release --no-bundler || stop "It didn't install. Copy the last lines above into Claude."
echo; echo "Done. Top Set is on your phone. Your workouts were not touched."
read -r -p "Press Return to close."
