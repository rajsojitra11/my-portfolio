(() => {
  const menuToggle = document.getElementById("menuToggle");
  const nav = document.getElementById("siteNav");
  const navLinks = nav ? nav.querySelectorAll("a") : [];

  if (menuToggle && nav) {
    const closeNav = () => {
      nav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
      menuToggle.innerHTML = '<i class="bi bi-list"></i>';
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
      menuToggle.innerHTML = isOpen
        ? '<i class="bi bi-x-lg"></i>'
        : '<i class="bi bi-list"></i>';
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        closeNav();
        menuToggle.focus();
      }
    });

    document.addEventListener("click", (e) => {
      if (!nav.classList.contains("open")) return;
      if (nav.contains(e.target) || menuToggle.contains(e.target)) return;
      closeNav();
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
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    reveals.forEach((item, idx) => {
      item.style.setProperty("--reveal-delay", `${Math.min(idx * 0.04, 0.2)}s`);
      observer.observe(item);
    });
  }

  // Stagger children inside reveal sections
  document.querySelectorAll(".reveal .card, .reveal  .reveal .timeline-item, .reveal .hero-stat, .reveal .highlight, .reveal .project-card, .reveal .stack-item, .reveal .stack-panel").forEach((el) => {
    const parent = el.parentElement;
    if (!parent) return;
    const siblings = [...parent.children].filter((c) => c.matches(".card,.timeline-item,.hero-stat,.highlight,.project-card,.stack-item,.stack-panel"));
    const index = Math.max(0, siblings.indexOf(el));
    el.style.setProperty("--stagger", `${(index % 8) * 0.07}s`);
  });

  // Subtle tilt on hover for project/service cards (pointer devices)
  const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (canTilt && !reduceMotion) {
    document.querySelectorAll(".project-card, .service-card").forEach((card) => {
      let raf = 0;
      const onMove = (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        const rx = (0.5 - y) * 6;
        const ry = (x - 0.5) * 6;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transition = "transform 0.12s ease-out, box-shadow 0.35s ease, border-color 0.35s ease";
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-8px) scale(1.01)`;
        });
      };
      const reset = () => {
        cancelAnimationFrame(raf);
        card.style.transition = "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease, border-color 0.35s ease";
        card.style.transform = "";
        setTimeout(() => { if (!card.matches(":hover")) card.style.transition = ""; }, 460);
      };
      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerleave", reset);
      card.addEventListener("blur", reset);
    });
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

  initProjectFilters();
  initStarWarp();
})();

function initProjectFilters() {
  const buttons = [...document.querySelectorAll(".filter-btn[data-filter]")];
  const cards = [...document.querySelectorAll(".project-card[data-category]")];
  if (!buttons.length || !cards.length) return;

  const apply = (filter) => {
    let shown = 0;
    cards.forEach((card) => {
      const cats = (card.dataset.category || "").split(/\s+/);
      const show = filter === "all" || cats.includes(filter);
      card.classList.toggle("is-hidden", !show);
      card.classList.remove("filter-show");
      if (show) {
        card.style.animationDelay = `${shown * 0.05}s`;
        // restart animation
        void card.offsetWidth;
        card.classList.add("filter-show");
        shown += 1;
      } else {
        card.style.animationDelay = "";
      }
    });
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter || "all";
      buttons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
      });
      apply(filter);
    });
  });
}

function initStarWarp() {
  const canvas = document.getElementById("bgCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const MAX_DPR = 1.5;
  const LINK_DIST = 140;
  const POINTER_RADIUS = 180;
  const COLORS = [
    [99, 239, 216],
    [114, 179, 255],
    [170, 210, 255],
  ];

  let width = 0;
  let height = 0;
  let particles = [];
  let frame = 0;
  let running = false;
  let last = 0;
  const pointer = { x: 0, y: 0, active: false };

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const rand = (a, b) => a + Math.random() * (b - a);

  const particleCount = () => {
    const area = width * height;
    return Math.round(clamp(area / 9000, 55, 140));
  };

  const makeParticle = () => {
    const c = COLORS[Math.floor(Math.random() * COLORS.length)];
    const speed = rand(0.15, 0.45);
    const angle = Math.random() * Math.PI * 2;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: rand(1.1, 2.4),
      a: rand(0.35, 0.85),
      c,
      tw: rand(0.4, 1.2),
      ph: Math.random() * Math.PI * 2,
    };
  };

  const build = () => {
    particles = Array.from({ length: particleCount() }, makeParticle);
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = clamp(window.devicePixelRatio || 1, 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  };

  const drawStatic = () => {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${p.a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const step = (now) => {
    const dt = last ? Math.min((now - last) / 16.666, 2.2) : 1;
    last = now;
    const t = now * 0.001;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];

      // gentle drift + soft pointer repulsion
      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < POINTER_RADIUS) {
          const force = ((POINTER_RADIUS - dist) / POINTER_RADIUS) * 0.035;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.995;
      p.vy *= 0.995;

      // keep a minimum drift
      const sp = Math.hypot(p.vx, p.vy);
      if (sp < 0.08) {
        const a = Math.random() * Math.PI * 2;
        p.vx += Math.cos(a) * 0.02;
        p.vy += Math.sin(a) * 0.02;
      } else if (sp > 0.7) {
        p.vx *= 0.96;
        p.vy *= 0.96;
      }

      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
    }

    // connections
    for (let i = 0; i < particles.length; i += 1) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j += 1) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > LINK_DIST * LINK_DIST) continue;
        const d = Math.sqrt(d2);
        const alpha = (1 - d / LINK_DIST) * 0.22;
        ctx.strokeStyle = `rgba(120, 185, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // pointer glow links
    if (pointer.active) {
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d > POINTER_RADIUS) continue;
        const alpha = (1 - d / POINTER_RADIUS) * 0.35;
        ctx.strokeStyle = `rgba(99, 239, 216, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 90);
      g.addColorStop(0, "rgba(99,239,216,0.18)");
      g.addColorStop(1, "rgba(99,239,216,0)");
      ctx.fillStyle = g;
      ctx.fillRect(pointer.x - 90, pointer.y - 90, 180, 180);
    }

    // particles
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const twinkle = 0.75 + Math.sin(t * p.tw + p.ph) * 0.25;
      const alpha = p.a * twinkle;
      ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      // soft glow for larger dots
      if (p.r > 1.8) {
        ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${(alpha * 0.25).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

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

  resize();

  if (reduceMotion) {
    drawStatic();
    canvas.classList.add("is-ready");
    return;
  }

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resize();
      last = 0;
    }, 180);
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      pointer.active = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    },
    { passive: true },
  );

  window.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  if (document.readyState === "complete") {
    canvas.classList.add("is-ready");
    start();
  } else {
    start();
    requestAnimationFrame(() => canvas.classList.add("is-ready"));
  }
}

