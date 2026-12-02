// Shared by the main page and the older mockups. Every feature checks that its
// elements exist, so pages that lack them are unaffected.
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasIO = "IntersectionObserver" in window;

// Footer year
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Theme toggle: flips light/dark, remembers the choice, and tells other scripts.
const isDark = () => root.dataset.theme === "dark";   // light unless the visitor chose dark
const syncToggleLabel = () => document.querySelectorAll(".text-toggle")
  .forEach((b) => { b.textContent = isDark() ? "light" : "dark"; });
document.querySelectorAll(".theme-toggle").forEach((btn) => btn.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch (e) {}
  syncToggleLabel();
  dispatchEvent(new Event("themechange"));
}));
syncToggleLabel();

// ---------- Reveal on scroll ----------
// Older mockups mark items with .reveal; the poster page's items are picked here.
const posterItems = document.querySelectorAll(
  ".sec .label, .rows li, .stack li, .stats li, .worlds li, .seasons details, .contact > div"
);
posterItems.forEach((el) => el.classList.add("rv"));

const revealables = document.querySelectorAll(".reveal, .rv");
const showAll = () => revealables.forEach((el) => el.classList.add("in"));

if (!hasIO || reduceMotion) {
  showAll();
} else {
  // Stagger siblings slightly so lists cascade in
  revealables.forEach((el) => {
    const i = [...el.parentElement.children].indexOf(el);
    el.style.transitionDelay = `${Math.min(i, 8) * 55}ms`;
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  revealables.forEach((el) => io.observe(el));
  // Safety net: never leave content hidden if something stalls
  setTimeout(() => {
    revealables.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in");
    });
  }, 2500);
}

// ---------- Count-up stats ----------
const counters = document.querySelectorAll(".stats b");
const countUp = (el) => {
  const template = el.textContent;
  const nums = template.match(/\d+/g);
  if (!nums) return;
  const start = performance.now(), dur = 1100;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const ease = 1 - Math.pow(1 - t, 3);
    let k = 0;
    el.textContent = template.replace(/\d+/g, () => Math.round(+nums[k++] * ease));
    if (t < 1) requestAnimationFrame(tick); else el.textContent = template;
  };
  requestAnimationFrame(tick);
};
if (counters.length && hasIO && !reduceMotion) {
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
  }, { threshold: 0.6 });
  counters.forEach((c) => cio.observe(c));
}

// ---------- Hero drift, progress line, current-section label ----------
const poster = document.querySelector(".poster");
if (poster) {
  const bar = Object.assign(document.createElement("div"), { className: "progress" });
  const where = Object.assign(document.createElement("p"), { className: "where" });
  where.setAttribute("aria-hidden", "true");
  document.body.append(bar, where);

  const sections = [...document.querySelectorAll(".sec")];
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    const p = Math.min(1, y / vh);
    if (!reduceMotion) {
      poster.style.setProperty("--py", `${(-p * 90).toFixed(1)}px`);
      poster.style.setProperty("--fade", (1 - p * 1.3).toFixed(3));
    }

    let current = null;
    for (const s of sections) if (s.getBoundingClientRect().top < vh * 0.45) current = s;
    const text = current ? current.querySelector(".label")?.textContent.replace(/\s+/g, " ").trim() : "";
    if (where.textContent !== text) where.textContent = text;
    where.classList.toggle("on", !!current && p >= 1);
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
}
