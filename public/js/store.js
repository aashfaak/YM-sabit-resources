import { firebaseConfig } from "./config.js";

export const isDemo = !firebaseConfig.apiKey;
const SDK = "https://www.gstatic.com/firebasejs/10.14.1";

function demoStore() {
  let list = [
    { id: "d1", title: "উদাহরণ: ভিডিও এডিটিং preset pack", titleEn: "Sample: video editing preset pack", category: "Preset", description: "এটা একটা নমুনা। Admin panel থেকে আসল resource যোগ করলে এগুলো আর থাকবে না।", descriptionEn: "This is a sample. Add real resources from the admin panel.", video: "", thumb: "", size: "24 MB", files: [{ label: "ZIP preset", url: "https://example.com/preset.zip" }], downloads: 0, published: true, createdAt: 1 },
    { id: "d2", title: "উদাহরণ: পড়ার রুটিন", titleEn: "Sample: study routine", category: "PDF", description: "নমুনা resource। এখানে ভিডিওর বিস্তারিত লেখা থাকবে।", descriptionEn: "Sample resource. Video details go here.", video: "", thumb: "", size: "2 MB", files: [{ label: "PDF", url: "https://example.com/routine.pdf" }], downloads: 0, published: true, createdAt: 2 },
    { id: "d3", title: "উদাহরণ: thumbnail template", titleEn: "Sample: thumbnail template", category: "Template", description: "নমুনা resource, দুইটা ফাইলসহ।", descriptionEn: "Sample resource with two files.", video: "", thumb: "", size: "", files: [{ label: "PSD", url: "https://example.com/a.psd" }, { label: "Font ZIP", url: "https://example.com/font.zip" }], downloads: 0, published: true, createdAt: 3 },
  ];
  let settings = { siteName: "YM Sabit রিসোর্স", channelUrl: "https://youtube.com/@ymsabit7220", bkash: "01XXXXXXXXX", nagad: "01XXXXXXXXX" };
  return {
    async listPublished() { return list.filter((r) => r.published); },
    async listAll() { return [...list]; },
    async countDownload(id) { const r = list.find((x) => x.id === id); if (r) r.downloads++; },
    async save(id, data) {
      if (id) list = list.map((r) => (r.id === id ? { ...r, ...data } : r));
      else list.push({ ...data, id: "d" + Date.now(), downloads: 0, createdAt: Date.now() });
    },
    async remove(id) { list = list.filter((r) => r.id !== id); },
    async getSettings() { return { ...settings }; },
    async saveSettings(s) { settings = { ...s }; },
    onUser(cb) { cb({ email: "demo" }); },
    async login() {},
    async logout() {},
    async idToken() { return ""; },
  };
}

async function firebaseStore(withAuth) {
  const [{ initializeApp }, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const db = fs.getFirestore(app);
  const col = fs.collection(db, "resources");
  const settingsRef = fs.doc(db, "settings", "site");
  const rows = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id }));

  const store = {
    async listPublished() { return rows(await fs.getDocs(fs.query(col, fs.where("published", "==", true)))); },
    async listAll() { return rows(await fs.getDocs(col)); },
    async countDownload(id) { await fs.updateDoc(fs.doc(col, id), { downloads: fs.increment(1) }); },
    async save(id, data) {
      if (id) await fs.updateDoc(fs.doc(col, id), data);
      else await fs.addDoc(col, { ...data, downloads: 0, createdAt: Date.now() });
    },
    async remove(id) { await fs.deleteDoc(fs.doc(col, id)); },
    async getSettings() { return (await fs.getDoc(settingsRef)).data() || {}; },
    async saveSettings(s) { await fs.setDoc(settingsRef, s); },
  };

  if (withAuth) {
    const au = await import(`${SDK}/firebase-auth.js`);
    const auth = au.getAuth(app);
    store.onUser = (cb) => au.onAuthStateChanged(auth, cb);
    store.login = (email, password) => au.signInWithEmailAndPassword(auth, email, password);
    store.logout = () => au.signOut(auth);
    store.idToken = () => auth.currentUser.getIdToken();
  }
  return store;
}

export const createStore = async ({ withAuth = false } = {}) => (isDemo ? demoStore() : firebaseStore(withAuth));
