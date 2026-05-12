(function () {
  const STORAGE_KEY = "fotb_content_v3";
  const SESSION_KEY = "fotb_admin_session";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function mergeContent(defaults, saved) {
    const content = clone(defaults);
    if (!saved || typeof saved !== "object") return content;

    content.site = { ...content.site, ...(saved.site || {}) };
    ["stats", "posts", "products", "routines", "gallery"].forEach((key) => {
      if (Array.isArray(saved[key])) content[key] = saved[key];
    });
    return content;
  }

  function getContent() {
    try {
      const generated = window.FOTB_SAVED_CONTENT;
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return mergeContent(mergeContent(window.FOTB_DEFAULT_CONTENT, generated), saved);
    } catch (error) {
      console.warn("No se pudo leer el contenido guardado.", error);
      return mergeContent(window.FOTB_DEFAULT_CONTENT, window.FOTB_SAVED_CONTENT);
    }
  }

  function saveContent(content) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    if (location.protocol.startsWith("http")) {
      fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content)
      }).catch(() => {});
    }
  }

  function resetContent() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function isLoggedIn() {
    return sessionStorage.getItem(SESSION_KEY) === "true";
  }

  function setLoggedIn(value) {
    if (value) sessionStorage.setItem(SESSION_KEY, "true");
    else sessionStorage.removeItem(SESSION_KEY);
  }

  window.FOTBStorage = {
    getContent,
    saveContent,
    resetContent,
    isLoggedIn,
    setLoggedIn
  };
})();
