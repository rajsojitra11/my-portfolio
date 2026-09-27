(() => {
  const menuToggle = document.getElementById("menuToggle");
  const nav = document.getElementById("siteNav");
  const navLinks = nav ? nav.querySelectorAll("a") : [];

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.innerHTML = isOpen
        ? '<i class="bi bi-x-lg"></i>'
        : '<i class="bi bi-list"></i>';
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.innerHTML = '<i class="bi bi-list"></i>';
      });
    });
  }

  const sections = [...document.querySelectorAll("main section[id]")];
  const topbar = document.getElementById("topbar");

  const setActiveLink = () => {
    const scrollY = window.scrollY + 120;

    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute("id");
      if (!id) return;

      const link = nav ? nav.querySelector(`a[href="#${id}"]`) : null;
      if (!link) return;

      if (scrollY >= top && scrollY < top + height) {
        navLinks.forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
      }
    });

    if (topbar) {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
      topbar.style.setProperty(
        "--scroll-progress",
        String(Math.min(1, Math.max(0, ratio))),
      );
    }
  };

  window.addEventListener("scroll", setActiveLink, { passive: true });
  window.addEventListener("load", setActiveLink);
  setActiveLink();

  const sheenTargets = document.querySelectorAll(
    ".hero-card, .card, .timeline-item, .project-details",
  );

  if (sheenTargets.length) {
    let pending = null;
    let queued = false;

    const applySheen = () => {
      queued = false;
      if (!pending) return;
      const { x, y } = pending;
      sheenTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (
          x < rect.left ||
          x > rect.right ||
          y < rect.top ||
          y > rect.bottom
        ) {
          return;
        }
        el.style.setProperty("--mx", `${((x - rect.left) / rect.width) * 100}%`);
        el.style.setProperty("--my", `${((y - rect.top) / rect.height) * 100}%`);
      });
      pending = null;
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        pending = { x: e.clientX, y: e.clientY };
        if (!queued) {
          queued = true;
          window.requestAnimationFrame(applySheen);
        }
      },
      { passive: true },
    );
  }

  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.15 },
    );

    reveals.forEach((item) => observer.observe(item));
  }

  const year = document.getElementById("year");
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const scriptUrl = contactForm.dataset.scriptUrl;
      if (
        !scriptUrl ||
        scriptUrl ===
          "https://docs.google.com/spreadsheets/d/1_Z8Bi5c6z-zJjixGd0RyrP8x3ErQL7UwcpP-_522jg4/edit?usp=sharing"
      ) {
        alert("Please set your Google Apps Script URL in the contact form.");
        return;
      }

      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.textContent : "";

      try {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Sending...";
        }

        const payload = new URLSearchParams({
          name: String(contactForm.name.value || "").trim(),
          email: String(contactForm.email.value || "").trim(),
          message: String(contactForm.message.value || "").trim(),
          submitted_at: new Date().toISOString(),
        });

        await fetch(scriptUrl, {
          method: "POST",
          mode: "no-cors",
          body: payload,
        });

        alert("Message sent successfully!");
        contactForm.reset();
      } catch (error) {
        alert("Failed to send message. Please try again.");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });
  }

  initProjectRail();
  initStarWarp();
})();

