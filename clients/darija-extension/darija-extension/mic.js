navigator.mediaDevices.getUserMedia({ audio: true })
  .then((s) => { s.getTracks().forEach((t) => t.stop()); document.getElementById("m").textContent = "Microphone allowed. Close this tab."; })
  .catch(() => { document.getElementById("m").textContent = "Microphone blocked. Allow it from the address bar and reload."; });
