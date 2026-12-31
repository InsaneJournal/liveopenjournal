#!/bin/sh
# Refresh the copy of Dreamwidth's Rust services from upstream.
#
#   services/css-cleaner/sync-upstream.sh [commit]   (default: main)
#
# The copied paths are overwritten wholesale, so a local change to them
# must already be upstream, or be re-applied after the sync. Review the diff
# before committing it.
set -eu

ref=${1:-main}
repo=https://github.com/dreamwidth/dreamwidth.git
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

git -C "$tmp" init -q
git -C "$tmp" fetch -q --depth 1 "$repo" "$ref"
git -C "$tmp" -c advice.detachedHead=false checkout -q FETCH_HEAD
commit=$(git -C "$tmp" rev-parse HEAD)

# Only the services we run, plus the workspace files cargo needs to build them.
for path in css-cleaner fetch; do
    rm -rf "${here:?}/$path"
    cp -R "$tmp/src/$path" "$here/$path"
done
for file in Cargo.toml Cargo.lock rustfmt.toml README.md; do
    cp "$tmp/src/$file" "$here/$file"
done
cp "$tmp/LICENSE" "$here/LICENSE"
cp "$tmp/doc/CLEANER-POLICY.md" "$here/CLEANER-POLICY.md"

cat > "$here/UPSTREAM" <<END
repository: https://github.com/dreamwidth/dreamwidth
commit: $commit
paths: src/css-cleaner src/fetch src/Cargo.toml src/Cargo.lock src/rustfmt.toml src/README.md doc/CLEANER-POLICY.md LICENSE
END

echo "Synced Dreamwidth $commit"