function initProjectRail() {
  const rail = document.getElementById("projectsRail");
  const track = document.getElementById("projectsTrack");
  const set = document.getElementById("projectsSet");
  if (!rail || !track || !set) return;

  const bar = document.getElementById("railProgress");
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const SPEED = 34;
  const DRAG_THRESHOLD = 6;
  const RESUME_DELAY = 1400;

  let period = 0;
  let pos = 0;
  let last = 0;
  let frame = 0;
  let running = false;
  let maxScroll = 0;
  let resumeAt = 0;
  let dragId = null;
  let dragFromX = 0;
  let dragFromPos = 0;
  let dragged = false;
  let lastW = -1;
  let lastP = -1;

  const measure = () => {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    period = set.getBoundingClientRect().width + gap;
    maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
  };

  const wrap = (v) => {
    if (period <= 0) return 0;
    const m = v % period;
    return m > 0 ? m - period : m;
  };

  const apply = () => {
    track.style.transform = `translate3d(${pos}px, 0, 0)`;
  };

  const isPaused = () =>
    rail.matches(":hover") ||
    rail.matches(":focus-within") ||
    set.querySelector("details[open]") !== null ||
    dragId !== null ||
    rail.dataset.blocked === "true";

  const paint = () => {
    if (!bar) return;
    const looping = rail.classList.contains("is-crawling");
    let ratio;
    let visible;
    if (looping) {
      ratio = period > 0 ? -pos / period : 0;
      visible = period > 0 ? Math.min(1, rail.clientWidth / period) : 0.25;
    } else {
      ratio = maxScroll > 0 ? rail.scrollLeft / maxScroll : 0;
      visible = rail.scrollWidth > 0 ? rail.clientWidth / rail.scrollWidth : 0.25;
    }
    const w = Math.max(12, Math.min(100, visible * 100));
    const p = ratio.toFixed(4);
    if (w === lastW && p === lastP) return;
    lastW = w;
    lastP = p;
    bar.style.setProperty("--rail-progress", `${w}%`);
    bar.style.setProperty("--rail-pos", p);
  };

  const step = (now) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;

    if (!isPaused() && now >= resumeAt && period > 0) {
      pos = wrap(pos - SPEED * dt);
      apply();
    }

    paint();
    frame = window.requestAnimationFrame(step);
  };

  const start = () => {
    if (running) return;
    running = true;
    last = 0;
    frame = window.requestAnimationFrame(step);
  };

  const stop = () => {
    if (!running) return;
    running = false;
    window.cancelAnimationFrame(frame);
  };

  const bump = () => {
    resumeAt = performance.now() + RESUME_DELAY;
  };

  const nudge = (delta) => {
    pos = wrap(pos + delta);
    apply();
    paint();
    bump();
  };

  if (reduceMotion) {
    measure();
    paint();
    rail.addEventListener("scroll", paint, { passive: true });

    let calmTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(calmTimer);
      calmTimer = window.setTimeout(() => {
        measure();
        paint();
      }, 150);
    });
    return;
  }

  const clone = set.cloneNode(true);
  clone.removeAttribute("id");
  clone.setAttribute("aria-hidden", "true");
  clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  clone.inert = true;
  track.appendChild(clone);

  rail.classList.add("is-crawling");
  measure();
  pos = 0;
  apply();
  paint();

  rail.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) nudge(-e.deltaX);
    },
    { passive: true },
  );

  rail.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") return;
    dragId = e.pointerId;
    dragFromX = e.clientX;
    dragFromPos = pos;
    dragged = false;
    bump();
  });

  window.addEventListener("pointermove", (e) => {
    if (dragId !== e.pointerId) return;
    const dx = e.clientX - dragFromX;
    if (!dragged && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!dragged) {
      dragged = true;
      rail.classList.add("is-dragging");
    }
    pos = wrap(dragFromPos + dx);
    apply();
    bump();
  });

  const endDrag = (e) => {
    if (dragId !== e.pointerId) return;
    dragId = null;
    rail.classList.remove("is-dragging");
    if (dragged) {
      const swallow = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
      };
      rail.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(
        () => rail.removeEventListener("click", swallow, { capture: true }),
        0,
      );
    }
    bump();
  };

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  rail.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const stride = Math.max(200, rail.clientWidth * 0.6);
    nudge(e.key === "ArrowRight" ? -stride : stride);
  });

  set.querySelectorAll("details").forEach((node) => {
    node.addEventListener("toggle", bump);
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      measure();
      pos = wrap(pos);
      apply();
      paint();
    }, 150);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  const observer = new IntersectionObserver(
    (entries) => {
      rail.dataset.blocked = entries.some((e) => e.isIntersecting)
        ? "false"
        : "true";
    },
    { threshold: 0.08 },
  );
  rail.dataset.blocked = "true";
  observer.observe(rail);

  start();
}

