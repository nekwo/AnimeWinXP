export function buildDropDownData({
  sidebarOpen,
  readerMode,
  canGoBack,
  canGoForward,
}) {
  return {
    File: [
      {
        type: 'item',
        text: 'Research Index',
      },
      {
        type: 'item',
        text: 'Copy Link',
      },
      {
        type: 'separator',
      },
      {
        type: 'item',
        text: 'Print...',
        hotkey: 'Ctrl+P',
      },
      {
        type: 'separator',
      },
      {
        type: 'item',
        text: 'Close',
      },
    ],
    View: [
      {
        type: 'item',
        text: 'Navigation Pane',
        symbol: sidebarOpen ? 'check' : undefined,
      },
      {
        type: 'item',
        text: 'Reader Mode',
        symbol: readerMode ? 'check' : undefined,
      },
      {
        type: 'separator',
      },
      {
        type: 'item',
        text: 'Refresh',
        hotkey: 'F5',
      },
      {
        type: 'separator',
      },
      {
        type: 'item',
        text: 'Zoom In',
      },
      {
        type: 'item',
        text: 'Zoom Out',
      },
      {
        type: 'item',
        text: 'Reset Zoom (100%)',
      },
    ],
    Go: [
      {
        type: 'item',
        text: 'Back',
        disable: !canGoBack,
      },
      {
        type: 'item',
        text: 'Forward',
        disable: !canGoForward,
      },
      {
        type: 'separator',
      },
      {
        type: 'item',
        text: 'Research Index',
      },
    ],
    Help: [
      {
        type: 'item',
        text: 'Authoring Guide',
      },
      {
        type: 'separator',
      },
      {
        type: 'item',
        text: 'About Research Viewer',
      },
    ],
  };
}
