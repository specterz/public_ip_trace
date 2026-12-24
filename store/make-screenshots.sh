#!/usr/bin/env bash
# Regenerates the Chrome Web Store screenshots (1280x800 JPEG, no alpha) into store/screenshots/.
# Uses headless Edge (or set BROWSER to a Chrome path) and PowerShell to convert PNG -> JPEG.
set -e
cd "$(dirname "$0")"
BROWSER="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
mkdir -p screenshots
page="file:///$(pwd -W)/screenshot.html"

for view in match nomatch options; do
  "$BROWSER" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,800 \
    --allow-file-access-from-files --virtual-time-budget=2000 \
    --screenshot="$(pwd -W)/screenshots/$view.png" "$page?view=$view"

  # Flatten to a 24-bit JPEG (the Web Store rejects PNGs with an alpha channel).
  powershell -NoProfile -Command "
    Add-Type -AssemblyName System.Drawing
    \$img = [System.Drawing.Image]::FromFile('$(pwd -W)/screenshots/$view.png')
    \$img.Save('$(pwd -W)/screenshots/$view.jpg', [System.Drawing.Imaging.ImageFormat]::Jpeg)
    \$img.Dispose()"
  rm "screenshots/$view.png"
done
ls -l screenshots
