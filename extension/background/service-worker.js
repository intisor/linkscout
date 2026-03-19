// LinkScout background service worker
chrome.runtime.onInstalled.addListener(() => {
  console.log("LinkScout extension installed.");
});

// Allow user to open side panel by clicking the action icon
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));
