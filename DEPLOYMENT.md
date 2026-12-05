# EngineerOS — ₹0 Deployment Guide (100% on Render)

Deploy both the **Backend** and **Frontend** on [Render.com](https://render.com) at **₹0 cost** (no Vercel required).

---

## Step 1: Push `d:\statup` to GitHub

1. Create a new repository on GitHub (e.g., `engineeros`).
2. Push your code (`.gitignore` automatically protects all `.env` files and `node_modules`).

---

## Step 2: Deploy Backend (`engineeros-api`) on Render

1. Go to [dashboard.render.com](https://dashboard.render.com) -> **New +** -> **Web Service**.
2. Connect your GitHub repo.
3. Configure:
   - **Name:** `engineeros-api`
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** **Free**
4. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = your MongoDB Atlas URI (`...mongodb.net/engineeros?retryWrites=true&w=majority`)
   - `REDIS_URL` = your Upstash Redis TLS URL (`rediss://default:...@pumped-hare-240899.upstash.io:6379`)
   - `GROQ_API_KEY` = your Groq API key (`gsk_...`)
   - `FRONTEND_URL` = `*` *(or your Render static site URL once created)*
5. Click **Deploy Web Service** and copy your live backend URL (e.g. `https://engineeros-api.onrender.com`).

---

## Step 3: Deploy Frontend (`engineeros-web`) on Render Static Site

1. On Render, click **New +** -> **Static Site**.
2. Connect the same GitHub repo.
3. Configure:
   - **Name:** `engineeros-web`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Add **Environment Variable**:
   - `VITE_SERVER_URL` = `https://engineeros-api.onrender.com` *(your exact backend URL from Step 2, no trailing slash)*
5. Click **Create Static Site**.
6. Your public shareable link (`https://engineeros-web.onrender.com`) works on **any phone, tablet, or laptop**!

---

## Step 4: Free 24/7 Keep-Alive (Prevents Render Free Tier Sleep)

1. Create a free account at [uptimerobot.com](https://uptimerobot.com).
2. Add an **HTTP(s)** monitor pointing to `https://engineeros-api.onrender.com/health` every **10 minutes**.
3. Your backend stays awake 24/7 for free!
