#!/usr/bin/env node
/**
 * Leak-check script for gated portfolio content, plaintext passwords,
 * source map (.map) files, and the Umami loader gate.
 *
 * Scans portfolio.html, script.js, and all git-staged files, checks the
 * workspace for any .map files, and walks every .html file to assert that the
 * Umami Cloud tag stays inert (`type="text/plain"` + `data-umami-gated`) so an
 * opted-out visitor never downloads it. Exits 0 if clean, 1 if any check fails.
 */

import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const selfRelPath = path.relative(repoRoot, path.join(import.meta.dirname, 'check-leaks.mjs'));

/* Structural deck markers only.
   Do NOT add case-study *titles* here. The public marketing pages and the resume
   legitimately name the same projects, so a prose pattern matches index.html /
   resume.html and turns this gate into a false positive that can never pass a full
   staging. A leak is pasted deck *markup*, not a project title.
   Removed 2026-12-02: "Scaling Global Compliance Infrastructure" (matched index.html),
   "Conversational AI" (matched index.html + resume/resume.html), and
   "Modernizing Enterprise Platforms" (same class of pattern, would collide the same way). */
const FORBIDDEN_SLIDE_PATTERNS = [
  '<article class="gated-presentation"',
  'deck-01-title',
];

const FORBIDDEN_PASSWORD_LITERALS = [
  'VALID_PASSWORDS',
  'carriemah2026',
  "'portfolio'",
  "'nda'",
];

// Precomputed SHA-256 hex digests of known/target passphrases (add hashes here without storing literals).
const FORBIDDEN_PASSWORD_HASHES = new Set([
  // sha256('carriemah2026')
  '219d825a5a57814ace41c1ff6778d682cddd0922152128ef6f75a14591da9f18',
  // sha256 of the live deck passphrase (added 2026-12-05 after it leaked into
  // resume/resume.html, which was published). Stored as a hash on purpose.
  '5e8b799790ff75567b4d7b2fa4daa78d972651f41b9352303524367f0b42346d',
]);

if (process.env.PORTFOLIO_PASSWORD) {
  FORBIDDEN_PASSWORD_HASHES.add(sha256Hex(process.env.PORTFOLIO_PASSWORD));
}

