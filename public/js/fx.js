// Mouse animation: cursor-এর আলো ও ring, hero parallax, card tilt, magnetic button, confetti।
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;

export function startPointerFx() {
  if (calm || !fine) return;
  const ring = document.createElement("div");
  ring.className = "cursor-ring";
  document.body.append(ring);
  document.documentElement.classList.add("has-fx");

  let x = innerWidth / 2,
    y = innerHeight / 3,
    rx = x,
    ry = y,
    tilted,
    magnet,
    running = false;

  function frame() {
    rx += (x - rx) * 0.18;
    ry += (y - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    running = Math.abs(x - rx) + Math.abs(y - ry) > 0.3;
    if (running) requestAnimationFrame(frame);
  }
  const reset = (el) => el && (el.style.transform = "");

  addEventListener(
    "pointermove",
    (e) => {
      x = e.clientX;
      y = e.clientY;
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
      const root = document.documentElement.style;
      root.setProperty("--mx", `${x}px`);
      root.setProperty("--my", `${y}px`);
      root.setProperty("--px", (x / innerWidth - 0.5).toFixed(3));
      root.setProperty("--py", (y / innerHeight - 0.5).toFixed(3));

      const target = e.target instanceof Element ? e.target : null;
      ring.classList.toggle(
        "big",
        Boolean(target?.closest("a, button, select, input")),
      );

      const card = target?.closest("[data-tilt]");
      if (tilted !== card) reset(tilted);
      tilted = card;
      if (card) {
        const b = card.getBoundingClientRect();
        const dx = (x - b.left) / b.width,
          dy = (y - b.top) / b.height;
        card.style.transform = `perspective(900px) rotateX(${(0.5 - dy) * 7}deg) rotateY(${(dx - 0.5) * 7}deg) translateY(-4px)`;
        card.style.setProperty("--gx", `${dx * 100}%`);
        card.style.setProperty("--gy", `${dy * 100}%`);
      }

      const m = target?.closest("[data-magnet]");
      if (magnet !== m) reset(magnet);
      magnet = m;
      if (m) {
        const b = m.getBoundingClientRect();
        m.style.transform = `translate(${(x - b.left - b.width / 2) * 0.12}px, ${(y - b.top - b.height / 2) * 0.25}px)`;
      }
    },
    { passive: true },
  );
}

export function burst(el) {
  if (calm) return;
  const colors = ["#7cf80c", "#b8ff14", "#ffffff", "#4aa300"];
  for (let i = 0; i < 18; i++) {
    const bit = document.createElement("i");
    bit.className = "bit";
    bit.style.background = colors[i % colors.length];
    el.append(bit);
    const angle = (Math.PI * 2 * i) / 18;
    const far = 50 + Math.random() * 50;
    bit.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * far * 1.6}px, ${Math.sin(angle) * far}px) rotate(260deg) scale(.3)`,
          opacity: 0,
        },
      ],
      { duration: 750, easing: "cubic-bezier(.2,.8,.3,1)" },
    ).onfinish = () => bit.remove();
  }
}
