# CodeSync — Real-Time Collaborative Code Editor

> VS Code Live Share ka open-source alternative — React + Monaco + Socket.IO + Redis

---

## 🗂 Project Structure

```
collab-editor/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── redis.js           # Two Redis clients: main + pub/sub
│   │   ├── controllers/
│   │   │   ├── roomController.js  # REST: create/get rooms
│   │   │   └── executionController.js  # Code execution API
│   │   ├── middleware/
│   │   │   ├── rateLimiter.js     # express-rate-limit configs
│   │   │   └── validate.js        # Input validation
│   │   ├── routes/
│   │   │   └── index.js           # All REST routes
│   │   ├── services/
│   │   │   ├── roomService.js     # Redis room state management
│   │   │   └── executionService.js # Sandboxed JS execution
│   │   ├── socket/
│   │   │   └── socketHandler.js   # All Socket.IO events + Redis pub/sub bridge
│   │   ├── utils/
│   │   │   └── logger.js          # Winston structured logger
│   │   └── server.js              # Entry point
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   │   └── LandingPage.jsx  # Username + create/join room
│   │   │   ├── Editor/
│   │   │   │   ├── CollabEditor.jsx # Monaco + cursor decorations
│   │   │   │   ├── Toolbar.jsx      # Language select, Run, Theme
│   │   │   │   └── OutputPanel.jsx  # Execution output
│   │   │   ├── Room/
│   │   │   │   ├── RoomPage.jsx     # Main layout
│   │   │   │   └── UsersSidebar.jsx # Live user list + typing dots
│   │   │   └── Chat/
│   │   │       └── ChatPanel.jsx    # Real-time chat
│   │   ├── hooks/
│   │   │   └── useCollaboration.js  # Socket ↔ Zustand bridge
│   │   ├── services/
│   │   │   ├── socket.js            # Singleton Socket.IO client
│   │   │   └── api.js               # Axios REST client
│   │   ├── store/
│   │   │   └── useStore.js          # Zustand global state
│   │   ├── styles/
│   │   │   └── globals.css          # CSS variables + animations
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vite.config.js
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

---

## ⚡ Real-Time Sync — How It Works Internally

```
User A types code
       │
       ▼
Monaco onChange fires (debounced 80ms)
       │
       ▼
useCollaboration.emitCodeChange()
       │
       ▼
Socket.IO → server (code-change event)
       │
       ▼
socketHandler.js receives event:
  1. Persists fullCode snapshot to Redis (HSET room:{id}:meta)
  2. Appends change to Redis List (room:{id}:history, capped at 200)
  3. Publishes to Redis channel "room:{roomId}"
                │
                ▼
        Redis Pub/Sub
         broadcasts
        to ALL server
           instances
                │
    ┌───────────┴───────────┐
    ▼                       ▼
Server Instance 1     Server Instance 2
(User B connected)    (User C connected)
    │                       │
    ▼                       ▼
pmessage handler      pmessage handler
io.to(roomId).emit    io.to(roomId).emit
('code-update', …)    ('code-update', …)
    │                       │
    ▼                       ▼
User B's Monaco       User C's Monaco
updates (suppressed   updates (suppressed
from emitting back)   from emitting back)
```

**Key design decisions:**

| Decision | Reason |
|----------|--------|
| Debounce 80ms before emit | Reduces socket messages by ~10x during fast typing |
| `suppressEmit` ref flag | Prevents feedback loop when applying remote changes locally |
| Redis HSET for code snapshot | New joiners get current state instantly (no replay needed) |
| Redis List for history | Capped at 200 entries, O(1) push, O(N) range reads |
| Two Redis clients | Pub/sub subscriber MUST NOT issue regular commands while subscribed |
| `publishExclude` pattern | Encodes excludeSocketId in payload; sender doesn't see their own echo |
| Monaco `deltaDecorations` | Efficient cursor/selection rendering — only changed decorations re-render |

---

## 🚀 Run Locally

### Prerequisites
- Node.js 18+
- Redis (or Docker)

### Option A: With Docker (Recommended — one command)

```bash
git clone <repo>
cd collab-editor
docker-compose up --build
```

Open: http://localhost

### Option B: Manual

**1. Start Redis**
```bash
# macOS
brew install redis && brew services start redis

# Ubuntu
sudo apt install redis-server && sudo systemctl start redis

