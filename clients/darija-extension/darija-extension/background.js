chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: "translate-darija", title: "Translate to Darija", contexts: ["selection"] });
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== "translate-darija") return;
  // open() must run directly inside the user gesture, so no await before it
  chrome.sidePanel.open({ windowId: tab.windowId });
  chrome.storage.session.set({ pending: { text: info.selectionText, translate: true, at: Date.now() } });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "selection") {
    chrome.storage.session.set({ pending: { text: msg.text, translate: false, at: Date.now() } });
  }
});
