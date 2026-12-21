try {
  if (localStorage.getItem("acm-cit-theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
  }
} catch {}