// --- Umami loader gate ---------------------------------------------------
// The tag must stay a data block (type="text/plain"): a real defer tag would be
// downloaded and executed before assets/js/analytics.js can check DNT, GPC or
// <html data-analytics-opt-out>. See the loader in assets/js/analytics.js.
const UMAMI_SCRIPT_SRC = 'cloud.umami.is/script.js';
const UMAMI_GATE_ATTR = 'data-umami-gated';
const ANALYTICS_LOADER_PATTERN = /assets\/js\/analytics\.js/;
// portfolio.html is served under CSP `script-src 'self'`, which blocks the Umami
// host outright, so it loads the shared bridge without the Umami tag.
const UMAMI_TAG_EXEMPT_PAGES = new Set(['portfolio.html']);
const HTML_SKIP_DIRS = new Set(['.git', 'node_modules', '.references', '.agents']);

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function getStagedFiles() {
  try {
    const out = execSync('git diff --cached --name-only --diff-filter=ACMR', {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function getTrackedFiles() {
  try {
    const out = execSync('git ls-files', {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

const TEXT_EXTENSIONS = new Set([
  '.html', '.htm', '.js', '.mjs', '.cjs', '.json', '.css', '.md', '.txt',
  '.xml', '.svg', '.yml', '.yaml', '.sh',
]);

function findMapFiles(dir, results = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git' || entry.name === 'node_modules') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findMapFiles(fullPath, results);
    } else if (entry.isFile() && entry.name.endsWith('.map')) {
      results.push(path.relative(repoRoot, fullPath));
    }
  }
  return results;
}

function findHtmlFiles(dir, results = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (HTML_SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findHtmlFiles(fullPath, results);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      results.push(path.relative(repoRoot, fullPath));
    }
  }
  return results;
}

function extractCandidateTokens(content) {
  const tokens = new Set();

  // Individual word/delimiter-separated tokens
  const splitTokens = content.match(/[^\s"'`<>=,;(){}[\]]+/g) || [];
  for (const token of splitTokens) {
    if (token.length >= 4) {
      tokens.add(token);
    }
  }

  // Quoted string literals (supports passphrases containing spaces)
  const quotedRegex = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
  let match;
  while ((match = quotedRegex.exec(content)) !== null) {
    if (match[2].length >= 4) {
      tokens.add(match[2]);
    }
  }

  return tokens;
}

const findings = [];

// 1. Check workspace and staged files for .map source maps
for (const mapFile of findMapFiles(repoRoot)) {
  findings.push(`Source map file present in workspace: ${mapFile}`);
}

const stagedFiles = getStagedFiles();
for (const staged of stagedFiles) {
  if (staged.endsWith('.map')) {
    findings.push(`Source map file is git-staged: ${staged}`);
  }
}

// 2. Build deduplicated list of files to scan for plaintext leaks
// Scan every tracked text file, not just staged ones: a passphrase that was
// committed in an earlier push is still published, and staging-only scanning
// would never see it again. (This is how the 2026-12-04 resume leak shipped.)
const trackedTextFiles = getTrackedFiles().filter((rel) =>
  TEXT_EXTENSIONS.has(path.extname(rel).toLowerCase()),
);

const filesToScan = new Set(['portfolio.html', 'script.js', ...stagedFiles, ...trackedTextFiles]);
filesToScan.delete(selfRelPath);

for (const relPath of filesToScan) {
  const absPath = path.resolve(repoRoot, relPath);
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    continue;
  }

  const content = fs.readFileSync(absPath, 'utf8');

  for (const pattern of FORBIDDEN_SLIDE_PATTERNS) {
    if (content.includes(pattern)) {
      findings.push(`Plaintext slide copy leak in ${relPath}: matched "${pattern}"`);
    }
  }

  for (const literal of FORBIDDEN_PASSWORD_LITERALS) {
    if (content.includes(literal)) {
      findings.push(`Plaintext password/credential leak in ${relPath}: matched ${literal}`);
    }
  }

  if (FORBIDDEN_PASSWORD_HASHES.size > 0) {
    for (const token of extractCandidateTokens(content)) {
      if (FORBIDDEN_PASSWORD_HASHES.has(sha256Hex(token))) {
        findings.push(`Hashed password match detected in ${relPath} (token length ${token.length})`);
      }
    }
  }
}

// 3. Umami Cloud loader must stay gated on every page that ships it
const htmlFiles = findHtmlFiles(repoRoot);
const umamiPages = new Set();

for (const relPath of htmlFiles) {
  const content = fs.readFileSync(path.resolve(repoRoot, relPath), 'utf8');
  const scriptTags = content.match(/<script\b[^>]*>/gi) || [];
  const umamiTags = scriptTags.filter((tag) => tag.includes(UMAMI_SCRIPT_SRC));

  for (const tag of umamiTags) {
    umamiPages.add(relPath);
    if (!/type\s*=\s*["']text\/plain["']/i.test(tag)) {
      findings.push(
        `Ungated Umami tag in ${relPath}: needs type="text/plain" so the script is never ` +
          'downloaded before the DNT / GPC / opt-out guards in assets/js/analytics.js run',
      );
    }
    if (!tag.includes(UMAMI_GATE_ATTR)) {
      findings.push(`Umami tag in ${relPath} is missing ${UMAMI_GATE_ATTR}, so assets/js/analytics.js cannot promote it`);
    }
    if (!/data-website-id\s*=\s*["'][^"']+["']/i.test(tag)) {
      findings.push(`Umami tag in ${relPath} is missing data-website-id`);
    }
  }

  if (ANALYTICS_LOADER_PATTERN.test(content) && umamiTags.length === 0 && !UMAMI_TAG_EXEMPT_PAGES.has(relPath)) {
    findings.push(`${relPath} loads assets/js/analytics.js but has no gated Umami tag`);
  }
}

// 4. The bridge itself must still implement the gate and no private collector
const analyticsPath = path.join(repoRoot, 'assets/js/analytics.js');
if (fs.existsSync(analyticsPath)) {
  const analyticsSource = fs.readFileSync(analyticsPath, 'utf8');
  if (umamiPages.size > 0 && !analyticsSource.includes(UMAMI_GATE_ATTR)) {
    findings.push(`assets/js/analytics.js no longer references ${UMAMI_GATE_ATTR}: gated Umami tags would never load`);
  }
  if (analyticsSource.includes('/api/analytics/collect')) {
    findings.push('assets/js/analytics.js still targets /api/analytics/collect; analytics must go through window.umami.track()');
  }
  if (/navigator\.sendBeacon|keepalive\s*:/.test(analyticsSource)) {
    findings.push('assets/js/analytics.js reintroduced a sendBeacon / keepalive transport queue');
  }
}

if (findings.length > 0) {
  console.error('[check-leaks] FAIL — potential leaks detected:');
  for (const finding of findings) {
    console.error(`  - ${finding}`);
  }
  process.exit(1);
}

console.log(
  `[check-leaks] PASS — scanned ${filesToScan.size} file(s) for leaks, ` +
    `${htmlFiles.length} .html file(s) for the Umami gate (${umamiPages.size} gated), no .map files found.`,
);
