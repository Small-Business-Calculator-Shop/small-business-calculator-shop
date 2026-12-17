#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  printf 'Usage: %s <commit> <output.zip>\n' "$0" >&2
  exit 2
fi

commit="$(git rev-parse --verify "$1^{commit}")"
destination="$(realpath -m -- "$2")"
if [[ "$destination" != *.zip || -e "$destination" || -e "$destination.sha256" ]]; then
  printf 'Choose a new .zip output filename.\n' >&2
  exit 2
fi
candidate_dir="$(mktemp -d)"
trap 'rm -rf -- "$candidate_dir"' EXIT
git archive --format=zip "$commit" index.html sw.js manifest.webmanifest css icons js \
  .github/business-numbers-toolkit/docs/DEJAVU-FONT-LICENSE.txt > "$candidate_dir/toolkit.zip"
unzip -tq "$candidate_dir/toolkit.zip"
mv -- "$candidate_dir/toolkit.zip" "$destination"
(cd "$(dirname -- "$destination")" && sha256sum -- "$(basename -- "$destination")") > "$destination.sha256"
printf 'Unsigned internal candidate from %s. Commercial release remains HOLD.\n' "$commit"
