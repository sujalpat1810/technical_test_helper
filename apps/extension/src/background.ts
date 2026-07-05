/**
 * Service worker. Its only job in the MVP is to open the side panel when the
 * user clicks the toolbar icon — a clear, user-initiated action.
 */
chrome.runtime.onInstalled.addListener(() => {
  // Open the side panel whenever the toolbar icon is clicked.
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error('[tth] sidePanel setup failed:', err));
});
