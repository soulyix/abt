"use strict";

/* Cursor highlights and card tilt */
{
  const cursorDots = document.createElement("div");
  cursorDots.className = "bg-dots-cursor";
  const cursorGrid = document.createElement("div");
  cursorGrid.className = "bg-dots-cursor__grid";
  cursorDots.append(cursorGrid);
  document.querySelector(".bg-layers").append(cursorDots);

  const cursorMedia = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let cursorFrame = null;
  let cursorX;
  let cursorY;
  let hoveredGlass = null;
  let activeGlass = null;
  let glassBounds = null;
  const invalidateGlassBounds = () => { glassBounds = null; };
  const boundsObserver = "ResizeObserver" in window ? new ResizeObserver(invalidateGlassBounds) : null;
  window.addEventListener("scroll", invalidateGlassBounds, { capture: true, passive: true });
  window.addEventListener("resize", invalidateGlassBounds, { passive: true });

  window.addEventListener("pointermove", (event) => {
    if (!cursorMedia.matches || event.pointerType !== "mouse") return;

    cursorX = event.clientX;
    cursorY = event.clientY;
    hoveredGlass = event.target.closest?.(".glass, .hero__links .chip") ?? null;
    if (cursorFrame !== null) return;

    cursorFrame = requestAnimationFrame(() => {
      cursorFrame = null;
      const changed = activeGlass !== hoveredGlass;
      if (changed || !glassBounds) glassBounds = hoveredGlass?.getBoundingClientRect() ?? null;
      cursorDots.style.transform = `translate(${cursorX}px, ${cursorY}px) translate(-50%, -50%)`;
      // Counter-move the tiled layer so the dots remain aligned with the page grid.
      cursorGrid.style.transform = `translate(${(120 - cursorX) % 34}px, ${(120 - cursorY) % 34}px)`;
      cursorDots.classList.add("is-visible");

      if (changed) {
        activeGlass?.classList.remove("is-pointer-active");
        boundsObserver?.disconnect();
        activeGlass = hoveredGlass;
        if (activeGlass) boundsObserver?.observe(activeGlass);
      }
      const bounds = glassBounds;
      if (!bounds?.width || !bounds.height) return;

      const x = Math.max(0, Math.min(1, (cursorX - bounds.left) / bounds.width));
      const y = Math.max(0, Math.min(1, (cursorY - bounds.top) / bounds.height));
      const horizontal = 2 * x - 1;
      const vertical = 2 * y - 1;
      const angle = 3.5 * Math.min(1, Math.hypot(horizontal, vertical));
      activeGlass.style.setProperty("--glass-x", `${x * 100}%`);
      activeGlass.style.setProperty("--glass-y", `${y * 100}%`);
      activeGlass.style.setProperty("--glass-axis", `${-vertical}, ${horizontal}, 0`);
      activeGlass.style.setProperty("--glass-angle", `${angle}deg`);
      activeGlass.classList.add("is-pointer-active");
    });
  }, { passive: true });

  const resetCursorEffects = () => {
    if (cursorFrame !== null) cancelAnimationFrame(cursorFrame);
    cursorFrame = null;
    cursorDots.classList.remove("is-visible");
    activeGlass?.classList.remove("is-pointer-active");
    boundsObserver?.disconnect();
    glassBounds = null;
    activeGlass = null;
    hoveredGlass = null;
  };

  window.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    if (event.target === hoveredGlass) hoveredGlass = null;
    if (event.target === activeGlass) {
      activeGlass.classList.remove("is-pointer-active");
      boundsObserver?.disconnect();
      glassBounds = null;
      activeGlass = null;
    }
  }, true);
  document.documentElement.addEventListener("pointerleave", resetCursorEffects);
  window.addEventListener("blur", resetCursorEffects);
  cursorMedia.addEventListener("change", resetCursorEffects);
}

/* lang ru/en */
const langButtons = document.querySelectorAll(".lang__btn");

/* player elements */
const audio = document.getElementById("audio");
const playBtn = document.getElementById("playBtn");
const progressFill = document.getElementById("playProgress");
const progressThumb = document.getElementById("progressThumb");
const progressBar = document.getElementById("progressBar");
const currentTimeEl = document.getElementById("currentTime");
const totalTimeEl = document.getElementById("totalTime");
const muteBtn = document.getElementById("muteBtn");
const volumeSlider = document.getElementById("volumeSlider");
const volumePanel = document.getElementById("volumePanel");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const playlistToggle = document.getElementById("playlistToggle");
const playlistEl = document.getElementById("playlist");
const playlistItems = document.getElementById("playlistItems");
const playlistCount = document.getElementById("playlistCount");
const playerCover = document.querySelector(".player__cover img");
const playerTitle = document.querySelector(".player__info strong");
const playerArtist = document.querySelector(".player__info span");

