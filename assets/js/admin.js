(function () {
  const ADMIN_USER = "ajsc";
  const ADMIN_PASSWORD_HASH = "cce160c231ffa7fa8f0e0c7767b9ad773fd57224ecf278c23d39bb33b7aad89c";
  let content = window.FOTBStorage.getContent();

  const fieldMap = {
    posts: [
      ["slug", "Slug de URL"],
      ["tag", "Categoria"],
      ["title", "Titulo"],
      ["image", "Imagen"],
      ["readTime", "Tiempo de lectura"],
      ["excerpt", "Resumen", "textarea"],
      ["body", "Contenido", "textarea"],
      ["tips", "Puntos clave", "textarea"],
      ["relatedProducts", "Productos relacionados por slug"],
      ["relatedRoutine", "Rutina relacionada por slug"],
      ["cta", "Texto del boton"],
      ["link", "Link"]
    ],
    products: [
      ["slug", "Slug de URL"],
      ["label", "Etiqueta"],
      ["title", "Producto"],
      ["image", "Imagen"],
      ["description", "Descripcion", "textarea"],
      ["bestFor", "Ideal para", "textarea"],
      ["details", "Detalle", "textarea"],
      ["specs", "Antes de comprar", "textarea"],
      ["cta", "Texto del boton"],
      ["link", "Link afiliado"]
    ],
    routines: [
      ["slug", "Slug de URL"],
      ["number", "Numero o nivel"],
      ["title", "Rutina"],
      ["description", "Descripcion", "textarea"],
      ["level", "Nivel"],
      ["duration", "Duracion"],
      ["goal", "Objetivo", "textarea"],
      ["warmup", "Calentamiento", "textarea"],
      ["plan", "Plan de trabajo", "textarea"],
      ["products", "Productos relacionados por slug"]
    ],
    gallery: [
      ["title", "Titulo"],
      ["image", "URL o ruta de imagen"],
      ["caption", "Descripcion", "textarea"],
      ["link", "Link"]
    ]
  };

  const emptyItems = {
    posts: { slug: "nueva-guia", tag: "Tecnica", title: "Nueva guia", image: "assets/hero-bars.png", readTime: "5 min", excerpt: "Resumen de la guia.", body: "Primer parrafo.\n\nSegundo parrafo.", tips: "Punto clave 1\nPunto clave 2", relatedProducts: "", relatedRoutine: "", cta: "Leer guia", link: "post.html?slug=nueva-guia" },
    products: { slug: "nuevo-producto", label: "Recomendado", title: "Nuevo producto", image: "assets/hero-bars.png", description: "Descripcion del producto.", bestFor: "Ideal para...", details: "Detalle del producto.", specs: "Punto a revisar", cta: "Comprar", link: "https://www.mercadolibre.com.mx/" },
    routines: { slug: "nueva-rutina", number: "Nuevo", title: "Nueva rutina", description: "Descripcion de la rutina.", level: "Principiante", duration: "3 dias por semana", goal: "Objetivo de la rutina.", warmup: "Calentamiento.", plan: "Bloque 1\nBloque 2", products: "" },
    gallery: { title: "Nueva imagen", image: "assets/hero-bars.png", caption: "Descripcion de la imagen.", link: "galeria.html" }
  };

  async function sha256(value) {
    if (!window.crypto?.subtle) {
      return value === "@Jsc2026" ? ADMIN_PASSWORD_HASH : "";
    }
    const bytes = new TextEncoder().encode(value);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function init() {
    bindLogin();
    bindTabs();
    bindActions();
    updateVisibility();
    syncServerSession();
    renderAllEditors();
  }

  function bindLogin() {
    const form = document.querySelector("[data-login-form]");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const username = String(data.get("username") || "").trim();
      const password = String(data.get("password") || "");
      const message = document.querySelector("[data-login-message]");
      message.textContent = "";

      const serverLogin = await loginWithServer(username, password);
      if (serverLogin === true) {
        window.FOTBStorage.setLoggedIn(true);
        form.reset();
        updateVisibility();
        return;
      }
      if (serverLogin === false) {
        message.textContent = "Usuario o contrasena incorrectos.";
        return;
      }

      if (username === ADMIN_USER && await sha256(password) === ADMIN_PASSWORD_HASH) {
        window.FOTBStorage.setLoggedIn(true);
        form.reset();
        updateVisibility();
        return;
      }

      message.textContent = "Usuario o contrasena incorrectos.";
    });
  }

  function bindTabs() {
    document.querySelectorAll("[data-tab-target]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-tab-target]").forEach((item) => item.classList.remove("active"));
        document.querySelectorAll("[data-tab]").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        document.querySelector(`[data-tab="${button.dataset.tabTarget}"]`).classList.add("active");
      });
    });
  }

  function bindActions() {
    document.querySelector("[data-logout]")?.addEventListener("click", () => {
      if (location.protocol.startsWith("http")) {
        fetch("/api/logout", { method: "POST" }).catch(() => {});
      }
      window.FOTBStorage.setLoggedIn(false);
      updateVisibility();
    });

    document.querySelectorAll("[data-add]").forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.add;
        const item = { ...emptyItems[key] };
        if (item.slug) {
          item.slug = `${item.slug}-${Date.now()}`;
          if (key === "posts") item.link = `post.html?slug=${item.slug}`;
        }
        content[key].push(item);
        saveAndRender();
      });
    });

    document.querySelector("[data-export]")?.addEventListener("click", exportContent);
    document.querySelector("[data-import]")?.addEventListener("change", importContent);
  }

  function updateVisibility() {
    const loggedIn = window.FOTBStorage.isLoggedIn();
    document.querySelector("[data-login-panel]")?.classList.toggle("hidden", loggedIn);
    document.querySelector("[data-admin-panel]")?.classList.toggle("hidden", !loggedIn);
  }

  async function syncServerSession() {
    if (!location.protocol.startsWith("http")) return;
    try {
      const response = await fetch("/api/session");
      const data = await response.json();
      window.FOTBStorage.setLoggedIn(Boolean(data.authenticated));
      updateVisibility();
    } catch (error) {
      // Local file fallback stays available when the server is not running.
    }
  }

  async function loginWithServer(username, password) {
    if (!location.protocol.startsWith("http")) return null;
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      return response.ok;
    } catch (error) {
      return null;
    }
  }

  function renderAllEditors() {
    renderSettings();
    ["posts", "products", "routines", "gallery"].forEach(renderList);
  }

  function renderSettings() {
    const form = document.querySelector("[data-settings-form]");
    if (!form) return;

    const fields = [
      ["name", "Nombre del sitio"],
      ["heroKicker", "Frase pequena del hero"],
      ["heroTitle", "Titulo principal"],
      ["heroCopy", "Texto principal", "textarea"],
      ["heroImage", "Imagen principal"],
      ["productsCopy", "Texto de productos", "textarea"],
      ["leadTitle", "Titulo de captura"],
      ["leadCopy", "Texto de captura", "textarea"],
      ["leadLink", "Link del boton final"],
      ["footerText", "Texto del footer"]
    ];

    form.innerHTML = fields.map(([key, label, type]) => fieldHtml(`site.${key}`, label, content.site[key], type)).join("") +
      `<button class="button" type="submit">Guardar inicio</button>`;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      fields.forEach(([key]) => {
        content.site[key] = form.elements[`site.${key}`].value;
      });
      saveAndRender();
    }, { once: true });

    bindImageUploads(form, (fieldName, dataUrl) => {
      const key = fieldName.replace("site.", "");
      content.site[key] = dataUrl;
      form.elements[fieldName].value = dataUrl;
      saveAndRender();
    });
  }

  function renderList(key) {
    const root = document.querySelector(`[data-list="${key}"]`);
    const template = document.querySelector("[data-editor-template]");
    if (!root || !template) return;

    root.innerHTML = "";
    content[key].forEach((item, index) => {
      const node = template.content.cloneNode(true);
      node.querySelector("[data-editor-title]").textContent = item.title || item.name || `Elemento ${index + 1}`;
      node.querySelector("[data-delete]").addEventListener("click", () => {
        content[key].splice(index, 1);
        saveAndRender();
      });

      const fields = node.querySelector(".editor-fields");
      fields.innerHTML = fieldMap[key].map(([field, label, type]) => {
        return fieldHtml(field, label, item[field], type);
      }).join("");

      fields.querySelectorAll("input, textarea").forEach((input) => {
        if (input.type === "file") return;
        input.addEventListener("input", () => {
          item[input.name] = input.value;
          window.FOTBStorage.saveContent(content);
        });
      });

      bindImageUploads(fields, (fieldName, dataUrl) => {
        item[fieldName] = dataUrl;
        const target = fields.querySelector(`[name="${fieldName}"]`);
        if (target) target.value = dataUrl;
        window.FOTBStorage.saveContent(content);
        renderList(key);
      });

      root.appendChild(node);
    });
  }

  function fieldHtml(name, label, value, type = "input") {
    const safeValue = escapeAttribute(value || "");
    const acceptsImage = name === "image" || name === "site.heroImage";
    const upload = acceptsImage
      ? `<input class="file-input" data-file-for="${name}" type="file" accept="image/*">`
      : "";
    if (type === "textarea") {
      return `<label>${label}<textarea name="${name}" rows="4">${escapeHtml(value || "")}</textarea></label>`;
    }
    return `<label>${label}<input name="${name}" type="text" value="${safeValue}">${upload}</label>`;
  }

  function bindImageUploads(scope, onLoad) {
    scope.querySelectorAll("[data-file-for]").forEach((input) => {
      input.addEventListener("change", () => {
        const file = input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const imagePath = await uploadImage(file.name, reader.result);
          onLoad(input.dataset.fileFor, imagePath);
        };
        reader.readAsDataURL(file);
      });
    });
  }

  async function uploadImage(filename, dataUrl) {
    if (!location.protocol.startsWith("http")) return dataUrl;
    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename, dataUrl })
      });
      if (!response.ok) return dataUrl;
      const data = await response.json();
      return data.path || dataUrl;
    } catch (error) {
      return dataUrl;
    }
  }

  function saveAndRender() {
    window.FOTBStorage.saveContent(content);
    renderAllEditors();
  }

  function exportContent() {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fly-over-the-bars-contenido.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function importContent(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        window.FOTBStorage.saveContent(imported);
        content = window.FOTBStorage.getContent();
        renderAllEditors();
      } catch (error) {
        alert("El archivo no es un JSON valido.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function escapeAttribute(value) {
    return escapeHtml(value).replaceAll("`", "&#096;");
  }

  init();
})();
