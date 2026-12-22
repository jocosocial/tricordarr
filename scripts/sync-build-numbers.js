#!/usr/bin/env node
/**
 * Copies the build numbers EAS holds (appVersionSource "remote" in eas.json) into the repo, so the checked-in
 * native projects match the latest EAS build: versionCode in android/app/build.gradle and CURRENT_PROJECT_VERSION
 * for the app and LocalPushExtension in the Xcode project. EAS builds ignore these values; plain Gradle and Xcode
 * builds use them. TricordarrKit keeps its own build number.
 *
 * With --next, writes the numbers EAS will assign to the next production build (each counter plus one) instead. Run
 * this before a release build and commit the result: EAS only sets the app target's build number itself, so the
 * LocalPushExtension keeps whatever is checked in, and iOS rejects an extension whose CFBundleVersion differs from the
 * app's. Run it without --next after the builds to confirm the checked-in numbers match what EAS used.
 *
 * Usage: npm run version:sync [-- --next]   (needs eas-cli, logged in to the project's Expo account)
 */
const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GRADLE = path.join(ROOT, 'android/app/build.gradle');
const PBXPROJ = path.join(ROOT, 'ios/Tricordarr.xcodeproj/project.pbxproj');

/** Bundle IDs of the Xcode targets whose build number follows the app's EAS counter. */
const SYNCED_BUNDLE_IDS = ['com.grantcohoe.tricordarr', 'com.grantcohoe.tricordarr.LocalPushExtension'];

/**
 * Stops the script with an error message, before any file is written.
 */
function fail(message) {
  console.error(`sync-build-numbers: ${message}`);
  process.exit(1);
}

/**
 * Reads the Android versionCode and iOS buildNumber from EAS for the production profile.
 */
function fetchRemoteBuildNumbers() {
  let output;
  try {
    output = execFileSync('eas', ['build:version:get', '-p', 'all', '-e', 'production', '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });
  } catch (error) {
    fail(`eas build:version:get failed: ${error.message}`);
  }
  const {versionCode, buildNumber} = JSON.parse(output);
  if (!/^\d+$/.test(String(versionCode)) || !/^\d+$/.test(String(buildNumber))) {
    fail(`unexpected response from EAS: ${output.trim()}`);
  }
  return {versionCode: String(versionCode), buildNumber: String(buildNumber)};
}

/**
 * Sets versionCode in build.gradle, failing unless there is exactly one.
 */
function updateGradle(text, versionCode) {
  const pattern = /^(\s+versionCode )\d+$/gm;
  const count = (text.match(pattern) || []).length;
  if (count !== 1) {
    fail(`expected 1 versionCode in build.gradle, found ${count}`);
  }
  return text.replace(pattern, `$1${versionCode}`);
}

/**
 * Sets CURRENT_PROJECT_VERSION in every build configuration of the synced targets, found by their bundle ID.
 */
function updatePbxproj(text, buildNumber) {
  const synced = new Set();
  const updated = text.replace(/buildSettings = \{[\s\S]*?\n\t\t\t\};/g, block => {
    const bundleId = /PRODUCT_BUNDLE_IDENTIFIER = "?([^";]+)"?;/.exec(block)?.[1];
    if (!SYNCED_BUNDLE_IDS.includes(bundleId)) {
      return block;
    }
    if (!/CURRENT_PROJECT_VERSION = \d+;/.test(block)) {
      fail(`no CURRENT_PROJECT_VERSION in a build configuration of ${bundleId}`);
    }
    synced.add(bundleId);
    return block.replace(/CURRENT_PROJECT_VERSION = \d+;/, `CURRENT_PROJECT_VERSION = ${buildNumber};`);
  });
  const missing = SYNCED_BUNDLE_IDS.filter(id => !synced.has(id));
  if (missing.length > 0) {
    fail(`no build configurations found in project.pbxproj for ${missing.join(', ')}`);
  }
  return updated;
}

const remote = fetchRemoteBuildNumbers();
const offset = process.argv.includes('--next') ? 1 : 0;
const versionCode = String(Number(remote.versionCode) + offset);
const buildNumber = String(Number(remote.buildNumber) + offset);

// Build both new files before writing either, so a failure leaves the repo untouched.
const gradleText = updateGradle(fs.readFileSync(GRADLE, 'utf8'), versionCode);
const pbxText = updatePbxproj(fs.readFileSync(PBXPROJ, 'utf8'), buildNumber);
fs.writeFileSync(GRADLE, gradleText);
fs.writeFileSync(PBXPROJ, pbxText);

console.log(`Android versionCode ${versionCode}, iOS build number ${buildNumber}`);
