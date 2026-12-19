"use strict";
function trackAnimatedLetters(name, cursor, prefix) {
    let activeLetter = null;
    const markLetter = (letter, active) => {
        letter?.classList.toggle("is-active", active);
        letter?.previousElementSibling?.classList.toggle("is-neighbor", active);
        letter?.nextElementSibling?.classList.toggle("is-neighbor", active);
    };
    const setActiveLetter = (letter) => {
        if (activeLetter === letter)
            return;
        markLetter(activeLetter, false);
        activeLetter = letter;
        markLetter(activeLetter, true);
    };
    name.addEventListener("pointerover", (event) => {
        if (!cursor.matches || event.pointerType !== "mouse")
            return;
        const target = event.target;
        setActiveLetter(target instanceof HTMLElement ? target.closest(`.${prefix}__letter`) : null);
    });
    name.addEventListener("pointerleave", () => setActiveLetter(null));
    return setActiveLetter;
}
function createAnimatedLetter(character, prefix) {
    const letter = document.createElement("span");
    const glyph = document.createElement("span");
    letter.className = `${prefix}__letter`;
    letter.setAttribute("aria-hidden", "true");
    glyph.className = `${prefix}__glyph`;
    glyph.textContent = character;
    letter.append(glyph);
    return letter;
}
(() => {
    const name = document.querySelector(".hero__name");
    const title = name?.closest("h1");
    const avatar = document.querySelector(".hero__avatar");
    if (!name || !title || !avatar)
        return;
    const cursor = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const setActiveLetter = trackAnimatedLetters(name, cursor, "hero");
    let avatarFrame = null;
    let cursorX = 0;
    let cursorY = 0;
    const syncLetters = () => {
        const text = name.textContent ?? "";
        if (!cursor.matches) {
            setActiveLetter(null);
            if (name.classList.contains("is-split")) {
                name.classList.remove("is-split");
                name.textContent = text;
                title.removeAttribute("aria-label");
            }
            return;
        }
        if (name.firstElementChild || !text)
            return;
        setActiveLetter(null);
        title.setAttribute("aria-label", title.textContent ?? text);
        name.classList.add("is-split");
        name.replaceChildren(...Array.from(text, (character) => createAnimatedLetter(character, "hero")));
    };
    new MutationObserver(syncLetters).observe(name, { childList: true });
    syncLetters();
    const resetAvatar = () => {
        if (avatarFrame !== null)
            cancelAnimationFrame(avatarFrame);
        avatarFrame = null;
        avatar.classList.remove("is-active");
    };
    avatar.addEventListener("pointermove", (event) => {
        if (!cursor.matches || event.pointerType !== "mouse")
            return;
        cursorX = event.clientX;
        cursorY = event.clientY;
        if (avatarFrame !== null)
            return;
        avatarFrame = requestAnimationFrame(() => {
            avatarFrame = null;
            const bounds = avatar.getBoundingClientRect();
            const x = Math.max(0, Math.min(1, (cursorX - bounds.left) / bounds.width));
            const y = Math.max(0, Math.min(1, (cursorY - bounds.top) / bounds.height));
            avatar.style.setProperty("--avatar-x", `${x * 100}%`);
            avatar.style.setProperty("--avatar-y", `${y * 100}%`);
            avatar.style.setProperty("--avatar-tilt-x", `${(0.5 - y) * 12}deg`);
            avatar.style.setProperty("--avatar-tilt-y", `${(x - 0.5) * 12}deg`);
            avatar.classList.add("is-active");
        });
    }, { passive: true });
    avatar.addEventListener("pointerleave", resetAvatar);
    avatar.addEventListener("pointercancel", resetAvatar);
    const reset = () => {
        setActiveLetter(null);
        resetAvatar();
    };
    window.addEventListener("blur", reset);
    cursor.addEventListener("change", () => {
        reset();
        syncLetters();
    });
    const description = document.querySelector(".hero__text");
    if (!description)
        return;
    let words = [];
    let wordFrame = null;
    const resetWords = () => {
        if (wordFrame !== null)
            cancelAnimationFrame(wordFrame);
        wordFrame = null;
        words.forEach((word) => word.style.removeProperty("--word-light"));
    };
    const syncWords = () => {
        if (!cursor.matches || description.firstElementChild)
            return;
        resetWords();
        words = [];
        const parts = (description.textContent ?? "").match(/\s+|\S+/g) ?? [];
        description.replaceChildren(...parts.map((part) => {
            if (/^\s/.test(part))
                return part;
            const word = document.createElement("span");
            word.className = "hero__word";
            word.textContent = part;
            words.push(word);
            return word;
        }));
    };
    description.addEventListener("pointermove", (event) => {
        if (!cursor.matches || event.pointerType !== "mouse")
            return;
        cursorX = event.clientX;
        cursorY = event.clientY;
        if (wordFrame !== null)
            return;
        wordFrame = requestAnimationFrame(() => {
            wordFrame = null;
            const strengths = words.map((word) => {
                const bounds = word.getBoundingClientRect();
                const dx = Math.max(bounds.left - cursorX, cursorX - bounds.right, 0);
                const dy = Math.max(bounds.top - cursorY, cursorY - bounds.bottom, 0);
                return Math.round(100 * Math.max(0, 1 - Math.hypot(dx, dy) / 72) ** 2);
            });
            words.forEach((word, index) => word.style.setProperty("--word-light", `${strengths[index]}%`));
        });
    }, { passive: true });
    description.addEventListener("pointerleave", resetWords);
    window.addEventListener("blur", resetWords);
    cursor.addEventListener("change", () => {
        resetWords();
        syncWords();
    });
    new MutationObserver(syncWords).observe(description, { childList: true });
    syncWords();
})();
(() => {
    const track = document.getElementById("marquee");
    const viewport = track?.parentElement;
    if (!track || !viewport)
        return;
    const words = ["JavaScript", "TypeScript", "HTML", "CSS", "Git", "Linux", "VS Code", "Python"];
    const unit = document.createElement("div");
    unit.className = "marquee__unit";
    unit.innerHTML = words.map((word) => `<span class="marquee__item"><span>${word}</span></span><span class="marquee__sep">✦</span>`).join("");
    track.append(unit);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const effect = new KeyframeEffect(track, [], { iterations: Infinity });
    const motion = new Animation(effect);
    let unitWidth = 0;
    let hovered = false;
    let rate = 1;
    let rateFrame = 0;
    let inView = false;
    const shouldPlay = () => inView && !document.hidden && !reducedMotion.matches;
    const syncTrack = () => {
        const width = unit.getBoundingClientRect().width;
        if (!width)
            return;
        const copies = Math.ceil(viewport.clientWidth / width) + 1;
        while (track.childElementCount < copies)
            track.append(unit.cloneNode(true));
        while (track.childElementCount > copies)
            track.lastElementChild?.remove();
        if (unitWidth === width)
            return;
        const phase = effect.getComputedTiming().progress ?? 0;
        const duration = width * 25; // 40 px per second at normal speed.
        effect.setKeyframes([{ transform: "translateX(0)" }, { transform: `translateX(${-width}px)` }]);
        effect.updateTiming({ duration });
        motion.currentTime = phase * duration;
        unitWidth = width;
    };
    const easeRate = (target) => {
        cancelAnimationFrame(rateFrame);
        if (!shouldPlay() || rate === target)
            return;
        const from = rate;
        const start = performance.now();
        const step = (now) => {
            const progress = Math.min(1, (now - start) / 350);
            const eased = progress * progress * (3 - 2 * progress);
            rate = from + (target - from) * eased;
            motion.updatePlaybackRate(rate);
            if (progress < 1)
                rateFrame = requestAnimationFrame(step);
        };
        rateFrame = requestAnimationFrame(step);
    };
    viewport.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "mouse")
            return;
        hovered = true;
        easeRate(.35);
    });
    viewport.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "mouse")
            return;
        hovered = false;
        easeRate(1);
    });
    const syncPlayback = () => {
        if (!shouldPlay()) {
            cancelAnimationFrame(rateFrame);
            motion.pause();
            if (reducedMotion.matches)
                motion.currentTime = 0;
        }
        else if (unitWidth) {
            motion.play();
            easeRate(hovered ? .35 : 1);
        }
    };
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    syncTrack();
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
    }).observe(viewport);
    const resize = new ResizeObserver(syncTrack);
    resize.observe(viewport);
    resize.observe(unit);
})();
(() => {
    const card = document.getElementById("github-card");
    if (!card)
        return;
    const refreshInterval = 5 * 60 * 1000;
    const animatedCounts = new Map();
    const animateCounts = (values) => {
        const counts = values.flatMap(({ field, value }) => {
            const existing = animatedCounts.get(field);
            if (existing) {
                existing.value = value;
                if (existing.complete && existing.element)
                    existing.element.textContent = String(value);
                return [];
            }
            const count = { element: card.querySelector(`[data-github-count="${field}"]`), value, complete: false };
            animatedCounts.set(field, count);
            return [count];
        });
        if (!counts.length)
            return;
        const render = (progress) => {
            for (const count of counts) {
                if (count.element)
                    count.element.textContent = String(Math.round(count.value * progress));
                count.complete = progress === 1;
            }
        };
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        if (reducedMotion.matches) {
            render(1);
            return;
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting)
                return;
            observer.disconnect();
            const start = performance.now();
            const step = (now) => {
                const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 700));
                render(1 - (1 - progress) ** 3);
                if (progress < 1)
                    requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        }, { threshold: .12 });
        observer.observe(card);
    };
    const isCount = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
    const fields = ["public_repos", "followers"];
    const isProfile = (value) => {
        if (!value || typeof value !== "object")
            return false;
        const profile = value;
        return fields.every((field) => isCount(profile[field]))
            && typeof profile.created_at === "string" && Number.isFinite(Date.parse(profile.created_at));
    };
    const createLoader = (cacheKey, cacheField, isValid, url, parse, render, headers) => {
        let savedAt = -Infinity;
        let nextAt = 0;
        let hasValue = false;
        let failed = false;
        const readCache = () => {
            try {
                const entry = JSON.parse(localStorage.getItem(cacheKey) ?? "null");
                if (Number.isFinite(entry?.savedAt) && entry.savedAt > savedAt
                    && isValid(entry[cacheField])) {
                    savedAt = entry.savedAt;
                    nextAt = savedAt <= Date.now() ? savedAt + refreshInterval : 0;
                    hasValue = true;
                    failed = false;
                    render(entry[cacheField]);
                }
            }
            catch {
                // Invalid or unavailable storage should not prevent a live request.
            }
        };
        readCache();
        return {
            get nextAt() { return nextAt; },
            get hasValue() { return hasValue; },
            get failed() { return failed; },
            async refresh() {
                readCache();
                if (Date.now() < nextAt)
                    return;
                let retryAt = 0;
                try {
                    const response = await fetch(url, { headers, cache: "no-cache", signal: AbortSignal.timeout(8000) });
                    const retryAfter = response.headers.get("Retry-After");
                    if (retryAfter) {
                        const seconds = Number(retryAfter);
                        retryAt = Number.isFinite(seconds) ? Date.now() + seconds * 1000 : Date.parse(retryAfter) || 0;
                    }
                    if (response.headers.get("X-RateLimit-Remaining") === "0") {
                        retryAt = Math.max(retryAt, Number(response.headers.get("X-RateLimit-Reset")) * 1000 || 0);
                    }
                    if (!response.ok)
                        throw new Error(`GitHub API: ${response.status}`);
                    const value = parse(await response.json());
                    if (!isValid(value))
                        throw new Error("Invalid GitHub data");
                    savedAt = Date.now();
                    hasValue = true;
                    failed = false;
                    render(value);
                    try {
                        localStorage.setItem(cacheKey, JSON.stringify({ savedAt, [cacheField]: value }));
                    }
                    catch {
                        // The live response is still available if storage is blocked.
                    }
                }
                catch {
                    failed = true;
                }
                nextAt = Math.max(Date.now() + refreshInterval, retryAt);
            }
        };
    };
    try {
        localStorage.removeItem("github-contributions:soulyix");
    }
    catch {
        // Storage may be unavailable.
    }
    const loaders = [
        createLoader("github-contributions:soulyix:v2", "total", isCount, "https://github-contributions-api.jogruber.de/v4/soulyix?y=last", (data) => {
            const payload = data;
            return Array.isArray(payload?.contributions) && payload.contributions.length > 0
                ? payload.total?.lastYear : undefined;
        }, (value) => animateCounts([{ field: "contributions", value }]), { "Cache-Control": "no-cache" }),
        createLoader("github-profile:soulyix", "profile", isProfile, "https://api.github.com/users/soulyix", (data) => isProfile(data) ? { public_repos: data.public_repos, followers: data.followers, created_at: data.created_at } : undefined, (profile) => {
            const year = card.querySelector("[data-github-year]");
            if (year)
                year.textContent = String(new Date(profile.created_at).getUTCFullYear());
            animateCounts(fields.map((field) => ({ field, value: profile[field] })));
        }, { Accept: "application/vnd.github+json" })
    ];
    let timer;
    let refreshing = false;
    const refresh = async () => {
        window.clearTimeout(timer);
        if (refreshing || document.hidden)
            return;
        refreshing = true;
        await Promise.all(loaders.map((loader) => loader.refresh()));
        const unavailable = loaders.some((loader) => loader.failed && !loader.hasValue);
        card.querySelector("[data-github-error]")?.toggleAttribute("hidden", !unavailable);
        card.querySelector("[data-github-stale]")?.toggleAttribute("hidden", unavailable || !loaders.some((loader) => loader.failed && loader.hasValue));
        refreshing = false;
        if (!document.hidden) {
            timer = window.setTimeout(refresh, Math.max(0, Math.min(...loaders.map((loader) => loader.nextAt)) - Date.now()));
        }
    };
    document.addEventListener("visibilitychange", () => void refresh());
    void refresh();
})();
(() => {
    const clock = document.querySelector("#almaty-clock");
    const date = document.getElementById("almaty-date");
    if (!clock || !date)
        return;
    const timeZone = "Asia/Almaty";
    const timeFormat = new Intl.DateTimeFormat("en-GB", {
        timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    });
    const dateOptions = { timeZone, dateStyle: "full" };
    const dates = {
        ru: new Intl.DateTimeFormat("ru-RU", dateOptions),
        en: new Intl.DateTimeFormat("en-GB", dateOptions)
    };
    const render = () => {
        const now = new Date();
        const locale = document.documentElement.lang === "ru" ? "ru" : "en";
        clock.textContent = timeFormat.format(now);
        clock.dateTime = now.toISOString();
        date.textContent = dates[locale].format(now);
    };
    let inView = false;
    let timer;
    const tick = () => {
        window.clearTimeout(timer);
        if (!inView || document.hidden)
            return;
        render();
        timer = window.setTimeout(tick, 1000 - Date.now() % 1000);
    };
    render();
    new MutationObserver(tick).observe(document.documentElement, { attributeFilter: ["lang"] });
    document.addEventListener("visibilitychange", tick);
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        tick();
    }).observe(clock);
})();
(() => {
    const card = document.querySelector(".almaty");
    const sky = card?.querySelector(".almaty__sky");
    const icon = card?.querySelector("[data-weather-icon]");
    const description = card?.querySelector("[data-weather-condition]");
    if (!card || !sky || !icon || !description)
        return;
    const units = {
        temperature_2m: "°C", apparent_temperature: "°C",
        relative_humidity_2m: "%", wind_speed_10m: ""
    };
    const fields = Object.keys(units);
    const metrics = fields.map((field) => ({
        field, element: card.querySelector(`[data-weather-value="${field}"]`)
    }));
    const conditions = [
        { codes: [0], icon: "sun", night: "moon", ru: "Ясно", en: "Clear" },
        { codes: [1], icon: "partly", night: "partly-night", ru: "Преимущественно ясно", en: "Mostly clear" },
        { codes: [2], icon: "partly", night: "partly-night", ru: "Переменная облачность", en: "Partly cloudy" },
        { codes: [3], icon: "cloud", ru: "Пасмурно", en: "Overcast" },
        { codes: [45, 48], icon: "fog", ru: "Туман", en: "Fog" },
        { codes: [51, 53, 55], icon: "rain", ru: "Морось", en: "Drizzle" },
        { codes: [56, 57, 66, 67], icon: "rain", ru: "Ледяной дождь", en: "Freezing rain" },
        { codes: [61, 63, 65], icon: "rain", ru: "Дождь", en: "Rain" },
        { codes: [80, 81, 82], icon: "rain", ru: "Ливень", en: "Rain showers" },
        { codes: [71, 73, 75, 77, 85, 86], icon: "snow", ru: "Снег", en: "Snow" },
        { codes: [95, 97], icon: "storm", ru: "Гроза", en: "Thunderstorm" },
        { codes: [96, 99], icon: "storm", ru: "Гроза с градом", en: "Thunderstorm with hail" }
    ];
    const refreshInterval = 10 * 60 * 1000;
    const model = "best_match";
    const cacheKey = `open-meteo:almaty:${model}`;
    const params = new URLSearchParams({
        latitude: "43.2389", longitude: "76.8897", timezone: "Asia/Almaty",
        current: [...fields, "weather_code", "is_day"].join(","),
        daily: "sunrise,sunset", forecast_days: "1", models: model,
        temperature_unit: "celsius", wind_speed_unit: "kmh"
    });
    let weather;
    let savedAt = 0;
    let timer;
    let refreshing = false;
    // API timestamps are local wall times; apply the offset returned by Open-Meteo.
    const currentTime = (forecast) => Date.parse(`${forecast.current?.time}Z`) - forecast.utc_offset_seconds * 1000;
    const expiresAt = (forecast, receivedAt) => Math.min(receivedAt + refreshInterval, currentTime(forecast) + forecast.current.interval * 1000);
    const isFresh = (forecast, receivedAt) => {
        const now = Date.now();
        return !!forecast?.current && forecast.timezone === params.get("timezone") &&
            forecast.utc_offset_seconds === 18000 && forecast.current.interval === 900 &&
            Number.isFinite(receivedAt) && currentTime(forecast) <= now && receivedAt <= now && now < expiresAt(forecast, receivedAt);
    };
    const logWeather = (forecast, receivedAt, source) => {
        console.info("[Open-Meteo] Almaty", {
            source, model: params.get("models"),
            requested: { latitude: params.get("latitude"), longitude: params.get("longitude") },
            latitude: forecast.latitude, longitude: forecast.longitude, elevation: forecast.elevation,
            timezone: forecast.timezone, utcOffsetSeconds: forecast.utc_offset_seconds,
            receivedAt: new Date(receivedAt).toISOString(),
            cacheAgeSeconds: (Date.now() - receivedAt) / 1000,
            currentAgeSeconds: (Date.now() - currentTime(forecast)) / 1000,
            current: forecast.current, units: forecast.current_units
        });
    };
    let scene = "none";
    const previewScenes = new Map([
        ["day", ["clear", "day"]], ["night", ["clear", "night"]],
        ["snow", ["snow", "day"]], ["rain", ["rain", "day"]], ["storm", ["storm", "night"]],
        ["cloud", ["cloud", "day"]], ["fog", ["fog", "day"]],
        ["sunrise", ["clear", "dawn"]], ["sunset", ["clear", "dusk"]]
    ]);
    const preview = previewScenes.get(new URLSearchParams(window.location.search).get("weather-preview") ?? "");
    const localTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Almaty", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    });
    const renderSky = () => {
        if (preview) {
            [sky.dataset.weatherScene, sky.dataset.weatherLight] = preview;
            return;
        }
        let light = weather?.current.is_day === 0 ? "night" : weather?.current.is_day === 1 ? "day" : "none";
        if (weather?.daily) {
            // Compare Almaty wall times as UTC so the visitor's time zone has no effect.
            const { year, month, day, hour, minute } = Object.fromEntries(localTime.formatToParts(new Date()).map(({ type, value }) => [type, value]));
            const now = Date.parse(`${year}-${month}-${day}T${hour}:${minute}Z`);
            const isNear = (time) => !!time && Math.abs(Date.parse(`${time}Z`) - now) <= 30 * 60 * 1000;
            if (isNear(weather.daily.sunrise?.[0]))
                light = "dawn";
            else if (isNear(weather.daily.sunset?.[0]))
                light = "dusk";
        }
        sky.dataset.weatherScene = scene;
        sky.dataset.weatherLight = light;
    };
    for (let index = 0; index < 12; index++) {
        const particle = document.createElement("i");
        particle.className = "almaty__particle";
        particle.style.setProperty("--x", `${(index * 37 + 7) % 100}%`);
        particle.style.setProperty("--y", `${(index * 19 + 5) % 63}%`);
        particle.style.setProperty("--size", `${2 + index % 4}px`);
        particle.style.setProperty("--variation", `${index % 5 * .4}s`);
        particle.style.setProperty("--delay", `${-index * .91}s`);
        sky.append(particle);
    }
    let skyTimer;
    new IntersectionObserver(([entry]) => {
        window.clearInterval(skyTimer);
        sky.toggleAttribute("data-weather-active", entry.isIntersecting);
        if (entry.isIntersecting) {
            renderSky();
            if (!preview)
                skyTimer = window.setInterval(renderSky, 60000);
        }
    }).observe(card);
    renderSky();
    const render = () => {
        if (!isFresh(weather, savedAt))
            weather = undefined;
        const locale = document.documentElement.lang === "ru" ? "ru" : "en";
        const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
        for (const { field, element } of metrics) {
            if (!element)
                continue;
            const value = weather?.current[field];
            const unit = field === "wind_speed_10m" ? (locale === "ru" ? " км/ч" : " km/h") : units[field];
            element.textContent = typeof value === "number" && Number.isFinite(value)
                ? whole.format(value) + unit
                : "—";
        }
        const condition = conditions.find(({ codes }) => codes.some((code) => code === weather?.current.weather_code));
        const weatherIcon = condition?.icon;
        scene = weatherIcon === "sun" ? "clear" : weatherIcon === "partly" ? "cloud" : weatherIcon ?? "none";
        renderSky();
        description.textContent = condition?.[locale] ?? "—";
        if (condition) {
            const symbol = weather?.current.is_day === 0 ? condition.night ?? condition.icon : condition.icon;
            icon.setAttribute("href", `img/weather.svg#${symbol}`);
        }
        else {
            icon.removeAttribute("href");
        }
    };
    const refresh = async () => {
        if (refreshing)
            return;
        window.clearTimeout(timer);
        if (isFresh(weather, savedAt) && weather) {
            timer = window.setTimeout(refresh, expiresAt(weather, savedAt) - Date.now());
            return;
        }
        refreshing = true;
        render();
        try {
            const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
                cache: "no-store", signal: AbortSignal.timeout(8000)
            });
            if (!response.ok)
                throw new Error(`Open-Meteo: ${response.status}`);
            const forecast = await response.json();
            savedAt = Date.now();
            if (!forecast?.current)
                throw new Error("Missing current weather");
            logWeather(forecast, savedAt, "api");
            if (!isFresh(forecast, savedAt))
                throw new Error("Stale or invalid current weather");
            weather = forecast;
            try {
                localStorage.setItem(cacheKey, JSON.stringify({ savedAt, weather }));
            }
            catch {
                // The live response is still available if storage is blocked.
            }
        }
        catch (error) {
            console.warn("[Open-Meteo] Almaty", error);
            weather = undefined;
        }
        refreshing = false;
        render();
        timer = window.setTimeout(refresh, weather ? expiresAt(weather, savedAt) - Date.now() : refreshInterval);
    };
    new MutationObserver(render).observe(document.documentElement, { attributeFilter: ["lang"] });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden)
            void refresh();
    });
    try {
        localStorage.removeItem("open-meteo:almaty");
        localStorage.removeItem("open-meteo:almaty:gfs_global");
        const cached = JSON.parse(localStorage.getItem(cacheKey) ?? "null");
        if (cached?.weather?.current && Number.isFinite(cached.savedAt)) {
            logWeather(cached.weather, cached.savedAt, "cache");
        }
        if (isFresh(cached?.weather, cached?.savedAt)) {
            weather = cached.weather;
            savedAt = cached.savedAt;
            render();
        }
    }
    catch {
        // Invalid or unavailable storage should not prevent a live request.
    }
    void refresh();
})();
(() => {
    const name = document.querySelector(".footer__name");
    const topLink = document.querySelector(".footer__top");
    if (!name || !topLink)
        return;
    const cursor = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const setActiveLetter = trackAnimatedLetters(name, cursor, "footer");
    const fallback = Array.from(name.childNodes);
    const text = name.textContent ?? "";
    const domainStart = text.length - (name.querySelector(".footer__domain")?.textContent?.length ?? 0);
    const sync = () => {
        setActiveLetter(null);
        name.replaceChildren(...(cursor.matches ? Array.from(text, (character, index) => {
            const letter = createAnimatedLetter(character, "footer");
            if (index >= domainStart)
                letter.classList.add("footer__domain");
            return letter;
        }) : fallback));
    };
    cursor.addEventListener("change", sync);
    window.addEventListener("blur", () => setActiveLetter(null));
    sync();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    topLink.addEventListener("click", (event) => {
        if (!reducedMotion.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
            return;
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: "instant" });
        document.querySelector(".header__brand")?.focus({ preventScroll: true });
    });
})();
