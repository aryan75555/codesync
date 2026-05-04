# Makefile — CodeSync convenience commands
# Usage: make <target>

.PHONY: dev prod scale stop logs clean install

## ── Development (local, no Docker) ──────────────────────────
dev:
	@echo "Starting Redis, backend, frontend..."
	@docker run -d --name collab-redis -p 6379:6379 redis:7-alpine 2>/dev/null || true
	@cd backend  && npm install && npm run dev &
	@cd frontend && npm install && npm run dev &
	@echo "✅ Frontend: http://localhost:3000  |  Backend: http://localhost:4000"

## ── Production (Docker Compose, single instance) ────────────
prod:
	docker-compose up --build -d
	@echo "✅ App running at http://localhost"

## ── Production scaled (4 backend instances) ─────────────────
scale:
	docker-compose -f docker-compose.yml -f docker-compose.scale.yml up --build -d
	@echo "✅ Scaled app running at http://localhost (4 backend replicas)"

## ── Stop everything ──────────────────────────────────────────
stop:
	docker-compose down
	@docker stop collab-redis 2>/dev/null || true
	@docker rm   collab-redis 2>/dev/null || true

## ── Follow logs ──────────────────────────────────────────────
logs:
	docker-compose logs -f backend

## ── Install all deps ─────────────────────────────────────────
install:
	cd backend  && npm install
	cd frontend && npm install

## ── Remove containers + volumes ─────────────────────────────
clean:
	docker-compose down -v --remove-orphans
	docker system prune -f
