import {
  RESEARCH_BASE_PATH,
  RESEARCH_BRANCH,
  RESEARCH_GITHUB_WEB_URL,
  RESEARCH_RAW_BASE_URL,
  RESEARCH_REPO,
  RESEARCH_TREE_API_URL,
} from './config';
import {
  computeReadingTime,
  extractHeadings,
  parseFrontmatter,
  slugifyHeading,
  stripMarkdownForSearch,
  titleFromSlug,
} from './parser';

const TREE_CACHE_KEY = `exe_bot_research_tree_v1_${RESEARCH_REPO}_${RESEARCH_BRANCH}_${RESEARCH_BASE_PATH}`;
const DOC_CACHE_PREFIX = `exe_bot_research_doc_v1_${RESEARCH_REPO}_${RESEARCH_BRANCH}_`;
const TREE_CACHE_TTL_MS = 5 * 60 * 1000;

const memoryBodyCache = new Map();

function encodePathSegments(relPath) {
  return String(relPath)
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function getDirPath(relPath) {
  const parts = String(relPath || '')
    .split('/')
    .filter(Boolean);
  if (parts.length <= 1) return '';
  return parts.slice(0, -1).join('/');
}

function buildRawFileUrl(relPath, cacheBust = false) {
  const base = `${RESEARCH_RAW_BASE_URL}/${encodePathSegments(relPath)}`;
  return cacheBust ? `${base}?t=${Date.now()}` : base;
}

function deriveSlugFromPath(relPath, usedSlugs) {
  const withoutExt = String(relPath).replace(/\.md$/i, '');
  const segments = withoutExt.split('/').filter(Boolean);
  const baseName = segments[segments.length - 1] || 'untitled';
  let candidate = baseName;
  if (usedSlugs.has(candidate) && segments.length > 1) {
    candidate = segments.join('--');
  }
  let suffix = 2;
  let unique = candidate;
  while (usedSlugs.has(unique)) {
    unique = `${candidate}-${suffix}`;
    suffix += 1;
  }
  usedSlugs.add(unique);
  return unique;
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) {
    return tags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof tags === 'string') {
    return tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function hydrateFromRawMarkdown(post, rawMarkdown) {
  const { data, body } = parseFrontmatter(rawMarkdown);
  const title = data.title || post.title || titleFromSlug(post.slug);
  const category = data.category || post.category || 'General';
  const date = data.date || post.date || '';
  const summary = data.summary || post.summary || '';
  const tags = data.tags ? normalizeTags(data.tags) : post.tags || [];
  const order =
    typeof data.order === 'number' && Number.isFinite(data.order)
      ? data.order
      : typeof post.order === 'number'
        ? post.order
        : 999;

  return {
    ...post,
    title,
    category,
    date,
    summary,
    tags,
    order,
    body,
    headings: extractHeadings(body),
    readingTime: computeReadingTime(body),
    plainText: stripMarkdownForSearch(body),
    loaded: true,
  };
}

function readSessionDoc(relPath) {
  if (memoryBodyCache.has(relPath)) {
    return memoryBodyCache.get(relPath);
  }
  try {
    const cached = window.sessionStorage.getItem(
      `${DOC_CACHE_PREFIX}${relPath}`,
    );
    if (cached !== null) {
      memoryBodyCache.set(relPath, cached);
      return cached;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeSessionDoc(relPath, rawMarkdown) {
  memoryBodyCache.set(relPath, rawMarkdown);
  try {
    window.sessionStorage.setItem(`${DOC_CACHE_PREFIX}${relPath}`, rawMarkdown);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearResearchCaches() {
  memoryBodyCache.clear();
  try {
    window.localStorage.removeItem(TREE_CACHE_KEY);
    const keysToRemove = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key && key.startsWith(DOC_CACHE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

const rawLocalModules = import.meta.glob('./posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const LOCAL_SEED_POSTS = Object.entries(rawLocalModules).map(
  ([modulePath, rawContent]) => {
    const fileName = modulePath.split('/').pop() || 'note.md';
    const slug = fileName.replace(/\.md$/i, '');
    const basePost = {
      slug,
      path: `posts/${fileName}`,
      dirPath: 'posts',
      rawUrl: '',
      source: 'local',
      title: titleFromSlug(slug),
      category: 'General',
      date: '',
      summary: '',
      tags: [],
      order: 999,
    };
    return hydrateFromRawMarkdown(basePost, rawContent);
  },
);

export function sortPosts(posts = []) {
  return [...posts].sort((a, b) => {
    const orderA = typeof a.order === 'number' ? a.order : 999;
    const orderB = typeof b.order === 'number' ? b.order : 999;
    if (orderA !== orderB) return orderA - orderB;

    const dateA = a.date || '';
    const dateB = b.date || '';
    if (dateA !== dateB) return dateB.localeCompare(dateA);

    return (a.title || a.slug).localeCompare(b.title || b.slug);
  });
}

export function groupPostsByCategory(posts = []) {
  const sorted = sortPosts(posts);
  const categoryMap = new Map();

  sorted.forEach((post) => {
    const category = post.category || 'General';
    if (!categoryMap.has(category)) {
      categoryMap.set(category, []);
    }
    categoryMap.get(category).push(post);
  });

  return Array.from(categoryMap.entries())
    .sort(([nameA], [nameB]) => nameA.localeCompare(nameB))
    .map(([name, items]) => ({ name, posts: items }));
}

export function getLocalSeedPosts() {
  return sortPosts(LOCAL_SEED_POSTS);
}

function buildRemotePostStub(entry, usedSlugs, forceRefresh) {
  const isString = typeof entry === 'string';
  const rawPath = (isString ? entry : entry.path || `${entry.slug}.md`).replace(
    /^\/+/,
    '',
  );
  const slug =
    !isString && entry.slug
      ? String(entry.slug)
      : deriveSlugFromPath(rawPath, usedSlugs);
  const dirPath = getDirPath(rawPath);
  const folderCategory = dirPath ? dirPath.split('/')[0] : 'General';

  const stub = {
    slug,
    path: rawPath,
    dirPath,
    rawUrl: buildRawFileUrl(rawPath, false),
    source: 'remote',
    title: (!isString && entry.title) || titleFromSlug(slug),
    category: (!isString && entry.category) || folderCategory || 'General',
    date: (!isString && entry.date) || '',
    summary: (!isString && entry.summary) || '',
    tags: !isString ? normalizeTags(entry.tags) : [],
    order:
      !isString &&
      typeof entry.order === 'number' &&
      Number.isFinite(entry.order)
        ? entry.order
        : 999,
    body: '',
    headings: [],
    readingTime: !isString && entry.readingTime ? entry.readingTime : null,
    plainText: '',
    loaded: false,
  };

  if (!isString && typeof entry.body === 'string') {
    return hydrateFromRawMarkdown(stub, entry.body);
  }

  if (!forceRefresh) {
    const cachedRaw = readSessionDoc(rawPath);
    if (cachedRaw !== null) {
      return hydrateFromRawMarkdown(stub, cachedRaw);
    }
  }

  return stub;
}

async function tryFetchManifest(forceRefresh) {
  const url = buildRawFileUrl('index.json', forceRefresh);
  const response = await fetch(url, {
    cache: forceRefresh ? 'no-store' : 'default',
  });
  if (!response.ok) return null;
  const payload = await response.json();
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.posts)
      ? payload.posts
      : null;
  if (!list) return null;

  const usedSlugs = new Set();
  const posts = list
    .filter(
      (item) =>
        (typeof item === 'string' || item?.path || item?.slug) &&
        (typeof item === 'string' || item?.published !== false),
    )
    .map((item) => buildRemotePostStub(item, usedSlugs, forceRefresh));

  return sortPosts(posts);
}

async function tryFetchTree(forceRefresh) {
  let treeItems = null;

  if (!forceRefresh) {
    try {
      const cached = window.localStorage.getItem(TREE_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (
          parsed &&
          Array.isArray(parsed.tree) &&
          Date.now() - parsed.timestamp < TREE_CACHE_TTL_MS
        ) {
          treeItems = parsed.tree;
        }
      }
    } catch {
      // Ignore invalid cache
    }
  }

  if (!treeItems) {
    const response = await fetch(RESEARCH_TREE_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: forceRefresh ? 'no-store' : 'default',
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data?.tree)) return null;
    treeItems = data.tree;
    try {
      window.localStorage.setItem(
        TREE_CACHE_KEY,
        JSON.stringify({ timestamp: Date.now(), tree: treeItems }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  const prefix = RESEARCH_BASE_PATH ? `${RESEARCH_BASE_PATH}/` : '';
  const mdBlobs = treeItems.filter((item) => {
    if (item?.type !== 'blob' || typeof item.path !== 'string') return false;
    if (prefix && !item.path.startsWith(prefix)) return false;
    const relPath = prefix ? item.path.slice(prefix.length) : item.path;
    if (!/\.md$/i.test(relPath)) return false;
    const fileName = relPath.split('/').pop() || '';
    if (fileName.toLowerCase() === 'readme.md') return false;
    return true;
  });

  const usedSlugs = new Set();
  const posts = mdBlobs.map((item) => {
    const relPath = prefix ? item.path.slice(prefix.length) : item.path;
    return buildRemotePostStub({ path: relPath }, usedSlugs, forceRefresh);
  });

  return sortPosts(posts);
}

export async function discoverPosts({ forceRefresh = false } = {}) {
  if (forceRefresh) {
    clearResearchCaches();
  }

  try {
    const manifestPosts = await tryFetchManifest(forceRefresh);
    if (Array.isArray(manifestPosts)) {
      return {
        posts: manifestPosts,
        source: 'manifest',
        repo: RESEARCH_REPO,
        branch: RESEARCH_BRANCH,
        webUrl: RESEARCH_GITHUB_WEB_URL,
      };
    }
  } catch {
    // Fall through to GitHub Tree API
  }

  try {
    const treePosts = await tryFetchTree(forceRefresh);
    if (treePosts && treePosts.length > 0) {
      return {
        posts: treePosts,
        source: 'github-tree',
        repo: RESEARCH_REPO,
        branch: RESEARCH_BRANCH,
        webUrl: RESEARCH_GITHUB_WEB_URL,
      };
    }
  } catch {
    // Fall through to local seed posts
  }

  return {
    posts: getLocalSeedPosts(),
    source: 'local-fallback',
    repo: RESEARCH_REPO,
    branch: RESEARCH_BRANCH,
    webUrl: RESEARCH_GITHUB_WEB_URL,
  };
}

export async function fetchPostBody(post, { forceRefresh = false } = {}) {
  if (!post) return null;
  if (post.source === 'local') {
    return post;
  }

  if (!forceRefresh) {
    if (post.loaded && post.body) {
      return post;
    }
    const cachedRaw = readSessionDoc(post.path);
    if (cachedRaw !== null) {
      return hydrateFromRawMarkdown(post, cachedRaw);
    }
  }

  const url = buildRawFileUrl(post.path, forceRefresh);
  const response = await fetch(url, {
    cache: forceRefresh ? 'no-store' : 'default',
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${post.path} (${response.status})`);
  }

  const rawMarkdown = await response.text();
  writeSessionDoc(post.path, rawMarkdown);
  return hydrateFromRawMarkdown(post, rawMarkdown);
}

export async function prefetchAllPostBodies(
  posts = [],
  onPostUpdated,
  { concurrency = 4 } = {},
) {
  const queue = posts.filter((p) => p.source === 'remote' && !p.loaded);
  if (queue.length === 0) return;

  let cursor = 0;
  async function worker() {
    while (cursor < queue.length) {
      const idx = cursor;
      cursor += 1;
      const target = queue[idx];
      try {
        const updated = await fetchPostBody(target);
        if (updated && onPostUpdated) {
          onPostUpdated(updated);
        }
      } catch {
        // Ignore individual background prefetch errors
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, queue.length) },
    () => worker(),
  );
  await Promise.all(workers);
}

export function resolveResearchAssetUrl(rawUrl, post) {
  if (!rawUrl) return rawUrl;
  const trimmed = String(rawUrl).trim();
  if (
    /^(https?:|data:|mailto:|tel:|#|\/)/i.test(trimmed) ||
    !post ||
    post.source !== 'remote'
  ) {
    return trimmed;
  }

  const dirPrefix = post.dirPath ? `${encodePathSegments(post.dirPath)}/` : '';
  const baseUrl = `${RESEARCH_RAW_BASE_URL}/${dirPrefix}`;
  try {
    return new URL(trimmed, baseUrl).href;
  } catch {
    return trimmed;
  }
}

export function resolveRelativeDocSlug(href, currentPost, allPosts = []) {
  if (!href || /^(https?:|mailto:|tel:|#)/i.test(href)) return null;

  const cleanHref = href.split('#')[0].split('?')[0].trim();
  if (!cleanHref) return null;

  // Handle /research/<slug> links
  if (cleanHref.startsWith('/research/')) {
    return cleanHref.replace(/^\/research\//, '').replace(/\/+$/, '');
  }

  if (!/\.md$/i.test(cleanHref)) return null;

  const baseDir = currentPost?.dirPath ? `${currentPost.dirPath}/` : '';
  let resolvedPath = cleanHref;
  try {
    const resolved = new URL(cleanHref, `https://local.invalid/${baseDir}`);
    resolvedPath = resolved.pathname.replace(/^\/+/, '');
  } catch {
    resolvedPath = cleanHref.replace(/^\.\//, '');
  }

  const matchByPath = allPosts.find(
    (p) => p.path.toLowerCase() === resolvedPath.toLowerCase(),
  );
  if (matchByPath) return matchByPath.slug;

  const targetSlug = resolvedPath
    .split('/')
    .pop()
    .replace(/\.md$/i, '')
    .toLowerCase();
  const matchBySlug = allPosts.find((p) => p.slug.toLowerCase() === targetSlug);
  return matchBySlug ? matchBySlug.slug : null;
}

export {
  RESEARCH_BRANCH,
  RESEARCH_GITHUB_WEB_URL,
  RESEARCH_RAW_BASE_URL,
  RESEARCH_REPO,
  slugifyHeading,
};
