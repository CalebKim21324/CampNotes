#!/usr/bin/env bash
# Pushes the data files the solo queue bot owns to main, for .github/workflows/soloq-data.yml and the checkpoints in
# scripts/fetch-riot-soloq.mjs. Never run it locally: data from a local run must not be committed.
#
# It doesn't rebase. Each try builds one commit on top of the newest main, with the bot's files replacing main's
# copies and everything else taken from main as it is. Code pushed during a 5-hour run therefore can't cause a merge
# conflict, and a stale checkout can't undo it. The working tree, HEAD and the real index are left alone, through a
# temporary index.
#
# Usage: scripts/push-data.sh [commit message file]
set -euo pipefail

message_file="${1:-}"
files=(data/soloq-counts.json data/soloq-builds.json data/soloq.json data/owner.json)

export GIT_INDEX_FILE="$(mktemp -d)/index"
trap 'rm -rf "$(dirname "$GIT_INDEX_FILE")"' EXIT

for attempt in 1 2 3 4 5; do
  if ! git fetch --quiet --depth=1 origin main; then
    echo "Fetching main failed (try $attempt)"
    sleep $((attempt * 15))
    continue
  fi
  base="$(git rev-parse FETCH_HEAD)"
  git read-tree "$base"
  for f in "${files[@]}"; do
    if [ -f "$f" ]; then git add -- "$f"; fi
  done
  tree="$(git write-tree)"
  if [ "$tree" = "$(git rev-parse "$base^{tree}")" ]; then
    echo "Nothing changed"
    exit 0
  fi
  if [ -n "$message_file" ] && [ -s "$message_file" ]; then
    commit="$(git commit-tree "$tree" -p "$base" -F "$message_file")"
  else
    commit="$(git commit-tree "$tree" -p "$base" -m "data: update solo queue data")"
  fi
  # Fails, and goes round again, only if main moved since the fetch.
  if git push --quiet origin "$commit:refs/heads/main"; then
    echo "Pushed $(git log -1 --format='%h %s' "$commit")"
    exit 0
  fi
  echo "Push failed (try $attempt)"
  sleep $((attempt * 15))
done
echo "Couldn't push the data after 5 tries; this run's artifact has a copy"
exit 1
