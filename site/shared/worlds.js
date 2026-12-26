// Plays what moves in the brick worlds: pictures from one sheet, each put where it was rendered.
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
for (const canvas of still ? [] : document.querySelectorAll("canvas[data-moves]")) play(canvas);

async function play(canvas) {
  const { width, height, columns, fps, rest, at } = JSON.parse(canvas.dataset.moves);
  const sheet = new Image();
  sheet.src = canvas.dataset.sheet;
  await sheet.decode();
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d"), pause = Math.round(rest * fps);
  let shown = -1, visible = true;
  new IntersectionObserver(([entry]) => visible = entry.isIntersecting).observe(canvas.parentElement);
  requestAnimationFrame(function draw(now) {
    requestAnimationFrame(draw);
    const frame = Math.floor(now / 1000 * fps) % (at.length + pause);
    if (!visible || frame === shown) return;
    shown = frame;
    context.clearRect(0, 0, width, height);
    if (frame >= at.length) return;
    const [x, y] = at[frame];
    canvas.style.transform = `translate(${100 * x / width}%, ${100 * y / height}%)`;
    context.drawImage(sheet, frame % columns * width, Math.floor(frame / columns) * height, width, height, 0, 0, width, height);
  });
}
