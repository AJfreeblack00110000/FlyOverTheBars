(function () {
  const content = window.FOTBStorage.getContent();

  function text(selector, value) {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  }

  function setHref(selector, value) {
    const element = document.querySelector(selector);
    if (element) element.href = value;
  }

  function externalAttrs(anchor) {
    const href = anchor.getAttribute("href") || "";
    if (href.startsWith("http")) {
      anchor.target = "_blank";
      anchor.rel = "noopener";
    }
  }

  function renderSite() {
    document.title = `${content.site.name} | Calistenia Mexico`;
    text("[data-site-name]", content.site.name);
    text("[data-hero-kicker]", content.site.heroKicker);
    text("[data-hero-title]", content.site.heroTitle);
    text("[data-hero-copy]", content.site.heroCopy);
    text("[data-products-copy]", content.site.productsCopy);
    text("[data-lead-title]", content.site.leadTitle);
    text("[data-lead-copy]", content.site.leadCopy);
    text("[data-footer-text]", content.site.footerText);
    setHref("[data-lead-link]", content.site.leadLink);

    const hero = document.querySelector("[data-hero]");
    if (hero && content.site.heroImage) {
      hero.style.setProperty("--hero-image", `url("${content.site.heroImage}")`);
    }
  }

  function renderStats() {
    const root = document.querySelector("[data-stats]");
    if (!root) return;
    root.innerHTML = content.stats.map((item) => `
      <div class="stat">
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.text)}</span>
      </div>
    `).join("");
  }

  function renderPosts() {
    const root = document.querySelector("[data-posts]");
    if (!root) return;
    root.innerHTML = content.posts.map((post) => `
      <article class="article-card">
        <div>
          <span class="tag">${escapeHtml(post.tag)}</span>
          <h3>${escapeHtml(post.title)}</h3>
          <p>${escapeHtml(post.excerpt)}</p>
        </div>
        <a class="read-link" href="${escapeAttribute(post.link || `post.html?slug=${post.slug}`)}">${escapeHtml(post.cta || "Leer guia")}</a>
      </article>
    `).join("");
    root.querySelectorAll("a").forEach(externalAttrs);
  }

  function renderProducts() {
    const root = document.querySelector("[data-products]");
    if (!root) return;
    root.innerHTML = content.products.map((product) => `
      <article class="product-card">
        <div>
          <span class="price-note">${escapeHtml(product.label)}</span>
          <h3>${escapeHtml(product.title)}</h3>
          <p>${escapeHtml(product.description)}</p>
        </div>
        <a class="read-link" href="producto.html?slug=${escapeAttribute(product.slug)}">Ver detalle</a>
      </article>
    `).join("");
    root.querySelectorAll("a").forEach(externalAttrs);
  }

  function renderRoutines() {
    const root = document.querySelector("[data-routines]");
    if (!root) return;
    root.innerHTML = content.routines.map((routine) => `
      <article class="routine-item">
        <span class="routine-number">${escapeHtml(routine.number)}</span>
        <h3>${escapeHtml(routine.title)}</h3>
        <p>${escapeHtml(routine.description)}</p>
        <a class="read-link" href="rutina.html?slug=${escapeAttribute(routine.slug)}">Ver rutina</a>
      </article>
    `).join("");
  }

  function renderGallery() {
    const root = document.querySelector("[data-gallery]");
    if (!root) return;
    root.innerHTML = content.gallery.map((item) => `
      <figure class="gallery-card">
        <img src="${escapeAttribute(item.image)}" alt="${escapeAttribute(item.title)}" loading="lazy">
        <figcaption>
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.caption)}</span>
          <a class="read-link" href="${escapeAttribute(item.link || "galeria.html")}">Ver galeria</a>
        </figcaption>
      </figure>
    `).join("");
  }

  function setupMenu() {
    const button = document.querySelector("[data-menu-button]");
    const nav = document.querySelector("[data-nav]");
    if (!button || !nav) return;

    button.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      button.setAttribute("aria-expanded", String(isOpen));
    });

    nav.addEventListener("click", (event) => {
      if (event.target.matches("a")) {
        nav.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
      }
    });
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

  renderSite();
  renderStats();
  renderPosts();
  renderProducts();
  renderRoutines();
  renderGallery();
  setupMenu();
})();
