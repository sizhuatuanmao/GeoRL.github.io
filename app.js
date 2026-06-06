const DATA_META = document.querySelector('meta[name="project-data-url"]');
const DATA_URL = window.PROJECT_DATA_URL || DATA_META?.content || "./data/project.json";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const RESOURCE_DEFS = [
  { key: "paper", label: "Paper", hint: "PDF / arXiv", symbol: "↗" },
  { key: "code", label: "Code", hint: "GitHub repository", symbol: "↗" },
  { key: "video", label: "Video", hint: "Project film", symbol: "▶" },
  { key: "dataset", label: "Dataset", hint: "Data & checkpoints", symbol: "↓" },
];

const qs = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

function text(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined && value !== null) el.textContent = value;
}

function isUsableUrl(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function linkMarkup(resource, compact = false) {
  const enabled = isUsableUrl(resource.url);
  const attrs = enabled
    ? `href="${resource.url}" target="_blank" rel="noreferrer"`
    : 'href="#" aria-disabled="true" tabindex="-1"';
  const state = enabled ? resource.label : `${resource.label} · Soon`;
  if (compact) {
    return `
      <a class="action-link" ${attrs}>
        <span class="action-symbol" aria-hidden="true">${resource.symbol}</span>
        <span>${state}</span>
      </a>
    `;
  }
  return `
    <a class="resource-link" ${attrs}>
      <small>${enabled ? resource.hint : "Release pending"}</small>
      <strong>${resource.label}<span aria-hidden="true">${resource.symbol}</span></strong>
    </a>
  `;
}

function renderProject(data) {
  const { project, authors = [], links = {}, method = {}, metrics = [], results = [], gallery = [] } = data;
  document.title = `${project.name} | ${project.subtitle}`;
  text("venueLine", project.venue);
  text("projectTitle", project.name);
  text("projectSubtitle", project.subtitle);
  text("projectDeck", project.deck);
  text("abstractText", data.abstract);
  text("methodIntro", method.intro);
  text("resultNote", data.resultNote);
  text("bibtex", data.bibtex);
  text("footerTagline", project.footerTagline);
  text("footerYear", project.year);

  const contact = qs("#contactLink");
  if (contact && project.contact) {
    contact.href = `mailto:${project.contact}`;
    contact.hidden = false;
  }

  qs("#authors").innerHTML = authors
    .map((author) => {
      const label = author.name || "Author";
      return isUsableUrl(author.url)
        ? `<a href="${author.url}" target="_blank" rel="noreferrer">${label}</a>`
        : `<span>${label}</span>`;
    })
    .join("");

  const resources = RESOURCE_DEFS.map((item) => ({ ...item, url: links[item.key] || "" }));
  qs("#heroActions").innerHTML = resources.map((resource) => linkMarkup(resource, true)).join("");
  qs("#resourceLinks").innerHTML = resources.map((resource) => linkMarkup(resource)).join("");

  qs("#contributions").innerHTML = (data.contributions || [])
    .map(
      (item) => `
        <div class="reveal">
          <dt>${item.index}</dt>
          <dd>
            <strong>${item.title}</strong>
            <span>${item.body}</span>
          </dd>
        </div>
      `,
    )
    .join("");

  qs("#pipeline").innerHTML = (method.stages || [])
    .map(
      (stage) => `
        <article class="pipeline-step reveal">
          <span class="pipeline-number">${stage.number}</span>
          <h3>${stage.title}</h3>
          <p>${stage.body}</p>
          <span class="pipeline-meta">${stage.meta}</span>
        </article>
      `,
    )
    .join("");

  qs("#metricStrip").innerHTML = metrics
    .map(
      (metric) => `
        <article class="metric reveal">
          <div class="metric-value">
            <strong>${metric.value}</strong>
            <span>${metric.unit}</span>
          </div>
          <h3>${metric.label}</h3>
          <p>${metric.detail}</p>
        </article>
      `,
    )
    .join("");

  qs("#resultRows").innerHTML = results
    .map(
      (row) => `
        <tr>
          <td>${row.metric}</td>
          <td>${row.baseline}</td>
          <td>${row.ours}</td>
          <td>${row.change}</td>
        </tr>
      `,
    )
    .join("");

  qs("#gallery").innerHTML = gallery
    .map(
      (item) => `
        <figure class="gallery-item reveal">
          <div class="gallery-image">
            <img src="${item.src}" alt="${item.alt}" loading="lazy" />
          </div>
          <figcaption>
            <span class="gallery-label">${item.label}</span>
            <span class="gallery-copy">
              <strong>${item.title}</strong>
              <span>${item.caption}</span>
            </span>
          </figcaption>
        </figure>
      `,
    )
    .join("");

  renderVideo(links.video);
  initReveal();
}

function renderVideo(url) {
  if (!isUsableUrl(url)) return;
  const mount = qs("#videoMount");
  if (!mount) return;

  if (/youtube\.com|youtu\.be|vimeo\.com/.test(url)) {
    const embedUrl = toEmbedUrl(url);
    mount.innerHTML = `
      <iframe
        src="${embedUrl}"
        title="GeoRL project video"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
      ></iframe>
    `;
    return;
  }

  mount.innerHTML = `<video src="${url}" controls playsinline preload="metadata"></video>`;
}

function toEmbedUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    if (parsed.hostname.includes("youtube.com")) {
      return `https://www.youtube.com/embed/${parsed.searchParams.get("v") || ""}`;
    }
    if (parsed.hostname.includes("vimeo.com")) return `https://player.vimeo.com/video/${parsed.pathname.split("/").pop()}`;
  } catch (error) {
    console.warn("Unable to parse video URL", error);
  }
  return url;
}

