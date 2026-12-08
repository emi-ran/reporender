import * as path from 'path';

export interface ResourceResolver {
  resolveImage(src: string): string;
  resolveLink(href: string): string;
}

export function isExternalUri(uri: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(uri) || uri.startsWith('//');
}

export function isAnchorUri(uri: string): boolean {
  return uri.startsWith('#');
}

export function isMarkdownPath(filePath: string): boolean {
  return /\.(md|markdown)$/i.test(filePath);
}

/** markdown-it percent-encodes link targets; file lookups need the real name. */
export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Checks if a requested file path resides safely within the allowed root directory.
 * Prevents directory traversal attacks (e.g. ../../etc/passwd or Windows paths).
 */
export function isSafePath(targetPath: string, rootDir: string): boolean {
  if (!targetPath || !rootDir) return false;
  if (targetPath.includes('\0')) return false;

  const normalizedRoot = path.resolve(rootDir);
  const normalizedTarget = path.resolve(targetPath);

  // Exact match or subpath
  if (normalizedTarget === normalizedRoot) return true;
  return normalizedTarget.startsWith(normalizedRoot + path.sep);
}

/**
 * Safely resolves a relative path against base directory, returning null if unsafe or non-existent.
 */
export function resolveSafeFilePath(relativePath: string, rootDir: string): string | null {
  try {
    const cleanRel = decodeURIComponent(relativePath.split('?')[0].split('#')[0]);
    const absolute = path.resolve(rootDir, cleanRel);
    if (!isSafePath(absolute, rootDir)) {
      return null;
    }
    return absolute;
  } catch {
    return null;
  }
}

/**
 * Safely resolves a target relative link/path against docDir and allowed rootDir.
 * Returns the absolute path if it resides within rootDir or docDir, otherwise null.
 */
export function resolveSafeTarget(href: string, docDir: string, rootDir: string): string | null {
  try {
    if (!href || typeof href !== 'string' || href.includes('\0')) {
      return null;
    }
    const cleanRel = decodeURIComponent(href.split('?')[0].split('#')[0]);
    if (/^[a-zA-Z]:[\\/]/.test(cleanRel) || cleanRel.startsWith('\\\\')) {
      return null;
    }
    const targetPath = path.resolve(docDir, cleanRel);
    if (!isSafePath(targetPath, rootDir) && !isSafePath(targetPath, docDir)) {
      return null;
    }
    return targetPath;
  } catch {
    return null;
  }
}
