import { createStore, isDemo } from "./store.js";
import { text } from "./i18n.js";
import { startPointerFx, burst } from "./fx.js";
import {
  esc,
  safeUrl,
  downloadUrl,
  thumbOf,
  youtubeId,
  copyText,
  toast,
} from "./util.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
let items = [],
  settings = {},
  category = "",
  store,
  current = null;
let state = "loading"; // loading | ready | failed

const t = (key) => text[root.lang === "en" ? "en" : "bn"][key];
const num = (n) =>
  new Intl.NumberFormat(root.lang === "en" ? "en-US" : "bn-BD").format(
    Number(n) || 0,
  );
// English লেখা না থাকলে বাংলাটাই দেখায়
const pick = (r, key) => (root.lang === "en" && r[`${key}En`]) || r[key] || "";

const hue = (s) =>
  [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const extOf = (r) =>
  (r.files?.[0]?.label || r.category || "FILE")
    .trim()
    .split(/\s+/)[0]
    .slice(0, 6);

function media(r) {
  const src = thumbOf(r);
  return `<span class="media" style="--h:${hue(r.category)}"><span class="media-mark">${esc(extOf(r))}</span>${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ""}</span>`;
}

const meta = (r) =>
  `<span class="meta"><span class="tag">${esc(r.category)}</span><span>${num(r.files?.length)}${t("files")}</span><span>${num(r.downloads)} ${t("downloads")}</span></span>`;

function render() {
  const q = $("search").value.trim().toLowerCase();
  const popular = $("sort").value === "popular";
  const shown = items
    .filter((r) => !category || r.category === category)
    .filter(
      (r) =>
        !q ||
        [r.title, r.titleEn, r.description, r.descriptionEn, r.category]
          .join(" ")
          .toLowerCase()
          .includes(q),
    )
    .sort(
      popular
        ? (a, b) => b.downloads - a.downloads
        : (a, b) => b.createdAt - a.createdAt,
    );
  const feature = !q && !category && !popular && shown.length > 1;

  $("grid").innerHTML = shown
    .map(
      (r, i) => `
    <div class="card${feature && i === 0 ? " featured" : ""}" data-id="${esc(r.id)}" data-tilt style="--i:${Math.min(i, 8)}">
      ${media(r)}
      <span class="card-body">
        ${feature && i === 0 ? `<span class="badge">${t("latest")}</span>` : ""}
        <span class="card-title">${esc(pick(r, "title"))}</span>
        <span class="card-desc">${esc(pick(r, "description"))}</span>
        ${meta(r)}
        <button class="card-cta">${t("open")}</button>
        <span class="card-files">${(r.files || [])
          .filter((f) => downloadUrl(f.url))
          .map(
            (f) =>
              `<a class="file-go" data-dl href="${esc(downloadUrl(f.url))}" target="_blank" rel="noopener">${t("getFiles")}: ${esc(f.label || "File")}</a>`,
          )
          .join("")}</span>
      </span>
    </div>`,
    )
    .join("");

  $("status").textContent =
    state !== "ready"
      ? t(state)
      : shown.length
        ? ""
        : t(items.length ? "none" : "empty");
}

function renderChips() {
  const cats = [...new Set(items.map((r) => r.category).filter(Boolean))];
  $("chips").innerHTML = ["", ...cats]
    .map(
      (c) =>
        `<button data-cat="${esc(c)}" aria-pressed="${c === category}">${esc(c || t("any"))}</button>`,
    )
    .join("");
}

function renderWallets() {
  $("causeBody").textContent =
    (root.lang === "en" && settings.causeEn) ||
    settings.causeBn ||
    t("causeText");
  const wallets = ["bkash", "nagad"].filter((k) => settings[k]);
  $("support").hidden = !wallets.length;
  document
    .querySelectorAll("[data-support-link]")
    .forEach((a) => (a.hidden = !wallets.length));
  $("wallets").innerHTML = wallets
    .map(
      (k) => `
    <div class="wallet ${k}" data-tilt>
      <span>${t(k)} (Personal)</span>
      <strong>${esc(settings[k])}</strong>
      <button data-copy="${esc(settings[k])}">${t("copyNo")}</button>
    </div>`,
    )
    .join("");
}

function renderDetail() {
  const r = current;
  const video = safeUrl(r.video);
  const vid = youtubeId(r.video);
  const files = (r.files || [])
    .map((f) => ({ label: f.label, href: downloadUrl(f.url) }))
    .filter((f) => f.href);
  const desc = pick(r, "description");
  $("detail").innerHTML = `
    <button class="close" data-close aria-label="${t("close")}">✕</button>
    <div class="player">
      ${media(r)}
      ${vid ? `<button class="play-btn" data-play="${esc(vid)}" aria-label="${t("watch")}"><span class="play"></span></button>` : ""}
    </div>
    <div class="detail-body">
      <h2 id="detailTitle">${esc(pick(r, "title"))}</h2>
      ${meta(r)}
      ${desc ? `<h3>${t("details")}</h3><p class="desc">${esc(desc)}</p>` : ""}
      <h3>${t("getFiles")}</h3>
      <div class="files">
        ${
          files
            .map(
              (f) => `
          <a class="file" data-dl href="${esc(f.href)}" target="_blank" rel="noopener">
            <span class="file-icon" aria-hidden="true"></span>
            <span class="file-name">${esc(f.label || "File")}${r.size && files.length === 1 ? `<small>${esc(r.size)}</small>` : ""}</span>
            <span class="file-go">${t("getFiles")}</span>
          </a>`,
            )
            .join("") || `<p>${t("noFiles")}</p>`
        }
      </div>
      <div class="actions">
        ${video ? `<a class="btn ghost" href="${esc(video)}" target="_blank" rel="noopener">YouTube</a>` : ""}
        <button class="btn ghost" data-share>${t("share")}</button>
      </div>
    </div>`;
}

function openDetail(id) {
  current = items.find((r) => String(r.id) === id) || null;
  if (!current) return false;
  renderDetail();
  history.replaceState(null, "", `?r=${encodeURIComponent(id)}`);
  if (!$("detail").open) $("detail").showModal();
  $("detail").scrollTop = 0;
  return true;
}

// একই session-এ একই ফাইল বারবার গোনা হবে না
const counted = new Set();
function countOnce(r) {
  if (counted.has(r.id)) return;
  counted.add(r.id);
  store
    .countDownload(r.id)
    .then(() => {
      if (!isDemo) r.downloads++;
      render();
    })
    .catch((e) => console.warn("download count failed", e));
}

function applyLanguage() {
  document
    .querySelectorAll("[data-t]")
    .forEach((el) => (el.textContent = t(el.dataset.t)));
  document
    .querySelectorAll("[data-t-placeholder]")
    .forEach((el) => (el.placeholder = t(el.dataset.tPlaceholder)));
  document
    .querySelectorAll("[data-t-label]")
    .forEach((el) => el.setAttribute("aria-label", t(el.dataset.tLabel)));
  $("lang").textContent = root.lang === "en" ? "বাং" : "EN";
  renderChips();
  renderWallets();
  render();
  if ($("detail").open && current) renderDetail();
}

function applySettings(s) {
  settings = s;
  if (s.siteName) {
    document.title = s.siteName;
    document
      .querySelectorAll("[data-site-name]")
      .forEach((el) => (el.textContent = s.siteName));
  }
  const channel = safeUrl(s.channelUrl);
  if (channel)
    document.querySelectorAll("[data-channel]").forEach((a) => {
      a.href = channel;
      a.hidden = false;
    });
  renderWallets();
}

const HERO_VIDEO = ""; // নির্দিষ্ট ভিডিও চাইলে YouTube link দিন

$("heroScreen").addEventListener("click", () => {
  const latest = [...items]
    .sort((a, b) => b.createdAt - a.createdAt)
    .find((r) => youtubeId(r.video));
  const id = youtubeId(HERO_VIDEO) || youtubeId(latest?.video);
  if (!id) {
    const channel = safeUrl(settings.channelUrl);
    if (channel) window.open(channel, "_blank", "noopener");
    return;
  }
  document.querySelector(".stage").classList.add("playing");
  $("heroScreen").innerHTML =
    `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
});

$("lang").onclick = () => {
  root.lang = root.lang === "en" ? "bn" : "en";
  window.savePref("lang", root.lang);
  applyLanguage();
};
$("theme").onclick = (e) => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  const apply = () => {
    root.dataset.theme = next;
    window.savePref("theme", next);
  };
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return apply();
  // button থেকে গোল হয়ে নতুন theme ছড়িয়ে পড়ে
  const b = e.currentTarget.getBoundingClientRect();
  root.style.setProperty("--tx", `${b.left + b.width / 2}px`);
  root.style.setProperty("--ty", `${b.top + b.height / 2}px`);
  document.startViewTransition(apply);
};
$("search").addEventListener("input", render);
$("sort").addEventListener("change", render);
$("chips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  category = b.dataset.cat;
  renderChips();
  render();
});
$("grid").addEventListener("click", (e) => {
  const card = e.target.closest("[data-id]");
  if (!card) return;
  const dl = e.target.closest("[data-dl]");
  if (dl) {
    burst(dl);
    countOnce(items.find((r) => String(r.id) === card.dataset.id));
    return;
  }
  openDetail(card.dataset.id);
});
$("wallets").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  const ok = await copyText(b.dataset.copy);
  toast(ok ? t("copied") : b.dataset.copy);
  if (ok) burst(b);
});
$("detail").addEventListener("click", async (e) => {
  const d = $("detail");
  if (e.target === d || e.target.closest("[data-close]")) return d.close();
  const play = e.target.closest("[data-play]");
  if (play) {
    play.parentElement.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(play.dataset.play)}?autoplay=1" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    return;
  }
  const dl = e.target.closest("[data-dl]");
  if (dl) {
    burst(dl);
    countOnce(current);
    return;
  }
  const share = e.target.closest("[data-share]");
  if (share) {
    const link = `${location.origin}${location.pathname}?r=${encodeURIComponent(current.id)}`;
    share.textContent = (await copyText(link)) ? t("copied") : link;
  }
});
$("detail").addEventListener("close", () => {
  $("detail").innerHTML = ""; // ভিডিও বন্ধ করার জন্য
  history.replaceState(null, "", location.pathname);
});
document.addEventListener(
  "error",
  (e) => {
    if (e.target.matches?.(".media img")) e.target.remove();
  },
  true,
);

$("demo").hidden = !isDemo;
startPointerFx();
applyLanguage();
try {
  store = await createStore();
  store
    .getSettings()
    .then(applySettings)
    .catch((e) => console.warn("settings", e));
  items = await store.listPublished();
  state = "ready";
  renderChips();
  render();
  const wanted = new URLSearchParams(location.search).get("r");
  if (wanted && !openDetail(wanted)) toast(t("gone"));
} catch (e) {
  console.error(e);
  state = "failed";
  render();
}