async function loadProject() {
  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    renderProject(await response.json());
  } catch (error) {
    console.error(`Unable to load project data from ${DATA_URL}`, error);
    qsa(".reveal").forEach((el) => el.classList.add("visible"));
  }
}

function initNavigation() {
  const header = qs(".site-header");
  const menuButton = qs("#menuButton");
  const mobileNav = qs("#mobileNav");

  function closeMenu() {
    document.body.classList.remove("menu-open");
    menuButton?.setAttribute("aria-expanded", "false");
  }

  menuButton?.addEventListener("click", () => {
    const open = !document.body.classList.contains("menu-open");
    document.body.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  });

  qsa("a", mobileNav).forEach((link) => link.addEventListener("click", closeMenu));

  window.addEventListener(
    "scroll",
    () => {
      header?.classList.toggle("scrolled", window.scrollY > 18);
    },
    { passive: true },
  );

  const sectionLinks = qsa(".desktop-nav a");
  const sectionMap = new Map(sectionLinks.map((link) => [link.getAttribute("href").slice(1), link]));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        sectionLinks.forEach((link) => link.classList.remove("active"));
        sectionMap.get(entry.target.id)?.classList.add("active");
      });
    },
    { rootMargin: "-25% 0px -65% 0px" },
  );
  qsa("main section[id]").forEach((section) => observer.observe(section));
}

let revealObserver;
function initReveal() {
  if (reducedMotion) {
    qsa(".reveal").forEach((el) => el.classList.add("visible"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.13 },
    );
  }
  qsa(".reveal:not(.visible)").forEach((el) => revealObserver.observe(el));
}

function initCitation() {
  const button = qs("#copyCitation");
  const toast = qs("#toast");
  let toastTimer;

  button?.addEventListener("click", async () => {
    const citation = qs("#bibtex")?.textContent || "";
    try {
      await navigator.clipboard.writeText(citation);
    } catch {
      const field = document.createElement("textarea");
      field.value = citation;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }

    const label = button.lastElementChild;
    if (label) label.textContent = "已复制";
    toast?.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast?.classList.remove("visible");
      if (label) label.textContent = "复制";
    }, 1800);
  });
}

