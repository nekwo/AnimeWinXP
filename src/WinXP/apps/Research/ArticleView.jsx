import React, { memo, useMemo, useRef } from 'react';
import styled from 'styled-components';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

import {
  resolveRelativeDocSlug,
  resolveResearchAssetUrl,
  slugifyHeading,
} from '../../../research';

function escapeCurrencyDollars(markdown = '') {
  // Split out fenced code blocks and $$...$$ display math so we never touch them
  const parts = String(markdown).split(/(```[\s\S]*?```|\$\$[\s\S]*?\$\$)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part;
      // Escape unescaped currency like $0.25, $91.25, $1/day, $100
      return part.replace(
        /(^|[^\\$])\$(\d[\d,]*(?:\.\d+)?)(?!\$)/g,
        (_, prefix, num) => `${prefix}\\$${num}`,
      );
    })
    .join('');
}

function extractTextbookIntro(markdown = '') {
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i += 1;

  if (i >= lines.length || !lines[i].startsWith('# ')) {
    return {
      title: null,
      subtitle: null,
      badge: null,
      deck: null,
      body: markdown,
    };
  }

  const title = lines[i].slice(2).trim();
  i += 1;

  let subtitle = null;
  let badge = null;
  let deck = null;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }
    if (!subtitle && trimmed.startsWith('## ')) {
      subtitle = trimmed.slice(3).trim();
      i += 1;
      continue;
    }
    if (
      !badge &&
      trimmed.startsWith('**') &&
      trimmed.endsWith('**') &&
      trimmed.length > 4
    ) {
      badge = trimmed.slice(2, -2).trim();
      i += 1;
      continue;
    }
    if (
      !deck &&
      trimmed.startsWith('*') &&
      trimmed.endsWith('*') &&
      !trimmed.startsWith('**') &&
      trimmed.length > 2
    ) {
      deck = trimmed.slice(1, -1).trim();
      i += 1;
      continue;
    }
    if (/^[-*_]{3,}$/.test(trimmed)) {
      i += 1;
      break;
    }
    break;
  }

  return {
    title,
    subtitle,
    badge,
    deck,
    body: lines.slice(i).join('\n'),
  };
}

function parseCalloutChildren(children) {
  const arr = React.Children.toArray(children).filter(
    (child) => !(typeof child === 'string' && !child.trim()),
  );
  if (arr.length === 0) return null;

  const first = arr[0];
  if (!React.isValidElement(first) || first.type !== 'p') return null;

  const pChildren = React.Children.toArray(first.props.children);
  if (pChildren.length === 0) return null;

  const firstInline = pChildren[0];
  if (!React.isValidElement(firstInline) || firstInline.type !== 'strong') {
    return null;
  }

  const rawLabel = extractReactText(firstInline).trim();
  if (!rawLabel.endsWith(':')) return null;

  const label = rawLabel.slice(0, -1).trim();
  const restOfFirstP = pChildren.slice(1);
  if (restOfFirstP.length > 0 && typeof restOfFirstP[0] === 'string') {
    restOfFirstP[0] = restOfFirstP[0].replace(/^\s+/, '');
  }

  const bodyNodes = [
    restOfFirstP.length > 0 ? <p key="callout-p0">{restOfFirstP}</p> : null,
    ...arr.slice(1),
  ].filter(Boolean);

  const lower = label.toLowerCase();
  const variant =
    lower === 'core proposition' ||
    lower === 'core thesis' ||
    lower === 'abstract' ||
    lower === 'key takeaway'
      ? 'teal'
      : 'sage';

  return { label, bodyNodes, variant };
}

function extractReactText(node) {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return '';
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractReactText).join('');
  }
  if (React.isValidElement(node) && node.props) {
    return extractReactText(node.props.children);
  }
  return '';
}

