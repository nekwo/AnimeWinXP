import React from 'react';
import styled from 'styled-components';
import documentIcon from 'assets/windowsIcons/308(16x16).png';
import folderIcon from 'assets/windowsIcons/318(16x16).png';

import { groupPostsByCategory } from '../../../research';

function ResearchIndex({
  posts,
  sourceInfo,
  loading,
  zoom = 100,
  onSelectSlug,
}) {
  const categories = groupPostsByCategory(posts);

  return (
    <IndexSheet style={{ '--paper-zoom': zoom / 100 }}>
      <header className="index__header">
        <div className="index__eyebrow">
          <span className="index__badge">exe.bot/research</span>
          {sourceInfo?.source === 'local-fallback' ? (
            <span className="index__source index__source--local">
              Local Seed Notes (GitHub fallback)
            </span>
          ) : (
            <a
              className="index__source"
              href={sourceInfo?.webUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              github.com/{sourceInfo?.repo}
            </a>
          )}
        </div>
        <h1 className="index__title">Research &amp; Working Notes</h1>
        <p className="index__subtitle">
          Technical notes, mechanism design drafts, and systems documentation.
          Select any document below or browse the tree on the left.
        </p>
      </header>

      {loading && posts.length === 0 ? (
        <div className="index__empty">
          Discovering papers from GitHub Raw CDN...
        </div>
      ) : categories.length === 0 ? (
        <div className="index__empty">No research notes found.</div>
      ) : (
        <div className="index__groups">
          {categories.map((group) => (
            <section key={group.name} className="index__group">
              <h2 className="index__group-title">
                <img src={folderIcon} alt="" className="index__group-icon" />
                <span>{group.name}</span>
                <span className="index__group-count">{group.posts.length}</span>
              </h2>
              <div className="index__cards">
                {group.posts.map((post) => (
                  <button
                    key={post.slug}
                    type="button"
                    className="index__card"
                    onClick={() => onSelectSlug(post.slug)}
                  >
                    <div className="index__card-top">
                      <img
                        src={documentIcon}
                        alt=""
                        className="index__card-icon"
                      />
                      <span className="index__card-title">{post.title}</span>
                    </div>
                    <div className="index__card-meta">
                      {post.date && <span>{post.date}</span>}
                      {post.readingTime && (
                        <span>{post.readingTime} min read</span>
                      )}
                      <span className="index__card-slug">/{post.slug}</span>
                    </div>
                    {post.summary && (
                      <p className="index__card-summary">{post.summary}</p>
                    )}
                    {post.tags && post.tags.length > 0 && (
                      <div className="index__card-tags">
                        {post.tags.map((tag) => (
                          <span key={tag} className="index__card-tag">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </IndexSheet>
  );
}

const IndexSheet = styled.div`
  &,
  & * {
    user-select: text;
    -webkit-user-select: text;
  }

  box-sizing: border-box;
  width: 100%;
  max-width: calc(860px * var(--paper-zoom, 1));
  margin: 0 auto;
  padding: calc(44px * var(--paper-zoom, 1)) calc(56px * var(--paper-zoom, 1))
    calc(60px * var(--paper-zoom, 1));
  background-color: #ffffff;
  border: 1px solid #cdc9bc;
  border-radius: 2px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
  color: #1a1a1a;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: calc(15px * var(--paper-zoom, 1));

  @container (max-width: 920px) {
    max-width: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
    padding: 28px 28px 48px;
  }

  @media (max-width: 800px) {
    max-width: none;
    border: none;
    border-radius: 0;
    box-shadow: none;
    padding: 20px 18px 40px;
  }

  @media print {
    max-width: none;
    border: none;
    box-shadow: none;
    padding: 0;
  }

  .index__header {
    border-bottom: 1px solid #d9d6cc;
    padding-bottom: 18px;
    margin-bottom: 24px;
  }

  .index__eyebrow {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
  }

  .index__badge {
    background: #eef3fc;
    color: #0c327d;
    border: 1px solid #bfd0f0;
    padding: 2px 7px;
    border-radius: 2px;
    font-weight: 700;
  }

  .index__source {
    color: #465066;
    background: #f5f5f2;
    border: 1px solid #dcdad0;
    padding: 2px 7px;
    border-radius: 2px;
    text-decoration: none;
    &:hover {
      border-color: #8aa8de;
      color: #0c327d;
    }
  }

  .index__source--local {
    color: #5c5132;
    background: #fdf9eb;
    border-color: #e4d6a8;
  }

  .index__title {
    font-size: calc(27px * var(--paper-zoom, 1));
    line-height: 1.24;
    margin: 0 0 8px;
    color: #111;
  }

  .index__subtitle {
    margin: 0;
    color: #444;
    line-height: 1.55;
    font-size: calc(15px * var(--paper-zoom, 1));
  }

  .index__empty {
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 12px;
    color: #555;
    padding: 16px;
    background: #faf9f5;
    border: 1px solid #e1dfd5;
    border-radius: 3px;
  }

  .index__groups {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .index__group-title {
    display: flex;
    align-items: center;
    gap: 7px;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 12px;
    font-weight: 700;
    color: #0c327d;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin: 0 0 10px;
    padding-bottom: 5px;
    border-bottom: 1px solid #e6e4dc;
  }

  .index__group-icon {
    width: 15px;
    height: 15px;
  }

  .index__group-count {
    margin-left: auto;
    font-size: 11px;
    color: #666;
    font-weight: 400;
  }

  .index__cards {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .index__card {
    text-align: left;
    background: #fcfcfa;
    border: 1px solid #dcdad0;
    border-radius: 3px;
    padding: 13px 15px;
    cursor: pointer;
    transition:
      border-color 0.12s ease,
      background-color 0.12s ease,
      box-shadow 0.12s ease;

    &:hover {
      background: #f5f8fe;
      border-color: #7da2e0;
      box-shadow: 0 1px 4px rgba(12, 50, 125, 0.08);
    }

    &:active {
      background: #ebf2fd;
    }
  }

  .index__card-top {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 4px;
  }

  .index__card-icon {
    width: 15px;
    height: 15px;
    flex-shrink: 0;
  }

  .index__card-title {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: calc(17px * var(--paper-zoom, 1));
    font-weight: 700;
    color: #112b5e;
    line-height: 1.3;
  }

  .index__card-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    color: #666;
    margin-bottom: 6px;
    padding-left: 22px;
  }

  .index__card-slug {
    color: #888;
    font-family: Consolas, 'Courier New', monospace;
  }

  .index__card-summary {
    margin: 0 0 8px;
    padding-left: 22px;
    font-size: calc(14px * var(--paper-zoom, 1));
    line-height: 1.52;
    color: #333;
  }

  .index__card-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    padding-left: 22px;
  }

  .index__card-tag {
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 10px;
    color: #465066;
    background: #eef1f6;
    border: 1px solid #dbe0ea;
    padding: 1px 6px;
    border-radius: 2px;
  }
`;

export default ResearchIndex;
