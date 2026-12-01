function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    const inner = trimmed.slice(1, -1);
    return trimmed.startsWith('"')
      ? inner.replace(/\\"/g, '"').replace(/\\n/g, '\n')
      : inner.replace(/\\'/g, "'");
  }
  return trimmed;
}

function parseInlineArray(rawValue) {
  const inner = rawValue.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let current = '';
  let quote = null;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (quote) {
      if (ch === '\\' && i + 1 < inner.length) {
        current += ch + inner[i + 1];
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === ',') {
      const cleaned = unquote(current);
      if (cleaned) items.push(cleaned);
      current = '';
    } else {
      current += ch;
    }
  }
  const tail = unquote(current);
  if (tail) items.push(tail);
  return items;
}

export function parseFrontmatter(rawMarkdown = '') {
  const normalized = String(rawMarkdown).replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
  if (!match) {
    return { data: {}, body: normalized };
  }

  const [, yamlBlock, body] = match;
  const data = {};
  const lines = yamlBlock.split('\n');
  let activeKey = null;
  let activeMode = null; // 'list' | 'block'

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (activeMode === 'list') {
      const listMatch = line.match(/^\s*-\s+(.*)$/);
      if (listMatch) {
        data[activeKey].push(unquote(listMatch[1]));
        continue;
      }
      if (!line.trim()) continue;
      activeKey = null;
      activeMode = null;
    }

    if (activeMode === 'block') {
      if (/^\s+/.test(line)) {
        data[activeKey] = data[activeKey]
          ? `${data[activeKey]} ${line.trim()}`
          : line.trim();
        continue;
      }
      if (!line.trim()) continue;
      activeKey = null;
      activeMode = null;
    }

    const kvMatch = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kvMatch) continue;

    const [, rawKey, rawVal] = kvMatch;
    const key = rawKey.trim();
    const val = rawVal.trim();

    if (!val) {
      data[key] = [];
      activeKey = key;
      activeMode = 'list';
      continue;
    }

    if (val === '|' || val === '>') {
      data[key] = '';
      activeKey = key;
      activeMode = 'block';
      continue;
    }

    if (val.startsWith('[') && val.endsWith(']')) {
      data[key] = parseInlineArray(val);
      continue;
    }

    if (key === 'order') {
      const num = Number(unquote(val));
      data[key] = Number.isFinite(num) ? num : 999;
      continue;
    }

    data[key] = unquote(val);
  }

  return { data, body };
}

export function cleanHeadingText(rawText = '') {
  return String(rawText)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .trim();
}

export function slugifyHeading(text = '') {
  const base = cleanHeadingText(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'section';
}

export function extractHeadings(markdownBody = '') {
  const lines = String(markdownBody).replace(/\r\n/g, '\n').split('\n');
  const headings = [];
  const usedIds = new Map();
  let inFence = false;
  let fenceChar = '';

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
      } else if (marker === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
      continue;
    }
    if (inFence) continue;

    const headingMatch = line.match(/^(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!headingMatch) continue;

    const level = headingMatch[1].length;
    const text = cleanHeadingText(headingMatch[2]);
    if (!text) continue;

    const baseId = slugifyHeading(text);
    const count = usedIds.get(baseId) || 0;
    usedIds.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

    headings.push({ id, level, text });
  }

  return headings;
}

export function computeReadingTime(markdownBody = '') {
  const stripped = String(markdownBody)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/[#>*_`[\]()]/g, ' ');
  const words = stripped.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function stripMarkdownForSearch(markdownBody = '') {
  return String(markdownBody)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function titleFromSlug(slug = '') {
  const base = String(slug).split('/').pop() || slug;
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}
