import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import styled from 'styled-components';

import { WindowDropDowns } from 'components';
import windowsLogo from 'assets/windowsIcons/windows.png';
import backIcon from 'assets/windowsIcons/back.png';
import forwardIcon from 'assets/windowsIcons/forward.png';
import homeIcon from 'assets/windowsIcons/home.png';
import refreshIcon from 'assets/windowsIcons/refresh.png';
import linksIcon from 'assets/windowsIcons/309(32x32).png';
import printIcon from 'assets/windowsIcons/17(32x32).png';
import sidebarIcon from 'assets/windowsIcons/337(32x32).png';
import readerIcon from 'assets/windowsIcons/ie-paper.png';
import docIcon from 'assets/windowsIcons/308(16x16).png';
import dropdownIcon from 'assets/windowsIcons/dropdown.png';

import {
  discoverPosts,
  fetchPostBody,
  getLocalSeedPosts,
  prefetchAllPostBodies,
  RESEARCH_RAW_BASE_URL,
  sortPosts,
} from '../../../research';
import { buildDropDownData } from './dropDownData';
import ArticleView, { PaperArticle } from './ArticleView';
import ResearchIndex from './ResearchIndex';
import Sidebar from './Sidebar';

const ZOOM_STEPS = [85, 90, 100, 115, 130, 145];