export const PaperArticle = memo(function PaperArticle({
  post,
  allPosts = [],
  zoom = 100,
  onSelectSlug,
  onScrollToHeading,
  onNavigateIndex,
}) {
  const onSelectSlugRef = useRef(onSelectSlug);
  const onScrollToHeadingRef = useRef(onScrollToHeading);
  onSelectSlugRef.current = onSelectSlug;
  onScrollToHeadingRef.current = onScrollToHeading;

  const intro = useMemo(
    () => extractTextbookIntro(post.body || ''),
    [post.body],
  );

  const displayTitle = intro.title || post.title;
  const displaySubtitle = intro.subtitle || null;
  const displayBadge =
    intro.badge ||
    [post.category, post.date].filter(Boolean).join(' • ').toUpperCase();
  const displayDeck = intro.deck || post.summary || '';
  const runningHeader = displaySubtitle
    ? `${displayTitle} / ${displaySubtitle}`.toUpperCase()
    : displayTitle.toUpperCase();

  const renderedMarkdown = useMemo(() => {
    const usedIds = new Map();

    function allocateHeadingId(children) {
      const base = slugifyHeading(extractReactText(children));
      const count = usedIds.get(base) || 0;
      usedIds.set(base, count + 1);
      return count === 0 ? base : `${base}-${count + 1}`;
    }

    const components = {
      h1: ({ children, ...props }) => {
        const text = extractReactText(children).trim();
        const isPartBanner = /^PART\s+/i.test(text);
        const id = allocateHeadingId(children);
        return (
          <h1
            id={id}
            className={isPartBanner ? 'paper__part-banner' : undefined}
            {...props}
          >
            {children}
          </h1>
        );
      },
      h2: ({ children, ...props }) => {
        const id = allocateHeadingId(children);
        return (
          <h2 id={id} {...props}>
            {children}
          </h2>
        );
      },
      h3: ({ children, ...props }) => {
        const id = allocateHeadingId(children);
        return (
          <h3 id={id} {...props}>
            {children}
          </h3>
        );
      },
      blockquote: ({ children, ...props }) => {
        const callout = parseCalloutChildren(children);
        if (callout) {
          return (
            <aside
              className={`paper__callout paper__callout--${callout.variant}`}
            >
              <div className="paper__callout-title">{callout.label}</div>
              <div className="paper__callout-body">{callout.bodyNodes}</div>
            </aside>
          );
        }
        return <blockquote {...props}>{children}</blockquote>;
      },
      img: ({ src, alt, ...props }) => {
        const resolvedSrc = resolveResearchAssetUrl(src, post);
        return (
          <span className="paper__figure">
            <img src={resolvedSrc} alt={alt || ''} loading="lazy" {...props} />
            {alt && <span className="paper__figcaption">{alt}</span>}
          </span>
        );
      },
      a: ({ href, children, ...props }) => {
        if (href && href.startsWith('#')) {
          const targetId = href.slice(1);
          return (
            <a
              href={href}
              className="paper__anchor-link"
              onClick={(e) => {
                e.preventDefault();
                if (onScrollToHeadingRef.current) {
                  onScrollToHeadingRef.current(targetId);
                }
              }}
              {...props}
            >
              {children}
            </a>
          );
        }

        const internalSlug = resolveRelativeDocSlug(href, post, allPosts);
        if (internalSlug && onSelectSlugRef.current) {
          return (
            <a
              href={`/research/${internalSlug}`}
              onClick={(e) => {
                e.preventDefault();
                if (onSelectSlugRef.current) {
                  onSelectSlugRef.current(internalSlug);
                }
              }}
              {...props}
            >
              {children}
            </a>
          );
        }

        return (
          <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
            {children}
          </a>
        );
      },
      table: ({ children, ...props }) => (
        <div className="paper__table-wrap">
          <table {...props}>{children}</table>
        </div>
      ),
    };

    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={components}
      >
        {escapeCurrencyDollars(intro.body || '')}
      </ReactMarkdown>
    );
  }, [intro.body, post, allPosts]);

  return (
    <PaperSheet style={{ '--paper-zoom': zoom / 100 }}>
      <header className="paper__header">
        <div className="paper__running-bar">
          {onNavigateIndex ? (
            <button
              type="button"
              className="paper__index-crumb"
              onClick={onNavigateIndex}
            >
              ← All Papers
            </button>
          ) : (
            <span />
          )}
          <span className="paper__running-head">{runningHeader}</span>
        </div>

        {displayBadge && <div className="paper__badge">{displayBadge}</div>}

        <h1 className="paper__title">{displayTitle}</h1>

        {displaySubtitle && (
          <div className="paper__subtitle">{displaySubtitle}</div>
        )}

        <div className="paper__gold-bar" />

        {displayDeck && <p className="paper__deck">{displayDeck}</p>}

        {post.tags && post.tags.length > 0 && (
          <div className="paper__tags">
            {post.tags.map((tag) => (
              <span key={tag} className="paper__tag">
                #{tag}
              </span>
            ))}
            {post.readingTime && (
              <span className="paper__meta-read">
                {post.readingTime} min read
              </span>
            )}
          </div>
        )}
      </header>

      <div className="paper__body">{renderedMarkdown}</div>
    </PaperSheet>
  );
});

