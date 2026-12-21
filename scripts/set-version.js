#!/usr/bin/env node
/**
 * Sets the app's display version (e.g. 2027.0.1) everywhere it is stored: versionName in android/app/build.gradle,
 * MARKETING_VERSION in the Xcode project, and version in package.json and package-lock.json. Build numbers are not
 * touched: EAS owns them (appVersionSource "remote" in eas.json).
 *
 * Usage: npm run version:bump [-- patch|minor|major|<X.Y.Z>]   (default: patch)
 *   patch  2027.0.0 -> 2027.0.1
 *   minor  2027.0.3 -> 2027.1.0
 *   major  2027.1.2 -> 2028.0.0   (major is the cruise year)
 *
 * In the Xcode project only entries equal to the current version change, so the app and LocalPushExtension move
 * together and targets with their own version (TricordarrKit, 1.0) are left alone. Prints the new version.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const GRADLE = path.join(ROOT, 'android/app/build.gradle');
const PBXPROJ = path.join(ROOT, 'ios/Tricordarr.xcodeproj/project.pbxproj');
const PACKAGE_JSON = path.join(ROOT, 'package.json');
const PACKAGE_LOCK = path.join(ROOT, 'package-lock.json');

const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;

/**
 * Stops the script with an error message, before any file is written.
 */
function fail(message) {
  console.error(`set-version: ${message}`);
  process.exit(1);
}

/**
 * Escapes a string for literal use inside a RegExp.
 */
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Works out the new version from the current one and the command-line argument.
 */
function nextVersion(current, arg) {
  const match = VERSION_PATTERN.exec(current);
  if (!match) {
    fail(`current version "${current}" is not X.Y.Z`);
  }
  const [major, minor, patch] = match.slice(1).map(Number);
  switch (arg) {
    case undefined:
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'major':
      return `${major + 1}.0.0`;
    default:
      if (!VERSION_PATTERN.test(arg)) {
        fail(`"${arg}" is not patch, minor, major or an X.Y.Z version`);
      }
      return arg;
  }
}

/**
 * Replaces every match of pattern in text, failing unless the number of matches is what the file is expected to hold.
 */
function replaceExpected(text, pattern, replacement, expected, label) {
  const count = (text.match(pattern) || []).length;
  if (expected === 'some' ? count === 0 : count !== expected) {
    fail(`expected ${expected} version entr${expected === 1 ? 'y' : 'ies'} in ${label}, found ${count}`);
  }
  return text.replace(pattern, replacement);
}

const packageJsonText = fs.readFileSync(PACKAGE_JSON, 'utf8');
const current = JSON.parse(packageJsonText).version;
const next = nextVersion(current, process.argv[2]);
if (next === current) {
  fail(`version is already ${current}`);
}
const old = escapeRegExp(current);

const gradleText = fs.readFileSync(GRADLE, 'utf8');
const pbxText = fs.readFileSync(PBXPROJ, 'utf8');
const lockText = fs.readFileSync(PACKAGE_LOCK, 'utf8');

// Build every new file before writing any, so a mismatch leaves all of them untouched.
const updates = [
  [
    GRADLE,
    replaceExpected(gradleText, new RegExp(`versionName "${old}"`, 'g'), `versionName "${next}"`, 1, 'build.gradle'),
  ],
  [
    PBXPROJ,
    replaceExpected(
      pbxText,
      new RegExp(`MARKETING_VERSION = ${old};`, 'g'),
      `MARKETING_VERSION = ${next};`,
      'some',
      'project.pbxproj',
    ),
  ],
  [
    PACKAGE_JSON,
    replaceExpected(
      packageJsonText,
      new RegExp(`^  "version": "${old}",$`, 'm'),
      `  "version": "${next}",`,
      1,
      'package.json',
    ),
  ],
  [
    // The root package's version appears twice: at the top, and under packages[""].
    PACKAGE_LOCK,
    replaceExpected(
      lockText,
      new RegExp(`^(  |      )"version": "${old}",$`, 'gm'),
      `$1"version": "${next}",`,
      2,
      'package-lock.json',
    ),
  ],
];

for (const [file, text] of updates) {
  fs.writeFileSync(file, text);
}
console.log(next);