function parseSlugFromPathname(pathname) {
  const match = String(pathname || '').match(/^\/research\/([^/]+)\/?$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function ensurePrintStyles() {
  if (document.getElementById('research-print-styles')) return;
  const style = document.createElement('style');
  style.id = 'research-print-styles';
  style.textContent = `
    .research-print-portal {
      display: none;
    }
    @media print {
      body.research-printing #root {
        display: none !important;
      }
      body.research-printing .research-print-portal {
        display: block !important;
        position: static !important;
        background: #ffffff !important;
        color: #111111 !important;
      }
      body.research-printing,
      html {
        height: auto !important;
        overflow: visible !important;
        background: #ffffff !important;
      }
    }
  `;
  document.head.appendChild(style);
}

function Research({
  onClose,
  isFocus,
  initialSlug = null,
  isCleanRoute = false,
}) {
  const rootRef = useRef(null);
  const readingPaneRef = useRef(null);
  const initialDocTitleRef = useRef(document.title);
  const userToggledSidebarRef = useRef(false);
  const prevNarrowRef = useRef(false);
  const prefetchStartedRef = useRef(false);

  const [posts, setPosts] = useState(() => getLocalSeedPosts());
  const [sourceInfo, setSourceInfo] = useState(null);
  const [discovering, setDiscovering] = useState(true);
  const [fetchingDoc, setFetchingDoc] = useState(false);
  const [docError, setDocError] = useState(null);
  const [prefetchingSearch, setPrefetchingSearch] = useState(false);

  const [history, setHistory] = useState([initialSlug || null]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [sidebarTab, setSidebarTab] = useState('contents');
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 680,
  );
  const [sidebarWidth, setSidebarWidth] = useState(null);
  const [readerMode, setReaderMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= 800 ? 130 : 100,
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const activeSlug = history[historyIndex] ?? null;

  const activePost = useMemo(() => {
    if (!activeSlug) return null;
    return posts.find((p) => p.slug === activeSlug) || null;
  }, [posts, activeSlug]);

  const mergeUpdatedPost = useCallback((updatedPost) => {
    if (!updatedPost) return;
    setPosts((prev) =>
      sortPosts(
        prev.map((item) =>
          item.slug === updatedPost.slug ? updatedPost : item,
        ),
      ),
    );
  }, []);

  const loadRepository = useCallback(async ({ forceRefresh = false } = {}) => {
    setDiscovering(true);
    setDocError(null);
    if (forceRefresh) {
      prefetchStartedRef.current = false;
    }
    try {
      const result = await discoverPosts({ forceRefresh });
      setPosts(result.posts);
      setSourceInfo({
        source: result.source,
        repo: result.repo,
        branch: result.branch,
        webUrl: result.webUrl,
      });
      return result.posts;
    } finally {
      setDiscovering(false);
    }
  }, []);

  // Initial discovery
  useEffect(() => {
    loadRepository({ forceRefresh: false });
  }, [loadRepository]);

  // Load body for activeSlug on demand
  useEffect(() => {
    if (!activeSlug || discovering) {
      setFetchingDoc(false);
      setDocError(null);
      return;
    }

    const target = posts.find((p) => p.slug === activeSlug);
    if (!target) {
      setFetchingDoc(false);
      setDocError(null);
      return;
    }

    if (target.loaded && target.body) {
      setFetchingDoc(false);
      setDocError(null);
      return;
    }

    let cancelled = false;
    setFetchingDoc(true);
    setDocError(null);

    fetchPostBody(target)
      .then((hydrated) => {
        if (!cancelled && hydrated) {
          mergeUpdatedPost(hydrated);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDocError(err?.message || 'Failed to fetch research document.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setFetchingDoc(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSlug, discovering, posts, mergeUpdatedPost]);

  // Responsive sidebar auto-collapse below 680px
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const isNarrow = entry.contentRect.width < 680;
        if (isNarrow !== prevNarrowRef.current) {
          prevNarrowRef.current = isNarrow;
          if (isNarrow) {
            setSidebarOpen(false);
          } else if (!userToggledSidebarRef.current) {
            setSidebarOpen(true);
          }
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Scroll reading pane to top on slug change
  useEffect(() => {
    if (readingPaneRef.current) {
      readingPaneRef.current.scrollTop = 0;
    }
  }, [activeSlug]);

  // Sync document.title
  useEffect(() => {
    const savedTitle = initialDocTitleRef.current;
    if (
      isCleanRoute ||
      isFocus ||
      window.location.pathname.startsWith('/research')
    ) {
      document.title = activePost
        ? `${activePost.title} — exe.bot`
        : 'Research — exe.bot';
    }
    return () => {
      if (!window.location.pathname.startsWith('/research')) {
        document.title = savedTitle;
      }
    };
  }, [activePost, isCleanRoute, isFocus]);

  const navigateTo = useCallback(
    (nextSlug, { pushHistory = true, syncUrl = true } = {}) => {
      const normalizedSlug = nextSlug || null;
      setDocError(null);
      if (prevNarrowRef.current) {
        setSidebarOpen(false);
      }

      if (pushHistory) {
        setHistory((prev) => {
          const current = prev[historyIndex] ?? null;
          if (current === normalizedSlug) return prev;
          const next = prev.slice(0, historyIndex + 1);
          next.push(normalizedSlug);
          setHistoryIndex(next.length - 1);
          return next;
        });
      }

      if (
        syncUrl &&
        (isCleanRoute || window.location.pathname.startsWith('/research'))
      ) {
        const nextPath = normalizedSlug
          ? `/research/${encodeURIComponent(normalizedSlug)}`
          : '/research';
        if (window.location.pathname !== nextPath) {
          window.history.pushState(
            { researchSlug: normalizedSlug },
            '',
            nextPath,
          );
        }
      }
    },
    [historyIndex, isCleanRoute],
  );

  const handleSelectSlug = useCallback(
    (slug) => navigateTo(slug),
    [navigateTo],
  );

  const handleNavigateIndex = useCallback(
    () => navigateTo(null),
    [navigateTo],
  );

  // Sync browser Back/Forward
  useEffect(() => {
    function handlePopState() {
      if (!isCleanRoute && !window.location.pathname.startsWith('/research')) {
        return;
      }
      const nextSlug = parseSlugFromPathname(window.location.pathname);
      setHistory((prev) => {
        const next = prev.slice(0, historyIndex + 1);
        next.push(nextSlug);
        setHistoryIndex(next.length - 1);
        return next;
      });
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [historyIndex, isCleanRoute]);

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;

  const handleBack = useCallback(() => {
    if (!canGoBack) return;
    const targetSlug = history[historyIndex - 1] ?? null;
    setHistoryIndex((i) => i - 1);
    if (isCleanRoute || window.location.pathname.startsWith('/research')) {
      const nextPath = targetSlug
        ? `/research/${encodeURIComponent(targetSlug)}`
        : '/research';
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ researchSlug: targetSlug }, '', nextPath);
      }
    }
  }, [canGoBack, history, historyIndex, isCleanRoute]);

  const handleForward = useCallback(() => {
    if (!canGoForward) return;
    const targetSlug = history[historyIndex + 1] ?? null;
    setHistoryIndex((i) => i + 1);
    if (isCleanRoute || window.location.pathname.startsWith('/research')) {
      const nextPath = targetSlug
        ? `/research/${encodeURIComponent(targetSlug)}`
        : '/research';
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ researchSlug: targetSlug }, '', nextPath);
      }
    }
  }, [canGoForward, history, historyIndex, isCleanRoute]);

  const handleRefresh = useCallback(async () => {
    const freshPosts = await loadRepository({ forceRefresh: true });
    if (activeSlug && freshPosts) {
      const target = freshPosts.find((p) => p.slug === activeSlug);
      if (target && target.source === 'remote') {
        setFetchingDoc(true);
        try {
          const hydrated = await fetchPostBody(target, { forceRefresh: true });
          if (hydrated) mergeUpdatedPost(hydrated);
        } catch (err) {
          setDocError(err?.message || 'Failed to refresh document.');
        } finally {
          setFetchingDoc(false);
        }
      }
    }
  }, [activeSlug, loadRepository, mergeUpdatedPost]);

  const handleCopyLink = useCallback(() => {
    const path = activeSlug
      ? `/research/${encodeURIComponent(activeSlug)}`
      : '/research';
    const url = `${window.location.origin}${path}`;

    const showFeedback = () => {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(showFeedback)
        .catch(() => showFeedback());
    } else {
      const area = document.createElement('textarea');
      area.value = url;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(area);
      }
      showFeedback();
    }
  }, [activeSlug]);

  const handlePrint = useCallback(() => {
    ensurePrintStyles();
    document.body.classList.add('research-printing');
    flushSync(() => {
      setIsPrinting(true);
    });
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('research-printing');
      setIsPrinting(false);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  }, []);

  const handleScrollToHeading = useCallback((headingId) => {
    const container = readingPaneRef.current;
    if (!container || !headingId) return;
    const target = container.querySelector(`[id="${CSS.escape(headingId)}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleFocusSearch = useCallback(() => {
    if (prefetchStartedRef.current) return;
    const hasRemoteUnloaded = posts.some(
      (p) => p.source === 'remote' && !p.loaded,
    );
    if (!hasRemoteUnloaded) return;
    prefetchStartedRef.current = true;
    setPrefetchingSearch(true);
    prefetchAllPostBodies(posts, mergeUpdatedPost).finally(() => {
      setPrefetchingSearch(false);
    });
  }, [posts, mergeUpdatedPost]);

  const toggleSidebar = useCallback(() => {
    userToggledSidebarRef.current = true;
    setSidebarOpen((open) => !open);
  }, []);

  const handleSplitterMouseDown = useCallback((e) => {
    e.preventDefault();
    const container = rootRef.current;
    if (!container) return;
    const containerLeft = container.getBoundingClientRect().left;
    const maxAllowed = Math.min(
      480,
      Math.max(240, container.clientWidth - 360),
    );

    function onMouseMove(moveEvent) {
      const nextWidth = Math.min(
        maxAllowed,
        Math.max(190, Math.round(moveEvent.clientX - containerLeft)),
      );
      setSidebarWidth(nextWidth);
    }

    function onMouseUp() {
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    }

    document.body.style.cursor = 'col-resize';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);

  const stepZoom = useCallback((delta) => {
    setZoom((prev) => {
      const idx = ZOOM_STEPS.indexOf(prev);
      const safeIdx = idx === -1 ? 2 : idx;
      const nextIdx = Math.min(
        ZOOM_STEPS.length - 1,
        Math.max(0, safeIdx + delta),
      );
      return ZOOM_STEPS[nextIdx];
    });
  }, []);

  // Keyboard shortcuts when window is focused
  useEffect(() => {
    if (!isFocus) return;
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      } else if (e.key === 'F5') {
        e.preventDefault();
        handleRefresh();
      } else if (e.key === 'Escape' && readerMode) {
        setReaderMode(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFocus, handlePrint, handleRefresh, readerMode]);

  const dropDownItems = useMemo(
    () =>
      buildDropDownData({
        sidebarOpen,
        readerMode,
        canGoBack,
        canGoForward,
      }),
    [sidebarOpen, readerMode, canGoBack, canGoForward],
  );

  function onClickOptionItem(item) {
    switch (item) {
      case 'Research Index':
        navigateTo(null);
        break;
      case 'Copy Link':
        handleCopyLink();
        break;
      case 'Print...':
        handlePrint();
        break;
      case 'Close':
        onClose();
        break;
      case 'Navigation Pane':
        toggleSidebar();
        break;
      case 'Reader Mode':
        setReaderMode((r) => !r);
        break;
      case 'Refresh':
        handleRefresh();
        break;
      case 'Zoom In':
        stepZoom(1);
        break;
      case 'Zoom Out':
        stepZoom(-1);
        break;
      case 'Reset Zoom (100%)':
        setZoom(100);
        break;
      case 'Back':
        handleBack();
        break;
      case 'Forward':
        handleForward();
        break;
      case 'Authoring Guide':
        navigateTo('welcome-and-authoring');
        break;
      case 'About Research Viewer':
        setAboutModalOpen(true);
        break;
      default:
    }
  }

  const locationText = activeSlug
    ? `C:\\Research\\${activeSlug}.md`
    : 'C:\\Research\\index';
  const cleanUrlPill = activeSlug
    ? `exe.bot/research/${activeSlug}`
    : 'exe.bot/research';

  const statusText = discovering
    ? `Discovering notes from ${RESEARCH_RAW_BASE_URL}...`
    : fetchingDoc
      ? `Fetching from ${RESEARCH_RAW_BASE_URL}/${activePost?.path || ''}...`
      : docError
        ? 'Error loading document'
        : activePost
          ? `Done — ${activePost.category} / ${activePost.title}`
          : `Done — ${posts.length} research ${
              posts.length === 1 ? 'note' : 'notes'
            }`;

  return (
    <Div ref={rootRef}>
      {!readerMode && (
        <>
          <section className="res__toolbar">
            <div className="res__options">
              <WindowDropDowns
                items={dropDownItems}
                onClickItem={onClickOptionItem}
                height={21}
              />
            </div>
            <img
              className="res__windows-logo"
              src={windowsLogo}
              alt="Windows"
            />
          </section>

          <section className="res__function_bar">
            <button
              type="button"
              className="res__btn"
              onClick={toggleSidebar}
              title={
                sidebarOpen ? 'Hide Navigation Pane' : 'Show Navigation Pane'
              }
            >
              <img className="res__btn__icon--sm" src={sidebarIcon} alt="" />
              <span className="res__btn__text">
                {sidebarOpen ? 'Hide' : 'Show'}
              </span>
            </button>

            <div className="res__sep" />

            <button
              type="button"
              className={`res__btn ${!canGoBack ? 'res__btn--disable' : ''}`}
              disabled={!canGoBack}
              onClick={handleBack}
              title="Back"
            >
              <img className="res__btn__icon" src={backIcon} alt="" />
              <span className="res__btn__text">Back</span>
            </button>

            <button
              type="button"
              className={`res__btn ${!canGoForward ? 'res__btn--disable' : ''}`}
              disabled={!canGoForward}
              onClick={handleForward}
              title="Forward"
            >
              <img className="res__btn__icon" src={forwardIcon} alt="" />
            </button>

            <button
              type="button"
              className="res__btn"
              onClick={handleRefresh}
              title="Refresh from GitHub Raw CDN (F5)"
            >
              <img className="res__btn__icon--sm" src={refreshIcon} alt="" />
            </button>

            <button
              type="button"
              className="res__btn"
              onClick={() => navigateTo(null)}
              title="Research Index"
            >
              <img className="res__btn__icon--sm" src={homeIcon} alt="" />
              <span className="res__btn__text">Index</span>
            </button>

            <div className="res__sep" />

            <button
              type="button"
              className="res__btn"
              onClick={handleCopyLink}
              title="Copy shareable /research URL"
            >
              <img className="res__btn__icon--sm" src={linksIcon} alt="" />
              <span className="res__btn__text">
                {copiedLink ? 'Copied!' : 'Copy Link'}
              </span>
            </button>

            <button
              type="button"
              className="res__btn"
              onClick={handlePrint}
              title="Print paper (Ctrl+P)"
            >
              <img className="res__btn__icon--sm" src={printIcon} alt="" />
              <span className="res__btn__text">Print</span>
            </button>

            <button
              type="button"
              className="res__btn"
              onClick={() => setReaderMode(true)}
              title="Distraction-free Reader Mode"
            >
              <img className="res__btn__icon--sm" src={readerIcon} alt="" />
              <span className="res__btn__text">Reader</span>
            </button>
          </section>

          <section className="res__address_bar">
            <div className="res__address_bar__title">Location</div>
            <div className="res__address_bar__content">
              <img src={docIcon} alt="" className="res__address_bar__icon" />
              <div className="res__address_bar__text">{locationText}</div>
              <img
                src={dropdownIcon}
                alt=""
                className="res__address_bar__dropdown"
              />
            </div>
            <button
              type="button"
              className="res__address_bar__pill"
              onClick={handleCopyLink}
              title="Click to copy link"
            >
              {copiedLink ? 'Copied!' : cleanUrlPill}
            </button>
          </section>
        </>
      )}

      <div className="res__workspace">
        {!readerMode && sidebarOpen && (
          <>
            <Sidebar
              width={sidebarWidth}
              activeTab={sidebarTab}
              onChangeTab={setSidebarTab}
              posts={posts}
              activeSlug={activeSlug}
              activePost={activePost}
              onSelectSlug={handleSelectSlug}
              onSelectIndex={handleNavigateIndex}
              onScrollToHeading={handleScrollToHeading}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              onFocusSearch={handleFocusSearch}
              prefetchingSearch={prefetchingSearch}
            />
            <div
              className="res__splitter"
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize navigation pane (double-click to reset)"
              onMouseDown={handleSplitterMouseDown}
              onDoubleClick={() => setSidebarWidth(null)}
            />
          </>
        )}

        <main className="res__reading_pane" ref={readingPaneRef}>
          {readerMode && (
            <div className="res__reader_bar">
              <button
                type="button"
                className="res__reader_btn"
                onClick={handleCopyLink}
              >
                {copiedLink ? 'Copied!' : 'Copy Link'}
              </button>
              <button
                type="button"
                className="res__reader_btn"
                onClick={handlePrint}
              >
                Print
              </button>
              <button
                type="button"
                className="res__reader_btn res__reader_btn--primary"
                onClick={() => setReaderMode(false)}
              >
                Exit Reader
              </button>
            </div>
          )}

          {activeSlug ? (
            <ArticleView
              post={activePost}
              allPosts={posts}
              loading={discovering || fetchingDoc}
              error={docError}
              zoom={zoom}
              onRetry={handleRefresh}
              onSelectSlug={handleSelectSlug}
              onScrollToHeading={handleScrollToHeading}
              onNavigateIndex={handleNavigateIndex}
            />
          ) : (
            <ResearchIndex
              posts={posts}
              sourceInfo={sourceInfo}
              loading={discovering}
              zoom={zoom}
              onSelectSlug={handleSelectSlug}
            />
          )}
        </main>
      </div>

      {!readerMode && (
        <footer className="res__footer">
          <div className="res__footer__status">
            <img className="res__footer__icon" src={docIcon} alt="" />
            <span className="res__footer__text">{statusText}</span>
          </div>
          <div className="res__footer__meta">
            {activePost?.readingTime
              ? `${activePost.readingTime} min read`
              : 'Index'}
          </div>
          <div className="res__footer__zoom">
            <button
              type="button"
              className="res__zoom_btn"
              onClick={() => stepZoom(-1)}
              disabled={zoom <= ZOOM_STEPS[0]}
              title="Zoom Out"
            >
              -
            </button>
            <span className="res__zoom_val">{zoom}%</span>
            <button
              type="button"
              className="res__zoom_btn"
              onClick={() => stepZoom(1)}
              disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
              title="Zoom In"
            >
              +
            </button>
          </div>
        </footer>
      )}

      {aboutModalOpen && (
        <div
          className="res__about_overlay"
          onClick={() => setAboutModalOpen(false)}
        >
          <div
            className="res__about_dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="res__about_header">
              <span>About Research Viewer</span>
              <button
                type="button"
                className="res__about_close"
                onClick={() => setAboutModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="res__about_body">
              <p>
                <strong>WinXP HTML Help Research Viewer</strong>
              </p>
              <p>
                Loads Markdown + KaTeX research papers from{' '}
                <code>{sourceInfo?.repo || 'nekwo/research'}</code> via GitHub
                Raw CDN with local seed fallback.
              </p>
              <button
                type="button"
                className="res__about_ok"
                onClick={() => setAboutModalOpen(false)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {isPrinting &&
        createPortal(
          <PrintPortal className="research-print-portal">
            {activePost && activePost.loaded ? (
              <PaperArticle post={activePost} allPosts={posts} zoom={100} />
            ) : (
              <ResearchIndex posts={posts} sourceInfo={sourceInfo} zoom={100} />
            )}
          </PrintPortal>,
          document.body,
        )}
    </Div>
  );
}

const PrintPortal = styled.div`
  display: none;
  @media print {
    display: block !important;
  }
`;

const Div = styled.div`
  height: 100%;
  width: 100%;
  position: absolute;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: linear-gradient(to right, #edede5 0%, #ede8cd 100%);
  font-family: Tahoma, 'Noto Sans', sans-serif;

  .res__toolbar {
    position: relative;
    z-index: 20;
    display: flex;
    align-items: center;
    line-height: 100%;
    height: 24px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.7);
    flex-shrink: 0;
  }

  .res__options {
    height: 23px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.15);
    border-right: 1px solid rgba(0, 0, 0, 0.15);
    padding-left: 2px;
    flex: 1;
  }

  .res__windows-logo {
    height: 100%;
    border-left: 1px solid white;
    border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  }

  .res__function_bar {
    height: 36px;
    display: flex;
    align-items: center;
    font-size: 11px;
    padding: 2px 4px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.15);
    flex-shrink: 0;
    overflow-x: auto;
    gap: 1px;
  }

  .res__btn {
    display: flex;
    height: 100%;
    align-items: center;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 3px;
    padding: 0 5px;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    color: #000;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;

    &:hover:not(:disabled) {
      border: 1px solid rgba(0, 0, 0, 0.15);
      box-shadow: inset 0 -1px 1px rgba(0, 0, 0, 0.08);
      background: rgba(255, 255, 255, 0.35);
    }

    &:active:not(:disabled) {
      border: 1px solid rgb(165, 165, 165);
      background-color: #dedede;
      box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.12);
      & > * {
        transform: translate(1px, 1px);
      }
    }
  }

  .res__btn--disable {
    filter: grayscale(1);
    opacity: 0.55;
    cursor: default;
  }

  .res__btn__icon {
    height: 26px;
    width: 26px;
  }

  .res__btn__icon--sm {
    height: 20px;
    width: 20px;
  }

  .res__btn__text {
    margin-left: 3px;
    margin-right: 2px;
  }

  .res__sep {
    height: 82%;
    width: 1px;
    background-color: rgba(0, 0, 0, 0.18);
    box-shadow: 1px 0 rgba(255, 255, 255, 0.7);
    margin: 0 3px;
    flex-shrink: 0;
  }

  .res__address_bar {
    flex-shrink: 0;
    border-top: 1px solid rgba(255, 255, 255, 0.7);
    height: 24px;
    font-size: 11px;
    display: flex;
    align-items: center;
    padding: 2px 4px;
    gap: 4px;
    box-shadow: inset 0 -1px 2px -1px #9e9b8e;
  }

  .res__address_bar__title {
    color: rgba(0, 0, 0, 0.6);
    padding: 0 3px;
    flex-shrink: 0;
  }

  .res__address_bar__content {
    border: 1px solid #7f9db9;
    height: 100%;
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: center;
    background-color: #ffffff;
    padding: 0 2px 0 4px;
    gap: 5px;
  }

  .res__address_bar__icon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .res__address_bar__text {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: #111;
    user-select: text;
    -webkit-user-select: text;
  }

  .res__address_bar__dropdown {
    width: 15px;
    height: 15px;
    flex-shrink: 0;
    opacity: 0.85;
  }

  .res__address_bar__pill {
    font-family: Consolas, 'Courier New', monospace;
    font-size: 10px;
    color: #0c327d;
    background: #eef3fc;
    border: 1px solid #a8c0ea;
    border-radius: 2px;
    padding: 2px 7px;
    cursor: pointer;
    white-space: nowrap;
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
    flex-shrink: 0;

    &:hover {
      background: #dfeafa;
    }
  }

  .res__workspace {
    container-type: inline-size;
    flex: 1;
    min-height: 0;
    display: flex;
    background: #e8e6dc;
    border-top: 1px solid #9e9b8e;

    @media (max-width: 800px) {
      background: #ffffff;
    }
  }

  .res__splitter {
    width: 5px;
    flex-shrink: 0;
    background: #ece9d8;
    border-right: 1px solid #9e9b8e;
    box-shadow: inset 1px 0 #ffffff;
    cursor: col-resize;
    position: relative;
    transition: background-color 0.12s;

    &:hover,
    &:active {
      background: #dcd8c6;
    }

    @media (max-width: 800px) {
      display: none;
    }
  }

  .res__reading_pane {
    flex: 1;
    min-width: 0;
    height: 100%;
    box-sizing: border-box;
    padding: 20px 28px 32px;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior-y: contain;
    background: #e8e6dc;
    box-shadow: inset 1px 1px 3px rgba(0, 0, 0, 0.08);
    position: relative;

    @container (max-width: 920px) {
      padding: 0;
      background: #ffffff;
      box-shadow: none;
    }

    @media (max-width: 800px) {
      padding: 0;
      background: #ffffff;
      box-shadow: none;
    }

    &,
    & * {
      user-select: text;
      -webkit-user-select: text;
    }
  }

  .res__reader_bar {
    position: sticky;
    top: 10px;
    z-index: 10;
    display: flex;
    justify-content: flex-end;
    gap: 6px;
    padding: 0 14px;
    pointer-events: none;
  }

  .res__reader_btn {
    pointer-events: auto;
    font-family: Tahoma, 'Noto Sans', sans-serif;
    font-size: 11px;
    padding: 4px 10px;
    background: rgba(246, 245, 240, 0.94);
    border: 1px solid #9e9b8e;
    border-radius: 3px;
    color: #111;
    cursor: pointer;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);

    &:hover {
      background: #ffffff;
      border-color: #316ac5;
    }
  }

  .res__reader_btn--primary {
    background: #316ac5;
    border-color: #1c4c9c;
    color: #ffffff;
    &:hover {
      background: #2758a8;
    }
  }

  .res__footer {
    height: 22px;
    flex-shrink: 0;
    background-color: #ece9d8;
    border-top: 1px solid #aca899;
    box-shadow: inset 0 1px 0 #ffffff;
    display: flex;
    align-items: center;
    font-size: 11px;
    color: #222;
  }

  .res__footer__status {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    padding: 0 6px;
    gap: 5px;
    height: 100%;
  }

  .res__footer__icon {
    width: 13px;
    height: 13px;
    flex-shrink: 0;
  }

  .res__footer__text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .res__footer__meta {
    height: 100%;
    display: flex;
    align-items: center;
    padding: 0 10px;
    border-left: 1px solid #aca899;
    box-shadow: inset 1px 0 #ffffff;
    white-space: nowrap;
  }

  .res__footer__zoom {
    height: 100%;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 10px 0 8px;
    border-left: 1px solid #aca899;
    box-shadow: inset 1px 0 #ffffff;
  }

  .res__zoom_btn {
    width: 16px;
    height: 16px;
    line-height: 13px;
    text-align: center;
    font-size: 11px;
    font-weight: 700;
    background: linear-gradient(to bottom, #ffffff 0%, #dcd8cb 100%);
    border: 1px solid #8c887a;
    border-radius: 2px;
    cursor: pointer;
    color: #111;

    &:disabled {
      opacity: 0.45;
      cursor: default;
    }
  }

  .res__zoom_val {
    min-width: 34px;
    text-align: center;
  }

  .res__about_overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.2);
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .res__about_dialog {
    width: 340px;
    max-width: 90%;
    background: #ece9d8;
    border: 2px solid #0054e3;
    border-radius: 5px 5px 0 0;
    box-shadow: 2px 4px 12px rgba(0, 0, 0, 0.35);
    overflow: hidden;
  }

  .res__about_header {
    background: linear-gradient(
      to bottom,
      #0058ee 0%,
      #036ffc 50%,
      #0040ab 100%
    );
    color: #ffffff;
    font-weight: 700;
    font-size: 12px;
    padding: 4px 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .res__about_close {
    width: 18px;
    height: 18px;
    border: 1px solid #fff;
    background: #d94326;
    color: #fff;
    font-weight: 700;
    line-height: 14px;
    border-radius: 2px;
    cursor: pointer;
  }

  .res__about_body {
    padding: 14px;
    font-size: 11px;
    line-height: 1.5;
    color: #111;
    p {
      margin: 0 0 8px;
    }
    code {
      background: #fff;
      padding: 1px 4px;
      border: 1px solid #ccc;
    }
  }

  .res__about_ok {
    display: block;
    margin: 12px auto 0;
    padding: 4px 22px;
    font-family: Tahoma, sans-serif;
    font-size: 11px;
    background: linear-gradient(to bottom, #ffffff 0%, #ece9d8 100%);
    border: 1px solid #003c74;
    border-radius: 3px;
    cursor: pointer;
  }
`;

export default Research;
