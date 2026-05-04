# 🚀 Railway Deployment Guide — CodeSync

## Pehle GitHub pe push karo (2 min)

### Step 1 — GitHub pe naya repo banao
1. https://github.com/new pe jao
2. Repo name: `codesync-editor`
3. Public ya Private — koi bhi
4. **README add mat karo** (already hai hamare paas)
5. "Create repository" click karo

### Step 2 — Terminal mein ye commands run karo

```bash
cd collab-editor

git init
git add .
git commit -m "feat: CodeSync real-time collaborative editor"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/codesync-editor.git
git push -u origin main
```

> **YOUR_USERNAME** apne GitHub username se replace karo

---

## Railway pe deploy karo (5 min)

### Step 3 — Railway account
1. https://railway.app pe jao
2. "Login with GitHub" se login karo

### Step 4 — Redis deploy karo (PEHLE YE KARO)
1. Railway dashboard mein **"New Project"** click karo
2. **"Deploy a template"** → search karo **"Redis"**
3. Deploy karo — 30 seconds mein ready ho jayega
4. Redis service click karo → **"Variables"** tab
5. `REDIS_URL` copy karke rakh lo (baad mein chahiye)

### Step 5 — Backend deploy karo
1. Same project mein **"+ New Service"** click karo
2. **"GitHub Repo"** select karo → apna `codesync-editor` repo select karo
3. **"Add service"** — Railway auto-detect karega
4. Service click karo → **"Settings"** tab:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. **"Variables"** tab mein ye sab add karo:

```
NODE_ENV=production
PORT=4000
REDIS_URL=<Step 4 se copy kiya hua URL>
CORS_ORIGINS=https://YOUR_FRONTEND_URL.railway.app
RATE_LIMIT_MAX=200
CODE_EXEC_TIMEOUT_MS=5000
MAX_USERS_PER_ROOM=20
```

6. **"Deploy"** click karo
7. Deploy hone ke baad **backend URL copy karo** (Settings → Networking → Public URL)
   Example: `https://codesync-backend-production.railway.app`

### Step 6 — Frontend deploy karo
1. Same project mein **"+ New Service"** → **"GitHub Repo"**
2. Same repo select karo
3. Settings:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npx serve -s dist -l 3000`
4. **"Variables"** tab:

```
VITE_API_URL=https://YOUR_BACKEND_URL.railway.app/api
VITE_SOCKET_URL=https://YOUR_BACKEND_URL.railway.app
```

> Step 7 ka backend URL yahan paste karo

5. **"Deploy"** click karo

### Step 7 — Backend ka CORS update karo
1. Backend service → Variables
2. `CORS_ORIGINS` update karo:
```
CORS_ORIGINS=https://YOUR_FRONTEND_URL.railway.app
```
3. Redeploy ho jayega automatically

---

## ✅ Test karo

1. Frontend URL open karo
2. Username daalo, room banao
3. Doosre browser/tab mein same room ID se join karo
4. Real-time collaboration test karo! 🎉

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| Backend crash on start | Check `REDIS_URL` variable set hai |
| Frontend CORS error | `CORS_ORIGINS` mein frontend URL add karo |
| Socket.IO not connecting | `VITE_SOCKET_URL` check karo, `https://` hona chahiye |
| Code execution not working | Backend logs check karo Railway dashboard mein |

## 📊 Railway Free Tier Limits
- 500 hours/month free
- $5 credit monthly
- Redis: 256MB memory
- Backend + Frontend easily fit ho jaate hain

---

## Quick URLs after deployment:
- **Frontend**: `https://frontend-xxx.railway.app`
- **Backend API**: `https://backend-xxx.railway.app/api/health`
- **WebSocket**: `wss://backend-xxx.railway.app`
