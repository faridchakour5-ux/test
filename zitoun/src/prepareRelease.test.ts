/* eslint-disable @typescript-eslint/no-require-imports */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { patchGradle } = require('../scripts/prepareRelease');

// Extrait réel du build.gradle produit par « expo prebuild » (SDK 58).
const GRADLE = `    namespace 'com.faridchakour.zitoun'
    defaultConfig {
        applicationId 'com.faridchakour.zitoun'
        minSdkVersion rootProject.ext.minSdkVersion
        targetSdkVersion rootProject.ext.targetSdkVersion
        versionCode 1
        versionName "1.0.0"

        buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL", "\\"\${findProperty('reactNativeReleaseLevel') ?: 'stable'}\\""
    }
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug
            def enableShrinkResources = findProperty('android.enableShrinkResourcesInReleaseBuilds') ?: 'false'
            shrinkResources enableShrinkResources.toBoolean()
            minifyEnabled enableMinifyInReleaseBuilds
            proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"
            def enablePngCrunchInRelease = findProperty('android.enablePngCrunchInReleaseBuilds') ?: 'true'
            crunchPngs enablePngCrunchInRelease.toBoolean()
        }
    }
    packagingOptions {
        jniLibs {
`;

describe('préparation de la publication (scripts/prepareRelease.js)', () => {
  it('impose le versionCode et retire la signature de débogage du build release, sans toucher au build de débogage', () => {
    const out = patchGradle(GRADLE, '12');
    expect(out).toContain('versionCode 12\n');
    expect(out).toMatch(/release \{[^}]*?signingConfig null\n/);
    expect(out).toMatch(/debug \{\s*signingConfig signingConfigs\.debug/);
    expect((out.match(/signingConfigs\.debug/g) ?? []).length).toBe(1);
  });
  it('remplace un ancien numéro à plusieurs chiffres en entier', () => {
    expect(patchGradle(GRADLE.replace('versionCode 1', 'versionCode 4567'), '12')).toContain('versionCode 12\n');
  });
  it('numéro de version: 1 à 2100000000, sinon refus', () => {
    expect(patchGradle(GRADLE, '2100000000')).toContain('versionCode 2100000000');
    for (const bad of ['0', '-3', '1.5', 'abc', '2100000001', undefined]) expect(() => patchGradle(GRADLE, bad)).toThrow(/invalide/);
  });
  it('échoue bruyamment si le modèle de build.gradle change', () => {
    expect(() => patchGradle(GRADLE.replace('signingConfig signingConfigs.debug\n            def', 'def'), '12')).toThrow(/signature du build release introuvable/);
    expect(() => patchGradle('rien', '12')).toThrow(/versionCode introuvable/);
  });
});

describe('la clé reste séparée des outils téléchargés (zitoun-release.yml)', () => {
  const yml = fs.readFileSync(path.join(__dirname, '../../.github/workflows/zitoun-release.yml'), 'utf8');
  const [, build, sign] = /\n {2}construire:\n([\s\S]*?)\n {2}signer:\n([\s\S]*)$/.exec(yml) as RegExpExecArray;
  it('la construction ne voit ni la clé ni le compte Google Play; la signature n\'installe aucun paquet', () => {
    expect(build).toMatch(/npm ci/);
    expect(build).not.toMatch(/KEYSTORE|KEY_ALIAS|KEY_PASSWORD|SERVICE_ACCOUNT/);
    expect(sign).toMatch(/KEYSTORE/);
    expect(sign).not.toMatch(/npm |npx |gradlew|pip |setup-node/);
  });
});

const hasJava = spawnSync('jarsigner', ['-h']).error === undefined && spawnSync('keytool', ['-help']).error === undefined && spawnSync('zip', ['-v']).error === undefined;
(hasJava ? describe : describe.skip)('signature (scripts/signAab.sh)', () => {
  let dir: string;
  const script = path.join(__dirname, '../scripts/signAab.sh');
  const key = (file: string, name: string) => execFileSync('keytool', ['-genkeypair', '-keystore', path.join(dir, file), '-storepass', 'secret1', '-keypass', 'secret1', '-alias', 'upload', '-keyalg', 'RSA', '-dname', `CN=${name}`], { stdio: 'ignore' });
  const sign = (keystore: string, pkg = 'com.exemple.zitoun', password = 'secret1') => spawnSync('bash', [script, 'app.aab', pkg], { cwd: dir, encoding: 'utf8', env: { ...process.env, KEYSTORE_FILE: path.join(dir, keystore), KEYSTORE_PASSWORD: password, KEY_PASSWORD: password, KEY_ALIAS: 'upload' } });
  beforeAll(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aab-')); key('bonne.jks', 'Zitoun'); key('debug.jks', 'Android Debug'); });
  beforeEach(() => {
    fs.rmSync(path.join(dir, 'app.aab'), { force: true });
    fs.mkdirSync(path.join(dir, 'base/manifest'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'base/manifest/AndroidManifest.xml'), '\u0000com.exemple.zitoun\u0000');
    execFileSync('zip', ['-qr', 'app.aab', 'base'], { cwd: dir });
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));
  it('signe et vérifie; un fichier déjà signé est refusé', () => {
    const first = sign('bonne.jks');
    expect([first.status, first.stdout]).toEqual([0, expect.stringContaining('ok: app.aab signé')]);
    expect(first.stdout + first.stderr).not.toContain('secret1');
    expect(sign('bonne.jks').stdout).toMatch(/déjà signé/);
  });
  it('refuse la clé de débogage et un autre nom de package', () => {
    expect(sign('bonne.jks', 'com.autre.app')).toMatchObject({ status: 1, stdout: expect.stringContaining('nom de package') });
    expect(sign('debug.jks')).toMatchObject({ status: 1, stdout: expect.stringContaining('clé de débogage') });
  });
  it('mauvais mot de passe: échec clair', () => {
    expect(sign('bonne.jks', undefined, 'faux99')).toMatchObject({ status: 1, stdout: expect.stringContaining('Signature refusée') });
  });
});
