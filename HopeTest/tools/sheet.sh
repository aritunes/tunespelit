#!/bin/bash
# tools/sheet.sh out.jpg COLS name:expr...  : splits the shots over two browsers, then tiles them
export NODE_PATH=$(npm root -g); cd "$(dirname "$0")/.."; O=$1; C=$2; shift 2; D=$(mktemp -d); A=(); B=(); N=(); i=0
for s in "$@"; do N+=("$D/${s%%:*}.png"); if ((i++ < ($#+1)/2)); then A+=("$s"); else B+=("$s"); fi; done
(timeout ${TO:-400} node tools/shot.cjs $D "${A[@]}" 2>&1 | grep -v ReadPixels) & [ ${#B[@]} -gt 0 ] && (timeout ${TO:-400} node tools/shot.cjs $D "${B[@]}" 2>&1 | grep -v ReadPixels) & wait
montage "${N[@]}" -tile ${C}x -geometry ${GEO:-960x540}+3+3 -quality 88 $O; rm -r $D
