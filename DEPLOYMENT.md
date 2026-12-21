# Meeo Monorepo — CI/CD & Production Deployment Guide

A simple, step-by-step guide for deploying **Meeo**:
- **`meeo-web` & `admin-dash`** -> **Vercel**
- **`server` (Fastify + Prisma)** -> **AWS EC2 `t2.micro`** (via Docker + GHCR + GitHub Actions SSH)

---

## 1. Architecture Flow

```mermaid
flowchart LR
    A["Push to main"] --> B["Path Filter (changed apps only)"]
    B --> C["Typecheck and Test"]
    C --> D["meeo-web changed -> Deploy to Vercel"]
    C --> E["admin-dash changed -> Deploy to Vercel"]
    C --> F["server changed -> Docker Build and Push to GHCR"]
    F --> G["SSH into EC2 t2.micro and Sync .env.server"]
    G --> H["Pull Image, Restart server, Prune Old Images"]
```

Why this works especially well for **`t2.micro` (1 GB RAM)**:
- GitHub Actions compiles TypeScript, builds the Docker image, and pushes it to `ghcr.io`.
- Your `t2.micro` only **pulls** the finished Alpine image and runs it — zero `npm install` or `tsc` builds on the 1 GB instance.
- [ecosystem.config.cjs](file:///e:/e-com/meeo-mono/apps/server/ecosystem.config.cjs) auto-detects `<= 1024 MB` RAM and runs 1 PM2 worker with `max_memory_restart: "400M"`.

---

## 2. Files in `meeo-mono`

| File | Purpose |
| :--- | :--- |
| [ci.yml](file:///e:/e-com/meeo-mono/.github/workflows/ci.yml) | Runs full `typecheck`, `lint`, `test`, and `build` on pull requests to `main` |
| [deploy.yml](file:///e-com/meeo-mono/.github/workflows/deploy.yml) | Path-filtered deploys: frontends to Vercel, `server` image to GHCR + EC2 `t2.micro` |
| [docker-compose.prod.yml](file:///e-com/meeo-mono/docker-compose.prod.yml) | EC2 Compose stack (`postgres` 256m, `redis` 128m, `server` 512m) |
| [.dockerignore](file:///e:/e-com/meeo-mono/.dockerignore) | Keeps `node_modules`, `.git`, `.next`, `dist`, and `.env*` out of Docker builds |
| [apps/server/Dockerfile](file:///e:/e-com/meeo-mono/apps/server/Dockerfile) | Multi-stage `turbo prune server --docker` + `node:22-alpine` build |

---

## 3. GitHub Credentials Setup

Go to **GitHub Repo -> Settings -> Secrets and variables -> Actions**.

### Required Secrets (`Secrets` tab)

#### For Vercel (`meeo-web` & `admin-dash`)
| Secret Name | What to Put |
| :--- | :--- |
| `VERCEL_TOKEN` | Personal access token from **Vercel -> Account Settings -> Tokens** |
| `VERCEL_ORG_ID` | Your Vercel Team/User ID (`orgId` in `.vercel/project.json` or Vercel Team Settings) |
| `VERCEL_PROJECT_ID_WEB` | Project ID of `meeo-web` from **Vercel Project -> Settings -> General** |
| `VERCEL_PROJECT_ID_ADMIN` | Project ID of `admin-dash` from **Vercel Project -> Settings -> General** |

#### For AWS EC2 `t2.micro` (`server`)
| Secret Name | What to Put |
| :--- | :--- |
| `EC2_HOST` | EC2 Public IPv4 address or Elastic IP (e.g. `13.232.x.x`) |
| `EC2_USER` | EC2 SSH username (`ubuntu` on Ubuntu AMI, `ec2-user` on Amazon Linux) |
| `EC2_SSH_KEY` | Contents of your EC2 `.pem` private key |
| `GHCR_PAT` | GitHub Personal Access Token (classic) with `read:packages` scope so EC2 can pull from `ghcr.io` |

### Optional Secrets & Variables
- **`ENV_SERVER_B64`** (Secret): Base64-encoded `apps/server/.env` to auto-sync `/opt/meeo-mono/.env.server` on every deploy. Leave empty if you manage `.env.server` directly on EC2.
- **`EC2_APP_DIR`** (Variable): Folder path on EC2 (defaults to `/opt/meeo-mono`).

> **Avoid double Vercel deploys:** Once GitHub Actions deploys to Vercel via `deploy.yml`, either disable Vercel's built-in Git auto-deploy in **Vercel Project -> Settings -> Git -> Ignored Build Step** (`exit 0`), or remove `deploy-web`/`deploy-admin` from `deploy.yml` if you prefer Vercel's native Git integration.

---

## 4. Vercel Setup (`meeo-web` & `admin-dash`)

Create **two** projects in Vercel connected to this monorepo:

1. **Storefront (`meeo-web`)**:
   - **Root Directory**: `apps/meeo-web`
   - **Environment Variables** (in Vercel Dashboard):
     - `BACKEND_INTERNAL_URL` = `https://api.yourdomain.com/api/v1`
     - `NEXT_PUBLIC_BACKEND_INTERNAL_URL` = `https://api.yourdomain.com/api/v1`
     - `NEXT_PUBLIC_API_URL` = `/api/v1`
     - `NEXT_PUBLIC_WS_URL` = `https://api.yourdomain.com`
2. **Admin Dashboard (`admin-dash`)**:
   - **Root Directory**: `apps/admin-dash`
   - **Environment Variables** (in Vercel Dashboard):
     - `NEXT_PUBLIC_API_URL` = `https://api.yourdomain.com/api/v1`
     - `NEXT_PUBLIC_WS_URL` = `https://api.yourdomain.com`
     - `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY`, and `NEXT_PUBLIC_FIREBASE_*` keys

Also add both Vercel production URLs (e.g. `https://meeo.vercel.app,https://meeo-admin.vercel.app`) to `CORS_ORIGIN` in `.env.server` on EC2.

---

## 5. AWS EC2 `t2.micro` First-Time Setup

Run these once on a fresh Ubuntu `t2.micro` instance:

```bash
# 1. Add 2 GB Swap (essential on 1 GB RAM t2.micro to avoid OOM)
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# 2. Install Docker + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"

# 3. Create app folder & runtime .env file
sudo mkdir -p /opt/meeo-mono
sudo chown "$USER":"$USER" /opt/meeo-mono
cd /opt/meeo-mono
touch .env.server
chmod 600 .env.server
```

### AWS Security Group & HTTPS Reverse Proxy (Nginx / Caddy)
- **AWS EC2 Security Group Inbound Rules**: Allow ports `22` (SSH, restrict to your IP or GitHub runners if needed), `80` (HTTP), and `443` (HTTPS). Keep `5000`, `5432`, and `6379` **closed** publicly (`docker-compose.prod.yml` binds `server` only to `127.0.0.1:5000`).
- **HTTPS on EC2 (Caddy example)**: Point `api.yourdomain.com` A-record to your EC2 Elastic IP and run Caddy on the host for automatic Let's Encrypt SSL + WebSockets:
  ```caddy
  api.yourdomain.com {
      reverse_proxy 127.0.0.1:5000
  }
  ```

> **If using external Postgres (RDS/Neon) + Redis (Upstash):** You can remove `postgres` and `redis` from `docker-compose.prod.yml` (and the `up -d postgres redis` line in `deploy.yml`) to save ~380 MB RAM on `t2.micro`.

---

## 6. Optimized Multi-Stage Dockerfile Templates

### A. Node.js / Fastify + Prisma (`node:22-alpine`)
Implemented in [apps/server/Dockerfile](file:///e:/e-com/meeo-mono/apps/server/Dockerfile): builds in a `builder` stage, installs only production dependencies (`pnpm install --prod --frozen-lockfile`) in `prod-deps`, and runs as non-root `node`.

### B. Next.js (`output: 'standalone'`) — ~120 MB
Use this template if you ever containerize a Next.js app instead of deploying to Vercel (`next.config.ts` with `output: "standalone"`):

```dockerfile
FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.25.0 --activate

FROM base AS pruner
WORKDIR /app
RUN npm install -g turbo@^2.11.17
COPY . .
RUN turbo prune meeo-web --docker

FROM base AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter meeo-web build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /app/apps/meeo-web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/meeo-web/.next/static ./apps/meeo-web/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/meeo-web/public ./apps/meeo-web/public
USER nextjs
EXPOSE 3000
CMD ["node", "apps/meeo-web/server.js"]
```

### C. Go Worker / Microservice (`CGO_ENABLED=0`) — ~15 MB
Use this template if you add a Go service (for example `apps/worker-go`):

```dockerfile
FROM golang:1.23-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/server .

FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /
COPY --from=builder /app/server /server
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/server"]
```

---

## 7. Zero-Downtime Rollout on EC2 (Avoiding 502 Errors)

- **Vercel frontends** already switch traffic atomically with zero downtime.
- **EC2 `server`**: Standard `docker compose up -d --no-deps server` stops the old container for a few seconds during restart. If you want zero-downtime blue/green container swap on EC2 (requires the 2 GB swapfile above on `t2.micro` since two containers run briefly at once):
  1. Install `docker rollout`:
     ```bash
     mkdir -p ~/.docker/cli-plugins
     curl -fsSL https://raw.githubusercontent.com/wowu/docker-rollout/main/docker-rollout -o ~/.docker/cli-plugins/docker-rollout
     chmod +x ~/.docker/cli-plugins/docker-rollout
     ```
  2. Put Caddy/Nginx in `docker-compose.prod.yml` on `meeo-network` and change `server` from `ports: ["127.0.0.1:5000:5000"]` to `expose: ["5000"]`.
  3. Replace the `up -d --no-deps server` line in `deploy.yml` with:
     ```bash
     GHCR_OWNER="$GHCR_OWNER" docker rollout -f docker-compose.prod.yml server
     ```

---

## 8. Safe `.env` & Secret Syncing

- [.dockerignore](file:///e:/e-com/meeo-mono/.dockerignore) and [.gitignore](file:///e:/e-com/meeo-mono/.gitignore) block all `.env*` files and Firebase admin keys so secrets never enter git or Docker image layers.
- To sync `apps/server/.env` automatically from GitHub Secrets (`ENV_SERVER_B64`):
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("apps\server\.env"))
  ```
- During deploy, [deploy.yml](file:///e:/e-com/meeo-mono/.github/workflows/deploy.yml) decodes `ENV_SERVER_B64` into `.env.server.tmp` under `umask 077` (`600` permissions) and atomically `mv`s it to `.env.server` before starting `server`.