let playing = false;
let isDragging = false;

/* playlist data */
const playlist = [
  { title: "Intro", artist: "retardead", src: "audio/song.mp3", cover: "img/retardead.jpeg" },
  { title: "Why2", artist: "h4teboy", src: "audio/why2.mp3", cover: "img/h4teboy.jpg" }
];
let currentTrack = 0;

function setLang(lang) {
  if (lang !== "en" && lang !== "ru") lang = "ru";
  const dict = translations[lang];

  document.documentElement.lang = lang;

  const elements = document.querySelectorAll("[data-i18n]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = 200;

  if (!reduceMotion) {
    elements.forEach((el) => el.classList.add("i18n-exit"));

    setTimeout(() => {
      elements.forEach((el) => {
        const key = el.dataset.i18n;
        if (dict[key] !== undefined) el.textContent = dict[key];
        el.classList.remove("i18n-exit");
        el.classList.add("i18n-enter");
      });

      void elements[0]?.offsetHeight;

      elements.forEach((el) => {
        el.classList.remove("i18n-enter");
        el.classList.add("i18n-enter-active");
      });

      setTimeout(() => {
        elements.forEach((el) => el.classList.remove("i18n-enter-active"));
      }, duration);
    }, duration);
  } else {
    elements.forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key] !== undefined) el.textContent = dict[key];
    });
  }

  langButtons.forEach((button) => {
    const active = button.dataset.lang === lang;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active);
  });
  try {
    localStorage.setItem("lang", lang);
  } catch {
    // Keep the selection for the current page when storage is unavailable.
  }
  document.getElementById("burger").setAttribute("aria-label", dict["nav.menu"]);
  updatePlayBtnAria();
  updateMuteAria();
  volumeSlider.setAttribute("aria-label", dict["player.volume"]);
  progressBar.setAttribute("aria-label", dict["player.progress"]);
}

langButtons.forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

let savedLang;
try {
  savedLang = localStorage.getItem("lang");
} catch {
  // Use the browser language when storage is unavailable.
}
const browserLang = navigator.language && navigator.language.startsWith("ru") ? "ru" : "en";
setLang(savedLang || browserLang);

/* mob menu */
const nav = document.getElementById("nav");
const burger = document.getElementById("burger");
const links = nav.querySelectorAll("a");
function setMenuOpen(open) {
  nav.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", open);
}
burger.addEventListener("click", () => setMenuOpen(!nav.classList.contains("open")));
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !nav.classList.contains("open") || !burger.offsetWidth) return;
  setMenuOpen(false);
  burger.focus();
});
links.forEach((a) => a.addEventListener("click", (event) => {
  const mobileMenuOpen = nav.classList.contains("open");
  setMenuOpen(false);
  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    setActiveLink(a);
    waitForNavScroll();
    if (mobileMenuOpen && event.detail === 0) {
      const section = document.getElementById(a.hash.slice(1));
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
    }
  }
}));

/* appear when scrolling */
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("is-pending");
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((section) => {
    revealObserver.observe(section);
    section.classList.add("is-pending");
  });
}

/* active menu */
const navSectionIds = ["about", "stack", "projects", "contacts"];
let activeNavLink;
let navScrollTimer;

function syncNavIndicator() {
  if (!activeNavLink?.offsetWidth) return;
  nav.style.setProperty("--nav-active-x", `${activeNavLink.offsetLeft}px`);
  nav.style.setProperty("--nav-active-y", `${activeNavLink.offsetTop}px`);
  nav.style.setProperty("--nav-active-width", `${activeNavLink.offsetWidth}px`);
  nav.style.setProperty("--nav-active-height", `${activeNavLink.offsetHeight}px`);
}

function setActiveLink(link) {
  if (!link || link === activeNavLink) return;
  activeNavLink?.classList.remove("active");
  activeNavLink?.removeAttribute("aria-current");
  activeNavLink = link;
  link.classList.add("active");
  link.setAttribute("aria-current", "location");
  syncNavIndicator();
}

function waitForNavScroll() {
  clearTimeout(navScrollTimer);
  navScrollTimer = setTimeout(() => {
    navScrollTimer = undefined;
    requestUpdate();
  }, 180);
}

