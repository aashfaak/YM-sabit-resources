// Cloudinary signed upload: শুধু admin-এর জন্য signature বানায়। Secret কখনো browser-এ যায় না।
import { createHash } from "node:crypto";

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export async function sign(request) {
  if (request.method !== "POST") return json(405, { error: "POST only" });
  const { FIREBASE_API_KEY, ADMIN_UID, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!FIREBASE_API_KEY || !ADMIN_UID || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET)
    return json(500, { error: "Environment variable বাকি আছে" });

  const idToken = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!idToken) return json(401, { error: "Login লাগবে" });

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const data = await res.json();
  if (!res.ok || data.users?.[0]?.localId !== ADMIN_UID) return json(403, { error: "অনুমতি নেই" });

  const folder = "thumbnails";
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`).digest("hex");
  return json(200, { api_key: CLOUDINARY_API_KEY, folder, timestamp, signature });
}