# Docker only Redis
docker run -d -p 6379:6379 redis:7-alpine
```

**2. Backend**
```bash
cd backend
cp .env.example .env          # edit if needed
npm install
npm run dev                   # starts on :4000
```

**3. Frontend**
```bash
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev                   # starts on :3000
```

Open: http://localhost:3000

---

## 🔌 API Reference

### REST Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/rooms` | Create room → `{ roomId }` |
| `GET` | `/api/rooms/:id` | Room info + user list |
| `GET` | `/api/rooms/:id/history` | Last 50 code changes |
| `POST` | `/api/execute` | Execute JS code (sandboxed) |

### Socket.IO Events

**Client → Server:**
| Event | Payload |
|-------|---------|
| `join-room` | `{ roomId, username, color }` |
| `code-change` | `{ roomId, fullCode, delta, language, version }` |
| `cursor-move` | `{ roomId, position: {lineNumber, column} }` |
| `selection-change` | `{ roomId, selection }` |
| `chat-message` | `{ roomId, message }` |
| `typing-start` | `{ roomId }` |
| `typing-stop` | `{ roomId }` |

**Server → Client:**
| Event | Payload |
|-------|---------|
| `room-joined` | `{ meta, users, history, chat }` |
| `code-update` | `{ fullCode, language, version, authorId }` |
| `cursor-update` | `{ socketId, username, color, position }` |
| `users-update` | `{ users }` |
| `chat-update` | `{ message }` |
| `typing-update` | `{ socketId, username, isTyping }` |

---

## 🐳 Deployment

### Railway (Backend + Redis — Easiest)

```bash
# Install Railway CLI
npm i -g @railway/cli
railway login

cd collab-editor/backend
railway init
railway add redis          # provisions Redis, sets REDIS_URL automatically
railway up

# Copy the deployed URL, e.g. https://your-app.railway.app
```

Set environment variables in Railway dashboard:
```
NODE_ENV=production
CORS_ORIGINS=https://your-frontend.vercel.app
```

### Vercel (Frontend)

```bash
cd frontend

# Create .env.production
echo "VITE_API_URL=https://your-backend.railway.app/api" > .env.production
echo "VITE_SOCKET_URL=https://your-backend.railway.app" >> .env.production

npx vercel --prod
```

### Render (Alternative to Railway)

1. Create a new **Web Service** pointing to `/backend`
2. Build command: `npm install`
3. Start command: `npm start`
4. Add **Redis** from Render's add-on marketplace
5. Set `REDIS_URL` from the Redis connection string

### Scaling to 1000+ Users

For horizontal scaling (multiple backend instances):

```yaml
# docker-compose.scale.yml
backend:
  deploy:
    replicas: 4    # 4 backend instances
```

Redis Pub/Sub bridges all instances — every backend publishes to Redis,
every backend subscribes from Redis and delivers to its local Socket.IO clients.
No sticky sessions needed.

```bash
docker-compose -f docker-compose.yml -f docker-compose.scale.yml up --build
```

Add nginx as a load balancer in front with:
```nginx
upstream backend {
    least_conn;
    server backend_1:4000;
    server backend_2:4000;
    server backend_3:4000;
    server backend_4:4000;
}
```

---

## 🔐 Security Features

| Threat | Mitigation |
|--------|-----------|
| Code injection | `vm2` sandbox + forbidden pattern regex |
| DoS via exec | 20 req/min rate limit on `/execute` |
| DoS general | 200 req/15min global rate limit |
| XSS | Helmet.js headers, input trimming |
| Room flooding | Max 20 users per room |
| Large payloads | `express.json({ limit: '256kb' })` + Socket.IO `maxHttpBufferSize: 1MB` |
| Room ID guessing | UUID-based IDs (8 chars = 4B combinations) |

---

## ✨ Features Summary

- ✅ Real-time code sync (Monaco + Socket.IO + Redis Pub/Sub)
- ✅ Live cursor positions with username labels
- ✅ Live selection highlights per user
- ✅ Unique rooms with shareable IDs
- ✅ Username-based auth with color picker
- ✅ In-room chat with timestamps
- ✅ Typing indicators (animated dots)
- ✅ JavaScript sandbox execution
- ✅ Change history (last 200 ops in Redis)
- ✅ Dark/light theme toggle
- ✅ Rate limiting (API + execution)
- ✅ Docker + docker-compose
- ✅ Graceful shutdown
- ✅ Horizontal scaling via Redis Pub/Sub
- ✅ Monaco features: minimap, bracket pairs, ligatures, autocomplete
