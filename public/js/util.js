const bn = new Intl.NumberFormat("bn-BD");
export const num = (n) => bn.format(Number(n) || 0);

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const safeUrl = (u) => {
  try {
    const url = new URL(String(u).trim());
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};

export const youtubeId = (u) =>
  String(u || "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/)?.[1] || "";

// Drive share link → direct download link। অন্য link যেমন আছে তেমনই থাকে।
export function downloadUrl(u) {
  const url = safeUrl(u);
  if (!url) return "";
  const parsed = new URL(url);
  if (parsed.hostname !== "drive.google.com") return url;
  const id = parsed.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] || (parsed.pathname === "/open" && parsed.searchParams.get("id"));
  if (!id) return url; // folder link ইত্যাদি
  const key = parsed.searchParams.get("resourcekey");
  return `https://drive.google.com/uc?export=download&id=${id}${key ? `&resourcekey=${encodeURIComponent(key)}` : ""}`;
}

export const thumbOf = (r) => {
  const own = safeUrl(r.thumb);
  if (own) return own;
  const id = youtubeId(r.video);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
};

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

let toastTimer;
export function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
}
