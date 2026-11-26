if (location.hash === "#SandSim") {
  location.replace("./sandsim/" + location.search);
} else {
  // Use the original typeface when the viewer has it installed.
  document.fonts.load("1em Anurati", "AXZIT").then(([face]) => {
    if (face?.status === "loaded") document.documentElement.classList.add("has-anurati");
  }).catch(() => {});

  const canvas = document.querySelector("#terrain-canvas");
  const context = canvas.getContext("2d");
  if (context) mountTerrain(canvas, context, document.querySelector(".terrain-toggle"));
}

function mountTerrain(canvas, context, toggle) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = motion.matches;
  let inView = false;
  let frame = 0;
  let previousTime = 0;
  let phase = 0;
  let width = 0;
  let height = 0;

  const divisions = 28;
  const stride = divisions + 1;
  const points = [];
  const cells = [];
  const sine = Math.sin(0.68);
  const cosine = Math.cos(0.68);

  for (let row = 0; row <= divisions; row++) {
    for (let column = 0; column <= divisions; column++) {
      const x = (column / divisions) * 2 - 1;
      const z = (row / divisions) * 2 - 1;
      const depth = x * sine + z * cosine;
      const perspective = 1 + depth * 0.15;
      const taper = Math.min(1, (1 - Math.max(Math.abs(x), Math.abs(z))) * 3.4);
      const mainRidge = 0.85 * Math.exp(-((x + 0.4) ** 2 * 6 + (z + 0.14) ** 2 * 11));
      const secondRidge = 0.57 * Math.exp(-((x - 0.42) ** 2 * 9 + (z - 0.19) ** 2 * 13));
      points.push({
        horizontal: (x * cosine - z * sine) * perspective,
        vertical: depth * 0.38 * perspective,
        ridge: (mainRidge + secondRidge) * taper,
        depth,
        taper: taper * perspective,
        wave: x * 8 + z * 4,
        detail: z * 10 - x * 3
      });

      if (row < divisions && column < divisions) {
        const index = row * stride + column;
        cells.push({ index, depth });
      }
    }
  }

  // The ground plane is fixed, so the back-to-front draw order can be reused.
  cells.sort((a, b) => a.depth - b.depth);

  function draw() {
    context.clearRect(0, 0, width, height);
    const scale = Math.min(width * 0.325, height * 0.66);
    for (const point of points) {
      const ripples = Math.sin(point.wave + phase) * 0.065 + Math.cos(point.detail - phase * 0.72) * 0.035;
      point.elevation = point.ridge + ripples * point.taper;
      point.screenX = width * 0.5 + point.horizontal * scale;
      point.screenY = height * 0.62 + (point.vertical - point.elevation * 0.88) * scale;
    }

    context.lineWidth = 0.7;
    context.fillStyle = "#0c0c0c";
    for (const { index } of cells) {
      const back = points[index];
      const right = points[index + 1];
      const front = points[index + stride + 1];
      const left = points[index + stride];
      const slope = Math.max(0, (back.elevation - right.elevation) * 8);
      const brightness = Math.min(72, 20 + Math.max(0, back.elevation) * 40 + slope * 25);
      context.strokeStyle = "hsl(0 0% " + brightness + "%)";
      context.beginPath();
      context.moveTo(back.screenX, back.screenY);
      context.lineTo(right.screenX, right.screenY);
      context.lineTo(front.screenX, front.screenY);
      context.lineTo(left.screenX, left.screenY);
      context.closePath();
      context.fill();
      context.stroke();
    }
  }

  function tick(time) {
    const elapsed = time - (previousTime || time);
    if (elapsed >= 32 || !previousTime) {
      previousTime = time;
      phase += Math.min(elapsed, 64) * 0.0014;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    const active = !paused && inView && !document.hidden;
    if (active && !frame) {
      frame = requestAnimationFrame(tick);
    } else if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    }
  }

  function setPaused(value) {
    paused = value;
    toggle.textContent = paused ? "Play" : "Pause";
    toggle.setAttribute("aria-label", paused ? "Play terrain animation" : "Pause terrain animation");
    toggle.toggleAttribute("data-paused", paused);
    syncPlayback();
  }

  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    draw();
  }).observe(canvas);

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }).observe(canvas);

  toggle.hidden = false;
  toggle.addEventListener("click", () => setPaused(!paused));
  motion.addEventListener("change", (event) => setPaused(event.matches));
  document.addEventListener("visibilitychange", syncPlayback);
  setPaused(paused);
}
