# 🎄 Setup guide (Hinglish, coding ki zarurat nahi)

Is guide se lagbhag **15 minute** mein aapki apni Secret Santa website online ho jayegi. Har team ka apna alag copy hota hai: aapke naam, wishlist aur pairs sirf aapke database mein rehte hain.

> English mein padhna hai? → [SETUP_GUIDE.md](SETUP_GUIDE.md)

## 1. Teen free accounts banao (5 min)

| Service | Kis liye | Link |
|---|---|---|
| **GitHub** | Code ka copy rakhne ke liye | https://github.com/signup |
| **Supabase** | Database (naam, wishlist, pairs) | https://supabase.com/dashboard |
| **Vercel** | Website chalane ke liye | https://vercel.com/signup |

Supabase aur Vercel mein "Continue with GitHub" se sign up kar sakte ho.

## 2. Database banao (Supabase, 5 min)

1. Supabase dashboard mein **New project** dabao.
   - **Name:** kuch bhi, jaise `secret-santa`
   - **Database password:** *Generate* dabao (is app ke liye dobara nahi chahiye)
   - **Region:** India ke liye *Mumbai*
2. 1–2 minute rukho jab tak project ready ho.
3. Left menu mein **SQL Editor** kholo aur **+ New query** dabao.
4. [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) kholo, upar right mein 📋 **Copy raw file** dabao, SQL Editor mein paste karo aur **Run** dabao.
   Fir yahi kaam [`supabase/migrations/0002_party.sql`](../supabase/migrations/0002_party.sql) ke saath karo (guessing game aur photo wall ke liye). Agar Supabase "destructive operations" ki warning de, to **Run this query** daba do, koi data delete nahi hota. Aakhir mein [`supabase/migrations/0003_gift_bought.sql`](../supabase/migrations/0003_gift_bought.sql) bhi isi tarah chalao ("I've bought the gift" tick ke liye), aur fir [`supabase/migrations/0004_budget_range.sql`](../supabase/migrations/0004_budget_range.sql) (₹500 – ₹1,000 jaisi budget range ke liye).
   *"Success. No rows returned"* aana chahiye.
5. Do cheezein notepad mein copy kar lo:
   - **Project URL:** *Project Settings → Data API*. Aisa dikhega: `https://abcdxyz.supabase.co`
   - **Secret key:** *Project Settings → API Keys*. `sb_secret_` se shuru hone wali **secret key** (*Reveal* dabake copy karo). Purane projects mein *Legacy API keys* tab ki **service_role** key.

> ⚠️ **Secret key kabhi kisi ko mat bhejna**, na kahin post karna. Isse poore database ka access milta hai. *anon* ya *publishable* key mat use karna; galti hui to app khud bata dega.

## 3. Website online karo (Vercel, 5 min)

1. Ye button dabao:

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAbhi-tech-geek%2FChristmasWebsite&env=SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,ADMIN_PASSWORD,APP_SECRET&envDescription=Your%20Supabase%20URL%20and%20service-role%20key%2C%20an%20admin%20password%2C%20and%20a%20random%20APP_SECRET%20of%2032%2B%20characters.&envLink=https%3A%2F%2Fgithub.com%2FAbhi-tech-geek%2FChristmasWebsite%2Fblob%2Fmain%2Fdocs%2FSETUP_GUIDE.md&project-name=secret-santa&repository-name=secret-santa)

2. Vercel GitHub connect karne ko bolega aur copy ka naam poochhega. `secret-santa` rehne do ya apna naam do, phir **Create** dabao.
3. Ab Vercel chaar **environment variables** maangega:

   | Naam | Kya daalna hai |
   |---|---|
   | `SUPABASE_URL` | Step 2.5 wala Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Step 2.5 wali secret key |
   | `ADMIN_PASSWORD` | Organiser page ka password, **aap khud chuno** (kam se kam 8 characters, lamba ho to behtar) |
   | `APP_SECRET` | 32+ random characters (neeche dekho) |

   **`APP_SECRET` kaise banayein:** koi bhi password generator use karo, 40 characters ka. Ya abhi kuch bhi likh do: website ke setup page pe **🎲 Generate** button hai, baad mein badal lena.

4. **Deploy** dabao aur 2 minute ruko. 🎉 Aapko `https://secret-santa-abc.vercel.app` jaisa link milega.

## 4. Login karke check karo

1. `https://<aapka-link>.vercel.app/admin` kholo.
2. Agar kuch galat set hua hai, to **"Finish setting up"** page aayega jo batayega kya missing hai aur kaise theek karna hai.

   Setting badalne ke liye: Vercel mein **project → Settings → Environment Variables** mein badlo, phir **Deployments → ⋯ (sabse upar wala) → Redeploy** dabao. Redeploy ke bina change lagu nahi hota.
3. Sab sahi hone par **Santa's Workshop** login aayega. Apna `ADMIN_PASSWORD` daalo.

**Ho gaya!** Ab [Organiser guide](ORGANISER_GUIDE.md) follow karo. Usmein Teams/WhatsApp pe bhejne ke ready messages bhi hain.

## Problem aaye to

| Kya dikh raha hai | Kya karna hai |
|---|---|
| **"Finish setting up" → Not set** | Wo variable Vercel mein daalo, phir **Redeploy** karo. |
| **"Database tables not found"** | Step 2.4 dobara karo: poori `0001_init.sql` paste karke Run. |
| **Guess ya photo wall par error** | Shayad `0002_party.sql` reh gaya. SQL Editor mein Run karo (dobara chalana safe hai). |
| **"Your database needs an update"** | `0002_party.sql`, `0003_gift_bought.sql` aur `0004_budget_range.sql` isi order mein SQL Editor mein Run karo (dobara chalana safe hai). |
| **"Supabase rejected the key"** | Galat key hai (anon/publishable ya doosre project ki). **secret / service_role** key dobara copy karo. |
| **"Couldn't reach Supabase"** | URL ke aage kuch extra to nahi (jaise `/rest/v1`)? Free Supabase project **~7 din use na ho to pause** ho jata hai: Supabase mein project kholke *Restore* dabao. |
| Login pe **"Too many failed attempts"** | 15 minute ruko. Ye password guessing se bachata hai. |
| Participant ko **"that link doesn't work"** | Link galat copy hua ya badal gaya. Admin page se **Copy link** (ya **New link**) karke dobara bhejo. |

> 💡 **Tip:** exchange ek hafte se zyada door hai to hafte mein ek baar Supabase project ya website khol lena, taaki free project pause na ho.

Phir bhi atke ho? [Issue kholo](https://github.com/Abhi-tech-geek/ChristmasWebsite/issues/new/choose). Keys, password ya participant links kabhi paste mat karna.