function fitCanvas(canvas, context) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width: rect.width, height: rect.height, dpr };
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function initHeroCanvas() {
  const canvas = qs("#heroCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const random = seededRandom(4517);
  const cloud = Array.from({ length: 190 }, () => ({
    x: 0.56 + random() * 0.42,
    y: 0.12 + random() * 0.76,
    r: 0.6 + random() * 1.15,
    phase: random() * Math.PI * 2,
  }));
  let pointer = { x: 0.78, y: 0.46 };
  let frameId;

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  });

  function draw(time = 0) {
    const { width, height } = fitCanvas(canvas, ctx);
    ctx.clearRect(0, 0, width, height);
    const mobile = width < 760;
    const sceneStart = mobile ? width * 0.38 : width * 0.51;
    const motion = reducedMotion ? 0 : time * 0.00012;
    const pulse = reducedMotion ? 0.5 : (Math.sin(time * 0.0012) + 1) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(sceneStart, 0, width - sceneStart, height);
    ctx.clip();

    ctx.strokeStyle = "rgba(24, 32, 30, 0.12)";
    ctx.lineWidth = 1;
    const grid = 48;
    for (let x = sceneStart - (time * 0.004) % grid; x < width + grid; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 30; y < height; y += grid) {
      ctx.beginPath();
      ctx.moveTo(sceneStart, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const obstacles = [
      [0.61, 0.20, 0.09, 0.12],
      [0.82, 0.16, 0.11, 0.08],
      [0.88, 0.43, 0.08, 0.16],
      [0.65, 0.63, 0.12, 0.11],
      [0.84, 0.74, 0.1, 0.08],
    ];
    obstacles.forEach(([x, y, w, h], index) => {
      const px = x * width;
      const py = y * height;
      const pw = w * width;
      const ph = h * height;
      ctx.fillStyle = index === 2 ? "rgba(211, 71, 47, 0.12)" : "rgba(24, 32, 30, 0.08)";
      ctx.strokeStyle = index === 2 ? "rgba(211, 71, 47, 0.6)" : "rgba(24, 32, 30, 0.38)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      ctx.beginPath();
      ctx.moveTo(px + 7, py);
      ctx.lineTo(px, py + 7);
      ctx.stroke();
    });

    cloud.forEach((point) => {
      const shimmer = reducedMotion ? 0.4 : 0.24 + 0.25 * (Math.sin(time * 0.001 + point.phase) + 1);
      ctx.fillStyle = `rgba(24, 32, 30, ${shimmer})`;
      ctx.beginPath();
      ctx.arc(point.x * width, point.y * height, point.r, 0, Math.PI * 2);
      ctx.fill();
    });

    const progress = reducedMotion ? 0.52 : (motion % 1);
    const rx = width * (0.64 + progress * 0.24);
    const ry = height * (0.78 - Math.sin(progress * Math.PI) * 0.48);
    const angle = -0.92 + progress * 1.24;

    ctx.strokeStyle = "rgba(8, 127, 114, 0.72)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 9]);
    ctx.beginPath();
    ctx.moveTo(width * 0.62, height * 0.79);
    ctx.bezierCurveTo(width * 0.67, height * 0.68, width * 0.71, height * 0.29, width * 0.93, height * 0.2);
    ctx.stroke();
    ctx.setLineDash([]);

    drawTopRobot(ctx, rx, ry, angle, mobile ? 0.64 : 0.82);

    const supports = 8;
    for (let i = 0; i < supports; i += 1) {
      const a = angle + Math.PI * 2 * (i / supports) + pulse * 0.08;
      const len = 34 + (i % 3) * 11;
      const sx = rx + Math.cos(a) * 25;
      const sy = ry + Math.sin(a) * 18;
      const ex = sx + Math.cos(a) * len;
      const ey = sy + Math.sin(a) * len;
      ctx.strokeStyle = i === 2 ? "rgba(211, 71, 47, 0.9)" : "rgba(8, 127, 114, 0.62)";
      ctx.lineWidth = i === 2 ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      ctx.arc(ex, ey, i === 2 ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    const goalX = width * (0.93 + (pointer.x - 0.78) * 0.035);
    const goalY = height * (0.18 + (pointer.y - 0.46) * 0.04);
    ctx.strokeStyle = "#d3472f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(goalX, goalY, 13 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(goalX - 20, goalY);
    ctx.lineTo(goalX + 20, goalY);
    ctx.moveTo(goalX, goalY - 20);
    ctx.lineTo(goalX, goalY + 20);
    ctx.stroke();

    ctx.restore();

    text("clearanceReadout", `${(0.35 + pulse * 0.11).toFixed(2)} m`);
    text("supportReadout", String(7 + Math.round(pulse * 2)).padStart(2, "0"));

    if (!reducedMotion) frameId = requestAnimationFrame(draw);
  }

  draw();
  window.addEventListener("resize", () => {
    cancelAnimationFrame(frameId);
    draw();
  });
}

function drawTopRobot(ctx, x, y, angle, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ctx.fillStyle = "#18201e";
  ctx.strokeStyle = "#f2efe8";
  ctx.lineWidth = 1.4;
  ctx.fillRect(-31, -17, 62, 34);
  ctx.strokeRect(-31, -17, 62, 34);

  const legs = [
    [-24, -13, -44, -31],
    [24, -13, 44, -31],
    [-24, 13, -44, 31],
    [24, 13, 44, 31],
  ];
  legs.forEach(([x1, y1, x2, y2], index) => {
    ctx.strokeStyle = index === 1 ? "#d3472f" : "#18201e";
    ctx.lineWidth = 6;
    ctx.lineCap = "square";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(x2 - 5, y2 - 3, 10, 6);
  });

  ctx.fillStyle = "#9bcac1";
  ctx.fillRect(19, -5, 17, 10);
  ctx.restore();
}

function initMethodCanvas() {
  const canvas = qs("#methodCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const random = seededRandom(8291);
  const points = Array.from({ length: 145 }, (_, index) => {
    const side = index % 4;
    const along = random();
    const offset = 0.05 + random() * 0.2;
    if (side === 0) return { x: 0.18 + along * 0.64, y: 0.19 - offset * 0.3 };
    if (side === 1) return { x: 0.84 + offset * 0.45, y: 0.16 + along * 0.68 };
    if (side === 2) return { x: 0.18 + along * 0.64, y: 0.81 + offset * 0.3 };
    return { x: 0.16 - offset * 0.45, y: 0.16 + along * 0.68 };
  });
  let pointer = { x: 0.73, y: 0.45, active: false };
  let frameId;

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
      active: true,
    };
  });
  canvas.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  function draw(time = 0) {
    const { width, height } = fitCanvas(canvas, ctx);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#1c2825";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(169, 179, 173, 0.08)";
    ctx.lineWidth = 1;
    const step = Math.max(36, Math.min(width, height) / 10);
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const cx = width * 0.5;
    const cy = height * 0.52;
    const size = Math.min(width, height);
    const polygon = [
      [-0.22, -0.14],
      [0.13, -0.18],
      [0.24, -0.06],
      [0.2, 0.13],
      [-0.11, 0.18],
      [-0.24, 0.05],
    ].map(([x, y]) => ({ x: cx + x * size, y: cy + y * size }));

    points.forEach((point) => {
      const x = point.x * width;
      const y = point.y * height;
      const proximity = Math.hypot(x - cx, y - cy) / size;
      ctx.fillStyle = proximity < 0.36 ? "rgba(155, 202, 193, 0.72)" : "rgba(169, 179, 173, 0.34)";
      ctx.beginPath();
      ctx.arc(x, y, proximity < 0.36 ? 2.2 : 1.45, 0, Math.PI * 2);
      ctx.fill();
    });

    const autoX = 0.5 + Math.cos(time * 0.00055) * 0.3;
    const autoY = 0.5 + Math.sin(time * 0.0008) * 0.29;
    const target = pointer.active ? pointer : { x: autoX, y: autoY };
    let edgeIndex = 0;
    let nearest = Infinity;
    let nearestPoint = { x: cx, y: cy };

    polygon.forEach((point, index) => {
      const next = polygon[(index + 1) % polygon.length];
      const result = closestPointOnSegment(
        { x: target.x * width, y: target.y * height },
        point,
        next,
      );
      if (result.distance < nearest) {
        nearest = result.distance;
        edgeIndex = index;
        nearestPoint = result.point;
      }
    });

    ctx.fillStyle = "rgba(17, 26, 24, 0.96)";
    ctx.strokeStyle = "#eef1eb";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    polygon.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    polygon.forEach((point, index) => {
      const next = polygon[(index + 1) % polygon.length];
      ctx.strokeStyle = index === edgeIndex ? "#d3472f" : "rgba(238, 241, 235, 0.55)";
      ctx.lineWidth = index === edgeIndex ? 7 : 2;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
    });

    const targetPx = { x: target.x * width, y: target.y * height };
    ctx.strokeStyle = "#9bcac1";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(targetPx.x, targetPx.y);
    ctx.lineTo(nearestPoint.x, nearestPoint.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#d3472f";
    ctx.beginPath();
    ctx.arc(targetPx.x, targetPx.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9bcac1";
    ctx.beginPath();
    ctx.arc(nearestPoint.x, nearestPoint.y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#eef1eb";
    ctx.font = `500 11px "IBM Plex Mono", monospace`;
    ctx.fillText(`edge ${String(edgeIndex).padStart(2, "0")}`, 22, height - 40);
    ctx.fillStyle = "#9bcac1";
    ctx.fillText(`distance ${(nearest / size).toFixed(3)} m`, 22, height - 22);

    drawTopRobot(ctx, cx, cy, -0.12, Math.max(0.72, size / 600));
    if (!reducedMotion) frameId = requestAnimationFrame(draw);
  }

  draw();
  window.addEventListener("resize", () => {
    cancelAnimationFrame(frameId);
    draw();
  });
}

function closestPointOnSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq));
  const projected = { x: start.x + t * dx, y: start.y + t * dy };
  return {
    point: projected,
    distance: Math.hypot(point.x - projected.x, point.y - projected.y),
  };
}

initNavigation();
initCitation();
initReveal();
initHeroCanvas();
initMethodCanvas();
loadProject();
