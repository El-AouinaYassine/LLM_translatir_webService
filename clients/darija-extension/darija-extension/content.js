document.addEventListener("mouseup", () => {
  const text = window.getSelection().toString().trim();
  if (text && chrome.runtime?.id) chrome.runtime.sendMessage({ type: "selection", text });
});
