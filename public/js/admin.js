import { createStore, isDemo } from "./store.js";
import { cloudinaryCloudName } from "./config.js";
import { num, esc, safeUrl, copyText, toast } from "./util.js";

const $ = (id) => document.getElementById(id);
const form = $("form");
const field = (name) => form.elements[name];
let store;
let items = [];
let editing = null;

function addFileRow(file = {}) {
  const row = document.createElement("div");
  row.className = "file-row";
  row.innerHTML = `<input aria-label="ফাইলের নাম" placeholder="নাম (যেমন ZIP)" value="${esc(file.label)}">
    <input aria-label="ফাইলের link" type="url" placeholder="https://drive.google.com/file/d/…" value="${esc(file.url)}">
    <button type="button" class="text-btn">বাদ দিন</button>`;
  row.querySelector("button").onclick = () => row.remove();
  $("files").append(row);
}

function resetForm() {
  editing = null;
  form.reset();
  $("files").innerHTML = "";
  addFileRow();
  $("formTitle").textContent = "নতুন resource";
  $("formError").textContent = "";
  $("cancel").hidden = true;
}

function edit(r) {
  resetForm();
  editing = r.id;
  for (const name of ["title", "titleEn", "category", "description", "descriptionEn", "video", "thumb", "size"]) field(name).value = r[name] ?? "";
  field("published").checked = r.published;
  $("files").innerHTML = "";
  (r.files?.length ? r.files : [{}]).forEach(addFileRow);
  $("formTitle").textContent = `Edit: ${r.title}`;
  $("cancel").hidden = false;
  $("formTitle").scrollIntoView();
}

async function refresh() {
  items = (await store.listAll()).sort((a, b) => b.createdAt - a.createdAt);
  $("cats").innerHTML = [...new Set(items.map((r) => r.category))].map((c) => `<option value="${esc(c)}">`).join("");
  $("list").innerHTML = items.map((r) => `
    <div class="item row" data-id="${esc(r.id)}">
      <div><strong>${esc(r.title)}</strong><br>
        <span class="hint">${esc(r.category)}, ${num(r.downloads)} বার ডাউনলোড${r.published ? "" : ", লুকানো"}</span></div>
      <div class="row">
        <button class="text-btn" data-act="link">Link কপি</button>
        <button class="text-btn" data-act="edit">Edit</button>
        <button class="text-btn" data-act="delete">Delete</button>
      </div>
    </div>`).join("") || "<p>এখনো কিছু নেই। উপরের form দিয়ে প্রথমটা যোগ করুন।</p>";
}

const explain = (e) =>
  e?.code === "permission-denied"
    ? "অনুমতি নেই। firestore.rules-এ আপনার Admin UID বসিয়ে Publish করেছেন কিনা দেখুন।"
    : `কাজটা হয়নি: ${e?.message || e}`;

$("addFile").onclick = () => addFileRow();
$("cancel").onclick = resetForm;

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("formError").textContent = "";
  const files = [...$("files").children]
    .map((row) => { const [label, url] = row.querySelectorAll("input"); return { label: label.value.trim(), url: url.value.trim() }; })
    .filter((f) => f.url);
  const data = {
    title: field("title").value.trim(),
    titleEn: field("titleEn").value.trim(),
    category: field("category").value.trim(),
    description: field("description").value.trim(),
    descriptionEn: field("descriptionEn").value.trim(),
    video: field("video").value.trim(),
    thumb: field("thumb").value.trim(),
    size: field("size").value.trim(),
    published: field("published").checked,
    files,
  };
  const fail = (m) => ($("formError").textContent = m);
  if (!data.title || !data.category) return fail("নাম আর ক্যাটাগরি দিন।");
  if (!files.length) return fail("অন্তত একটা ফাইলের link দিন।");
  if ([...files.map((f) => f.url), data.video, data.thumb].some((u) => u && !safeUrl(u))) return fail("সব link https:// দিয়ে শুরু হতে হবে।");

  $("saveBtn").disabled = true;
  try {
    await store.save(editing, data);
    await refresh();
    resetForm();
    toast("Save হয়েছে");
  } catch (err) {
    fail(explain(err));
  } finally {
    $("saveBtn").disabled = false;
  }
});

$("list").addEventListener("click", async (e) => {
  const act = e.target.dataset.act;
  if (!act) return;
  const r = items.find((x) => x.id === e.target.closest("[data-id]").dataset.id);
  if (act === "edit") return edit(r);
  if (act === "link") {
    const link = new URL(`./?r=${encodeURIComponent(r.id)}`, location.href).href;
    return toast((await copyText(link)) ? "Link কপি হয়েছে, ভিডিওর description-এ দিন" : link);
  }
  if (!confirm(`"${r.title}" মুছে ফেলবেন? এটা ফেরত আনা যাবে না।`)) return;
  try {
    await store.remove(r.id);
    await refresh();
    if (editing === r.id) resetForm();
    toast("Delete হয়েছে");
  } catch (err) {
    toast(explain(err));
  }
});

$("thumbFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const fail = (m) => { $("formError").textContent = m; e.target.value = ""; };
  if (isDemo || !cloudinaryCloudName) return fail("Cloudinary setup করা নেই। README দেখুন, অথবা YouTube link দিন।");
  if (file.size > 5 * 1024 * 1024) return fail("ছবি ৫ MB-এর কম হতে হবে।");
  $("saveBtn").disabled = true;
  toast("ছবি upload হচ্ছে…");
  try {
    const signRes = await fetch("/api/sign", { method: "POST", headers: { Authorization: `Bearer ${await store.idToken()}` } });
    const sign = await signRes.json();
    if (!signRes.ok) throw new Error(sign.error);
    const body = new FormData();
    body.append("file", file);
    for (const key of ["api_key", "timestamp", "folder", "signature"]) body.append(key, sign[key]);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`, { method: "POST", body });
    const out = await res.json();
    if (!res.ok) throw new Error(out.error?.message);
    field("thumb").value = out.secure_url;
    toast("ছবি upload হয়েছে, এবার Save করুন");
  } catch (err) {
    fail(`ছবি upload হয়নি: ${err.message}`);
  } finally {
    $("saveBtn").disabled = false;
  }
});

$("settings").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()]));
  try {
    await store.saveSettings(data);
    toast("Settings save হয়েছে");
  } catch (err) {
    toast(explain(err));
  }
});

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("loginError").textContent = "";
  try {
    await store.login(e.target.elements.email.value, e.target.elements.password.value);
  } catch {
    $("loginError").textContent = "Login হয়নি। Email আর password মিলিয়ে দেখুন।";
  }
});
$("logout").onclick = () => store.logout();

$("demo").hidden = !isDemo;
try {
  store = await createStore({ withAuth: true });
  store.onUser(async (user) => {
    $("boot").hidden = true;
    $("loginPanel").hidden = Boolean(user);
    $("app").hidden = !user;
    $("logout").hidden = !user || isDemo;
    if (!user) return;
    try {
      await refresh();
      resetForm();
      const s = await store.getSettings();
      for (const el of $("settings").elements) if (el.name) el.value = s[el.name] || "";
    } catch (err) {
      $("boot").hidden = false;
      $("boot").textContent = explain(err);
    }
  });
} catch (err) {
  $("boot").textContent = explain(err);
}
