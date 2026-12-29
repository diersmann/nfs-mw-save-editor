#!/bin/sh
# Installs the newest build from the repo's `site` branch. Does nothing if it is already live.
set -eu

repo=https://github.com/diersmann/nfs-mw-save-editor.git
cd /var/lib/nfs-site
mkdir -p releases

newest=$(git ls-remote "$repo" refs/heads/site | cut -f1)
[ -n "$newest" ] || { echo "No site branch found" >&2; exit 1; }
live=$(basename "$(readlink current || true)")
[ "$newest" != "$live" ] || exit 0

rm -rf incoming
git clone -q --depth 1 --branch site "$repo" incoming
sha=$(git -C incoming rev-parse HEAD)
source=$(git -C incoming log -1 --format=%s)
rm -rf incoming/.git
test -s incoming/index.html

# Swap the link in one step, so visitors never see a half-copied site.
rm -rf "releases/$sha"
mv incoming "releases/$sha"
touch "releases/$sha"
ln -sfn "releases/$sha" next
mv -T next current
echo "Live: $sha ($source)"

# Keep the three newest builds.
ls -1t releases | tail -n +4 | while read -r old; do rm -rf "releases/$old"; done