function ArticleView({
  post,
  allPosts,
  loading,
  error,
  zoom,
  onRetry,
  onSelectSlug,
  onScrollToHeading,
  onNavigateIndex,
}) {
  if (loading && (!post || !post.loaded)) {
    return (
      <StateContainer>
        <div className="state-box">
          <div className="state-box__title">Loading Research Document...</div>
          <div className="state-box__desc">
            Fetching Markdown from GitHub Raw CDN...
          </div>
        </div>
      </StateContainer>
    );
  }

  if (error) {
    return (
      <StateContainer>
        <div className="state-box state-box--error">
          <div className="state-box__title">Unable to Load Document</div>
          <div className="state-box__desc">{error}</div>
          <div className="state-box__actions">
            {onRetry && (
              <button type="button" className="xp-btn" onClick={onRetry}>
                Retry
              </button>
            )}
            <button type="button" className="xp-btn" onClick={onNavigateIndex}>
              Research Index
            </button>
          </div>
        </div>
      </StateContainer>
    );
  }

  if (!post) {
    return (
      <StateContainer>
        <div className="state-box">
          <div className="state-box__title">Document Not Found</div>
          <div className="state-box__desc">
            The requested research note does not exist in this repository.
          </div>
          <div className="state-box__actions">
            <button type="button" className="xp-btn" onClick={onNavigateIndex}>
              Return to Research Index
            </button>
          </div>
        </div>
      </StateContainer>
    );
  }

  return (
    <PaperArticle
      post={post}
      allPosts={allPosts}
      zoom={zoom}
      onSelectSlug={onSelectSlug}
      onScrollToHeading={onScrollToHeading}
      onNavigateIndex={onNavigateIndex}
    />
  );
}

const StateContainer = styled.div`
  padding: 40px 24px;
  display: flex;
  justify-content: center;
  &,
  & * {
    user-select: text;
    -webkit-user-select: text;
  }
  .state-box {
    max-width: 460px;
    width: 100%;
    background: #fcfcfa;
    border: 1px solid #c9c7ba;
    border-radius: 3px;
    padding: 20px 22px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    font-family: Tahoma, 'Noto Sans', sans-serif;
  }
  .state-box--error {
    border-color: #d68b8b;
    background: #fff9f9;
  }
  .state-box__title {
    font-size: 13px;
    font-weight: 700;
    color: #003399;
    margin-bottom: 6px;
  }
  .state-box--error .state-box__title {
    color: #a61e1e;
  }
  .state-box__desc {
    font-size: 12px;
    color: #333;
    line-height: 1.5;
  }
  .state-box__actions {
    margin-top: 14px;
    display: flex;
    gap: 8px;
  }
  .xp-btn {
    font-family: Tahoma, sans-serif;
    font-size: 11px;
    padding: 4px 12px;
    background: linear-gradient(to bottom, #ffffff 0%, #ece9d8 100%);
    border: 1px solid #003c74;
    border-radius: 3px;
    cursor: pointer;
    color: #000;
    &:hover {
      box-shadow: inset 0 0 2px #e59700;
    }
    &:active {
      background: #dedad0;
    }
  }
`;

