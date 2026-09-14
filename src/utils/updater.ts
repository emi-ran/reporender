import * as https from 'https';
import * as path from 'path';
import * as fs from 'fs';
import type * as vscode from 'vscode';

function getVsCode(): any {
  try {
    return require('vscode');
  } catch {
    return null;
  }
}

export interface Semver {
  major: number;
  minor: number;
  patch: number;
  prerelease?: string;
}

export function parseSemver(version: string): Semver | null {
  if (!version || typeof version !== 'string') return null;
  const clean = version.trim().replace(/^v/, '');
  const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/.exec(clean);
  if (!match) return null;
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    prerelease: match[4]
  };
}

export function compareSemver(v1: string, v2: string): number {
  const s1 = parseSemver(v1);
  const s2 = parseSemver(v2);
  if (!s1 || !s2) return 0;

  if (s1.major !== s2.major) return s1.major - s2.major;
  if (s1.minor !== s2.minor) return s1.minor - s2.minor;
  if (s1.patch !== s2.patch) return s1.patch - s2.patch;

  if (!s1.prerelease && s2.prerelease) return 1;
  if (s1.prerelease && !s2.prerelease) return -1;
  if (s1.prerelease && s2.prerelease) {
    return s1.prerelease.localeCompare(s2.prerelease);
  }

  return 0;
}

export function isNewerVersion(latest: string, current: string): boolean {
  const l = parseSemver(latest);
  const c = parseSemver(current);
  if (!l || !c) return false;
  // Never recommend a prerelease to a stable installation
  if (l.prerelease && !c.prerelease) return false;
  return compareSemver(latest, current) > 0;
}

export interface GitHubRelease {
  tag_name: string;
  html_url: string;
  prerelease: boolean;
  draft: boolean;
}

export const GITHUB_REPO = 'emi-ran/reporender';
export const LAST_CHECK_KEY = 'reporender.lastUpdateCheck';
export const UPDATE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function getExtensionVersion(context: vscode.ExtensionContext): string {
  if (context.extension?.packageJSON?.version) {
    return context.extension.packageJSON.version;
  }
  try {
    const pkgPath = path.join(context.extensionPath, 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.version) return pkg.version;
    }
  } catch {
    // ignore
  }
  return '0.1.0';
}

export function fetchLatestRelease(
  repo: string,
  currentVersion: string,
  timeoutMs: number = 5000
): Promise<GitHubRelease | null> {
  return new Promise((resolve, reject) => {
    const options: https.RequestOptions = {
      hostname: 'api.github.com',
      path: `/repos/${repo}/releases/latest`,
      method: 'GET',
      headers: {
        'User-Agent': `RepoRender-VSCode-Extension/${currentVersion}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    };

    const req = https.get(options, (res) => {
      if (res.statusCode === 404) {
        resolve(null);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`GitHub API returned HTTP ${res.statusCode}`));
        return;
      }

      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (!json || typeof json.tag_name !== 'string' || typeof json.html_url !== 'string') {
            resolve(null);
            return;
          }
          resolve({
            tag_name: json.tag_name,
            html_url: json.html_url,
            prerelease: Boolean(json.prerelease),
            draft: Boolean(json.draft)
          });
        } catch {
          reject(new Error('Invalid JSON response from GitHub API'));
        }
      });
    });

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

export async function checkForUpdates(
  context: vscode.ExtensionContext,
  isManual: boolean,
  fetchFn: typeof fetchLatestRelease = fetchLatestRelease
): Promise<void> {
  const vs = getVsCode();
  const config = vs?.workspace?.getConfiguration('reporender');
  const enabled = config ? config.get('checkForUpdates', true) : true;

  if (!isManual && !enabled) {
    return;
  }

  const now = Date.now();
  const lastCheck = context.globalState.get<number>(LAST_CHECK_KEY, 0);

  if (!isManual && now - lastCheck < UPDATE_CHECK_INTERVAL_MS) {
    return;
  }

  // Update check timestamp
  await context.globalState.update(LAST_CHECK_KEY, now);

  const currentVersion = getExtensionVersion(context);

  try {
    const release = await fetchFn(GITHUB_REPO, currentVersion);
    if (!release || release.draft || release.prerelease) {
      if (isManual && vs) {
        vs.window.showInformationMessage(`RepoRender is up to date (v${currentVersion}).`);
      }
      return;
    }

    const latestVersion = release.tag_name.replace(/^v/, '');
    if (isNewerVersion(latestVersion, currentVersion)) {
      if (vs) {
        const choice = await vs.window.showInformationMessage(
          `A new version of RepoRender is available (v${latestVersion}). Current: v${currentVersion}.`,
          'Download Update'
        );
        if (choice === 'Download Update') {
          await vs.env.openExternal(vs.Uri.parse(release.html_url));
        }
      }
    } else if (isManual && vs) {
      vs.window.showInformationMessage(`RepoRender is up to date (v${currentVersion}).`);
    }
  } catch (err: any) {
    if (isManual && vs) {
      vs.window.showWarningMessage(`RepoRender: Unable to check for updates: ${err?.message || err}`);
    }
    // Background check errors fail silently
  }
}
