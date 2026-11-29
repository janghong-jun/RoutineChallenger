#!/usr/bin/env node
/**
 * APK 빌드 보조 — cap sync 후 gradlew 실행.
 * 기본 방법은 apps/capacitor/android 에서 gradlew.bat assembleDebug | assembleRelease.
 *
 * 사용: node scripts/build-apk.mjs [debug|release]
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const variant = (process.argv[2] ?? 'debug').toLowerCase();
const gradleTask = variant === 'release' ? 'assembleRelease' : 'assembleDebug';
const apkSubdir = variant === 'release' ? 'release' : 'debug';
const apkName = variant === 'release' ? 'app-release-unsigned.apk' : 'app-debug.apk';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const androidDir = path.join(root, 'apps', 'capacitor', 'android');
const capacitorDir = path.join(root, 'apps', 'capacitor');

const jdkCandidates = [
  process.env.JAVA_HOME,
  'C:\\Program Files\\Microsoft\\jdk-21.0.13.103-hotspot',
  'C:\\Program Files\\Microsoft\\jdk-17.0.21.103-hotspot',
  'C:\\Program Files\\Android\\Android Studio\\jbr',
].filter(Boolean);

const javaHome = jdkCandidates.find(candidate => existsSync(candidate));

if (!javaHome) {
  console.error('JDK를 찾지 못했습니다. JAVA_HOME을 설정하거나 JDK 21을 설치하세요.');
  process.exit(1);
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, JAVA_HOME: javaHome },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`JAVA_HOME=${javaHome}`);
console.log(`(보조) cap sync → gradlew.bat ${gradleTask}`);
run('npx', ['cap', 'sync'], capacitorDir);
run('gradlew.bat', [gradleTask], androidDir);
console.log(
  `\nAPK: ${path.join(androidDir, 'app', 'build', 'outputs', 'apk', apkSubdir, apkName)}`
);
