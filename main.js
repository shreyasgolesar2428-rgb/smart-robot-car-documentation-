/* =========================================================
   Main site interactions
   - navigation, scroll-spy, reveal animations
   - data tables from js/config.js
   - image / video upload slots (saved in this browser via IndexedDB)
   - gallery with filters, uploads and zoomable lightbox
   ========================================================= */
(function () {
  "use strict";

  const P = window.PROJECT || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 3200);
  }
  window.siteToast = toast;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const TBD = '<span class="tbd">To be added</span>';
  const show = (value) => (value === null || value === undefined || value === "" ? TBD : escapeHtml(value));

  /* ---------------- Navigation ---------------- */
  function initNavigation() {
    const navbar = $("#navbar");
    const progress = $("#scrollProgress");
    const toggle = $("#navToggle");
    const links = $("#navLinks");

    function onScroll() {
      navbar.classList.toggle("scrolled", window.scrollY > 20);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function closeMenu() {
      links.classList.remove("open");
      toggle.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    }

    toggle.addEventListener("click", () => {
      const open = !links.classList.contains("open");
      links.classList.toggle("open", open);
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("nav-open", open);
    });

    $$(".nav-drop-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dropdown = btn.parentElement;
        const wasOpen = dropdown.classList.contains("open");
        $$(".nav-dropdown").forEach((d) => d.classList.remove("open"));
        dropdown.classList.toggle("open", !wasOpen);
      });
    });

    $$("#navLinks a").forEach((a) => a.addEventListener("click", () => {
      closeMenu();
      $$(".nav-dropdown").forEach((d) => d.classList.remove("open"));
    }));

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".nav-dropdown")) {
        $$(".nav-dropdown").forEach((d) => d.classList.remove("open"));
      }
    });

    // Scroll-spy
    const sections = $$("main section[id]");
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        const id = entry.target.id;
        $$("#navLinks a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id && !a.classList.contains("nav-cta")));
        $$(".nav-dropdown").forEach((d) => d.classList.toggle("active", !!d.querySelector('a[href="#' + id + '"]')));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------------- Reveal on scroll ---------------- */
  function initReveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach((el) => io.observe(el));

    const svg = $(".wiring-svg");
    if (svg) {
      const svgObserver = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          svg.classList.add("drawn");
          svgObserver.disconnect();
        }
      }, { threshold: 0.3 });
      svgObserver.observe(svg);
    }
  }

  /* ---------------- Tables from config ---------------- */
  function renderKeyValueTable(id, rows) {
    const table = document.getElementById(id);
    if (!table || !rows) {
      return;
    }
    table.innerHTML = "<tbody>" + rows.map((r) => `<tr><td>${escapeHtml(r.label)}</td><td>${show(r.value)}</td></tr>`).join("") + "</tbody>";
  }

  function renderTables() {
    renderKeyValueTable("basePlateTable", P.basePlate);
    renderKeyValueTable("printSettingsTable", P.printSettings);

    const parts = $("#printedPartsTable");
    if (parts && P.printedParts) {
      parts.innerHTML = "<thead><tr><th>Part</th><th>Purpose</th><th>Material</th><th>Notes</th></tr></thead><tbody>" +
        P.printedParts.map((p) => `<tr><td>${show(p.part)}</td><td>${show(p.purpose)}</td><td>${show(p.material)}</td><td>${show(p.notes)}</td></tr>`).join("") +
        "</tbody>";
    }

    const pins = $("#pinTable");
    if (pins && P.pins) {
      pins.innerHTML = "<thead><tr><th>From</th><th>GPIO</th><th>To</th><th>Purpose</th></tr></thead><tbody>" +
        P.pins.map((p) => `<tr><td>${escapeHtml(p.from)}</td><td>${p.gpio === null ? TBD : '<span class="gpio">' + escapeHtml(p.gpio) + "</span>"}</td><td>${escapeHtml(p.to)}</td><td>${escapeHtml(p.purpose)}</td></tr>`).join("") +
        "</tbody>";
    }

    const perf = $("#performanceTable");
    if (perf && P.performance) {
      perf.innerHTML = "<thead><tr><th>Test</th><th>Observation</th></tr></thead><tbody>" +
        P.performance.map((p) => `<tr><td>${escapeHtml(p.test)}</td><td>${show(p.observation)}</td></tr>`).join("") +
        "</tbody>";
    }
  }

  /* ---------------- Tabs, accordion, compare, copy ---------------- */
  function initWidgets() {
    $$(".tabs").forEach((tabs) => {
      $$(".tab-buttons button", tabs).forEach((btn) => {
        btn.addEventListener("click", () => {
          $$(".tab-buttons button", tabs).forEach((b) => b.classList.toggle("active", b === btn));
          $$(".tab-panel", tabs).forEach((p) => p.classList.toggle("active", p.id === btn.dataset.tab));
        });
      });
    });

    $$(".acc-head").forEach((head) => {
      head.addEventListener("click", () => head.parentElement.classList.toggle("open"));
    });

    const compare = $("#compare");
    const range = $("#compareRange");
    if (compare && range) {
      const update = () => compare.style.setProperty("--pos", range.value + "%");
      range.addEventListener("input", update);
      update();
    }

    $$(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = document.getElementById(btn.dataset.copy);
        try {
          await navigator.clipboard.writeText(target.innerText);
          toast("Copied to clipboard");
        } catch (err) {
          toast("Copy failed — select the text manually");
        }
      });
    });

    const year = $("#year");
    if (year) {
      year.textContent = new Date().getFullYear();
    }
  }

  /* ---------------- IndexedDB media store ---------------- */
  const MediaStore = (() => {
    let dbPromise = null;
    function open() {
      if (!("indexedDB" in window)) {
        return Promise.reject(new Error("IndexedDB not available"));
      }
      if (!dbPromise) {
        dbPromise = new Promise((resolve, reject) => {
          const req = indexedDB.open("lfr-project-media", 1);
          req.onupgradeneeded = () => req.result.createObjectStore("media", { keyPath: "key" });
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      return dbPromise;
    }
    function tx(mode, fn) {
      return open().then((db) => new Promise((resolve, reject) => {
        const t = db.transaction("media", mode);
        const store = t.objectStore("media");
        const result = fn(store);
        t.oncomplete = () => resolve(result && result.result !== undefined ? result.result : undefined);
        t.onerror = () => reject(t.error);
      }));
    }
    return {
      put: (record) => tx("readwrite", (s) => s.put(record)),
      get: (key) => tx("readonly", (s) => s.get(key)),
      remove: (key) => tx("readwrite", (s) => s.delete(key)),
      all: () => tx("readonly", (s) => s.getAll())
    };
  })();

  /* ---------------- Upload slots ---------------- */
  function initSlots() {
    $$(".media-slot[data-slot]").forEach((slot) => {
      const key = "slot:" + slot.dataset.slot;
      const kind = slot.dataset.kind === "video" ? "video" : "image";
      const input = document.createElement("input");
      input.type = "file";
      input.accept = kind === "video" ? "video/*" : "image/*";
      input.hidden = true;
      slot.appendChild(input);

      const actions = document.createElement("div");
      actions.className = "slot-actions";
      actions.innerHTML =
        `<button type="button" class="slot-btn upload"><i data-lucide="upload"></i> ${kind === "video" ? "Upload video" : "Upload photo"}</button>` +
        '<button type="button" class="slot-btn danger remove" hidden><i data-lucide="trash-2"></i></button>';

      // Inside the before/after slider the actions must sit above the drag handle.
      const compare = slot.closest(".compare");
      (compare || slot).appendChild(actions);

      const uploadBtn = $(".upload", actions);
      const removeBtn = $(".remove", actions);
      let objectUrl = null;

      function render(blob, name) {
        $$("img.slot-media, video.slot-media", slot).forEach((el) => el.remove());
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
          objectUrl = null;
        }
        if (!blob) {
          slot.classList.remove("has-media");
          removeBtn.hidden = true;
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        const el = document.createElement(kind === "video" ? "video" : "img");
        el.className = "slot-media";
        el.src = objectUrl;
        if (kind === "video") {
          el.controls = true;
          el.playsInline = true;
        } else {
          el.alt = name || "Uploaded project photo";
        }
        slot.insertBefore(el, slot.firstChild);
        slot.classList.add("has-media");
        removeBtn.hidden = false;
        slot.dataset.caption = name || "";
      }

      uploadBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        input.click();
      });
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (!file) {
          return;
        }
        render(file, file.name);
        try {
          await MediaStore.put({ key, blob: file, name: file.name, type: file.type, time: Date.now() });
          toast("Saved in this browser. To publish it, add the file to assets/ — see README.");
        } catch (err) {
          toast("Shown for this session only (browser storage unavailable).");
        }
        input.value = "";
      });
      removeBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        render(null);
        try {
          await MediaStore.remove(key);
        } catch (err) {
          /* ignore */
        }
      });

      slot.addEventListener("click", (e) => {
        if (kind !== "image" || !slot.classList.contains("has-media") || e.target.closest(".slot-actions")) {
          return;
        }
        const img = $("img.slot-media", slot);
        Lightbox.open([{ src: img.src, caption: slot.dataset.caption || "Uploaded photo" }], 0);
      });

      MediaStore.get(key).then((rec) => {
        if (rec && rec.blob) {
          render(rec.blob, rec.name);
        }
      }).catch(() => {});
    });
    refreshIcons();
  }

  /* ---------------- Gallery ---------------- */
  const Gallery = (() => {
    const grid = () => $("#galleryGrid");
    let filter = "all";
    let uploaded = [];

    function itemsVisible() {
      return $$(".g-item:not(.hidden)", grid()).map((el) => ({ src: $("img", el).src, caption: el.dataset.caption }));
    }

    function render() {
      const base = (P.gallery || []).map((g) => ({ ...g, key: null }));
      const ups = uploaded.map((u) => ({ src: u.url, caption: u.name, tag: "uploaded", key: u.key }));
      const all = base.concat(ups);
      grid().innerHTML = all.map((item, i) => `
        <figure class="g-item" tabindex="0" data-tag="${escapeHtml(item.tag)}" data-caption="${escapeHtml(item.caption)}" data-index="${i}">
          ${item.key ? `<button type="button" class="slot-btn danger g-del" data-key="${escapeHtml(item.key)}" aria-label="Remove photo"><i data-lucide="trash-2"></i></button>` : ""}
          <img src="${item.src}" alt="${escapeHtml(item.caption)}" loading="lazy" />
          <span class="g-zoom"><i data-lucide="zoom-in"></i></span>
          <figcaption>${escapeHtml(item.caption)}</figcaption>
        </figure>`).join("");
      applyFilter();
      refreshIcons();
    }

    function applyFilter() {
      let shown = 0;
      $$(".g-item", grid()).forEach((el) => {
        const hide = filter !== "all" && el.dataset.tag !== filter;
        el.classList.toggle("hidden", hide);
        if (!hide) {
          shown += 1;
        }
      });
      let empty = $(".gallery-empty", grid().parentElement);
      if (!shown) {
        if (!empty) {
          empty = document.createElement("p");
          empty.className = "gallery-empty";
          grid().after(empty);
        }
        empty.textContent = filter === "uploaded" ? "No uploaded photos yet — use “Add Photos”." : "No photos in this category yet.";
      } else if (empty) {
        empty.remove();
      }
    }

    async function loadUploads() {
      try {
        const records = await MediaStore.all();
        uploaded.forEach((u) => URL.revokeObjectURL(u.url));
        uploaded = records.filter((r) => r.key.startsWith("gallery:")).sort((a, b) => a.time - b.time)
          .map((r) => ({ key: r.key, name: r.name, url: URL.createObjectURL(r.blob) }));
      } catch (err) {
        /* storage unavailable */
      }
      render();
    }

    function init() {
      $$("#galleryFilters button").forEach((btn) => {
        btn.addEventListener("click", () => {
          filter = btn.dataset.filter;
          $$("#galleryFilters button").forEach((b) => b.classList.toggle("active", b === btn));
          applyFilter();
        });
      });

      grid().addEventListener("click", async (e) => {
        const del = e.target.closest(".g-del");
        if (del) {
          e.stopPropagation();
          try {
            await MediaStore.remove(del.dataset.key);
          } catch (err) {
            /* ignore */
          }
          uploaded = uploaded.filter((u) => u.key !== del.dataset.key);
          render();
          return;
        }
        const item = e.target.closest(".g-item");
        if (item) {
          const visible = $$(".g-item:not(.hidden)", grid());
          Lightbox.open(itemsVisible(), visible.indexOf(item));
        }
      });
      grid().addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.target.classList.contains("g-item")) {
          e.target.click();
        }
      });

      $("#galleryUpload").addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/"));
        for (const file of files) {
          const key = "gallery:" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
          const record = { key, blob: file, name: file.name, type: file.type, time: Date.now() };
          try {
            await MediaStore.put(record);
          } catch (err) {
            /* session only */
          }
          uploaded.push({ key, name: file.name, url: URL.createObjectURL(file) });
        }
        e.target.value = "";
        if (files.length) {
          render();
          toast(`${files.length} photo(s) added to the gallery`);
        }
      });

      render();
      loadUploads();
    }

    return { init };
  })();

  /* ---------------- Lightbox with zoom & pan ---------------- */
  const Lightbox = (() => {
    const box = $("#lightbox");
    const img = $("#lbImg");
    const stage = $("#lbStage");
    let list = [];
    let index = 0;
    let scale = 1;
    let tx = 0;
    let ty = 0;
    const pointers = new Map();
    let pinchStart = null;
    let dragStart = null;

    function apply() {
      img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      stage.classList.toggle("zoomed", scale > 1.01);
      $("#lbZoomLevel").textContent = Math.round(scale * 100) + "%";
    }
    function setScale(next, cx, cy) {
      const s = Math.min(6, Math.max(1, next));
      if (cx !== undefined) {
        const rect = stage.getBoundingClientRect();
        const ox = cx - rect.left - rect.width / 2;
        const oy = cy - rect.top - rect.height / 2;
        tx = ox - ((ox - tx) * s) / scale;
        ty = oy - ((oy - ty) * s) / scale;
      }
      scale = s;
      if (scale === 1) {
        tx = 0;
        ty = 0;
      }
      apply();
    }
    function reset() {
      scale = 1;
      tx = 0;
      ty = 0;
      apply();
    }
    function showItem() {
      const item = list[index];
      if (!item) {
        return;
      }
      reset();
      img.src = item.src;
      img.alt = item.caption || "";
      $("#lbCaption").textContent = item.caption || "";
      $("#lbCounter").textContent = `${index + 1} / ${list.length}`;
      const multi = list.length > 1;
      $("#lbPrev").style.display = multi ? "" : "none";
      $("#lbNext").style.display = multi ? "" : "none";
    }
    function open(items, start) {
      list = items;
      index = Math.max(0, start || 0);
      showItem();
      box.classList.add("open");
      box.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
    function close() {
      box.classList.remove("open");
      box.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    function step(dir) {
      index = (index + dir + list.length) % list.length;
      showItem();
    }

    $("#lbClose").addEventListener("click", close);
    $("#lbPrev").addEventListener("click", () => step(-1));
    $("#lbNext").addEventListener("click", () => step(1));
    $("#lbZoomIn").addEventListener("click", () => setScale(scale * 1.4));
    $("#lbZoomOut").addEventListener("click", () => setScale(scale / 1.4));
    $("#lbZoomReset").addEventListener("click", reset);
    stage.addEventListener("click", (e) => {
      if (e.target === stage && scale === 1) {
        close();
      }
    });
    img.addEventListener("dblclick", (e) => (scale > 1 ? reset() : setScale(2.5, e.clientX, e.clientY)));
    stage.addEventListener("wheel", (e) => {
      e.preventDefault();
      setScale(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
    }, { passive: false });

    stage.addEventListener("pointerdown", (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage.setPointerCapture(e.pointerId);
      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale };
      } else {
        dragStart = { x: e.clientX - tx, y: e.clientY - ty, sx: e.clientX };
      }
    });
    stage.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) {
        return;
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2 && pinchStart) {
        const [a, b] = Array.from(pointers.values());
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        setScale(pinchStart.scale * (dist / pinchStart.dist), (a.x + b.x) / 2, (a.y + b.y) / 2);
      } else if (dragStart && scale > 1) {
        tx = e.clientX - dragStart.x;
        ty = e.clientY - dragStart.y;
        apply();
      }
    });
    function endPointer(e) {
      if (dragStart && scale === 1 && pointers.size === 1 && list.length > 1) {
        const dx = e.clientX - dragStart.sx;
        if (Math.abs(dx) > 60) {
          step(dx < 0 ? 1 : -1);
        }
      }
      pointers.delete(e.pointerId);
      if (pointers.size < 2) {
        pinchStart = null;
      }
      if (!pointers.size) {
        dragStart = null;
      }
    }
    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);

    document.addEventListener("keydown", (e) => {
      if (!box.classList.contains("open")) {
        return;
      }
      if (e.key === "Escape") {
        close();
      } else if (e.key === "ArrowRight") {
        step(1);
      } else if (e.key === "ArrowLeft") {
        step(-1);
      } else if (e.key === "+" || e.key === "=") {
        setScale(scale * 1.4);
      } else if (e.key === "-") {
        setScale(scale / 1.4);
      }
    });

    // All static photos on the page open in the lightbox as one browsable set.
    function bindStatic() {
      const els = $$("[data-lightbox]");
      const items = els.map((el) => ({ src: el.dataset.lightbox, caption: el.dataset.caption || "" }));
      els.forEach((el, i) => el.addEventListener("click", () => open(items, i)));
    }

    return { open, bindStatic };
  })();

  /* ---------------- Boot ---------------- */
  document.addEventListener("DOMContentLoaded", () => {
    renderTables();
    refreshIcons();
    initNavigation();
    initReveal();
    initWidgets();
    initSlots();
    Gallery.init();
    Lightbox.bindStatic();
  });
})();