function initStarWarp() {
  const canvas = document.getElementById("bgCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const MAX_DPR = 1.25;
  const AREA_PER_STAR = 1700;
  const MIN_STARS = 160;
  const MAX_STARS = 1000;
  const FOCAL = 340;
  const NEAR = 14;
  const FAR = 1100;
  const SPEED = 165;
  const YAW_LIMIT = 0.4;
  const PITCH_LIMIT = 0.28;
  const IDLE_WOBBLE = 0.1;
  const MAX_WIDTH = 7;
  const MIN_WIDTH = 0.6;

  const TINTS = [
    [255, 255, 255],
    [222, 236, 255],
    [186, 214, 255],
    [255, 238, 214],
  ];
  const TINT_WEIGHTS = [0.52, 0.24, 0.16, 0.08];

  let stars = [];
  let width = 0;
  let height = 0;
  let cx = 0;
  let cy = 0;
  let spread = 0;
  let yaw = 0;
  let pitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;
  let pointerLive = false;
  let frame = 0;
  let running = false;
  let startTime = 0;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  const pickTint = () => {
    let roll = Math.random();
    for (let i = 0; i < TINT_WEIGHTS.length; i += 1) {
      if (roll < TINT_WEIGHTS[i]) return i;
      roll -= TINT_WEIGHTS[i];
    }
    return 0;
  };

  const makeStar = (fresh) => {
    const bright = Math.random() < 0.09;
    return {
      x: (Math.random() * 2 - 1) * spread,
      y: (Math.random() * 2 - 1) * spread,
      z: fresh ? FAR * (0.15 + Math.random() * 0.85) : FAR,
      weight: (0.5 + Math.random() * 1.5) * (bright ? 1.8 : 1),
      alpha: (0.4 + Math.random() * 0.6) * (bright ? 1.5 : 1),
      tint: pickTint(),
      px: 0,
      py: 0,
      seeded: false,
    };
  };

  const build = () => {
    const count = Math.round(
      clamp((width * height) / AREA_PER_STAR, MIN_STARS, MAX_STARS),
    );
    stars = [];
    for (let i = 0; i < count; i += 1) stars.push(makeStar(true));
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = clamp(window.devicePixelRatio || 1, 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    cx = width / 2;
    cy = height / 2;
    spread = Math.max(width, height) * 0.75;
    build();
  };

  const project = (star) => {
    const cyw = Math.cos(yaw);
    const syw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const rx = star.x * cyw + star.z * syw;
    const rz = -star.x * syw + star.z * cyw;
    const ry = star.y * cp - rz * sp;
    const rz2 = star.y * sp + rz * cp;

    const depth = Math.max(rz2, NEAR);
    const scale = FOCAL / depth;
    return { x: cx + rx * scale, y: cy + ry * scale, depth };
  };

  const render = () => {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      const p = project(star);
      const scale = FOCAL / p.depth;
      const tint = TINTS[star.tint];

      if (!star.seeded) {
        star.px = p.x + (p.x - cx) * 0.03;
        star.py = p.y + (p.y - cy) * 0.03;
        star.seeded = true;
      }

      const depthFade = 0.32 + 0.68 * clamp(1 - p.depth / FAR, 0, 1);
      const alpha = clamp(star.alpha * depthFade * 1.6, 0, 1);
      const stroke = clamp(
        star.weight * scale * 0.05,
        MIN_WIDTH,
        MAX_WIDTH,
      );

      ctx.strokeStyle = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${(
        alpha * 0.16
      ).toFixed(3)})`;
      ctx.lineWidth = stroke * 3;
      ctx.beginPath();
      ctx.moveTo(star.px, star.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = stroke;
      ctx.beginPath();
      ctx.moveTo(star.px, star.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      star.px = p.x;
      star.py = p.y;
    }
  };

  const renderStatic = () => {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      const p = project(star);
      const scale = FOCAL / p.depth;
      const tint = TINTS[star.tint];
      const depthFade = 0.32 + 0.68 * clamp(1 - p.depth / FAR, 0, 1);
      const alpha = clamp(star.alpha * depthFade * 1.6, 0, 1);
      const r = Math.max(0.7, Math.min(star.weight * scale * 0.5, 3));

      ctx.fillStyle = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const advance = (dt) => {
    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      star.z -= SPEED * dt;
      if (star.z <= NEAR) {
        stars[i] = makeStar(false);
        stars[i].seeded = false;
      }
    }
  };

  const draw = (now) => {
    if (!startTime) startTime = now;
    const dt = Math.min((now - startTime) / 1000, 0.05);
    const clock = (now - startTime) / 1000;
    startTime = now;

    if (!pointerLive) {
      targetYaw = Math.sin(clock * 0.17) * IDLE_WOBBLE;
      targetPitch = Math.cos(clock * 0.12) * IDLE_WOBBLE * 0.55;
    }

    yaw += (targetYaw - yaw) * 0.05;
    pitch += (targetPitch - pitch) * 0.05;

    advance(dt);
    render();
    frame = window.requestAnimationFrame(draw);
  };

  const start = () => {
    if (running) return;
    running = true;
    startTime = 0;
    frame = window.requestAnimationFrame(draw);
  };

  const stop = () => {
    if (!running) return;
    running = false;
    window.cancelAnimationFrame(frame);
  };

  resize();

  if (reduceMotion) {
    renderStatic();
    canvas.classList.add("is-ready");
    return;
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resize();
      startTime = 0;
    }, 180);
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      pointerLive = true;
      targetYaw = ((e.clientX / width) * 2 - 1) * YAW_LIMIT;
      targetPitch = ((e.clientY / height) * 2 - 1) * PITCH_LIMIT;
    },
    { passive: true },
  );

  window.addEventListener("pointerleave", () => {
    pointerLive = false;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  if (document.readyState === "complete") {
    canvas.classList.add("is-ready");
    start();
  } else {
    start();
    requestAnimationFrame(() => canvas.classList.add("is-ready"));
  }
}
