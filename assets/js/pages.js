(function () {
  const content = window.FOTBStorage.getContent();
  const page = document.body.dataset.page;
  const params = new URLSearchParams(window.location.search);

  function init() {
    renderCommon();
    setupMenu();

    const renderers = {
      "blog-list": renderBlogList,
      "post-detail": renderPostDetail,
      "product-list": renderProductList,
      "product-detail": renderProductDetail,
      "routine-list": renderRoutineList,
      "routine-detail": renderRoutineDetail,
      "gallery-list": renderGalleryList
    };

    renderers[page]?.();
  }

  function renderCommon() {
    document.querySelectorAll("[data-site-name]").forEach((element) => {
      element.textContent = content.site.name;
    });
    document.querySelectorAll("[data-footer-text]").forEach((element) => {
      element.textContent = content.site.footerText;
    });
    document.querySelectorAll("[data-products-copy]").forEach((element) => {
      element.textContent = content.site.productsCopy;
    });
  }

  function renderBlogList() {
    const root = document.querySelector("[data-page-list]");
    if (!root) return;

    root.innerHTML = content.posts.map((post) => `
      <article class="article-card">
        <div>
          <span class="tag">${escapeHtml(post.tag)}</span>
          <h3>${escapeHtml(post.title)}</h3>
          <p>${escapeHtml(post.excerpt)}</p>
          <span class="meta-pill">${escapeHtml(post.readTime || "Guia")}</span>
        </div>
        <a class="read-link" href="post.html?slug=${escapeAttribute(post.slug)}">Leer guia</a>
      </article>
    `).join("");
  }

  function renderPostDetail() {
    const post = findBySlug(content.posts);
    const root = document.querySelector("[data-detail]");
    if (!root || !post) return renderNotFound(root, "No encontramos esta guia.", "blog.html", "Volver al blog");

    document.title = `${post.title} | ${content.site.name}`;
    const relatedProducts = getBySlugs(content.products, post.relatedProducts);
    const routine = content.routines.find((item) => item.slug === post.relatedRoutine);

    root.innerHTML = `
      ${detailHero({
        eyebrow: post.tag,
        title: post.title,
        copy: post.excerpt,
        image: post.image,
        meta: post.readTime
      })}
      <section class="section light">
        <div class="content-layout">
          <article class="prose">
            ${paragraphs(post.body)}
            ${listBlock("Puntos clave", post.tips)}
          </article>
          <aside class="side-panel">
            <h2>Siguiente paso</h2>
            ${routine ? `
              <p>Practica lo aprendido con una rutina relacionada.</p>
              <a class="button" href="rutina.html?slug=${escapeAttribute(routine.slug)}">Ver rutina</a>
            ` : `
              <p>Explora mas guias para seguir mejorando tu entrenamiento.</p>
              <a class="button" href="blog.html">Ver mas guias</a>
            `}
          </aside>
        </div>
      </section>
      ${relatedProducts.length ? relatedSection("Equipo relacionado", relatedProducts.map(productCard).join("")) : ""}
    `;
  }

  function renderProductList() {
    const root = document.querySelector("[data-page-list]");
    if (!root) return;
    root.innerHTML = content.products.map(productCard).join("");
  }

  function renderProductDetail() {
    const product = findBySlug(content.products);
    const root = document.querySelector("[data-detail]");
    if (!root || !product) return renderNotFound(root, "No encontramos este producto.", "equipo.html", "Volver a equipo");

    document.title = `${product.title} | ${content.site.name}`;
    const relatedPosts = content.posts.filter((post) => splitSlugs(post.relatedProducts).includes(product.slug)).slice(0, 3);

    root.innerHTML = `
      ${detailHero({
        eyebrow: product.label,
        title: product.title,
        copy: product.description,
        image: product.image,
        meta: "Equipo recomendado"
      })}
      <section class="section light">
        <div class="content-layout">
          <article class="prose">
            <h2>Para que sirve</h2>
            <p>${escapeHtml(product.bestFor)}</p>
            <h2>Como usarlo bien</h2>
            ${paragraphs(product.details)}
            ${listBlock("Antes de comprar", product.specs)}
          </article>
          <aside class="side-panel">
            <h2>Ver disponibilidad</h2>
            <p>Revisa precio, medidas y disponibilidad antes de comprar.</p>
            <a class="button" href="${escapeAttribute(product.link)}" target="_blank" rel="noopener">${escapeHtml(product.cta || "Comprar")}</a>
            <a class="button secondary" href="equipo.html">Mas equipo</a>
          </aside>
        </div>
      </section>
      ${relatedPosts.length ? relatedSection("Guias relacionadas", relatedPosts.map(postCard).join("")) : ""}
    `;
  }

  function renderRoutineList() {
    const root = document.querySelector("[data-page-list]");
    if (!root) return;
    root.innerHTML = content.routines.map(routineCard).join("");
  }

  function renderRoutineDetail() {
    const routine = findBySlug(content.routines);
    const root = document.querySelector("[data-detail]");
    if (!root || !routine) return renderNotFound(root, "No encontramos esta rutina.", "rutinas.html", "Volver a rutinas");

    document.title = `${routine.title} | ${content.site.name}`;
    const products = getBySlugs(content.products, routine.products);

    root.innerHTML = `
      ${detailHero({
        eyebrow: routine.level,
        title: routine.title,
        copy: routine.goal,
        image: content.site.heroImage,
        meta: routine.duration
      })}
      <section class="section light">
        <div class="content-layout">
          <article class="prose">
            <h2>Calentamiento</h2>
            <p>${escapeHtml(routine.warmup)}</p>
            ${listBlock("Plan de trabajo", routine.plan)}
          </article>
          <aside class="side-panel">
            <h2>Como medir progreso</h2>
            <p>Sube dificultad solo cuando puedas mantener tecnica limpia, respiracion controlada y repeticiones sin dolor.</p>
            <a class="button" href="blog.html">Leer guias</a>
          </aside>
        </div>
      </section>
      ${products.length ? relatedSection("Equipo util para esta rutina", products.map(productCard).join("")) : ""}
    `;
  }

  function renderGalleryList() {
    const root = document.querySelector("[data-page-list]");
    if (!root) return;
    root.innerHTML = content.gallery.map((item) => `
      <figure class="gallery-card gallery-card-large">
        <img src="${escapeAttribute(item.image)}" alt="${escapeAttribute(item.title)}" loading="lazy">
        <figcaption>
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.caption)}</span>
        </figcaption>
      </figure>
    `).join("");
  }

  function detailHero({ eyebrow, title, copy, image, meta }) {
    return `
      <section class="detail-hero" style="--detail-image: url('${escapeAttribute(image || content.site.heroImage)}')">
        <div>
          <a class="crumb" href="index.html">Inicio</a>
          <p class="eyebrow">${escapeHtml(eyebrow)}</p>
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(copy)}</p>
          ${meta ? `<span class="meta-pill">${escapeHtml(meta)}</span>` : ""}
        </div>
      </section>
    `;
  }

  function relatedSection(title, cards) {
    return `
      <section class="section">
        <div class="section-header">
          <h2>${escapeHtml(title)}</h2>
          <p>Continua el recorrido con contenido y herramientas que conectan con este tema.</p>
        </div>
        <div class="article-grid">${cards}</div>
      </section>
    `;
  }

  function postCard(post) {
    return `
      <article class="article-card">
        <div>
          <span class="tag">${escapeHtml(post.tag)}</span>
          <h3>${escapeHtml(post.title)}</h3>
          <p>${escapeHtml(post.excerpt)}</p>
        </div>
        <a class="read-link" href="post.html?slug=${escapeAttribute(post.slug)}">Leer guia</a>
      </article>
    `;
  }

  function productCard(product) {
    return `
      <article class="product-card rich-card">
        <img src="${escapeAttribute(product.image || content.site.heroImage)}" alt="${escapeAttribute(product.title)}" loading="lazy">
        <div>
          <span class="price-note">${escapeHtml(product.label)}</span>
          <h3>${escapeHtml(product.title)}</h3>
          <p>${escapeHtml(product.description)}</p>
        </div>
        <div class="card-actions">
          <a class="read-link" href="producto.html?slug=${escapeAttribute(product.slug)}">Ver detalle</a>
          <a class="read-link muted-link" href="${escapeAttribute(product.link)}" target="_blank" rel="noopener">Comprar</a>
        </div>
      </article>
    `;
  }

  function routineCard(routine) {
    return `
      <article class="routine-item">
        <span class="routine-number">${escapeHtml(routine.number)}</span>
        <h3>${escapeHtml(routine.title)}</h3>
        <p>${escapeHtml(routine.description)}</p>
        <span class="meta-pill">${escapeHtml(routine.duration || routine.level)}</span>
        <a class="read-link" href="rutina.html?slug=${escapeAttribute(routine.slug)}">Ver rutina</a>
      </article>
    `;
  }

  function listBlock(title, value) {
    const items = splitLines(value);
    if (!items.length) return "";
    return `
      <h2>${escapeHtml(title)}</h2>
      <ul>
        ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    `;
  }

  function paragraphs(value) {
    return splitParagraphs(value).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
  }

  function findBySlug(items) {
    const slug = params.get("slug");
    if (!slug) return items[0];
    return items.find((item) => item.slug === slug);
  }

  function getBySlugs(items, value) {
    const slugs = splitSlugs(value);
    return items.filter((item) => slugs.includes(item.slug));
  }

  function splitSlugs(value) {
    return String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
  }

  function splitLines(value) {
    return String(value || "").split("\n").map((item) => item.trim()).filter(Boolean);
  }

  function splitParagraphs(value) {
    return String(value || "").split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);
  }

  function renderNotFound(root, message, href, label) {
    if (!root) return;
    root.innerHTML = `
      <section class="page-hero">
        <p class="eyebrow">404</p>
        <h1>${escapeHtml(message)}</h1>
        <p>El contenido pudo cambiar o el enlace no existe.</p>
        <a class="button" href="${escapeAttribute(href)}">${escapeHtml(label)}</a>
      </section>
    `;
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

  init();
})();
