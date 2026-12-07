# Exam Calling System – LJCCA (BCA Sem 7 Project Presentation, 9–10 Dec 2026)

Ek lab incharge 5 panels ko akele call nahi kar sakta, isliye har panel ka examiner khud apne students ko call karta hai.
Call karte hi teen jagah alert jata hai:

| Screen | URL | Kaun use karega |
|---|---|---|
| **Student app (PWA)** | `/` | Students – seat no. daalte hain, baari aane par phone bajta hai |
| **Panel screen** | `/panel.html` | Examiner (PIN se) – Call Next / Recall / Absent / Done |
| **TV display** | `/display.html` | Room 17 ka smart TV – paancho panels + voice announcement |

Panels: **1 & 2 → Lab 18**, **3 & 4 → Lab 19** (First Floor), **5 → Lab 8** (Ground Floor). Waiting area: **Room 17**.
Students ka data (360 students, date / slot / panel / seat / naam) `data/students.json` me hai, jo exam ke PDFs se banaya gaya hai.

Koi database nahi hai:
- Har panel ki queue **usi panel ke device ke browser** me save rehti hai. Isliye har panel ko poore din ek hi laptop/phone se chalaaiye.
- Live update **Ably** (free) se jaata hai. Ye sirf messages bhejta hai, data store nahi karta.
- Phone notification **Web Push** se jaata hai, Vercel function se.

---

## Setup (ek baar, ~15 minute)

### 1. Ably key
1. https://ably.com par free account banaiye. Ek app banaiye.
2. App → **API Keys** se **Root** key copy kijiye. Format: `xxxx.yyyy:zzzz`.
3. (Recommended) App → **Settings → Rules → Add new rule**: namespace `panel`, **Persist last message** ✔.
   Isse TV ya student app kabhi bhi khule, use last status turant mil jayega.

### 2. Push notification keys (VAPID)
Kisi bhi computer par (Node.js installed ho):
```bash
npx web-push generate-vapid-keys
```
Isse `Public Key` aur `Private Key` milegi.

### 3. Vercel par deploy
1. Vercel → **Add New → Project** → is GitHub repo ko import kijiye.
2. **Root Directory** = `exam-queue` (zaroori). Framework Preset = **Other**.
3. **Environment Variables** daaliye:

| Name | Value |
|---|---|
| `ABLY_API_KEY` | Ably ki key |
| `VAPID_PUBLIC_KEY` | Step 2 ki public key |
| `VAPID_PRIVATE_KEY` | Step 2 ki private key |
| `VAPID_SUBJECT` | `mailto:` + college ka koi email |
| `PANEL_PINS` | `1:4821,2:9134,3:5521,4:7710,5:3368` (apne PIN rakhiye) |

4. **Deploy**. Agar env variables baad me badle, to **Redeploy** kijiye.

> `PANEL_PINS` set nahi kiya to default PIN `1111 … 5555` chalenge. Panel screen par iski warning dikhegi.

---

## Exam ke din

**Subah 9:30 se pehle**
1. **Room 17 TV**: browser me `https://<your-app>.vercel.app/display.html` kholiye → **Start Display** dabaiye (remote ka OK).
   TV ka volume up rakhiye. Neeche-right corner me slot badalne, voice language aur 🔊 Test ka option hai.
2. **Har panel**: examiner ke laptop/phone par `/panel.html` → apna panel + PIN → Login.
   Date/slot apne aap select hota hai: 1:30 PM se pehle Morning, baad me Afternoon. Upar dropdown se badal bhi sakte hain.
3. **Students**: TV par dikh raha QR scan karein (ya link share karein) → seat no. daalein → **🔔 Alert chalu karein**.
   - Android (Chrome): notification phone lock hone par bhi aayega.
   - iPhone: pehle **Share → Add to Home Screen**, phir wahan se app kholkar alert chalu karein (iOS 16.4+).
   - Panel screen par 🔔 dikhe to us student ka phone-alert ready hai. 👀 ka matlab app khula hai.

**Calling**
- **Call Next ▶** – pichhla student *Done* ho jata hai aur agla call hota hai. TV par announcement hota hai, student ka phone bajta hai, aur usse agle student ko "Aap next ho" alert jata hai.
- **🔁 Recall** – same student ko dobara announce karta hai.
- **Absent & Next** – abhi wale ko Absent mark karke agle ko call karta hai. Absent student baad me aaye to uski row me **Call** dabaiye.
- **⬇ Attendance CSV** – slot khatam hone par present/absent list download kijiye (attendance sheet bharne me kaam aayegi).

## Local testing
```bash
cd exam-queue
npm install
node dev-server.js        # http://localhost:3000
```
`ABLY_API_KEY` ke bina ye **demo mode** me chalta hai: sirf ek hi browser ke tabs aapas me jude rehte hain.
Ek tab me `/panel.html` (PIN 1111), doosre me `/display.html` aur teesre me `/` kholkar flow dekh sakte hain.

## Limits / dhyan dene wali baatein
- Ably free plan me ek saath **200 connections** tak. Ek slot me ~90 students + 6 screens aaram se fit hote hain.
  Phone lock hone ke 1 minute baad student app connection band kar deta hai, aur tab alert push se aata hai.
- Panel ka browser data (history/cache) clear mat kijiye, warna us panel ki queue reset ho jayegi.
- Seat 0001–0180 ka exam **10-12-2026** ko hai aur 0181–0360 ka **09-12-2026** ko, PDFs ke hisaab se.
