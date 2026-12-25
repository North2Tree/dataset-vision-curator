(function () {
  const vscode = acquireVsCodeApi();
  const FILTER_VERSION = 3;
  const FILTER_MIN = -500;
  const FILTER_MAX = 1000;
  const FILTER_KEY_STEP = 10;

  const savedState = vscode.getState() || {};
  const hasSavedFilter = savedState.filterVersion === FILTER_VERSION;

  const state = {
    items: [],
    activeId: null,
    contextId: null,
    thumbSize: Number(savedState.thumbSize) || 150,
    brightness:
      hasSavedFilter && Number.isFinite(Number(savedState.brightness))
        ? Number(savedState.brightness)
        : 0,
    contrast:
      hasSavedFilter && Number.isFinite(Number(savedState.contrast))
        ? Number(savedState.contrast)
        : 0,
    hasUserFilterState: hasSavedFilter,
    overscanRows: 2,
    lastRangeKey: "",
    lightboxOpen: false,
    filterPopoverOpen: false,
    previewFilterPopoverOpen: false
  };

  const grid = document.getElementById("grid");
  const gridScroll = document.getElementById("grid-scroll");
  const folderName = document.getElementById("folder-name");
  const totalCount = document.getElementById("total-count");
  const markedCount = document.getElementById("marked-count");
  const previewImage = document.getElementById("preview-image");
  const previewMark = document.getElementById("preview-mark");
  const previewMarkButton = document.getElementById("preview-mark-button");
  const previewMarkLabel = document.getElementById("preview-mark-label");
  const lightboxName = document.getElementById("lightbox-name");
  const lightboxPath = document.getElementById("lightbox-path");
  const previewStatus = document.getElementById("preview-status");
  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightbox-backdrop");
  const closeButton = document.getElementById("close-button");
  const deleteButton = document.getElementById("delete-button");
  const openButton = document.getElementById("open-button");
  const prevButton = document.getElementById("nav-prev");
  const nextButton = document.getElementById("nav-next");
  const labelChip = document.getElementById("label-chip");
  const labelPopover = document.getElementById("label-popover");
  const labelText = document.getElementById("label-text");
  const labelTranslation = document.getElementById("label-translation");
  const copyLabelButton = document.getElementById("copy-label-button");
  const translateLabelButton = document.getElementById("translate-label-button");
  const contextMenu = document.getElementById("context-menu");
  const contextDelete = document.getElementById("context-delete");
  const contextOpen = document.getElementById("context-open");
  const thumbSizeInput = document.getElementById("thumb-size");
  const thumbSizeValue = document.getElementById("thumb-size-value");
  const filterPopoverToggle = document.getElementById("filter-popover-toggle");
  const filterToggleLabel = document.getElementById("filter-toggle-label");
  const filterPopover = document.getElementById("filter-popover");
  const previewFilterToggle = document.getElementById("preview-filter-toggle");
  const previewFilterLabel = document.getElementById("preview-filter-label");
  const previewFilterPopover = document.getElementById("preview-filter-popover");
  const brightnessInput = document.getElementById("brightness-range");
  const contrastInput = document.getElementById("contrast-range");
  const brightnessValue = document.getElementById("brightness-value");
  const contrastValue = document.getElementById("contrast-value");
  const resetFilterButton = document.getElementById("reset-filter-button");
  const previewBrightnessInput = document.getElementById("preview-brightness");
  const previewContrastInput = document.getElementById("preview-contrast");
  const previewBrightnessValue = document.getElementById("preview-brightness-value");
  const previewContrastValue = document.getElementById("preview-contrast-value");
  const previewResetFilterButton = document.getElementById("preview-reset-filter");
  const setTargetFolderButton = document.getElementById("set-target-folder-button");
  const presetButtons = document.querySelectorAll(".preset-chip");

  function currentItem() {
    return state.items.find((item) => item.id === state.activeId) || null;
  }

  function currentIndex() {
    return state.items.findIndex((item) => item.id === state.activeId);
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function clampFilterValue(value) {
    if (!Number.isFinite(value)) {
      return 0;
    }
    return Math.min(FILTER_MAX, Math.max(FILTER_MIN, Math.round(value)));
  }

  function toCssFilterPercent(signedPercent) {
    if (signedPercent >= 0) {
      return 100 + signedPercent;
    }
    return Math.max(0, 100 + (signedPercent / Math.abs(FILTER_MIN)) * 100);
  }

  function formatSignedPercent(value) {
    return value > 0 ? `+${value}%` : `${value}%`;
  }

  function persistViewState() {
    vscode.setState({
      filterVersion: FILTER_VERSION,
      thumbSize: state.thumbSize,
      brightness: state.brightness,
      contrast: state.contrast
    });
  }

  function renderStats() {
    if (totalCount) {
      totalCount.textContent = `${state.items.length} images`;
    }
    if (markedCount) {
      const count = state.items.reduce((acc, item) => acc + (item.marked ? 1 : 0), 0);
      markedCount.textContent = `★ ${count}`;
      markedCount.classList.toggle("hidden", count === 0);
    }
  }

  function setFilterPopoverOpen(open) {
    state.filterPopoverOpen = open;
    if (filterPopover) {
      filterPopover.classList.toggle("hidden", !open);
    }
    if (filterPopoverToggle) {
      filterPopoverToggle.setAttribute("aria-expanded", String(open));
    }
  }

  function setPreviewFilterPopoverOpen(open) {
    state.previewFilterPopoverOpen = open;
    if (previewFilterPopover) {
      previewFilterPopover.classList.toggle("hidden", !open);
    }
    if (previewFilterToggle) {
      previewFilterToggle.setAttribute("aria-expanded", String(open));
    }
  }

  function updateFilterToggleBadges() {
    const isModified = state.brightness !== 0 || state.contrast !== 0;
    let label = "Adjust";
    if (isModified) {
      const parts = [];
      if (state.brightness !== 0) {
        parts.push(`B ${formatSignedPercent(state.brightness)}`);
      }
      if (state.contrast !== 0) {
        parts.push(`C ${formatSignedPercent(state.contrast)}`);
      }
      label = parts.join(" · ");
    }

    if (filterPopoverToggle && filterToggleLabel) {
      filterPopoverToggle.classList.toggle("is-active", isModified);
      filterToggleLabel.textContent = label;
    }
    if (previewFilterToggle && previewFilterLabel) {
      previewFilterToggle.classList.toggle("is-active", isModified);
      previewFilterLabel.textContent = label;
    }
  }

  function applyImageFilter() {
    state.brightness = clampFilterValue(state.brightness);
    state.contrast = clampFilterValue(state.contrast);

    const cssBrightness = `${toCssFilterPercent(state.brightness).toFixed(2)}%`;
    const cssContrast = `${toCssFilterPercent(state.contrast).toFixed(2)}%`;
    document.documentElement.style.setProperty("--img-brightness", cssBrightness);
    document.documentElement.style.setProperty("--img-contrast", cssContrast);

    const brightnessStr = String(state.brightness);
    const contrastStr = String(state.contrast);
    const brightnessLabel = formatSignedPercent(state.brightness);
    const contrastLabel = formatSignedPercent(state.contrast);

    if (brightnessInput) brightnessInput.value = brightnessStr;
    if (contrastInput) contrastInput.value = contrastStr;
    if (previewBrightnessInput) previewBrightnessInput.value = brightnessStr;
    if (previewContrastInput) previewContrastInput.value = contrastStr;
    if (brightnessValue) brightnessValue.textContent = brightnessLabel;
    if (contrastValue) contrastValue.textContent = contrastLabel;
    if (previewBrightnessValue) previewBrightnessValue.textContent = brightnessLabel;
    if (previewContrastValue) previewContrastValue.textContent = contrastLabel;

    updateFilterToggleBadges();
    persistViewState();
  }

  function resetImageFilter() {
    state.brightness = 0;
    state.contrast = 0;
    state.hasUserFilterState = true;
    applyImageFilter();
  }

  function setActive(id) {
    state.activeId = id;
    ensureActiveVisible();
    renderGrid();
    renderLightbox();
  }

  function openLightbox(id) {
    setFilterPopoverOpen(false);
    setPreviewFilterPopoverOpen(false);
    setActive(id);
    state.lightboxOpen = true;
    lightbox.classList.remove("hidden");
    document.body.classList.add("lightbox-open");
    renderLightbox();
  }

  function closeLightbox() {
    state.lightboxOpen = false;
    setPreviewFilterPopoverOpen(false);
    lightbox.classList.add("hidden");
    document.body.classList.remove("lightbox-open");
    hideLabelPopover();
  }

  function hideLabelPopover() {
    labelPopover.classList.add("hidden");
  }

  function openContextMenu(x, y) {
    contextMenu.style.left = `${x}px`;
    contextMenu.style.top = `${y}px`;
    contextMenu.classList.remove("hidden");
  }

  function closeContextMenu() {
    contextMenu.classList.add("hidden");
    state.contextId = null;
  }

  function ensureActiveVisible() {
    const index = currentIndex();
    if (index < 0) {
      return;
    }
    const layout = getGridLayout();
    const row = Math.floor(index / layout.columns);
    const top = row * layout.rowHeight;
    const bottom = top + layout.rowHeight;
    if (top < gridScroll.scrollTop) {
      gridScroll.scrollTop = top;
    } else if (bottom > gridScroll.scrollTop + gridScroll.clientHeight) {
      gridScroll.scrollTop = bottom - gridScroll.clientHeight;
    }
  }

  function getGridLayout() {
    const gridWidth = Math.max(220, gridScroll.clientWidth - 32);
    const gap = 12;
    const cardWidth = state.thumbSize;
    const columns = Math.max(1, Math.floor((gridWidth + gap) / (cardWidth + gap)));
    const rowHeight = cardWidth + 42;
    return { columns, rowHeight, cardWidth, gap };
  }

  function renderGrid() {
    const layout = getGridLayout();
    const totalRows = Math.ceil(state.items.length / layout.columns);
    const scrollTop = gridScroll.scrollTop;
    const viewportHeight = gridScroll.clientHeight;
    const startRow = Math.max(0, Math.floor(scrollTop / layout.rowHeight) - state.overscanRows);
    const endRow = Math.min(
      totalRows,
      Math.ceil((scrollTop + viewportHeight) / layout.rowHeight) + state.overscanRows
    );
    const startIndex = startRow * layout.columns;
    const endIndex = Math.min(state.items.length, endRow * layout.columns);
    const rangeKey = `${layout.columns}:${startIndex}:${endIndex}:${state.activeId}:${state.thumbSize}`;
    if (rangeKey === state.lastRangeKey) {
      return;
    }
    state.lastRangeKey = rangeKey;

    grid.innerHTML = "";
    grid.style.height = `${Math.max(totalRows * layout.rowHeight, gridScroll.clientHeight)}px`;

    for (let index = startIndex; index < endIndex; index += 1) {
      const item = state.items[index];
      const row = Math.floor(index / layout.columns);
      const column = index % layout.columns;
      const button = document.createElement("button");
      button.className = `thumb ${item.id === state.activeId ? "active" : ""} ${item.marked ? "marked" : ""}`;
      button.dataset.id = item.id;
      button.style.width = `${layout.cardWidth}px`;
      button.style.left = `${column * (layout.cardWidth + layout.gap)}px`;
      button.style.top = `${row * layout.rowHeight}px`;
      button.innerHTML = `
        <img src="${item.webviewSrc}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async" />
        <span class="mark-indicator" aria-label="Marked as favorite">★</span>
        <span class="thumb-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</span>
      `;
      button.addEventListener("click", () => openLightbox(item.id));
      button.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        state.contextId = item.id;
        openContextMenu(event.clientX, event.clientY);
      });
      grid.appendChild(button);
    }
  }

  function renderLightbox() {
    const item = currentItem();
    if (!state.lightboxOpen || !item) {
      previewImage.removeAttribute("src");
      previewImage.alt = "";
      lightboxName.textContent = "";
      lightboxPath.textContent = "";
      previewStatus.textContent = "";
      hideLabelPopover();
      return;
    }

    const index = currentIndex();
    previewImage.src = item.webviewSrc;
    previewImage.alt = item.name;
    lightboxName.textContent = item.name;
    lightboxName.title = item.absPath;
    lightboxPath.textContent = item.absPath;
    lightboxPath.title = item.absPath;
    previewStatus.textContent = `${index + 1} / ${state.items.length}`;
    previewMark.classList.toggle("hidden", !item.marked);
    if (previewMarkButton && previewMarkLabel) {
      previewMarkButton.classList.toggle("is-marked", item.marked);
      previewMarkLabel.textContent = item.marked ? "Marked" : "Mark";
    }
    labelText.textContent = item.labelText || "No label file found.";
    labelTranslation.textContent = "";
    labelTranslation.classList.add("hidden");
    prevButton.disabled = index <= 0;
    nextButton.disabled = index < 0 || index >= state.items.length - 1;
  }

  function moveActive(step) {
    const index = currentIndex();
    if (index < 0) {
      return;
    }
    const next = state.items[index + step];
    if (next) {
      setActive(next.id);
    }
  }

  function deleteCurrent(id) {
    if (!id) {
      return;
    }
    vscode.postMessage({ type: "delete-item", id });
  }

  function openCurrent(id) {
    const item = state.items.find((entry) => entry.id === id);
    if (!item) {
      return;
    }
    vscode.postMessage({ type: "open-file", path: item.absPath });
  }

  function setMarked(marked) {
    const item = currentItem();
    if (!item) {
      return;
    }
    vscode.postMessage({ type: "set-marked", id: item.id, marked });
  }

  function applyLayout() {
    document.documentElement.style.setProperty("--thumb-size", `${state.thumbSize}px`);
    thumbSizeInput.value = String(state.thumbSize);
    if (thumbSizeValue) {
      thumbSizeValue.textContent = `${state.thumbSize}px`;
    }
    state.lastRangeKey = "";
    persistViewState();
    renderGrid();
  }

  function isEditableTarget(target) {
    if (!target || !(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  function bindRangeSync(input, key) {
    if (!input) {
      return;
    }
    input.addEventListener("input", () => {
      state[key] = Number(input.value);
      state.hasUserFilterState = true;
      applyImageFilter();
    });
    input.addEventListener("change", () => {
      input.blur();
    });
    input.addEventListener("pointerup", () => {
      input.blur();
    });
  }

  if (filterPopoverToggle) {
    filterPopoverToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      setFilterPopoverOpen(!state.filterPopoverOpen);
    });
  }

  if (filterPopover) {
    filterPopover.addEventListener("click", (event) => {
      event.stopPropagation();
    });
  }

  if (previewFilterToggle) {
    previewFilterToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      setPreviewFilterPopoverOpen(!state.previewFilterPopoverOpen);
    });
  }

  if (previewFilterPopover) {
    previewFilterPopover.addEventListener("click", (event) => {
      event.stopPropagation();
    });
  }

  if (previewMarkButton) {
    previewMarkButton.addEventListener("click", () => {
      const item = currentItem();
      if (!item) {
        return;
      }
      setMarked(!item.marked);
      previewMarkButton.blur();
    });
  }

  for (const presetBtn of presetButtons) {
    presetBtn.addEventListener("click", () => {
      state.brightness = Number(presetBtn.dataset.brightness) || 0;
      state.contrast = Number(presetBtn.dataset.contrast) || 0;
      state.hasUserFilterState = true;
      applyImageFilter();
      presetBtn.blur();
    });
  }

  deleteButton.addEventListener("click", () => deleteCurrent(state.activeId));
  openButton.addEventListener("click", () => openCurrent(state.activeId));
  closeButton.addEventListener("click", () => closeLightbox());
  prevButton.addEventListener("click", () => moveActive(-1));
  nextButton.addEventListener("click", () => moveActive(1));
  lightboxBackdrop.addEventListener("click", () => closeLightbox());

  contextDelete.addEventListener("click", () => {
    deleteCurrent(state.contextId);
    closeContextMenu();
  });
  contextOpen.addEventListener("click", () => {
    openCurrent(state.contextId);
    closeContextMenu();
  });

  labelChip.addEventListener("mouseenter", () => labelPopover.classList.remove("hidden"));
  labelPopover.addEventListener("mouseenter", () => labelPopover.classList.remove("hidden"));
  labelChip.addEventListener("mouseleave", () => {
    setTimeout(() => {
      if (!labelPopover.matches(":hover")) {
        hideLabelPopover();
      }
    }, 60);
  });
  labelPopover.addEventListener("mouseleave", () => hideLabelPopover());

  labelChip.addEventListener("click", (event) => {
    event.preventDefault();
    const item = currentItem();
    if (!item) {
      return;
    }
    vscode.postMessage({ type: "copy-label", text: item.labelText || "" });
  });

  labelChip.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    const item = currentItem();
    if (!item) {
      return;
    }
    vscode.postMessage({ type: "translate-label", id: item.id, text: item.labelText || "" });
  });

  copyLabelButton.addEventListener("click", () => {
    const item = currentItem();
    if (!item) {
      return;
    }
    vscode.postMessage({ type: "copy-label", text: item.labelText || "" });
  });

  translateLabelButton.addEventListener("click", () => {
    const item = currentItem();
    if (!item) {
      return;
    }
    vscode.postMessage({ type: "translate-label", id: item.id, text: item.labelText || "" });
  });

  thumbSizeInput.addEventListener("input", () => {
    state.thumbSize = Number(thumbSizeInput.value);
    applyLayout();
  });
  thumbSizeInput.addEventListener("change", () => thumbSizeInput.blur());
  thumbSizeInput.addEventListener("pointerup", () => thumbSizeInput.blur());

  bindRangeSync(brightnessInput, "brightness");
  bindRangeSync(contrastInput, "contrast");
  bindRangeSync(previewBrightnessInput, "brightness");
  bindRangeSync(previewContrastInput, "contrast");

  if (resetFilterButton) {
    resetFilterButton.addEventListener("click", () => {
      resetImageFilter();
      resetFilterButton.blur();
    });
  }
  if (previewResetFilterButton) {
    previewResetFilterButton.addEventListener("click", () => {
      resetImageFilter();
      previewResetFilterButton.blur();
    });
  }

  setTargetFolderButton.addEventListener("click", () => {
    vscode.postMessage({ type: "set-target-folder" });
  });

  document.addEventListener("click", (event) => {
    if (!contextMenu.contains(event.target)) {
      closeContextMenu();
    }
    if (
      state.filterPopoverOpen &&
      filterPopover &&
      !filterPopover.contains(event.target) &&
      filterPopoverToggle &&
      !filterPopoverToggle.contains(event.target)
    ) {
      setFilterPopoverOpen(false);
    }
    if (
      state.previewFilterPopoverOpen &&
      previewFilterPopover &&
      !previewFilterPopover.contains(event.target) &&
      previewFilterToggle &&
      !previewFilterToggle.contains(event.target)
    ) {
      setPreviewFilterPopoverOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.previewFilterPopoverOpen) {
        event.preventDefault();
        setPreviewFilterPopoverOpen(false);
        return;
      }
      if (state.filterPopoverOpen && !state.lightboxOpen) {
        event.preventDefault();
        setFilterPopoverOpen(false);
        return;
      }
    }

    if (!state.lightboxOpen || isEditableTarget(event.target)) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteCurrent(state.activeId);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeLightbox();
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveActive(1);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveActive(-1);
      return;
    }

    const lower = event.key.toLowerCase();
    if (lower === "m") {
      event.preventDefault();
      setMarked(true);
      return;
    }
    if (lower === "u") {
      event.preventDefault();
      setMarked(false);
      return;
    }
    if (lower === "c") {
      event.preventDefault();
      vscode.postMessage({ type: "copy-images" });
      return;
    }
    if (lower === "x") {
      event.preventDefault();
      vscode.postMessage({ type: "move-images" });
      return;
    }
    if (lower === "s") {
      event.preventDefault();
      vscode.postMessage({ type: "set-target-folder" });
      return;
    }
    if (lower === "q") {
      event.preventDefault();
      vscode.postMessage({ type: "clear-all-marks" });
      return;
    }
    if (event.key === "=" || event.key === "+") {
      event.preventDefault();
      state.brightness += FILTER_KEY_STEP;
      state.hasUserFilterState = true;
      applyImageFilter();
      return;
    }
    if (event.key === "-") {
      event.preventDefault();
      state.brightness -= FILTER_KEY_STEP;
      state.hasUserFilterState = true;
      applyImageFilter();
      return;
    }
    if (event.key === "]") {
      event.preventDefault();
      state.contrast += FILTER_KEY_STEP;
      state.hasUserFilterState = true;
      applyImageFilter();
      return;
    }
    if (event.key === "[") {
      event.preventDefault();
      state.contrast -= FILTER_KEY_STEP;
      state.hasUserFilterState = true;
      applyImageFilter();
      return;
    }
    if (event.key === "0" || lower === "r") {
      event.preventDefault();
      resetImageFilter();
    }
  });

  gridScroll.addEventListener("scroll", () => {
    renderGrid();
  });

  const resizeObserver = new ResizeObserver(() => {
    state.lastRangeKey = "";
    renderGrid();
  });
  resizeObserver.observe(gridScroll);

  window.addEventListener("message", (event) => {
    const message = event.data;

    if (message.type === "dataset") {
      state.items = message.items;
      folderName.textContent = message.folderName;
      state.activeId = message.focusPath || message.items[0]?.id || null;
      if (!state.hasUserFilterState && message.defaults) {
        state.brightness = Number(message.defaults.brightness) || 0;
        state.contrast = Number(message.defaults.contrast) || 0;
        applyImageFilter();
      }
      renderStats();
      applyLayout();
      renderGrid();
      renderLightbox();
      return;
    }

    if (message.type === "deleted") {
      const index = state.items.findIndex((item) => item.id === message.id);
      if (index >= 0) {
        state.items.splice(index, 1);
      }
      if (state.activeId === message.id) {
        state.activeId =
          state.items[index]?.id || state.items[index - 1]?.id || state.items[0]?.id || null;
      }
      if (!state.items.length) {
        closeLightbox();
      }
      state.lastRangeKey = "";
      renderStats();
      renderGrid();
      renderLightbox();
      return;
    }

    if (message.type === "translated-label") {
      const item = state.items.find((entry) => entry.id === message.id);
      if (!item || item.id !== state.activeId) {
        return;
      }
      labelTranslation.textContent = message.translated || "";
      labelTranslation.classList.remove("hidden");
      labelPopover.classList.remove("hidden");
      return;
    }

    if (message.type === "marked") {
      const item = state.items.find((entry) => entry.id === message.id);
      if (!item) {
        return;
      }
      item.marked = Boolean(message.marked);
      state.lastRangeKey = "";
      renderStats();
      renderGrid();
      renderLightbox();
      return;
    }

    if (message.type === "all-marks-cleared") {
      for (const item of state.items) {
        item.marked = false;
      }
      state.lastRangeKey = "";
      renderStats();
      renderGrid();
      renderLightbox();
      return;
    }

    if (message.type === "moved") {
      const movedIds = new Set(message.ids || []);
      const activeWasMoved = movedIds.has(state.activeId);
      const oldActiveIndex = currentIndex();
      state.items = state.items.filter((item) => !movedIds.has(item.id));
      if (activeWasMoved) {
        state.activeId =
          state.items[oldActiveIndex]?.id ||
          state.items[oldActiveIndex - 1]?.id ||
          state.items[0]?.id ||
          null;
      }
      if (!state.items.length) {
        closeLightbox();
      }
      state.lastRangeKey = "";
      renderStats();
      renderGrid();
      renderLightbox();
    }
  });

  applyImageFilter();
  vscode.postMessage({ type: "ready" });
})();
