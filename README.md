# YM Sabit রিসোর্স

ভিডিওর resource share করার ফ্রি website। কোনো build বা `npm install` লাগে না।

## আগে ডেমো দেখুন
```
cd public
python -m http.server 5500
```
Browser-এ `http://localhost:5500` (admin: `/admin.html`)। `index.html` double-click করে খুললে চলবে না।

## আপনাকে যা করতে হবে

### ১. Firebase (বাধ্যতামূলক)
1. https://console.firebase.google.com → **Add project** (চ্যানেল মালিকের Google account দিয়ে করলে ভালো)।
2. **Build → Authentication → Get started → Email/Password** চালু করুন।
3. **Users → Add user**: admin-এর email ও শক্ত password দিন। তৈরি হলে **User UID** কপি করুন।
4. **Build → Firestore Database → Create database** (production mode)।
5. **Rules** tab-এ `firestore.rules`-এর সবটা paste করুন, `PASTE_ADMIN_UID`-এর জায়গায় UID বসিয়ে **Publish**।
6. **Project settings → Your apps → Web (</>)** → app register করুন।
7. পাওয়া `apiKey`, `authDomain`, `projectId`, `appId` বসান `public/js/config.js`-এ।

Firebase-এর web `apiKey` public থাকা স্বাভাবিক। নিরাপত্তা দেয় rules, তাই ধাপ ৫ বাদ দেবেন না।

### ২. Deploy (Netlify **অথবা** Vercel)
1. GitHub-এ নতুন repository খুলে এই folder-এর সব ফাইল push করুন।
2. **Netlify:** Add new site → Import from Git → repo বাছুন → Deploy।
   **Vercel:** Add New → Project → repo import → Framework "Other" → Deploy।
3. Setting বদলানোর দরকার নেই।
4. Firebase → Authentication → Settings → **Authorized domains**-এ আপনার site-এর domain যোগ করুন।

> Netlify-তে folder drag-and-drop করলে ছবি upload-এর অংশ চলবে না। Git দিয়ে deploy করুন।
> Vercel-এর free (Hobby) plan শুধু non-commercial ব্যবহারের জন্য। পরে ad বা sponsor যোগ করলে তাদের শর্ত দেখে নিন।

### ৩. Cloudinary (ঐচ্ছিক)
YouTube link দিলে thumbnail নিজেই আসে। নিজের ছবি upload করতে চাইলেই শুধু লাগবে।
1. Cloudinary Dashboard থেকে **Cloud name, API Key, API Secret** নিন।
2. `config.js`-এ `cloudinaryCloudName` বসান।
3. Netlify/Vercel-এর **Environment Variables**-এ যোগ করে আবার deploy করুন:

| নাম | মান |
|---|---|
| `FIREBASE_API_KEY` | config.js-এর apiKey |
| `ADMIN_UID` | admin-এর User UID |
| `CLOUDINARY_API_KEY` | Cloudinary API Key |
| `CLOUDINARY_API_SECRET` | Cloudinary API Secret |

**API Secret কখনো `config.js` বা GitHub-এ রাখবেন না।**

### ৪. Site সাজান
`https://আপনার-site/admin.html` → Login → **Site settings**-এ নাম, channel link, বিকাশ ও নগদ নম্বর দিন।
নম্বরগুলো Personal হিসেবে দেখানো হয়; অন্য ধরনের account হলে `public/js/app.js`-এ "(Personal)" লেখাটা বদলান।

## প্রতিটা ভিডিওর পর
1. ফাইল Google Drive-এ upload → Share → **Anyone with the link (Viewer)** → link কপি।
2. Admin panel-এ নাম, ক্যাটাগরি, বিস্তারিত, ভিডিও link, ফাইল link দিয়ে **Save**। English ঘর ফাঁকা রাখলে English mode-এও বাংলা দেখাবে।
3. **Link কপি** চেপে ভিডিওর description-এ দিন।

## জেনে রাখুন
- Download count আনুমানিক: button চাপলে গোনা হয়, কেউ চাইলে বাড়িয়ে দেখাতে পারে।
- Firebase ফ্রি plan-এ দিনে পড়ার সীমা আছে (প্রায় ৫০,০০০ document)। প্রতি visit-এ সব resource পড়া হয়, তাই ১০০ resource থাকলে দিনে প্রায় ৫০০ visit। এর বেশি হলে caching যোগ করতে হবে।
- Drive-এ বড় ফাইলে warning page আসে, আর খুব বেশি download হলে সাময়িক আটকাতে পারে।
- শুধু নিজের বা share করার অনুমতি আছে এমন ফাইল দিন।
- Facebook-এ link দিলে যে নাম দেখায় সেটা বদলাতে `index.html`-এর `<title>` ও `og:` লাইন বদলান।

## Design বদলাতে
- রং: `public/css/style.css`-এর একদম উপরে
- বাংলা ও English লেখা: `public/js/i18n.js`
- Mouse animation: `public/js/fx.js` (mouse থাকা device-এ চলে; phone-এ বা reduced motion চালু থাকলে বন্ধ)
- Admin panel-এর লেখা বাংলাতেই থাকে
