import React, { useMemo, useState } from 'react';
import styled from 'styled-components';

import folderIcon from 'assets/windowsIcons/318(16x16).png';
import docIcon from 'assets/windowsIcons/308(16x16).png';
import homeIcon from 'assets/windowsIcons/home.png';
import { groupPostsByCategory } from '../../../research';

function buildSnippet(post, query) {
  const haystack = post.plainText || post.summary || '';
  if (!haystack) return post.category || '';
  const lower = haystack.toLowerCase();
  const idx = lower.indexOf(query.toLowerCase());
  if (idx === -1) {
    return haystack.slice(0, 110) + (haystack.length > 110 ? '…' : '');
  }
  const start = Math.max(0, idx - 36);
  const end = Math.min(haystack.length, idx + query.length + 64);
  return `${start > 0 ? '…' : ''}${haystack.slice(start, end)}${
    end < haystack.length ? '…' : ''
  }`;
}

function Sidebar({
  width,
  activeTab,
  onChangeTab,
  posts,
  activeSlug,
  activePost,
  onSelectSlug,
  onSelectIndex,
  onScrollToHeading,
  searchQuery,
  onSearchQueryChange,
  onFocusSearch,
  prefetchingSearch,
}) {
  const [collapsedCategories, setCollapsedCategories] = useState({});
  const categories = useMemo(() => groupPostsByCategory(posts), [posts]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => {
      const fields = [
        post.title,
        post.summary,
        post.category,
        post.slug,
        ...(post.tags || []),
        post.plainText,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return fields.includes(q);
    });
  }, [posts, searchQuery]);

  function toggleCategory(name) {
    setCollapsedCategories((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  }

  function handleTabClick(tab) {
    onChangeTab(tab);
    if (tab === 'search' && onFocusSearch) {
      onFocusSearch();
    }
  }

  return (
    <SidebarWrap
      style={
        width ? { width: `${width}px`, minWidth: `${width}px` } : undefined
      }
    >
      <div className="sidebar__tabs" role="tablist">
        {[
          { id: 'contents', label: 'Contents' },
          { id: 'outline', label: 'Outline' },
          { id: 'search', label: 'Search' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`sidebar__tab ${
              activeTab === tab.id ? 'sidebar__tab--active' : ''
            }`}
            onClick={() => handleTabClick(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="sidebar__panel">
        {activeTab === 'contents' && (
          <div className="tree">
            <button
              type="button"
              className={`tree__item tree__item--root ${
                !activeSlug ? 'tree__item--active' : ''
              }`}
              onClick={onSelectIndex}
            >
              <img src={homeIcon} alt="" className="tree__icon" />
              <span className="tree__label">Research Index</span>
            </button>

            {categories.map((group) => {
              const isCollapsed = !!collapsedCategories[group.name];
              return (
                <div key={group.name} className="tree__group">
                  <button
                    type="button"
                    className="tree__folder"
                    onClick={() => toggleCategory(group.name)}
                  >
                    <span className="tree__caret">
                      {isCollapsed ? '▸' : '▾'}
                    </span>
                    <img src={folderIcon} alt="" className="tree__icon" />
                    <span className="tree__folder-name">{group.name}</span>
                  </button>
                  {!isCollapsed && (
                    <div className="tree__children">
                      {group.posts.map((post) => (
                        <button
                          key={post.slug}
                          type="button"
                          title={post.title}
                          className={`tree__item ${
                            activeSlug === post.slug ? 'tree__item--active' : ''
                          }`}
                          onClick={() => onSelectSlug(post.slug)}
                        >
                          <img src={docIcon} alt="" className="tree__icon" />
                          <span className="tree__label">{post.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'outline' && (
          <div className="outline">
            {!activePost ? (
              <div className="sidebar__hint">
                Open a paper from <strong>Contents</strong> to inspect its
                section outline.
              </div>
            ) : !activePost.loaded ? (
              <div className="sidebar__hint">Loading headings...</div>
            ) : activePost.headings.length === 0 ? (
              <div className="sidebar__hint">
                No H2 or H3 section headings found in this document.
              </div>
            ) : (
              activePost.headings.map((heading) => (
                <button
                  key={heading.id}
                  type="button"
                  className={`outline__item outline__item--h${heading.level}`}
                  title={heading.text}
                  onClick={() => onScrollToHeading(heading.id)}
                >
                  {heading.text}
                </button>
              ))
            )}
          </div>
        )}

        {activeTab === 'search' && (
          <div className="search">
            <div className="search__input-wrap">
              <input
                type="search"
                className="search__input"
                placeholder="Filter titles, tags, text..."
                value={searchQuery}
                onFocus={onFocusSearch}
                onChange={(e) => onSearchQueryChange(e.target.value)}
              />
            </div>
            {prefetchingSearch && (
              <div className="search__status">Indexing remote articles...</div>
            )}
            <div className="search__results">
              {searchResults.length === 0 ? (
                <div className="sidebar__hint">
                  No matching papers for &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((post) => (
                  <button
                    key={post.slug}
                    type="button"
                    className={`search__result ${
                      activeSlug === post.slug ? 'search__result--active' : ''
                    }`}
                    onClick={() => onSelectSlug(post.slug)}
                  >
                    <div className="search__result-title">{post.title}</div>
                    <div className="search__result-meta">
                      {post.category}
                      {post.date ? ` · ${post.date}` : ''}
                    </div>
                    {searchQuery.trim() && (
                      <div className="search__result-snippet">
                        {buildSnippet(post, searchQuery.trim())}
                      </div>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </SidebarWrap>
  );
}

const SidebarWrap = styled.aside`
  width: clamp(235px, 21%, 315px);
  min-width: 190px;
  max-width: 480px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: #ece9d8;
  padding: 5px 2px 4px 4px;
  font-family: Tahoma, 'Noto Sans', sans-serif;
  font-size: 11px;

  .sidebar__tabs {
    display: flex;
    align-items: flex-end;
    padding-left: 2px;
    gap: 2px;
    position: relative;
    z-index: 1;
  }

  .sidebar__tab {
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    color: #222;
    background: linear-gradient(to bottom, #f4f3ee 0%, #dedad0 100%);
    border: 1px solid #919b9c;
    border-bottom: none;
    border-top-left-radius: 3px;
    border-top-right-radius: 3px;
    padding: 4px 9px 3px;
    cursor: pointer;

    &:hover:not(.sidebar__tab--active) {
      background: linear-gradient(to bottom, #ffffff 0%, #eae7dc 100%);
    }
  }

  .sidebar__tab--active {
    background: #ffffff;
    color: #000;
    font-weight: 700;
    padding-top: 5px;
    padding-bottom: 5px;
    margin-bottom: -1px;
    border-top: 2px solid #e68b2c;
  }

  .sidebar__panel {
    flex: 1;
    background: #ffffff;
    border: 1px solid #919b9c;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 6px;
  }

  .sidebar__hint {
    padding: 10px 8px;
    color: #555;
    line-height: 1.45;
  }

  .tree {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .tree__group {
    margin-top: 2px;
  }

  .tree__folder {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 3px 4px;
    border: 1px solid transparent;
    background: transparent;
    text-align: left;
    cursor: pointer;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    font-weight: 700;
    color: #1c2d57;
    &:hover {
      background: #f0f4fc;
      border-color: #d6e2f8;
    }
  }

  .tree__caret {
    width: 10px;
    font-size: 9px;
    color: #555;
    flex-shrink: 0;
  }

  .tree__folder-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tree__children {
    padding-left: 14px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .tree__item {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 3px 5px;
    border: 1px solid transparent;
    background: transparent;
    text-align: left;
    cursor: pointer;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    color: #111;

    &:hover {
      background: #eef4ff;
    }
  }

  .tree__item--root {
    font-weight: 700;
    margin-bottom: 2px;
  }

  .tree__item--active {
    background: #316ac5;
    color: #ffffff;
    &:hover {
      background: #316ac5;
    }
  }

  .tree__icon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .tree__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .outline {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .outline__item {
    width: 100%;
    text-align: left;
    background: transparent;
    border: none;
    padding: 4px 6px;
    cursor: pointer;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    line-height: 1.35;
    color: #1f2e4f;
    border-radius: 2px;

    &:hover {
      background: #eef4ff;
      color: #0b4db8;
      text-decoration: underline;
    }
  }

  .outline__item--h2 {
    font-weight: 700;
  }

  .outline__item--h3 {
    padding-left: 16px;
    color: #4a5568;
  }

  .search {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .search__input-wrap {
    position: sticky;
    top: 0;
    background: #ffffff;
    padding-bottom: 4px;
  }

  .search__input {
    width: 100%;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    padding: 4px 6px;
    border: 1px solid #7f9db9;
    outline: none;
    background: #ffffff;
    color: #000;
    user-select: text;
    -webkit-user-select: text;
    &:focus {
      border-color: #316ac5;
    }
  }

  .search__status {
    font-size: 10px;
    color: #5c6b8a;
    padding: 0 2px;
  }

  .search__results {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .search__result {
    text-align: left;
    background: #fafaf8;
    border: 1px solid #e2e0d6;
    border-radius: 2px;
    padding: 6px 7px;
    cursor: pointer;
    font-family: Tahoma, 'Noto Sans', sans-serif;

    &:hover {
      background: #eef4ff;
      border-color: #9cb9ea;
    }
  }

  .search__result--active {
    background: #316ac5;
    border-color: #214f9c;
    color: #ffffff;
    &:hover {
      background: #316ac5;
    }
    .search__result-meta,
    .search__result-snippet {
      color: #e4eeff;
    }
  }

  .search__result-title {
    font-size: 11px;
    font-weight: 700;
    line-height: 1.3;
    margin-bottom: 2px;
  }

  .search__result-meta {
    font-size: 10px;
    color: #666;
  }

  .search__result-snippet {
    margin-top: 3px;
    font-size: 10px;
    color: #444;
    line-height: 1.35;
  }
`;

export default Sidebar;
