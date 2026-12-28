/* ================================================================
   Benim Dijital Dünyam — İnteraktif JavaScript Uygulaması
   Harita, Fotoğraf Galerisi, Lightbox, Yıldız Efekti ve Canlı Kayıt
   ================================================================ */

(() => {
  "use strict";

  const initialEl = document.getElementById("initialDiaryData");
  const state = {
    data: initialEl ? JSON.parse(initialEl.textContent) : {},
    mapMode: "turkey", // "turkey" | "world"
    selectedRegion: "Tümü",
    showRoute: true,
    selectedPlaceId: null,
    selectedCountryId: null,
    cityPhotoIndex: 0,
    galleryCategory: "Tümü",
    moodFilter: "Tümü",
    projectCategory: "Tümü",
    lightboxIndex: 0,
    lightboxMode: "gallery",
    visiblePhotos: [],
    map: null,
    markersLayer: null,
    routeLayer: null,
    usingOfflineMap: false,
  };

  /* ---------------- Yardımcılar ---------------- */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message, isError = false) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.28s ease";
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  function updateCounters() {
    const placesCount = (state.data.places || []).length;
    const countriesCount = (state.data.dream_countries || []).length;
    const photosCount = (state.data.photos || []).length;
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set("statCities", placesCount);
    set("statCountries", countriesCount);
    set("statPhotos", photosCount);
    set("mapTurkeyCount", placesCount);
    set("mapWorldCount", countriesCount);
  }

  /* ---------------- Navigasyon & Kaydırma ---------------- */
  const header = document.getElementById("siteHeader");
  const scrollProgress = document.getElementById("scrollProgress");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  window.addEventListener("scroll", () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress) {
      scrollProgress.style.width = `${docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0}%`;
    }
    if (header) header.classList.toggle("scrolled", scrollTop > 28);
  }, { passive: true });

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.classList.toggle("open", open);
      navToggle.setAttribute("aria-expanded", String(open));
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // ScrollSpy
  const navAnchors = [...document.querySelectorAll(".nav-links a[data-nav]")];
  const spySections = navAnchors
    .map((a) => document.getElementById(a.dataset.nav))
    .filter(Boolean);

  if ("IntersectionObserver" in window && spySections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navAnchors.forEach((a) => {
              a.classList.toggle("active", a.dataset.nav === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    spySections.forEach((sec) => spyObserver.observe(sec));
  }

  // Scroll Reveal
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealItems.forEach((el) => revealObs.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("visible"));
  }

  /* ---------------- Hızlı Ekleme (FAB) & Modallar ---------------- */
  const fabWrap = document.getElementById("fabWrap");
  const fabToggle = document.getElementById("fabToggle");
  if (fabToggle && fabWrap) {
    fabToggle.addEventListener("click", () => {
      const open = fabWrap.classList.toggle("open");
      const menu = document.getElementById("fabMenu");
      if (menu) menu.setAttribute("aria-hidden", String(!open));
    });
    document.addEventListener("click", (e) => {
      if (!fabWrap.contains(e.target)) fabWrap.classList.remove("open");
    });
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (fabWrap) fabWrap.classList.remove("open");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-open-modal]");
    if (opener) {
      openModal(opener.dataset.openModal);
      return;
    }
    const closer = e.target.closest("[data-close-modal]");
    if (closer) {
      closeModal(closer.dataset.closeModal);
      return;
    }
    if (e.target.classList.contains("modal-backdrop")) {
      closeModal(e.target.id);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop.open").forEach((m) => closeModal(m.id));
    }
    const lightbox = document.getElementById("lightboxModal");
    if (lightbox && lightbox.classList.contains("open")) {
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    }
  });

  /* ---------------- Balık Burcu Yıldızlı Gökyüzü Canvas ---------------- */
  function initStarfield() {
    const canvas = document.getElementById("starfieldCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width = 0, height = 0, stars = [];
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = canvas.width = Math.max(300, rect.width);
      height = canvas.height = Math.max(300, rect.height);
      const count = Math.min(95, Math.floor((width * height) / 14000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.9 + 0.4,
        alpha: Math.random() * 0.7 + 0.2,
        speed: Math.random() * 0.015 + 0.005,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        const twinkle = prefersReduced ? s.alpha : s.alpha * (0.6 + 0.4 * Math.sin(time * s.speed * 0.09 + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 220, 255, ${twinkle.toFixed(3)})`;
        ctx.fill();
      }
      if (!prefersReduced) requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    draw(0);
  }

  /* ---------------- Balık Burcu İç Dünya Notları ---------------- */
  function renderPiscesNotes() {
    const grid = document.getElementById("piscesNotesGrid");
    if (!grid) return;
    const allNotes = state.data.pisces?.notes || [];
    const filtered = state.moodFilter === "Tümü"
      ? allNotes
      : allNotes.filter((n) => n.mood === state.moodFilter);

    if (!filtered.length) {
      grid.innerHTML = `<p style="color:#ccb9eb;grid-column:1/-1;margin:0.5rem 0;">Bu ruh hâlinde henüz not yok. İlk notunu bırakabilirsin 🌙</p>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (n) => `
      <article class="diary-note-card" data-note-id="${escapeHtml(n.id)}">
        <div class="note-card-top">
          <span class="mood-chip">${escapeHtml(n.mood)}</span>
          <time>${escapeHtml(n.date)}</time>
        </div>
        <h4>${escapeHtml(n.title)}</h4>
        <p>${escapeHtml(n.content)}</p>
        <button type="button" class="note-delete-btn" data-delete-note="${escapeHtml(n.id)}">Notu sil</button>
      </article>`
      )
      .join("");
  }

  document.getElementById("moodFilters")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mood]");
    if (!btn) return;
    state.moodFilter = btn.dataset.mood;
    document.querySelectorAll("#moodFilters .pill-filter").forEach((b) => b.classList.toggle("active", b === btn));
    renderPiscesNotes();
  });

  document.getElementById("piscesNotesGrid")?.addEventListener("click", async (e) => {
    const delBtn = e.target.closest("[data-delete-note]");
    if (!delBtn) return;
    const id = delBtn.dataset.deleteNote;
    if (!confirm("Bu iç dünya notunu silmek istiyor musun?")) return;
    const res = await fetch(`/api/pisces-notes/${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Silinemedi.", true);
    state.data.pisces.notes = state.data.pisces.notes.filter((n) => n.id !== id);
    renderPiscesNotes();
    showToast("Not günlüğünden kaldırıldı.");
  });

  document.getElementById("piscesNoteForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const payload = {
      title: form.title.value.trim(),
      mood: form.mood.value,
      content: form.content.value.trim(),
    };
    const res = await fetch("/api/pisces-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Kaydedilemedi.", true);
    state.data.pisces.notes.unshift(data.note);
    state.moodFilter = "Tümü";
    document.querySelectorAll("#moodFilters .pill-filter").forEach((b) => b.classList.toggle("active", b.dataset.mood === "Tümü"));
    renderPiscesNotes();
    form.reset();
    closeModal("piscesNoteModal");
    showToast("🌙 " + data.message);
  });

  /* ---------------- İnteraktif Harita (Leaflet + Çevrimdışı Yedek) ---------------- */
  function getFilteredPlaces() {
    const places = state.data.places || [];
    if (state.selectedRegion === "Tümü") return places;
    return places.filter((p) => p.region === state.selectedRegion);
  }

  function getPlacePhotos(place) {
    if (!place) return [];
    if (Array.isArray(place.photos) && place.photos.length) return place.photos;
    return [
      {
        id: `legacy-${place.id}`,
        url: place.photo || "/static/images/gallery-travel.jpg",
        caption: place.highlight || place.name,
        date: place.date || "",
      },
    ];
  }

  function renderCityPhotoSlide(place) {
    const photos = getPlacePhotos(place);
    if (!photos.length) return;
    if (state.cityPhotoIndex >= photos.length) state.cityPhotoIndex = 0;
    if (state.cityPhotoIndex < 0) state.cityPhotoIndex = photos.length - 1;

    const current = photos[state.cityPhotoIndex];
    const photoEl = document.getElementById("memoryPhoto");
    const countEl = document.getElementById("memoryPhotoCount");
    const prevBtn = document.getElementById("cityPhotoPrev");
    const nextBtn = document.getElementById("cityPhotoNext");
    const dotsEl = document.getElementById("cityPhotoDots");
    const delPhotoBtn = document.getElementById("deleteCityPhotoBtn");

    photoEl.src = current.url;
    photoEl.alt = current.caption || place.name;
    if (countEl) {
      countEl.hidden = false;
      countEl.textContent = `${state.cityPhotoIndex + 1} / ${photos.length}`;
    }
    const multi = photos.length > 1;
    if (prevBtn) prevBtn.hidden = !multi;
    if (nextBtn) nextBtn.hidden = !multi;
    if (delPhotoBtn) delPhotoBtn.hidden = !multi;
    if (dotsEl) {
      dotsEl.innerHTML = multi
        ? photos
            .map(
              (_, i) =>
                `<button type="button" class="city-photo-dot ${i === state.cityPhotoIndex ? "active" : ""}" data-city-dot="${i}" aria-label="${i + 1}. fotoğraf"></button>`
            )
            .join("")
        : "";
    }
  }

  function updateMemoryPanel(item, isCountry = false) {
    const panel = document.getElementById("memoryPanel");
    if (!panel || !item) return;
    panel.classList.add("switching");

    setTimeout(() => {
      const photoEl = document.getElementById("memoryPhoto");
      const regionEl = document.getElementById("memoryRegion");
      const titleEl = document.getElementById("memoryTitle");
      const moodEl = document.getElementById("memoryMood");
      const dateEl = document.getElementById("memoryDate");
      const highlightEl = document.getElementById("memoryHighlight");
      const noteEl = document.getElementById("memoryNote");
      const editBtn = document.getElementById("editSelectedPlaceBtn");
      const delBtn = document.getElementById("deleteSelectedPlaceBtn");
      const addPhotoBtn = document.getElementById("addCityPhotoBtn");
      const delPhotoBtn = document.getElementById("deleteCityPhotoBtn");
      const countEl = document.getElementById("memoryPhotoCount");
      const prevBtn = document.getElementById("cityPhotoPrev");
      const nextBtn = document.getElementById("cityPhotoNext");
      const dotsEl = document.getElementById("cityPhotoDots");

      if (isCountry) {
        photoEl.src = "/static/images/gallery-world.jpg";
        photoEl.alt = item.name;
        regionEl.textContent = "Dünya Hayalim";
        titleEl.textContent = item.name;
        moodEl.textContent = item.status;
        dateEl.textContent = `✈️ ${item.city}`;
        highlightEl.textContent = item.theme;
        noteEl.textContent = `${item.note}\n\nHayal Listem: ${item.wishlist}`;
        editBtn.hidden = true;
        delBtn.hidden = true;
        if (addPhotoBtn) addPhotoBtn.hidden = true;
        if (delPhotoBtn) delPhotoBtn.hidden = true;
        if (countEl) countEl.hidden = true;
        if (prevBtn) prevBtn.hidden = true;
        if (nextBtn) nextBtn.hidden = true;
        if (dotsEl) dotsEl.innerHTML = "";
      } else {
        state.cityPhotoIndex = 0;
        regionEl.textContent = item.region;
        titleEl.textContent = item.name;
        moodEl.textContent = item.mood;
        dateEl.textContent = `🗓 ${item.date}`;
        highlightEl.textContent = item.highlight;
        noteEl.textContent = item.note;
        editBtn.hidden = false;
        delBtn.hidden = !item.custom;
        if (addPhotoBtn) addPhotoBtn.hidden = false;
        renderCityPhotoSlide(item);
      }

      panel.classList.remove("switching");
    }, 120);
  }

  function renderCityChips() {
    const shelf = document.getElementById("cityChipShelf");
    if (!shelf) return;
    if (state.mapMode === "world") {
      const countries = state.data.dream_countries || [];
      shelf.innerHTML = countries
        .map(
          (c) => `<button type="button" class="city-chip ${c.id === state.selectedCountryId ? "active" : ""}" data-select-country="${escapeHtml(c.id)}">${escapeHtml(c.badge)} · ${escapeHtml(c.name)}</button>`
        )
        .join("");
    } else {
      const places = getFilteredPlaces();
      shelf.innerHTML = places
        .map(
          (p) => `<button type="button" class="city-chip ${p.id === state.selectedPlaceId ? "active" : ""}" data-select-place="${escapeHtml(p.id)}">📍 ${escapeHtml(p.name)}</button>`
        )
        .join("");
    }
  }

  function renderOfflineFallback() {
    const mapEl = document.getElementById("travelMap");
    const fallbackEl = document.getElementById("offlineMapFallback");
    const svgWrap = document.getElementById("svgTurkeyFallback");
    if (mapEl) mapEl.hidden = true;
    if (fallbackEl) fallbackEl.hidden = false;
    if (!svgWrap) return;

    const isWorld = state.mapMode === "world";
    const items = isWorld ? state.data.dream_countries || [] : getFilteredPlaces();
    const bounds = isWorld
      ? { minLat: 10, maxLat: 65, minLng: -95, maxLng: 155 }
      : { minLat: 35.8, maxLat: 42.3, minLng: 26, maxLng: 44.5 };

    const W = 720, H = 330, pad = 38;
    const proj = (lat, lng) => ({
      x: pad + ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * (W - pad * 2),
      y: H - pad - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * (H - pad * 2),
    });

    const coords = items.map((i) => proj(i.lat, i.lng));
    const pathD = state.showRoute && coords.length > 1
      ? coords.map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ")
      : "";

    svgWrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Etkileşimli şematik gezi haritası">
        <rect x="0" y="0" width="${W}" height="${H}" rx="22" fill="#f3ebff" stroke="rgba(139,92,246,0.22)"/>
        ${pathD ? `<path d="${pathD}" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="6 6" opacity="0.55"/>` : ""}
        ${items
          .map((item, idx) => {
            const p = coords[idx];
            const active = isWorld ? item.id === state.selectedCountryId : item.id === state.selectedPlaceId;
            return `
              <g style="cursor:pointer" data-svg-id="${escapeHtml(item.id)}" data-svg-mode="${isWorld ? "world" : "turkey"}">
                <circle cx="${p.x}" cy="${p.y}" r="${active ? 14 : 9}" fill="rgba(139,92,246,0.22)"/>
                <circle cx="${p.x}" cy="${p.y}" r="${active ? 7.5 : 5.5}" fill="${active ? "#c65aa6" : "#6f42d8"}" stroke="#fff" stroke-width="2"/>
                <text x="${p.x}" y="${p.y - 12}" text-anchor="middle" font-size="11" font-weight="700" fill="#2d1a4d">${escapeHtml(item.name)}</text>
              </g>`;
          })
          .join("")}
      </svg>`;

    svgWrap.querySelectorAll("[data-svg-id]").forEach((node) => {
      node.addEventListener("click", () => {
        if (node.dataset.svgMode === "world") selectCountry(node.dataset.svgId);
        else selectPlace(node.dataset.svgId);
      });
    });
  }

  function initMap() {
    const mapContainer = document.getElementById("travelMap");
    if (!mapContainer) return;

    const firstPlace = (state.data.places || [])[0];
    if (firstPlace) state.selectedPlaceId = firstPlace.id;

    if (typeof L === "undefined") {
      state.usingOfflineMap = true;
      renderOfflineFallback();
      renderCityChips();
      return;
    }

    state.map = L.map(mapContainer, {
      center: [39.15, 34.4],
      zoom: 6,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 18,
    }).addTo(state.map);

    state.markersLayer = L.layerGroup().addTo(state.map);
    state.routeLayer = L.layerGroup().addTo(state.map);

    // Haritaya çift tıklayınca o koordinatla yeni anı ekleme penceresini aç
    state.map.on("dblclick", (ev) => {
      if (state.mapMode !== "turkey") return;
      document.getElementById("placeLat").value = ev.latlng.lat.toFixed(4);
      document.getElementById("placeLng").value = ev.latlng.lng.toFixed(4);
      openModal("placeModal");
      showToast("Seçtiğin konum forma aktarıldı 📍");
    });

    renderMapMarkers(true);
  }

  function renderMapMarkers(fitBounds = false) {
    renderCityChips();

    if (state.usingOfflineMap || !state.map) {
      renderOfflineFallback();
      return;
    }

    state.markersLayer.clearLayers();
    state.routeLayer.clearLayers();

    const isWorld = state.mapMode === "world";
    const items = isWorld ? state.data.dream_countries || [] : getFilteredPlaces();
    const regionBar = document.getElementById("regionFilterBar");
    if (regionBar) regionBar.hidden = isWorld;

    const latLngs = [];

    items.forEach((item) => {
      const selected = isWorld ? item.id === state.selectedCountryId : item.id === state.selectedPlaceId;
      const icon = L.divIcon({
        className: "",
        html: `<div class="custom-pin ${isWorld ? "world-pin" : ""} ${selected ? "selected" : ""}">
                 <span class="pin-ring"></span>
                 <span class="pin-core"></span>
               </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([item.lat, item.lng], { icon }).addTo(state.markersLayer);
      marker.bindTooltip(item.name, {
        direction: "top",
        offset: [0, -10],
        className: "pin-tooltip",
      });

      marker.on("click", () => {
        if (isWorld) selectCountry(item.id, true);
        else selectPlace(item.id, true);
      });

      latLngs.push([item.lat, item.lng]);
    });

    if (state.showRoute && latLngs.length > 1) {
      L.polyline(latLngs, {
        color: isWorld ? "#c65aa6" : "#7c3aed",
        weight: 2.3,
        opacity: 0.52,
        dashArray: "7 8",
      }).addTo(state.routeLayer);
    }

    if (fitBounds && latLngs.length) {
      if (isWorld) {
        state.map.fitBounds(L.latLngBounds(latLngs).pad(0.28), { maxZoom: 4, animate: true });
      } else {
        state.map.fitBounds(L.latLngBounds(latLngs).pad(0.18), { maxZoom: 7, animate: true });
      }
    }
  }

  function selectPlace(placeId, fly = true) {
    const place = (state.data.places || []).find((p) => p.id === placeId);
    if (!place) return;
    state.selectedPlaceId = place.id;
    updateMemoryPanel(place, false);
    renderMapMarkers(false);
    if (fly && state.map && !state.usingOfflineMap) {
      state.map.flyTo([place.lat, place.lng], Math.max(state.map.getZoom(), 7), { duration: 0.7 });
    }
  }

  function selectCountry(countryId, fly = true) {
    const country = (state.data.dream_countries || []).find((c) => c.id === countryId);
    if (!country) return;
    state.selectedCountryId = country.id;
    updateMemoryPanel(country, true);
    renderMapMarkers(false);
    if (fly && state.map && !state.usingOfflineMap) {
      state.map.flyTo([country.lat, country.lng], 4, { duration: 0.85 });
    }
  }

  function switchMapMode(mode) {
    state.mapMode = mode;
    document.getElementById("modeTurkeyBtn")?.classList.toggle("active", mode === "turkey");
    document.getElementById("modeWorldBtn")?.classList.toggle("active", mode === "world");

    const hint = document.getElementById("mapHintBar");
    if (hint) {
      hint.innerHTML =
        mode === "world"
          ? "<span>✈️</span> Mor-pembe pinlere tıklayarak hayalimdeki ülkelerin notlarını açabilirsin."
          : "<span>💡</span> Bir pine tıklayarak anıyı oku · Haritada boş bir yere çift tıklayarak hızlıca yeni şehir ekle.";
    }

    if (mode === "world") {
      const firstCountry = (state.data.dream_countries || [])[0];
      if (firstCountry) {
        state.selectedCountryId = firstCountry.id;
        updateMemoryPanel(firstCountry, true);
      }
    } else {
      const firstPlace = getFilteredPlaces()[0] || (state.data.places || [])[0];
      if (firstPlace) {
        state.selectedPlaceId = firstPlace.id;
        updateMemoryPanel(firstPlace, false);
      }
    }
    renderMapMarkers(true);
  }

  document.querySelectorAll("[data-map-mode]").forEach((btn) => {
    btn.addEventListener("click", () => switchMapMode(btn.dataset.mapMode));
  });

  document.getElementById("toggleRouteBtn")?.addEventListener("click", (e) => {
    state.showRoute = !state.showRoute;
    e.currentTarget.classList.toggle("active", state.showRoute);
    e.currentTarget.textContent = state.showRoute ? "Rotayı Göster" : "Rotayı Gizle";
    renderMapMarkers(false);
  });

  document.getElementById("resetMapBtn")?.addEventListener("click", () => renderMapMarkers(true));

  document.getElementById("regionFilterBar")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-region]");
    if (!btn) return;
    state.selectedRegion = btn.dataset.region;
    document.querySelectorAll("#regionFilterBar .pill-filter").forEach((b) => b.classList.toggle("active", b === btn));
    const list = getFilteredPlaces();
    if (list.length) {
      state.selectedPlaceId = list[0].id;
      updateMemoryPanel(list[0], false);
    }
    renderMapMarkers(true);
  });

  document.getElementById("cityChipShelf")?.addEventListener("click", (e) => {
    const placeBtn = e.target.closest("[data-select-place]");
    if (placeBtn) return selectPlace(placeBtn.dataset.selectPlace, true);
    const countryBtn = e.target.closest("[data-select-country]");
    if (countryBtn) return selectCountry(countryBtn.dataset.selectCountry, true);
  });

  // Hızlı şehir seçici
  document.getElementById("quickCitySelect")?.addEventListener("change", (e) => {
    const val = e.target.value;
    if (!val) return;
    const [name, region, lat, lng] = val.split("|");
    document.getElementById("placeName").value = name;
    document.getElementById("placeRegion").value = region;
    document.getElementById("placeLat").value = lat;
    document.getElementById("placeLng").value = lng;
  });

  // Yeni gezi anısı ekle
  document.getElementById("placeForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    const formData = new FormData(form);

    try {
      const res = await fetch("/api/places", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || "Anı eklenemedi.", true);

      state.data.places.push(data.place);
      // Eğer fotoğraf da yüklendiyse listeyi sunucudan tazele
      if (data.place.photo && data.place.photo.startsWith("/static/uploads/")) {
        const fresh = await fetch("/api/data").then((r) => r.json());
        state.data = fresh;
        renderGallery();
      }
      state.mapMode = "turkey";
      state.selectedRegion = "Tümü";
      document.querySelectorAll("#regionFilterBar .pill-filter").forEach((b) => b.classList.toggle("active", b.dataset.region === "Tümü"));
      document.getElementById("modeTurkeyBtn")?.classList.add("active");
      document.getElementById("modeWorldBtn")?.classList.remove("active");
      updateCounters();
      selectPlace(data.place.id, true);
      form.reset();
      closeModal("placeModal");
      showToast("📍 " + data.message);
    } finally {
      submitBtn.disabled = false;
    }
  });

  // Seçili şehir anısını düzenle
  document.getElementById("editSelectedPlaceBtn")?.addEventListener("click", () => {
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place) return;
    document.getElementById("editPlaceId").value = place.id;
    document.getElementById("editPlaceHeading").textContent = `✎ ${place.name} Anısını Düzenle`;
    document.getElementById("editPlaceDate").value = place.date || "";
    document.getElementById("editPlaceMood").value = place.mood || "";
    document.getElementById("editPlaceHighlight").value = place.highlight || "";
    document.getElementById("editPlaceNote").value = place.note || "";
    openModal("editPlaceModal");
  });

  document.getElementById("editPlaceForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editPlaceId").value;
    const payload = {
      date: document.getElementById("editPlaceDate").value.trim(),
      mood: document.getElementById("editPlaceMood").value.trim(),
      highlight: document.getElementById("editPlaceHighlight").value.trim(),
      note: document.getElementById("editPlaceNote").value.trim(),
    };
    const res = await fetch(`/api/places/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Güncellenemedi.", true);

    const idx = state.data.places.findIndex((p) => p.id === id);
    if (idx !== -1) state.data.places[idx] = data.place;
    updateMemoryPanel(data.place, false);
    closeModal("editPlaceModal");
    showToast("✨ " + data.message);
  });

  // Özel şehir anısını sil
  document.getElementById("deleteSelectedPlaceBtn")?.addEventListener("click", async () => {
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place || !confirm(`${place.name} kaydını haritadan kaldırmak istiyor musun?`)) return;
    const res = await fetch(`/api/places/${encodeURIComponent(place.id)}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Silinemedi.", true);

    state.data.places = state.data.places.filter((p) => p.id !== place.id);
    updateCounters();
    const next = state.data.places[0];
    if (next) {
      state.selectedPlaceId = next.id;
      updateMemoryPanel(next, false);
    }
    renderMapMarkers(true);
    showToast(data.message);
  });

  /* ---------------- Fotoğraf Galerisi & Lightbox ---------------- */
  function renderGallery() {
    const grid = document.getElementById("galleryGrid");
    if (!grid) return;
    const allPhotos = state.data.photos || [];
    state.visiblePhotos = state.galleryCategory === "Tümü"
      ? allPhotos
      : allPhotos.filter((p) => p.category === state.galleryCategory);

    const cardsHtml = state.visiblePhotos
      .map(
        (photo, idx) => `
      <article class="photo-card" data-photo-index="${idx}" tabindex="0" role="button" aria-label="${escapeHtml(photo.title)} fotoğrafını büyüt">
        <span class="photo-tape" aria-hidden="true"></span>
        <div class="photo-media">
          <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.title)}" loading="lazy">
          ${photo.sample ? `<span class="photo-sample-badge">İlham Görseli</span>` : ""}
        </div>
        <div class="photo-meta">
          <div class="photo-meta-top">
            <span>${escapeHtml(photo.category)} · ${escapeHtml(photo.location)}</span>
            <time>${escapeHtml(photo.date)}</time>
          </div>
          <h3>${escapeHtml(photo.title)}</h3>
          <p>${escapeHtml(photo.caption)}</p>
        </div>
      </article>`
      )
      .join("");

    const uploadCardHtml = `
      <button type="button" class="upload-placeholder-card" data-open-modal="photoModal">
        <span class="upload-plus-circle">+</span>
        <strong>Kendi Fotoğrafını Ekle</strong>
        <small>Yeni karelerini, gezi anılarını ve hikâyelerini galerine yükle.</small>
      </button>`;

    grid.innerHTML = cardsHtml + uploadCardHtml;
  }

  document.getElementById("galleryFilters")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    state.galleryCategory = btn.dataset.category;
    document.querySelectorAll("#galleryFilters .pill-filter").forEach((b) => b.classList.toggle("active", b === btn));
    renderGallery();
  });

  document.getElementById("galleryGrid")?.addEventListener("click", (e) => {
    const card = e.target.closest("[data-photo-index]");
    if (!card) return;
    const allPhotos = state.data.photos || [];
    state.visiblePhotos = state.galleryCategory === "Tümü"
      ? allPhotos
      : allPhotos.filter((p) => p.category === state.galleryCategory);
    state.lightboxMode = "gallery";
    openLightbox(Number(card.dataset.photoIndex));
  });

  document.getElementById("galleryGrid")?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest("[data-photo-index]");
    if (!card) return;
    e.preventDefault();
    const allPhotos = state.data.photos || [];
    state.visiblePhotos = state.galleryCategory === "Tümü"
      ? allPhotos
      : allPhotos.filter((p) => p.category === state.galleryCategory);
    state.lightboxMode = "gallery";
    openLightbox(Number(card.dataset.photoIndex));
  });

  function openLightbox(index) {
    const photo = state.visiblePhotos[index];
    if (!photo) return;
    state.lightboxIndex = index;
    document.getElementById("lightboxImg").src = photo.image;
    document.getElementById("lightboxImg").alt = photo.title;
    document.getElementById("lightboxTitle").textContent = photo.title;
    document.getElementById("lightboxCategory").textContent = photo.category;
    document.getElementById("lightboxDate").textContent = photo.date;
    document.getElementById("lightboxLocation").textContent = `📍 ${photo.location}`;
    document.getElementById("lightboxCaption").textContent = photo.caption;
    document.getElementById("lightboxSampleTag").hidden = !photo.sample;
    openModal("lightboxModal");
  }

  function stepLightbox(dir) {
    if (!state.visiblePhotos.length) return;
    const next = (state.lightboxIndex + dir + state.visiblePhotos.length) % state.visiblePhotos.length;
    openLightbox(next);
  }

  document.getElementById("lightboxPrev")?.addEventListener("click", () => stepLightbox(-1));
  document.getElementById("lightboxNext")?.addEventListener("click", () => stepLightbox(1));

  document.getElementById("lightboxDeleteBtn")?.addEventListener("click", async () => {
    const photo = state.visiblePhotos[state.lightboxIndex];
    if (!photo) return;
    if (state.lightboxMode === "city") {
      const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
      if (!place || !confirm(`Bu kareyi ${place.name} albümünden kaldırmak istiyor musun?`)) return;
      const res = await fetch(`/api/places/${encodeURIComponent(place.id)}/photos/${encodeURIComponent(photo.id)}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || "Fotoğraf kaldırılamadı.", true);
      const idx = state.data.places.findIndex((p) => p.id === place.id);
      if (idx !== -1) state.data.places[idx] = data.place;
      state.cityPhotoIndex = 0;
      renderCityPhotoSlide(data.place);
      closeModal("lightboxModal");
      return showToast(data.message);
    }
    if (!confirm(`"${photo.title}" fotoğrafını galerinden kaldırmak istiyor musun?`)) return;
    const res = await fetch(`/api/photos/${encodeURIComponent(photo.id)}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Fotoğraf kaldırılamadı.", true);

    state.data.photos = state.data.photos.filter((p) => p.id !== photo.id);
    updateCounters();
    renderGallery();
    closeModal("lightboxModal");
    showToast(data.message);
  });

  // Fotoğraf yükleme önizlemesi + sürükle bırak
  const dropzone = document.getElementById("photoDropzone");
  const fileInput = document.getElementById("photoFileInput");
  const previewImg = document.getElementById("photoPreviewImg");
  const dropEmpty = document.getElementById("photoDropEmpty");

  function showFilePreview(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      previewImg.src = ev.target.result;
      previewImg.hidden = false;
      dropEmpty.hidden = true;
    };
    reader.readAsDataURL(file);
  }

  fileInput?.addEventListener("change", () => showFilePreview(fileInput.files[0]));

  if (dropzone && fileInput) {
    ["dragenter", "dragover"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
      });
    });
    dropzone.addEventListener("drop", (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        showFilePreview(file);
      }
    });
  }

  document.getElementById("photoForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!fileInput.files.length) {
      return showToast("Lütfen yüklemek için bir fotoğraf seç.", true);
    }
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
      const res = await fetch("/api/photos", { method: "POST", body: new FormData(form) });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || "Fotoğraf yüklenemedi.", true);

      state.data.photos.unshift(data.photo);
      state.galleryCategory = "Tümü";
      document.querySelectorAll("#galleryFilters .pill-filter").forEach((b) => b.classList.toggle("active", b.dataset.category === "Tümü"));
      updateCounters();
      renderGallery();
      form.reset();
      previewImg.hidden = true;
      dropEmpty.hidden = false;
      closeModal("photoModal");
      showToast("📸 " + data.message);
    } finally {
      submitBtn.disabled = false;
    }
  });

  /* ---------------- Dünya Hayalim ---------------- */
  function renderWorldDream() {
    const grid = document.getElementById("worldGrid");
    if (!grid) return;
    const countries = state.data.dream_countries || [];
    grid.innerHTML = countries
      .map(
        (c) => `
      <article class="country-card">
        <div class="country-top">
          <div class="country-stamp">${escapeHtml(c.badge)}</div>
          <select class="status-select" data-country-status="${escapeHtml(c.id)}" data-status="${escapeHtml(c.status)}" aria-label="${escapeHtml(c.name)} durumu">
            <option value="Hayalim" ${c.status === "Hayalim" ? "selected" : ""}>Hayalim</option>
            <option value="Planlıyorum" ${c.status === "Planlıyorum" ? "selected" : ""}>Planlıyorum</option>
            <option value="Gittim" ${c.status === "Gittim" ? "selected" : ""}>Gittim ✓</option>
          </select>
        </div>
        <h3>${escapeHtml(c.name)}</h3>
        <p class="country-city">${escapeHtml(c.city)}</p>
        <p class="country-theme">${escapeHtml(c.theme)}</p>
        <p class="country-note">${escapeHtml(c.note)}</p>
        <div class="country-wishlist">✦ ${escapeHtml(c.wishlist)}</div>
        <button type="button" class="btn btn-soft btn-sm" data-fly-country="${escapeHtml(c.id)}">
          🗺️ Haritada Gör
        </button>
      </article>`
      )
      .join("");
  }

  document.getElementById("worldGrid")?.addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-country-status]");
    if (!sel) return;
    const id = sel.dataset.countryStatus;
    const status = sel.value;
    const res = await fetch(`/api/dreams/countries/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Durum güncellenemedi.", true);
    const idx = state.data.dream_countries.findIndex((c) => c.id === id);
    if (idx !== -1) state.data.dream_countries[idx] = data.country;
    sel.dataset.status = status;
    showToast(`✈️ ${data.country.name}: ${status}`);
  });

  document.getElementById("worldGrid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-fly-country]");
    if (!btn) return;
    const id = btn.dataset.flyCountry;
    document.getElementById("kesfettigim-yerler")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      switchMapMode("world");
      selectCountry(id, true);
    }, 350);
  });

  /* ---------------- Hayallerim ve Hedeflerim ---------------- */
  function renderGoals() {
    const wrap = document.getElementById("goalsTimeline");
    if (!wrap) return;
    const goals = state.data.goals || [];
    const doneCount = goals.filter((g) => g.done).length;
    const pct = goals.length ? Math.round((doneCount / goals.length) * 100) : 0;

    const textEl = document.getElementById("goalProgressText");
    const fillEl = document.getElementById("goalProgressFill");
    if (textEl) textEl.textContent = `${doneCount} / ${goals.length} (%${pct})`;
    if (fillEl) fillEl.style.width = `${pct}%`;

    wrap.innerHTML = goals
      .map(
        (g) => `
      <article class="goal-card ${g.done ? "done" : ""}">
        <span class="goal-dot" aria-hidden="true"></span>
        <div>
          <span class="goal-phase">${escapeHtml(g.phase)}</span>
          <h3>${escapeHtml(g.title)}</h3>
          <p>${escapeHtml(g.description)}</p>
        </div>
        <button type="button" class="goal-toggle-btn" data-toggle-goal="${escapeHtml(g.id)}">
          ${g.done ? "Tamamlandı ✓" : "Tamamlandı İşaretle"}
        </button>
      </article>`
      )
      .join("");
  }

  document.getElementById("goalsTimeline")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-toggle-goal]");
    if (!btn) return;
    const id = btn.dataset.toggleGoal;
    const res = await fetch(`/api/goals/${encodeURIComponent(id)}/toggle`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Güncellenemedi.", true);
    const idx = state.data.goals.findIndex((g) => g.id === id);
    if (idx !== -1) state.data.goals[idx] = data.goal;
    renderGoals();
    showToast(data.goal.done ? "Harika adım! Hedef tamamlandı 💜" : "Hedef tekrar aktif edildi.");
  });

  /* ---------------- Sosyal Hayatım ---------------- */
  function renderSocial() {
    const grid = document.getElementById("socialGrid");
    if (!grid) return;
    const items = state.data.social || [];
    grid.innerHTML = items
      .map(
        (item) => `
      <article class="social-card">
        <div class="social-top">
          <span class="mood-chip mood-chip-light">${escapeHtml(item.category)}</span>
          <span class="social-period">${escapeHtml(item.period)}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description)}</p>
        <span class="social-highlight">✦ ${escapeHtml(item.highlight)}</span>
      </article>`
      )
      .join("");
  }

  document.getElementById("socialForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const payload = {
      category: form.category.value,
      period: form.period.value.trim(),
      title: form.title.value.trim(),
      highlight: form.highlight.value.trim(),
      description: form.description.value.trim(),
    };
    const res = await fetch("/api/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Kaydedilemedi.", true);
    state.data.social.unshift(data.item);
    renderSocial();
    form.reset();
    closeModal("socialModal");
    showToast("✨ " + data.message);
  });

  /* ---------------- Projelerim ---------------- */
  function renderProjects() {
    const grid = document.getElementById("projectsGrid");
    if (!grid) return;
    const all = state.data.projects || [];
    const list = state.projectCategory === "Tümü"
      ? all
      : all.filter((p) => p.category === state.projectCategory);

    const statusSlug = (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/ı/g, "i")
        .replace(/ğ/g, "g")
        .replace(/ü/g, "u")
        .replace(/ş/g, "s")
        .replace(/ö/g, "o")
        .replace(/ç/g, "c")
        .replace(/\s+/g, "-");

    grid.innerHTML = list
      .map(
        (p) => `
      <article class="project-card">
        <div class="project-top">
          <span class="mood-chip mood-chip-light">${escapeHtml(p.category)}</span>
          <span class="project-status status-${escapeHtml(statusSlug(p.status))}">${escapeHtml(p.status)}</span>
        </div>
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml(p.description)}</p>
        <div class="tag-row">
          ${(p.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join("")}
        </div>
        <span class="project-year">🗓 ${escapeHtml(p.year)}</span>
      </article>`
      )
      .join("");
  }

  document.getElementById("projectFilters")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-proj-cat]");
    if (!btn) return;
    state.projectCategory = btn.dataset.projCat;
    document.querySelectorAll("#projectFilters .pill-filter").forEach((b) => b.classList.toggle("active", b === btn));
    renderProjects();
  });

  document.getElementById("projectForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const payload = {
      title: form.title.value.trim(),
      category: form.category.value,
      status: form.status.value,
      tags: form.tags.value.trim(),
      description: form.description.value.trim(),
    };
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Proje eklenemedi.", true);
    state.data.projects.unshift(data.project);
    state.projectCategory = "Tümü";
    document.querySelectorAll("#projectFilters .pill-filter").forEach((b) => b.classList.toggle("active", b.dataset.projCat === "Tümü"));
    renderProjects();
    form.reset();
    closeModal("projectModal");
    showToast("💻 " + data.message);
  });

  /* ---------------- İlk Yükleme ---------------- */
  /* ---------------- Şehir Çoklu Fotoğraf Olayları ---------------- */
  document.getElementById("cityPhotoPrev")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place) return;
    state.cityPhotoIndex -= 1;
    renderCityPhotoSlide(place);
  });

  document.getElementById("cityPhotoNext")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place) return;
    state.cityPhotoIndex += 1;
    renderCityPhotoSlide(place);
  });

  document.getElementById("cityPhotoDots")?.addEventListener("click", (e) => {
    const dot = e.target.closest("[data-city-dot]");
    if (!dot) return;
    e.stopPropagation();
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place) return;
    state.cityPhotoIndex = Number(dot.dataset.cityDot);
    renderCityPhotoSlide(place);
  });

  document.getElementById("memoryPhoto")?.addEventListener("click", () => {
    if (state.mapMode !== "turkey") return;
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place) return;
    const photos = getPlacePhotos(place);
    const current = photos[state.cityPhotoIndex];
    if (!current) return;
    state.visiblePhotos = photos.map((item) => ({
      id: item.id,
      title: place.name,
      category: "Seyahat",
      date: item.date || place.date,
      location: place.name,
      caption: item.caption || place.highlight,
      image: item.url,
      sample: false,
    }));
    state.lightboxMode = "city";
    openLightbox(state.cityPhotoIndex);
  });

  document.getElementById("addCityPhotoBtn")?.addEventListener("click", () => {
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place) return;
    document.getElementById("cityPhotoPlaceId").value = place.id;
    document.getElementById("cityPhotoModalHeading").textContent = `📸 ${place.name} Albümüne Fotoğraf Ekle`;
    openModal("cityPhotoModal");
  });

  document.getElementById("cityPhotoForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const placeId = document.getElementById("cityPhotoPlaceId").value;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
      const res = await fetch(`/api/places/${encodeURIComponent(placeId)}/photos`, {
        method: "POST",
        body: new FormData(form),
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || "Fotoğraf eklenemedi.", true);

      const idx = state.data.places.findIndex((p) => p.id === placeId);
      if (idx !== -1) state.data.places[idx] = data.place;
      if (data.photo) state.data.photos.unshift(data.photo);
      state.cityPhotoIndex = 0;
      renderCityPhotoSlide(data.place);
      renderGallery();
      updateCounters();
      form.reset();
      closeModal("cityPhotoModal");
      showToast("📸 " + data.message);
    } finally {
      submitBtn.disabled = false;
    }
  });

  document.getElementById("deleteCityPhotoBtn")?.addEventListener("click", async () => {
    const place = (state.data.places || []).find((p) => p.id === state.selectedPlaceId);
    if (!place) return;
    const photos = getPlacePhotos(place);
    const current = photos[state.cityPhotoIndex];
    if (!current || !confirm("Bu kareyi şehir albümünden kaldırmak istiyor musun?")) return;
    const res = await fetch(`/api/places/${encodeURIComponent(place.id)}/photos/${encodeURIComponent(current.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Fotoğraf silinemedi.", true);
    const idx = state.data.places.findIndex((p) => p.id === place.id);
    if (idx !== -1) state.data.places[idx] = data.place;
    state.cityPhotoIndex = 0;
    renderCityPhotoSlide(data.place);
    showToast(data.message);
  });

  /* ---------------- Müzik & Ruh Hâli Köşesi ---------------- */
  function renderMusicSection() {
    const music = state.data.music || {};
    const moodEl = document.getElementById("currentMoodBadge");
    const trackEl = document.getElementById("currentTrackTitle");
    const artistEl = document.getElementById("currentTrackArtist");
    const vibeEl = document.getElementById("currentVibeNote");
    if (moodEl) moodEl.textContent = music.current_mood || "Hayalperest";
    if (trackEl) trackEl.textContent = music.current_track || "Gece Melodileri";
    if (artistEl) artistEl.textContent = music.current_artist || "Çalma Listem";
    if (vibeEl) vibeEl.textContent = music.vibe_note || "";

    const mIn = document.getElementById("musicMoodInput");
    const tIn = document.getElementById("musicTrackInput");
    const aIn = document.getElementById("musicArtistInput");
    const vIn = document.getElementById("musicVibeInput");
    if (mIn) mIn.value = music.current_mood || "";
    if (tIn) tIn.value = music.current_track || "";
    if (aIn) aIn.value = music.current_artist || "";
    if (vIn) vIn.value = music.vibe_note || "";

    const grid = document.getElementById("playlistsGrid");
    if (!grid) return;
    const list = music.playlists || [];
    grid.innerHTML = list
      .map(
        (pl) => `
      <article class="playlist-card">
        <div class="playlist-top">
          <span class="mood-chip mood-chip-light">${escapeHtml(pl.mood)}</span>
          <span class="playlist-disc-mini" aria-hidden="true">♫</span>
        </div>
        <h4>${escapeHtml(pl.title)}</h4>
        <p class="playlist-tracks">${escapeHtml(pl.tracks)}</p>
        <p>${escapeHtml(pl.description)}</p>
        <div class="playlist-foot">
          ${pl.link ? `<a href="${escapeHtml(pl.link)}" target="_blank" rel="noopener noreferrer" class="playlist-link">Dinle →</a>` : `<span style="color:#816f9c">Favori Listem</span>`}
          <button type="button" class="playlist-del-btn" data-delete-playlist="${escapeHtml(pl.id)}">Kaldır</button>
        </div>
      </article>`
      )
      .join("");
  }

  document.getElementById("musicNowForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const payload = {
      current_mood: form.current_mood.value.trim(),
      current_track: form.current_track.value.trim(),
      current_artist: form.current_artist.value.trim(),
      vibe_note: form.vibe_note.value.trim(),
    };
    const res = await fetch("/api/music/now", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Güncellenemedi.", true);
    state.data.music = data.music;
    renderMusicSection();
    closeModal("musicNowModal");
    showToast("🎧 " + data.message);
  });

  document.getElementById("playlistForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const payload = {
      title: form.title.value.trim(),
      mood: form.mood.value.trim(),
      tracks: form.tracks.value.trim(),
      description: form.description.value.trim(),
      link: form.link.value.trim(),
    };
    const res = await fetch("/api/music/playlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Eklenemedi.", true);
    state.data.music.playlists.unshift(data.playlist);
    renderMusicSection();
    form.reset();
    closeModal("playlistModal");
    showToast("🎵 " + data.message);
  });

  document.getElementById("playlistsGrid")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete-playlist]");
    if (!btn) return;
    const id = btn.dataset.deletePlaylist;
    if (!confirm("Bu çalma listesini kaldırmak istiyor musun?")) return;
    const res = await fetch(`/api/music/playlists/${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Kaldırılamadı.", true);
    state.data.music.playlists = state.data.music.playlists.filter((p) => p.id !== id);
    renderMusicSection();
    showToast(data.message);
  });

  /* ---------------- Ziyaretçi Defteri & Eğlenceli "Tıkla" Sayacı ---------------- */
  const funMilestones = [
    "Enerjini hissettim, teşekkürler! ✨",
    "Mor-lila bir gülümseme bıraktın! 💜",
    "Balık burcu şansı yakaladın! ♓",
    "Eski ilk sitemden beri büyüyen bir gelenek! 🌸",
    "Bir gün dünyayı gezip burayı dolduracağım! 🌍",
    "Kod yazarken bu enerjiye çok ihtiyacım var! 💻",
  ];

  function spawnFunSparkles() {
    const stage = document.getElementById("funBtnStage");
    if (!stage) return;
    const emojis = ["💜", "✨", "🌸", "✦", "♓"];
    for (let i = 0; i < 6; i++) {
      const sp = document.createElement("span");
      sp.className = "fun-sparkle";
      sp.textContent = emojis[i % emojis.length];
      const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      const dist = 54 + Math.random() * 34;
      sp.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      sp.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
      stage.appendChild(sp);
      setTimeout(() => sp.remove(), 850);
    }
  }

  document.getElementById("funClickBtn")?.addEventListener("click", async () => {
    spawnFunSparkles();
    const res = await fetch("/api/fun-counter/click", { method: "POST" });
    const data = await res.json();
    if (!res.ok) return;
    const numEl = document.getElementById("funCountNumber");
    const msgEl = document.getElementById("funCountMessage");
    if (numEl) numEl.textContent = data.count;
    if (msgEl) {
      msgEl.textContent = `Butona ${data.count} kez tıklandı — ${funMilestones[data.count % funMilestones.length]}`;
    }
  });

  function renderGuestbook() {
    const list = document.getElementById("guestbookList");
    if (!list) return;
    const entries = state.data.guestbook || [];
    if (!entries.length) {
      list.innerHTML = `<p style="color:#816f9c;margin:0.5rem 0;">Henüz not yok. İlk selamı sen bırak 💜</p>`;
      return;
    }
    list.innerHTML = entries
      .map(
        (entry) => `
      <article class="gb-card">
        <div class="gb-card-top">
          <span class="gb-author"><span>${escapeHtml(entry.mood)}</span> ${escapeHtml(entry.name)}</span>
          <time>${escapeHtml(entry.date)}</time>
        </div>
        <p>${escapeHtml(entry.message)}</p>
        <button type="button" class="gb-del-btn" data-delete-gb="${escapeHtml(entry.id)}">Sil</button>
      </article>`
      )
      .join("");
  }

  document.getElementById("guestbookForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const payload = {
      name: form.name.value.trim(),
      mood: form.mood.value,
      message: form.message.value.trim(),
    };
    const res = await fetch("/api/guestbook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Gönderilemedi.", true);
    state.data.guestbook.unshift(data.entry);
    renderGuestbook();
    form.reset();
    showToast("💜 " + data.message);
  });

  document.getElementById("guestbookList")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-delete-gb]");
    if (!btn) return;
    const id = btn.dataset.deleteGb;
    if (!confirm("Bu ziyaretçi notunu kaldırmak istiyor musun?")) return;
    const res = await fetch(`/api/guestbook/${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Silinemedi.", true);
    state.data.guestbook = state.data.guestbook.filter((x) => x.id !== id);
    renderGuestbook();
    showToast(data.message);
  });

  /* ---------------- İlk Yükleme ---------------- */
  renderPiscesNotes();
  renderMusicSection();
  renderGallery();
  renderWorldDream();
  renderGoals();
  renderSocial();
  renderProjects();
  renderGuestbook();
  initMap();
  initStarfield();
  updateCounters();
})();
