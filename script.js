(() => {
  const root = document.documentElement;
  const canvas = document.getElementById("canvas-bg");
  const ctx = canvas.getContext("2d", { alpha: true });
  const slides = [...document.querySelectorAll(".slide")];
  const navLinks = [...document.querySelectorAll(".topbar nav a")];
  const hudNumber = document.getElementById("hudNumber");
  const hudTitle = document.getElementById("hudTitle");
  const hudProgress = document.getElementById("hudProgress");
  const fullscreenBtn = document.getElementById("fullscreenBtn");

  let dpr = 1;
  let progress = 0;
  let activeIndex = 0;
  let smoothChapter = 0;
  let pointerX = 0;
  let pointerY = 0;
  const particles = [];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (a, b, t) => a + (b - a) * t;

  function rotate3d(point, rx, ry, rz) {
    let { x, y, z } = point;
    let c = Math.cos(rx), s = Math.sin(rx);
    [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ry); s = Math.sin(ry);
    [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(rz); s = Math.sin(rz);
    [x, y] = [x * c - y * s, x * s + y * c];
    return { x, y, z };
  }

  function project(point, camera = 920) {
    const depth = camera / (camera + point.z);
    return {
      x: window.innerWidth / 2 + point.x * depth,
      y: window.innerHeight / 2 + point.y * depth,
      scale: depth,
      z: point.z
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedParticles();
    updateScrollState();
  }

  function seedParticles() {
    particles.length = 0;
    const count = Math.floor(clamp(window.innerWidth / 2.6, 260, 560));

    for (let i = 0; i < count; i++) {
      particles.push({
        x: (Math.random() - .5) * window.innerWidth * 1.35,
        y: (Math.random() - .5) * window.innerHeight * 1.2,
        z: -520 + Math.random() * 1040,
        tx: 0,
        ty: 0,
        tz: 0,
        size: .6 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        speed: .55 + Math.random() * 1.4,
        gold: Math.random() > .35
      });
    }
  }

  function updateScrollState() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    progress = window.scrollY / maxScroll;
    root.style.setProperty("--progress", progress.toFixed(5));
    hudProgress.style.width = `${progress * 100}%`;

    const center = window.scrollY + window.innerHeight * .5;
    let nearest = 0;
    let nearestDistance = Infinity;

    slides.forEach((slide, index) => {
      const slideCenter = slide.offsetTop + slide.offsetHeight * .5;
      const distance = Math.abs(center - slideCenter);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = index;
      }
    });

    activeIndex = nearest;
    const active = slides[activeIndex];
    hudNumber.textContent = active?.dataset.step || "01";
    hudTitle.textContent = active?.dataset.title || "Abertura";

    navLinks.forEach(link => {
      link.classList.toggle("active", link.getAttribute("href") === `#${active.id}`);
    });
  }

  function sceneTarget(particle, index, time) {
    const t = time * .001;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const i = index + 1;

    if (activeIndex === 0) {
      const a = particle.phase + t * .35;
      const b = i * .038 + t * .18;
      const radius = 140 + (i % 32) * 10;
      return {
        x: Math.cos(a) * radius + Math.cos(b) * 80,
        y: Math.sin(b) * h * .22,
        z: Math.sin(a) * radius + Math.cos(b) * 180
      };
    }

    if (activeIndex === 1) {
      const layer = (i % 7) - 3;
      return {
        x: ((i % 19) - 9) * 58 + Math.sin(t + particle.phase) * 36,
        y: (Math.floor(i / 19) % 13 - 6) * 44 + Math.cos(t * .8 + particle.phase) * 24,
        z: layer * 120 + Math.sin(t * .7 + i) * 70
      };
    }

    if (activeIndex === 2) {
      const a = i * 2.399 + t * .22;
      const r = 80 + Math.sqrt(i % 180) * 26;
      return {
        x: Math.cos(a) * r,
        y: Math.sin(a) * r * .72,
        z: ((i % 15) - 7) * 58 + Math.sin(t + i) * 52
      };
    }

    if (activeIndex === 3) {
      const a = (i % 120) / 120 * Math.PI * 2 + t * .18;
      const band = Math.floor(i / 120) % 4;
      return {
        x: Math.cos(a) * (180 + band * 78),
        y: Math.sin(a * 1.4) * (70 + band * 34),
        z: Math.sin(a) * (180 + band * 72)
      };
    }

    if (activeIndex === 4) {
      const a = particle.phase + t * .28;
      const r = 130 + (i % 9) * 34;
      return {
        x: Math.cos(a) * r * 1.45,
        y: Math.sin(a * 1.7) * r * .58,
        z: Math.sin(a) * r + Math.cos(i * .2 + t) * 120
      };
    }

    const a = i * .12 + t * .34;
    const row = Math.floor(i / 46) - 5;
    return {
      x: Math.cos(a) * w * .24 + row * 18,
      y: Math.sin(i * .08 + t) * h * .16,
      z: Math.sin(a) * 330
    };
  }

  function drawGlow(x, y, radius, alpha, color = "239,215,154") {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, `rgba(255,255,255,${alpha * .55})`);
    glow.addColorStop(.32, `rgba(${color},${alpha})`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }

  function drawLine3d(a, b, alpha = .12, width = 1) {
    const pa = project(a);
    const pb = project(b);
    ctx.strokeStyle = `rgba(239,215,154,${alpha * Math.min(pa.scale, pb.scale)})`;
    ctx.lineWidth = width * Math.min(pa.scale, pb.scale);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  function drawCube(size, rx, ry, rz, alpha) {
    const s = size / 2;
    const vertices = [
      { x: -s, y: -s, z: -s }, { x: s, y: -s, z: -s },
      { x: s, y: s, z: -s }, { x: -s, y: s, z: -s },
      { x: -s, y: -s, z: s }, { x: s, y: -s, z: s },
      { x: s, y: s, z: s }, { x: -s, y: s, z: s }
    ].map(v => rotate3d(v, rx, ry, rz));
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    edges.forEach(([a, b]) => drawLine3d(vertices[a], vertices[b], alpha, 1.6));
  }

  function drawRings(time) {
    const ringCount = activeIndex === 3 ? 5 : 3;
    for (let r = 0; r < ringCount; r++) {
      const points = [];
      const radius = 150 + r * 92;
      for (let i = 0; i <= 100; i++) {
        const a = i / 100 * Math.PI * 2;
        const raw = {
          x: Math.cos(a) * radius,
          y: Math.sin(a) * radius * .34,
          z: Math.sin(a + r) * 90
        };
        points.push(rotate3d(raw, .9 + r * .12, time * .00018 + r, progress * Math.PI));
      }
      ctx.beginPath();
      points.forEach((point, index) => {
        const p = project(point);
        if (index === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = `rgba(255,255,255,${.035 + r * .014})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawSceneObjects(time) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    drawRings(time);
    drawCube(
      250 + activeIndex * 18,
      time * .00018 + activeIndex * .24,
      time * .00024 - activeIndex * .18,
      time * .00016,
      .12
    );

    if (activeIndex === 2 || activeIndex === 4) {
      drawCube(
        390,
        -time * .00012,
        time * .0002 + 1.2,
        time * .00018,
        .055
      );
    }
    ctx.restore();
  }

  function drawParticles(time) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const projected = [];

    particles.forEach((particle, index) => {
      const target = sceneTarget(particle, index, time);
      particle.tx = target.x + pointerX * (30 + particle.z * .025);
      particle.ty = target.y + pointerY * (22 + particle.z * .02);
      particle.tz = target.z;
      particle.x = lerp(particle.x, particle.tx, .026);
      particle.y = lerp(particle.y, particle.ty, .026);
      particle.z = lerp(particle.z, particle.tz, .026);

      const rotated = rotate3d(
        { x: particle.x, y: particle.y, z: particle.z },
        pointerY * .12,
        pointerX * .16,
        progress * .55
      );
      const p = project(rotated);
      projected.push({ ...p, particle });

      const alpha = clamp(.16 + p.scale * .48, .04, .7);
      const size = particle.size * clamp(p.scale * 1.9, .35, 2.7);
      ctx.beginPath();
      ctx.fillStyle = particle.gold
        ? `rgba(255,236,180,${alpha})`
        : `rgba(170,220,188,${alpha * .72})`;
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
    });

    for (let i = 0; i < projected.length; i += 3) {
      for (let j = i + 1; j < projected.length; j += 17) {
        const a = projected[i];
        const b = projected[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz * .12);
        const maxDistance = activeIndex === 3 ? 145 : 112;
        if (distance < maxDistance) {
          const alpha = (1 - distance / maxDistance) * .075 * Math.min(a.scale, b.scale);
          ctx.strokeStyle = `rgba(239,215,154,${alpha})`;
          ctx.lineWidth = .7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function draw(time) {
    smoothChapter = lerp(smoothChapter, activeIndex, .06);
    root.style.setProperty("--chapter", smoothChapter.toFixed(4));

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    drawGlow(window.innerWidth * .5, window.innerHeight * .44, window.innerWidth * .72, .06);
    drawGlow(
      window.innerWidth * (.22 + activeIndex * .1),
      window.innerHeight * (.42 + (activeIndex % 2) * .08),
      window.innerWidth * .58,
      .05 + activeIndex * .008,
      activeIndex % 2 ? "155,200,165" : "201,143,86"
    );

    drawSceneObjects(time);
    drawParticles(time);

    requestAnimationFrame(draw);
  }

  window.addEventListener("pointermove", event => {
    root.style.setProperty("--mx", `${event.clientX}px`);
    root.style.setProperty("--my", `${event.clientY}px`);
    pointerX = (event.clientX / window.innerWidth - .5) * 2;
    pointerY = (event.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });

  fullscreenBtn?.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_) {
      // Browsers can block fullscreen; the presentation still works without it.
    }
  });

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateScrollState();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  window.addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(draw);
})();
