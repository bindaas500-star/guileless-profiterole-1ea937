# TaskFlow Earn — Setup Guide (Free)

Ye app **bilkul free** chal sakti hai. 3 cheezein set up karni hain: **Firebase** (database + login), **Hosting** (app ko live karna), aur **AdSense** (baad mein, jab ready ho).

---

## Step 1 — Firebase Free Account (Database + Login)

1. https://console.firebase.google.com par jayein, Google account se login karein
2. **"Add project"** → naam dein (jaise `taskflow-earn`) → project bana lein
3. Project ke andar, **web icon `</>`** par click karein → app register karein
4. Jo `firebaseConfig` object milega, usko copy karein aur **`firebase-config.js`** file mein paste karein (jahan `PASTE_YOUR_...` likha hai wahan)
5. Left menu mein **Build → Authentication** → "Get started" → **Email/Password** ko enable karein
6. Left menu mein **Build → Firestore Database** → "Create database" → **Test mode** mein start karein (baad mein security rules tight kar sakte hain)

---

## Step 2 — Khud ko Admin Banayein

1. App live hone ke baad, apni email se **Sign up** karein (normal user ki tarah)
2. Firebase console → Firestore Database → **`users`** collection → apna document dhoondein (email se pehchan lein)
3. Us document mein field **`role`** ki value `"user"` se `"admin"` kar dein
4. App reload karein — ab aapko **Admin tab** dikhega neeche

---

## Step 3 — Free Hosting (App Live Karna)

**Sabse aasan: Netlify**
1. https://netlify.com par free account banayein
2. Dashboard mein **"Add new site" → "Deploy manually"**
3. Ye poora `taskflow-earn-app` folder **drag & drop** kar dein
4. 30 second mein ek live link mil jayega (jaise `taskflow-earn.netlify.app`)

(Vercel ya GitHub Pages bhi same tareeke se free kaam karte hain)

---

## Step 4 — Real Paisa Ka Plan (Zaroori)

⚠️ Coins is app ke andar **real/permanent** hain (database mein save hote hain). Lekin jab tak koi paisa ka source connect na ho, admin ko **apni jeb se** withdrawals pay karne padenge. Sustainable banane ke liye:

1. Apni site AdSense ke liye apply karein: https://adsense.google.com (approval mein waqt lagta hai)
2. Approve hone ke baad, `index.html` mein jo comment `<!-- PASTE YOUR ADSENSE SCRIPT -->` likha hai, wahan apna asal script paste karein
3. Ad slot `#ad-slot` mein jo placeholder hai, wahan apna `<ins class="adsbygoogle">` tag daal dein
4. AdSense se jo revenue aaye, usi mein se users ko coins ke against paisa dein — is tarah ye sustainable business banega

**Har withdrawal request ko admin manually check karta hai** → khud EasyPaisa/JazzCash/Bank se paisa bhejta hai → phir "Mark Paid" button dabata hai. Ye automatic nahi hai (jaan-bujh kar), taake koi fraud na ho aur aap control mein rahein.

---

## File Structure

```
taskflow-earn-app/
├── index.html          → App ka structure
├── style.css            → Design/styling
├── app.js                → Saara logic (login, tasks, wallet, admin)
├── firebase-config.js   → Apni Firebase keys yahan daalni hain
└── README.md             → Ye guide
```

## Sample Tasks Add/Edit Karna

`app.js` file ke top mein `TASKS` array hai — wahan naye tasks add kar sakte hain ya reward/duration badal sakte hain, bina kisi coding experience ke bhi (bas array ka format copy karein).
