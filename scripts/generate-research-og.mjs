import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const LOCAL_POSTS_DIR = path.join(ROOT_DIR, 'src', 'research', 'posts');

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseSimpleFrontmatter(raw = '') {
  const normalized = String(raw).replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/);
    if (!kv) continue;
    data[kv[1].trim()] = unquote(kv[2]);
  }
  return data;
}

function titleFromSlug(slug = '') {
  return String(slug)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

async function loadEnvConfig() {
  const envVars = { ...process.env };
  try {
    const rawEnv = await fs.readFile(path.join(ROOT_DIR, '.env'), 'utf8');
    for (const line of rawEnv.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = unquote(trimmed.slice(idx + 1));
      if (!(key in envVars)) envVars[key] = val;
    }
  } catch {
    // No .env file or unreadable; defaults apply
  }

  const repo = envVars.VITE_RESEARCH_REPO || 'nekwo/research';
  const branch = envVars.VITE_RESEARCH_BRANCH || 'main';
  const basePath = (envVars.VITE_RESEARCH_PATH || '').replace(/^\/+|\/+$/g, '');
  const rawBaseUrl = `https://raw.githubusercontent.com/${repo}/${branch}${
    basePath ? `/${basePath}` : ''
  }`;
  return { repo, branch, basePath, rawBaseUrl };
}

async function fetchWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getRemoteManifestPosts(rawBaseUrl) {
  try {
    const res = await fetchWithTimeout(`${rawBaseUrl}/index.json`);
    if (!res.ok) return null;
    const payload = await res.json();
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.posts)
        ? payload.posts
        : null;
    if (!list || list.length === 0) return null;

    const posts = [];
    for (const item of list) {
      const isStr = typeof item === 'string';
      if (!isStr && item?.published === false) continue;
      const relPath = (isStr ? item : item.path || `${item.slug}.md`).replace(
        /^\/+/,
        '',
      );
      const slug =
        !isStr && item.slug
          ? String(item.slug)
          : relPath.split('/').pop().replace(/\.md$/i, '');

      let title = (!isStr && item.title) || '';
      let summary = (!isStr && item.summary) || '';

      if (!title || !summary) {
        try {
          const encoded = relPath
            .split('/')
            .filter(Boolean)
            .map(encodeURIComponent)
            .join('/');
          const mdRes = await fetchWithTimeout(
            `${rawBaseUrl}/${encoded}`,
            3500,
          );
          if (mdRes.ok) {
            const fm = parseSimpleFrontmatter(await mdRes.text());
            title = title || fm.title || '';
            summary = summary || fm.summary || '';
          }
        } catch {
          // Ignore individual fetch errors
        }
      }

      posts.push({
        slug,
        title: title || titleFromSlug(slug),
        summary:
          summary ||
          `Research paper "${title || titleFromSlug(slug)}" on exe.bot.`,
      });
    }
    return posts;
  } catch {
    return null;
  }
}

async function getLocalSeedPosts() {
  try {
    const entries = await fs.readdir(LOCAL_POSTS_DIR, { withFileTypes: true });
    const posts = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      const slug = entry.name.replace(/\.md$/i, '');
      const raw = await fs.readFile(
        path.join(LOCAL_POSTS_DIR, entry.name),
        'utf8',
      );
      const fm = parseSimpleFrontmatter(raw);
      const title = fm.title || titleFromSlug(slug);
      posts.push({
        slug,
        title,
        summary: fm.summary || `Research note "${title}" on exe.bot.`,
      });
    }
    return posts;
  } catch {
    return [];
  }
}

function injectMetaTags(baseHtml, { title, description, url, type }) {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeUrl = escapeHtml(url);
  const safeType = escapeHtml(type);

  // Strip existing title / description / og:title / og:description tags from baseHtml
  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(
      /<meta\s+[^>]*name=["'](?:description|og:title|og:description)["'][^>]*>/gi,
      '',
    )
    .replace(
      /<meta\s+[^>]*property=["'](?:og:title|og:description|og:type|og:url)["'][^>]*>/gi,
      '',
    );

  const ogBlock = [
    `<title>${safeTitle}</title>`,
    `<meta name="description" content="${safeDesc}" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:type" content="${safeType}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  ].join('\n    ');

  return html.replace('</head>', `    ${ogBlock}\n  </head>`);
}

async function main() {
  const indexHtmlPath = path.join(DIST_DIR, 'index.html');
  const baseHtml = await fs.readFile(indexHtmlPath, 'utf8');
  const { rawBaseUrl } = await loadEnvConfig();

  const researchDir = path.join(DIST_DIR, 'research');
  await fs.mkdir(researchDir, { recursive: true });

  const indexPageHtml = injectMetaTags(baseHtml, {
    title: 'Research — exe.bot',
    description:
      'Technical notes, mechanism design drafts, and systems research hosted in Windows XP on exe.bot.',
    url: 'https://exe.bot/research',
    type: 'website',
  });
  await fs.writeFile(
    path.join(researchDir, 'index.html'),
    indexPageHtml,
    'utf8',
  );

  const remotePosts = await getRemoteManifestPosts(rawBaseUrl);
  const localPosts = await getLocalSeedPosts();
  const postsToEmit =
    remotePosts && remotePosts.length > 0 ? remotePosts : localPosts;

  for (const post of postsToEmit) {
    const slugDir = path.join(researchDir, post.slug);
    await fs.mkdir(slugDir, { recursive: true });
    const postHtml = injectMetaTags(baseHtml, {
      title: `${post.title} — exe.bot`,
      description: post.summary,
      url: `https://exe.bot/research/${encodeURIComponent(post.slug)}`,
      type: 'article',
    });
    await fs.writeFile(path.join(slugDir, 'index.html'), postHtml, 'utf8');
  }

  console.log(
    `[generate-research-og] Emitted dist/research/index.html + ${postsToEmit.length} paper preview(s) (${remotePosts ? 'remote manifest' : 'local fallback'}).`,
  );
}

main().catch((err) => {
  console.error('[generate-research-og] Failed:', err);
  process.exit(1);
});