function updateActiveLink() {
  if (navScrollTimer !== undefined) return;
  const controlY = window.innerHeight * 0.4;
  let bestId = navSectionIds[0];

  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    bestId = navSectionIds[navSectionIds.length - 1];
  } else {
    for (const id of navSectionIds) {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top <= controlY) bestId = id;
    }
  }

  setActiveLink(nav.querySelector(`a[href="#${bestId}"]`));
}

// Throttled scroll/resize handler
let ticking = false;
function requestUpdate() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(() => {
      updateActiveLink();
      ticking = false;
    });
  }
}

updateActiveLink(); // initial
window.addEventListener("scroll", () => {
  if (navScrollTimer !== undefined) waitForNavScroll();
  else requestUpdate();
}, { passive: true });
window.addEventListener("resize", requestUpdate, { passive: true });
const navResize = new ResizeObserver(syncNavIndicator);
links.forEach((link) => navResize.observe(link));

/* stack package counter */
document.getElementById("stackCount").textContent = document.querySelectorAll(".pkg").length;

/* player */

function formatTime(t) {
  if (!isFinite(t) || t < 0) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

/* playlist functions */
function startPlayback() {
  audio.play().catch(() => {
    if (audio.paused) setPlaying(false);
  });
}

function loadTrack(index, autoplay = !audio.paused) {
  if (index < 0 || index >= playlist.length) return;
  currentTrack = index;
  const track = playlist[index];
  audio.src = track.src;
  audio.load();
  playerCover.src = track.cover;
  playerCover.alt = track.title;
  playerTitle.textContent = track.title;
  playerArtist.textContent = track.artist;
  syncPlaylist();
  updateTotalTime();
  if (autoplay) startPlayback();
}

function playNext(autoplay) {
  loadTrack((currentTrack + 1) % playlist.length, autoplay);
}

function playPrev() {
  loadTrack((currentTrack - 1 + playlist.length) % playlist.length);
}

function renderPlaylist() {
  playlistItems.innerHTML = playlist.map((track, i) => `
    <li>
      <button type="button" class="player__playlist-item" data-index="${i}">
        <span class="player__playlist-cover"><img src="${track.cover}" alt=""></span>
        <span class="player__playlist-info">
          <span class="player__playlist-title">${track.title}</span>
          <span class="player__playlist-artist">${track.artist}</span>
        </span>
      </button>
    </li>
  `).join("");
  playlistCount.textContent = playlist.length;
  playlistItems.querySelectorAll(".player__playlist-item").forEach(item => {
    item.addEventListener("click", () => loadTrack(Number(item.dataset.index)));
  });
  syncPlaylist();
}

function syncPlaylist() {
  playlistItems.querySelectorAll(".player__playlist-item").forEach((item) => {
    const active = Number(item.dataset.index) === currentTrack;
    item.classList.toggle("active", active);
    item.setAttribute("aria-current", active);
  });
}

function setPlaylistOpen(open) {
  playlistToggle.setAttribute("aria-expanded", open);
  playlistEl.inert = !open;
  playlistEl.hidden = !open;
}

function setPlaying(state) {
  playing = state;
  playBtn.classList.toggle("playing", state);
  updatePlayBtnAria();
}

function updatePlayBtnAria() {
  const lang = document.documentElement.lang || "ru";
  const dict = translations[lang] || translations.ru;
  playBtn.setAttribute("aria-label", playing ? dict["player.pause"] : dict["player.play"]);
  prevBtn.setAttribute("aria-label", dict["player.prev"]);
  nextBtn.setAttribute("aria-label", dict["player.next"]);
}

function updateProgress() {
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  const position = Math.min(audio.currentTime, duration);
  const pct = duration > 0 ? (position / duration) * 100 : 0;
  progressFill.style.width = pct + "%";
  progressThumb.style.left = pct + "%";
  currentTimeEl.textContent = formatTime(position);
  progressBar.setAttribute("aria-valuenow", Math.floor(position));
  progressBar.setAttribute("aria-valuetext", `${formatTime(position)} / ${formatTime(duration)}`);
}

function updateTotalTime() {
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  totalTimeEl.textContent = formatTime(duration);
  progressBar.setAttribute("aria-valuemax", Math.floor(duration));
  progressBar.setAttribute("aria-disabled", duration <= 0);
  updateProgress();
}

playBtn.addEventListener("click", () => {
  if (audio.paused) startPlayback(); else audio.pause();
});

prevBtn.addEventListener("click", playPrev);
nextBtn.addEventListener("click", () => playNext());
playlistToggle.addEventListener("click", () => setPlaylistOpen(playlistEl.hidden));
playlistEl.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  setPlaylistOpen(false);
  playlistToggle.focus();
});