export const PaperSheet = styled.article`
  &,
  & * {
    user-select: text;
    -webkit-user-select: text;
  }

  box-sizing: border-box;
  color-scheme: only light;
  width: 100%;
  max-width: calc(860px * var(--paper-zoom, 1));
  margin: 0 auto;
  padding: calc(40px * var(--paper-zoom, 1)) calc(58px * var(--paper-zoom, 1))
    calc(64px * var(--paper-zoom, 1));
  background-color: #ffffff;
  border: 1px solid #cdc9bc;
  border-radius: 2px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
  color: #1f2937;
  font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif;
  font-size: calc(16.5px * var(--paper-zoom, 1));
  line-height: 1.72;

  @container (max-width: 920px) {
    max-width: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
    padding: 26px 28px 48px;
  }

  @media (max-width: 800px) {
    max-width: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
    padding: 18px 18px 40px;
  }

  @media print {
    max-width: none;
    border: none;
    box-shadow: none;
    padding: 0;
  }

  .paper__header {
    margin-bottom: 28px;
  }

  .paper__running-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 24px;
    font-family:
      'Segoe UI',
      system-ui,
      -apple-system,
      'Noto Sans',
      sans-serif;
  }

  .paper__index-crumb {
    font-family:
      'Segoe UI',
      system-ui,
      -apple-system,
      'Noto Sans',
      sans-serif;
    font-size: 11px;
    font-weight: 600;
    color: #168aad;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
    flex-shrink: 0;
    &:hover {
      text-decoration: underline;
    }
  }

  .paper__running-head {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #5b6472;
    text-align: right;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .paper__badge {
    font-family:
      'Segoe UI',
      system-ui,
      -apple-system,
      'Noto Sans',
      sans-serif;
    font-size: calc(11px * var(--paper-zoom, 1));
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #5b6472;
    margin-bottom: 10px;
  }

  .paper__title {
    font-family:
      'Segoe UI',
      system-ui,
      -apple-system,
      'Noto Sans',
      sans-serif;
    font-size: calc(34px * var(--paper-zoom, 1));
    line-height: 1.15;
    font-weight: 800;
    color: #14213d;
    margin: 0 0 8px;
    letter-spacing: -0.02em;
  }

  .paper__subtitle {
    font-family:
      'Segoe UI',
      system-ui,
      -apple-system,
      'Noto Sans',
      sans-serif;
    font-size: calc(20px * var(--paper-zoom, 1));
    line-height: 1.3;
    font-weight: 700;
    color: #168aad;
    margin: 0;
  }

  .paper__gold-bar {
    width: 190px;
    height: 4px;
    background: #e9c46a;
    border-radius: 1px;
    margin: 14px 0 22px;
  }

  .paper__deck {
    margin: 0 0 14px;
    font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif;
    font-size: calc(17px * var(--paper-zoom, 1));
    line-height: 1.65;
    color: #1f2937;
  }

  .paper__tags {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
  }

  .paper__tag {
    font-family:
      'Segoe UI',
      system-ui,
      -apple-system,
      'Noto Sans',
      sans-serif;
    font-size: 11px;
    font-weight: 600;
    color: #168aad;
    background: #eaf6f8;
    border: 1px solid #cbe6ec;
    padding: 1px 8px;
    border-radius: 2px;
  }

  .paper__meta-read {
    margin-left: auto;
    font-family:
      'Segoe UI',
      system-ui,
      -apple-system,
      'Noto Sans',
      sans-serif;
    font-size: 11px;
    color: #5b6472;
  }

  .paper__body {
    h1,
    h2,
    h3,
    h4 {
      font-family:
        'Segoe UI',
        system-ui,
        -apple-system,
        'Noto Sans',
        sans-serif;
      color: #14213d;
      line-height: 1.28;
      scroll-margin-top: 16px;
    }

    h1 {
      font-size: 1.55em;
      font-weight: 800;
      margin: 1.75em 0 0.65em;
      letter-spacing: -0.01em;
    }

    h1.paper__part-banner {
      background: #14213d;
      color: #ffffff;
      font-size: 1.05em;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      padding: 10px 16px;
      border-radius: 2px;
      margin: 2.1em 0 1em;
    }

    h2 {
      font-size: 1.38em;
      font-weight: 700;
      margin: 1.85em 0 0.6em;
      color: #14213d;
      letter-spacing: -0.01em;
    }

    h3 {
      font-size: 1.12em;
      font-weight: 700;
      margin: 1.45em 0 0.45em;
      color: #168aad;
    }

    p {
      margin: 0 0 1.05em;
    }

    strong {
      color: #14213d;
    }

    ul,
    ol {
      margin: 0 0 1.05em;
      padding-left: 1.55em;
    }

    li {
      margin-bottom: 0.4em;
    }

    a {
      color: #168aad;
      text-decoration: underline;
      text-decoration-thickness: 1.2px;
      text-underline-offset: 2px;
      &:hover {
        color: #14213d;
      }
      code {
        background: transparent;
        border: 0;
        padding: 0;
        color: #168aad;
        font-family:
          'Segoe UI',
          system-ui,
          -apple-system,
          'Noto Sans',
          sans-serif;
        font-weight: 700;
        font-size: 0.94em;
      }
    }

    .paper__callout {
      margin: 1.35em 0;
      padding: 15px 20px 14px;
      border-radius: 2px;
      font-style: normal;

      p:last-child {
        margin-bottom: 0;
      }
    }

    .paper__callout--teal {
      background: #eaf6f8;
      border-left: 4px solid #168aad;
      .paper__callout-title {
        color: #168aad;
      }
    }

    .paper__callout--sage {
      background: #f2f8f5;
      border-left: 4px solid #2a9d8f;
      .paper__callout-title {
        color: #2a9d8f;
      }
    }

    .paper__callout-title {
      font-family:
        'Segoe UI',
        system-ui,
        -apple-system,
        'Noto Sans',
        sans-serif;
      font-size: 0.92em;
      font-weight: 700;
      margin-bottom: 6px;
      line-height: 1.3;
    }

    .paper__callout-body {
      color: #1f2937;
      font-size: 0.96em;
      line-height: 1.65;
    }

    blockquote {
      margin: 1.35em 0;
      padding: 14px 18px;
      border-left: 4px solid #2a9d8f;
      background: #f2f8f5;
      color: #1f2937;
      border-radius: 2px;
      p:last-child {
        margin-bottom: 0;
      }
    }

    code {
      font-family: Consolas, 'Courier New', monospace;
      font-size: 0.87em;
      background: #f3f5f8;
      border: 1px solid #dde3ec;
      padding: 1px 5px;
      border-radius: 2px;
      color: #14213d;
    }

    pre {
      margin: 1.25em 0;
      padding: 14px 16px;
      background: #f5f7fa;
      border: 1px solid #d8e0ea;
      border-left: 4px solid #14213d;
      border-radius: 2px;
      overflow-x: auto;
      line-height: 1.5;
      code {
        background: transparent;
        border: 0;
        padding: 0;
        font-size: 0.85em;
        color: #14213d;
      }
    }

    .paper__table-wrap {
      overflow-x: auto;
      margin: 1.4em 0;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-family:
        'Segoe UI',
        system-ui,
        -apple-system,
        'Noto Sans',
        sans-serif;
      font-size: 0.86em;
      line-height: 1.5;
    }

    th,
    td {
      border: 1px solid #dce3ec;
      padding: 9px 12px;
      text-align: left;
      vertical-align: top;
    }

    th {
      background: #14213d;
      font-weight: 700;
      color: #ffffff;
      border-color: #14213d;
    }

    td {
      background: #ffffff;
      color: #1f2937;
    }

    tr:nth-child(even) td {
      background: #f8fafc;
    }

    hr {
      border: 0;
      border-top: 1px solid #e2e8f0;
      margin: 2em 0;
    }

    .paper__figure {
      display: block;
      margin: 1.5em 0;
      text-align: center;
      img {
        max-width: 100%;
        height: auto;
        border: 1px solid #dce3ec;
        border-radius: 2px;
      }
    }

    .paper__figcaption {
      display: block;
      margin-top: 7px;
      font-family:
        'Segoe UI',
        system-ui,
        -apple-system,
        'Noto Sans',
        sans-serif;
      font-size: 11.5px;
      color: #5b6472;
      font-style: italic;
    }

    .katex-display {
      overflow-x: auto;
      overflow-y: hidden;
      padding: 12px 16px;
      margin: 1.25em 0;
      background: #f5f7fa;
      border-left: 3px solid #14213d;
      border-radius: 2px;
    }
  }
`;

export default ArticleView;
