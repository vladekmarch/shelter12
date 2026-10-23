(() => {
  const menus = [...document.querySelectorAll(".language-menu, .mobile-menu")];
  let refreshMobileDownload = () => {};

  function closeMenus(except) {
    for (const menu of menus) {
      if (menu !== except) menu.removeAttribute("open");
    }
  }

  for (const menu of menus) {
    menu.addEventListener("toggle", () => {
      if (menu.open) closeMenus(menu);
      refreshMobileDownload();
    });

    for (const link of menu.querySelectorAll("a")) {
      link.addEventListener("click", () => menu.removeAttribute("open"));
    }
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Node)) return;
    if (!menus.some((menu) => menu.contains(event.target))) closeMenus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    const activeElement = document.activeElement;
    const openMenu = menus.find((menu) => menu.open && menu.contains(activeElement))
      ?? menus.find((menu) => menu.open);

    if (!openMenu) return;

    const shouldRestoreFocus = openMenu.contains(activeElement);
    const summary = openMenu.querySelector(":scope > summary");

    openMenu.removeAttribute("open");

    if (shouldRestoreFocus && summary instanceof HTMLElement) {
      event.preventDefault();
      summary.focus();
    }
  });

  for (const track of document.querySelectorAll("[data-gallery-track]")) {
    const controls = track.previousElementSibling;
    if (!controls?.matches?.("[data-gallery-controls]")) continue;

    const cards = [...track.querySelectorAll(".screen-card")];
    const previous = controls.querySelector("[data-gallery-previous]");
    const next = controls.querySelector("[data-gallery-next]");
    const current = controls.querySelector("[data-gallery-current]");
    if (!cards.length || !previous || !next || !current) continue;

    let activeIndex = 0;
    let scrollFrame = 0;
    const controlsParent = controls.parentElement;
    const controlsAnchor = track;
    const mobileGallery = window.matchMedia?.("(max-width: 720px)");

    function syncTrackHeight() {
      if (!mobileGallery?.matches) {
        track.style.removeProperty("height");
        return;
      }
      requestAnimationFrame(() => {
        track.style.height = `${Math.ceil(cards[activeIndex].scrollHeight)}px`;
      });
    }

    function placeControls() {
      if (mobileGallery?.matches) {
        const caption = cards[activeIndex].querySelector(":scope > figcaption");
        cards[activeIndex].insertBefore(controls, caption);
      } else if (controlsParent && controls.parentElement !== controlsParent) {
        controlsParent.insertBefore(controls, controlsAnchor);
      }
      syncTrackHeight();
    }

    function updateControls(index) {
      activeIndex = Math.max(0, Math.min(cards.length - 1, index));
      current.textContent = String(activeIndex + 1);
      previous.disabled = activeIndex === 0;
      next.disabled = activeIndex === cards.length - 1;
      placeControls();
    }

    function showCard(index) {
      updateControls(index);
      track.scrollTo({
        left: cards[activeIndex].offsetLeft - cards[0].offsetLeft,
        behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
      if (window.scrollX) window.scrollTo({ top: window.scrollY, left: 0, behavior: "auto" });
    }

    previous.addEventListener("click", () => showCard(activeIndex - 1));
    next.addEventListener("click", () => showCard(activeIndex + 1));
    track.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      showCard(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
    });
    track.addEventListener("scroll", () => {
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => {
        const trackStart = track.getBoundingClientRect().left;
        const distances = cards.map((card) => Math.abs(card.getBoundingClientRect().left - trackStart));
        updateControls(distances.indexOf(Math.min(...distances)));
      });
    }, { passive: true });

    updateControls(0);
    mobileGallery?.addEventListener?.("change", () => {
      placeControls();
      if (mobileGallery.matches) track.scrollLeft = cards[activeIndex].offsetLeft - cards[0].offsetLeft;
    });
    window.addEventListener("resize", syncTrackHeight);
    for (const image of track.querySelectorAll("img")) {
      if (!image.complete) image.addEventListener("load", syncTrackHeight, { once: true });
    }
  }

  for (const panel of typeof window === "object" ? document.querySelectorAll("details.premium-panel") : []) {
    const mobilePremium = window.matchMedia?.("(max-width: 720px)");
    const syncPremium = () => {
      panel.open = !mobilePremium?.matches;
    };
    syncPremium();
    mobilePremium?.addEventListener?.("change", syncPremium);
  }

  const mobileDownload = document.querySelector?.("[data-mobile-download]");
  if (mobileDownload && document.body && typeof window === "object") {
    const ordinaryStores = [...document.querySelectorAll(".store-buttons")]
      .filter((group) => !group.closest("[data-mobile-download]"));
    const mobileViewport = window.matchMedia?.("(max-width: 720px)");

    function updateMobileDownload() {
      const overlayOpen = menus.some((menu) => menu.open)
        || Boolean(document.querySelector("dialog.image-lightbox[open]"));
      const regularStoreVisible = ordinaryStores.some((group) => {
        const rect = group.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
      });
      const shouldShow = Boolean(mobileViewport?.matches)
        && !regularStoreVisible
        && !overlayOpen;
      mobileDownload.hidden = !shouldShow;
      document.body.classList.toggle("has-mobile-download", shouldShow);
      if (!shouldShow) mobileDownload.removeAttribute("open");
      document.body.classList.toggle("mobile-download-open", shouldShow && mobileDownload.open);
    }

    refreshMobileDownload = updateMobileDownload;
    mobileDownload.addEventListener("toggle", updateMobileDownload);
    mobileViewport?.addEventListener?.("change", updateMobileDownload);

    if (typeof IntersectionObserver === "function") {
      const observer = new IntersectionObserver(updateMobileDownload, { threshold: 0.01 });
      ordinaryStores.forEach((group) => observer.observe(group));
    }

    window.addEventListener("scroll", updateMobileDownload, { passive: true });
    window.addEventListener("resize", updateMobileDownload);

    updateMobileDownload();
  }

  if (typeof HTMLDialogElement !== "function" || typeof document.createElement !== "function") return;

  const imageLinks = [...document.querySelectorAll("a.js-enlarge")];
  if (!imageLinks.length) return;

  const dialog = document.createElement("dialog");
  const frame = document.createElement("div");
  const toolbar = document.createElement("div");
  const viewport = document.createElement("div");
  const image = document.createElement("img");
  const footer = document.createElement("div");
  const caption = document.createElement("p");
  const mode = document.createElement("button");
  const close = document.createElement("button");
  const closeLabel = document.body.dataset.lightboxClose || "Close image";
  const dialogLabel = document.body.dataset.lightboxTitle || "Game screenshot";
  const fitLabel = document.body.dataset.lightboxFit || "Fit image";
  const zoomLabel = document.body.dataset.lightboxZoom || "Larger view";
  let trigger = null;
  let returnScrollY = 0;

  dialog.className = "image-lightbox";
  dialog.setAttribute("aria-label", dialogLabel);
  frame.className = "image-lightbox__frame";
  toolbar.className = "image-lightbox__toolbar";
  viewport.className = "image-lightbox__viewport";
  footer.className = "image-lightbox__footer";
  mode.className = "image-lightbox__mode";
  mode.type = "button";
  mode.setAttribute("aria-pressed", "false");
  mode.textContent = zoomLabel;
  close.className = "image-lightbox__close";
  close.type = "button";
  close.setAttribute("aria-label", closeLabel);
  close.textContent = "×";
  image.decoding = "async";
  toolbar.append(mode, close);
  viewport.append(image);
  footer.append(caption);
  frame.append(toolbar, viewport, footer);
  dialog.append(frame);

  function setImageMode(zoomed) {
    dialog.classList.toggle("image-lightbox--zoom", zoomed);
    mode.setAttribute("aria-pressed", String(zoomed));
    mode.textContent = zoomed ? fitLabel : zoomLabel;
    viewport.scrollTo({ top: 0, left: 0 });
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  for (const link of imageLinks) {
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      returnScrollY = window.scrollY;
      if (!dialog.isConnected) document.body.append(dialog);
      image.src = link.href;
      image.alt = link.dataset.lightboxAlt || "";
      caption.textContent = link.dataset.lightboxCaption || image.alt;
      setImageMode(false);
      if (window.scrollX) window.scrollTo({ top: returnScrollY, left: 0, behavior: "auto" });
      image.addEventListener("load", () => {
        dialog.style.setProperty("--lightbox-natural-width", `${Math.min(image.naturalWidth || 620, 620)}px`);
      }, { once: true });
      dialog.show();
      document.documentElement.classList.add("image-lightbox-open");
      close.focus({ preventScroll: true });
      refreshMobileDownload();
    });
  }

  mode.addEventListener("click", () => setImageMode(!dialog.classList.contains("image-lightbox--zoom")));
  close.addEventListener("click", closeDialog);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !dialog.open) return;
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !dialog.open) return;
    const target = event.shiftKey ? mode : close;
    if (document.activeElement === target) {
      event.preventDefault();
      (event.shiftKey ? close : mode).focus({ preventScroll: true });
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("image-lightbox-open");
    image.removeAttribute("src");
    setImageMode(false);
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    window.scrollTo({ top: returnScrollY, left: 0, behavior: "auto" });
    trigger = null;
    refreshMobileDownload();
  });
})();
