#!/usr/bin/env bash
# Builds a release artifact locally with EAS into build/, named after the app version, and submits it to its store.
#
#   aab  Android App Bundle (production profile), submitted to Google Play (internal track)
#   ipa  iOS app (production profile), submitted to App Store Connect (TestFlight)
#   apk  Android APK (production-apk profile) for internal use: same signing key, not submitted, and no build number
#        bump, so it shares the versionCode of the latest AAB
#
# Files are named Tricordarr-<version>.<ext>, where <version> is package.json's version. The commit hash is added
# (Tricordarr-<version>-<hash>.<ext>, plus -dirty for uncommitted changes) when the build is not of that version:
# the tree has uncommitted changes, or the version's tag already exists on another commit. Before a version is
# tagged, HEAD counts as that version.
#
# The last line printed is "Artifact: <absolute path>".
# Usage: scripts/eas-release.sh aab|ipa|apk

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

KIND="${1:-}"
case "$KIND" in
  aab) PLATFORM=android; PROFILE=production; SUBMIT=1 ;;
  ipa) PLATFORM=ios; PROFILE=production; SUBMIT=1 ;;
  apk) PLATFORM=android; PROFILE=production-apk; SUBMIT=0 ;;
  *)
    echo "usage: $0 aab|ipa|apk" >&2
    exit 1
    ;;
esac

VERSION="$(node -p "require('./package.json').version")"
HEAD="$(git rev-parse HEAD)"
TAG_COMMIT="$(git rev-parse -q --verify "refs/tags/${VERSION}^{commit}" || true)"
DIRTY="$(git status --porcelain)"

NAME="Tricordarr-${VERSION}"
if [[ -n "$DIRTY" || ( -n "$TAG_COMMIT" && "$TAG_COMMIT" != "$HEAD" ) ]]; then
  NAME="${NAME}-$(git rev-parse --short HEAD)"
  [[ -n "$DIRTY" ]] && NAME="${NAME}-dirty"
fi
ARTIFACT="${ROOT}/build/${NAME}.${KIND}"

mkdir -p "${ROOT}/build"
eas build -p "$PLATFORM" --profile "$PROFILE" --local --output "$ARTIFACT"
if [[ "$SUBMIT" == 1 ]]; then
  eas submit -p "$PLATFORM" --profile production --path "$ARTIFACT"
fi

echo "Artifact: ${ARTIFACT}"
