import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSemver,
  compareSemver,
  isNewerVersion,
  checkForUpdates,
  LAST_CHECK_KEY,
  GitHubRelease
} from '../src/utils/updater';

describe('Updater & Semver logic', () => {
  it('parses valid semver strings correctly', () => {
    assert.deepEqual(parseSemver('1.2.3'), { major: 1, minor: 2, patch: 3, prerelease: undefined });
    assert.deepEqual(parseSemver('v0.1.0'), { major: 0, minor: 1, patch: 0, prerelease: undefined });
    assert.deepEqual(parseSemver('v2.10.5-beta.1'), { major: 2, minor: 10, patch: 5, prerelease: 'beta.1' });
    assert.deepEqual(parseSemver('3.0.0+build.2024'), { major: 3, minor: 0, patch: 0, prerelease: undefined });
  });

  it('safely returns null for invalid non-semver strings', () => {
    assert.equal(parseSemver(''), null);
    assert.equal(parseSemver('invalid'), null);
    assert.equal(parseSemver('v1'), null);
    assert.equal(parseSemver('1.0'), null);
    assert.equal(parseSemver(null as any), null);
    assert.equal(parseSemver(undefined as any), null);
  });

  it('compares semver versions accurately', () => {
    assert.ok(compareSemver('1.0.1', '1.0.0') > 0);
    assert.ok(compareSemver('1.1.0', '1.0.9') > 0);
    assert.ok(compareSemver('2.0.0', '1.99.99') > 0);
    assert.ok(compareSemver('1.0.0', '1.0.1') < 0);
    assert.equal(compareSemver('1.0.0', 'v1.0.0'), 0);
    assert.ok(compareSemver('1.0.0', '1.0.0-beta.1') > 0);
    assert.ok(compareSemver('1.0.0-beta.1', '1.0.0') < 0);
  });

  it('determines newer versions correctly with isNewerVersion', () => {
    assert.equal(isNewerVersion('0.2.0', '0.1.0'), true);
    assert.equal(isNewerVersion('0.1.1', '0.1.0'), true);
    assert.equal(isNewerVersion('1.0.0', '0.9.9'), true);
    assert.equal(isNewerVersion('0.1.0', '0.1.0'), false);
    assert.equal(isNewerVersion('0.1.0', '0.2.0'), false);

    // Prereleases: do NOT recommend prereleases to stable users
    assert.equal(isNewerVersion('0.2.0-beta.1', '0.1.0'), false);
    assert.equal(isNewerVersion('1.0.0-rc.1', '0.9.0'), false);

    // Invalid non-semver safely returns false
    assert.equal(isNewerVersion('unknown-tag', '0.1.0'), false);
    assert.equal(isNewerVersion('0.2.0', 'invalid-version'), false);
  });

  it('throttles automatic update check to at most once per 24 hours', async () => {
    let fetchCalls = 0;
    const fakeFetch = async (): Promise<GitHubRelease | null> => {
      fetchCalls++;
      return {
        tag_name: 'v0.2.0',
        html_url: 'https://github.com/emi-ran/reporender/releases/tag/v0.2.0',
        prerelease: false,
        draft: false
      };
    };

    const stateStore = new Map<string, any>();
    const mockContext: any = {
      extension: { packageJSON: { version: '0.1.0' } },
      extensionPath: '',
      globalState: {
        get: (key: string, def?: any) => (stateStore.has(key) ? stateStore.get(key) : def),
        update: (key: string, val: any) => {
          stateStore.set(key, val);
          return Promise.resolve();
        }
      }
    };

    // First automatic check runs
    await checkForUpdates(mockContext, false, fakeFetch);
    assert.equal(fetchCalls, 1);
    assert.ok(stateStore.get(LAST_CHECK_KEY) > 0);

    // Second automatic check immediately after is throttled
    await checkForUpdates(mockContext, false, fakeFetch);
    assert.equal(fetchCalls, 1, 'Should not fetch again within 24 hours');

    // Manual check bypasses the 24h throttle
    await checkForUpdates(mockContext, true, fakeFetch);
    assert.equal(fetchCalls, 2, 'Manual check must bypass throttle');
  });

  it('ignores draft and prerelease releases safely', async () => {
    let fetchCalls = 0;
    const fakeFetchPrerelease = async (): Promise<GitHubRelease | null> => {
      fetchCalls++;
      return {
        tag_name: 'v0.2.0',
        html_url: 'https://github.com/emi-ran/reporender/releases/tag/v0.2.0',
        prerelease: true, // Marked as prerelease on GitHub
        draft: false
      };
    };

    const stateStore = new Map<string, any>();
    const mockContext: any = {
      extension: { packageJSON: { version: '0.1.0' } },
      extensionPath: '',
      globalState: {
        get: (key: string, def?: any) => (stateStore.has(key) ? stateStore.get(key) : def),
        update: (key: string, val: any) => {
          stateStore.set(key, val);
          return Promise.resolve();
        }
      }
    };

    await checkForUpdates(mockContext, true, fakeFetchPrerelease);
    assert.equal(fetchCalls, 1);
  });
});
