#!/usr/bin/env sh
# ElectroLab - offline launcher for macOS / Linux.
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null 2>&1 && [ -f dist/index.html ]; then
  exec node serve.mjs "$@"
fi
if [ -f dist-single/index.html ]; then
  if command -v open >/dev/null 2>&1; then open dist-single/index.html; else xdg-open dist-single/index.html; fi
  exit 0
fi
echo 'No build found. Run "npm install" then "npm run build" first.'
exit 1