audio.addEventListener("play", () => setPlaying(true));
audio.addEventListener("pause", () => setPlaying(false));
audio.addEventListener("ended", () => playNext(true));
audio.addEventListener("timeupdate", updateProgress);
audio.addEventListener("loadedmetadata", updateTotalTime);
audio.addEventListener("error", () => {
  setPlaying(false);
  updateTotalTime();
});

/* seek */
function seekAtClientX(clientX) {
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
  const rect = progressBar.querySelector(".player__progress-track").getBoundingClientRect();
  if (!rect.width) return;
  const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  audio.currentTime = percent * audio.duration;
}

function setDragging(dragging) {
  isDragging = dragging;
  progressBar.classList.toggle("dragging", dragging);
}

progressBar.addEventListener("click", (e) => {
  if (e.target === progressThumb || e.target.closest(".player__progress-thumb")) return;
  seekAtClientX(e.clientX);
});

progressBar.addEventListener("mousedown", (e) => {
  if (e.target === progressThumb || e.target.closest(".player__progress-thumb")) {
    setDragging(true);
    e.preventDefault();
  }
});

window.addEventListener("mousemove", (e) => {
  if (isDragging) seekAtClientX(e.clientX);
});
window.addEventListener("mouseup", () => setDragging(false));
window.addEventListener("blur", () => setDragging(false));

progressBar.addEventListener("touchstart", (e) => {
  const touch = e.touches[0];
  if (touch.target === progressThumb || touch.target.closest(".player__progress-thumb")) {
    setDragging(true);
  }
}, { passive: true });

progressBar.addEventListener("touchmove", (e) => {
  if (isDragging) {
    e.preventDefault();
    seekAtClientX(e.touches[0].clientX);
  }
}, { passive: false });

for (const type of ["touchend", "touchcancel"]) {
  progressBar.addEventListener(type, () => setDragging(false));
}

progressBar.addEventListener("keydown", (e) => {
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
  let step;
  if (e.key === "ArrowRight") step = 5;
  else if (e.key === "ArrowLeft") step = -5;
  else if (e.key === "ArrowUp") step = 10;
  else if (e.key === "ArrowDown") step = -10;
  else if (e.key === "Home") step = -audio.currentTime;
  else if (e.key === "End") step = audio.duration - audio.currentTime;
  if (step !== undefined) {
    e.preventDefault();
    audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + step));
  }
});

/* volume */
const volumeWrap = document.querySelector(".player__volume-wrap");
let lastAudibleVolume = audio.volume || 1;

function setVolumeOpen(open) {
  volumeWrap.classList.toggle("open", open);
  muteBtn.setAttribute("aria-expanded", open);
  volumePanel.inert = !open;
}

muteBtn.addEventListener("click", () => {
  if (audio.muted || audio.volume === 0) {
    if (audio.volume === 0) audio.volume = lastAudibleVolume;
    audio.muted = false;
  } else {
    audio.muted = true;
  }
  updateMuteAria();
  setVolumeOpen(!volumeWrap.classList.contains("open"));
});

// Close volume slider when clicking outside
document.addEventListener("click", (e) => {
  if (!volumeWrap.contains(e.target)) setVolumeOpen(false);
});
volumeWrap.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || volumePanel.inert) return;
  setVolumeOpen(false);
  muteBtn.focus();
});

volumeSlider.addEventListener("input", () => {
  audio.volume = Number(volumeSlider.value);
  if (audio.volume > 0) {
    lastAudibleVolume = audio.volume;
    audio.muted = false;
  }
  updateMuteAria();
});

audio.addEventListener("volumechange", () => {
  volumeSlider.value = audio.volume;
  if (audio.volume > 0) lastAudibleVolume = audio.volume;
  updateMuteAria();
});

function updateMuteAria() {
  const lang = document.documentElement.lang || "ru";
  const dict = translations[lang] || translations.ru;
  const muted = audio.muted || audio.volume === 0;
  muteBtn.classList.toggle("muted", muted);
  muteBtn.setAttribute("aria-label", dict[muted ? "player.unmute" : "player.mute"]);
}

/* initial */
updateTotalTime();
renderPlaylist();
