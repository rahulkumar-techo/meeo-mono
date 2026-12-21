# Meeo Monorepo — CI/CD & Production Deployment Guide

A simple guide to how **GitHub Actions**, **Docker**, **GHCR**, and **zero-downtime VPS deployment** work in `meeo-mono`.

---

## 1. How the Deployment Flow Works

```mermaid
flowchart LR
    A["Push to main"] --> B["Path Filter (changed apps only)"]
    B --> C["Typecheck and Test"]
    C --> D["Multi-stage Docker Build"]
    D --> E["Push Images to ghcr.io"]
    E --> F["SSH to VPS and Sync .env"]
    F --> G["Pull and Recreate Changed Apps"]
    G --> H["Prune Unused Docker Images"]
```

1. **Pull Requests (`ci.yml`)**: Runs `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` across the monorepo.
2. **Push to `main` (`deploy.yml`)**:
   - Checks which folders changed (`apps/server`, `apps/meeo-web`, `apps/admin-dash`, or `docker-compose.prod.yml`).
   - Only tests, builds, and deploys the changed services (saving build minutes and avoiding unnecessary restarts).
   - Pushes multi-stage Docker images to **GitHub Container Registry (`ghcr.io`)**.
   - SSHs into your VPS, safely updates `.env.*` files (if configured), pulls only the changed images, recreates those containers, and cleans up old unused images.

---

## 2. Files Added in `meeo-mono`

| File | Purpose |
| :--- | :--- |
| [ci.yml](file:///e:/e-com/meeo-mono/.github/workflows/ci.yml) | Runs full typecheck, lint, tests, and build on pull requests to `main` |
| [deploy.yml](file:///e-com/meeo-mono/.github/workflows/deploy.yml) | Path-filtered build, GHCR push, `.env` sync, and SSH deploy on `main` |
| [docker-compose.prod.yml](file:///e:/e-com/meeo-mono/docker-compose.prod.yml) | Production stack (`postgres`, `redis`, `server`, `meeo-web`, `admin-dash`) |
| [.dockerignore](file:///e-com/meeo-mono/.dockerignore) | Keeps `node_modules`, `.git`, `.next`, `dist`, and `.env*` out of Docker builds |
| [apps/server/Dockerfile](file:///e:/e-com/meeo-mono/apps/server/Dockerfile) | Multi-stage Node 22 Alpine + pnpm + Prisma build for `server` (`:5000`) |
| [apps/meeo-web/Dockerfile](file:///e-com/meeo-mono/apps/meeo-web/Dockerfile) | Multi-stage Next.js `standalone` build for `meeo-web` (`:3000`) |
| [apps/admin-dash/Dockerfile](file:///e-com/meeo-mono/apps/admin-dash/Dockerfile) | Multi-stage Next.js `standalone` build for `admin-dash` (`:3001`) |

---

## 3. GitHub Setup (Secrets & Variables)

Go to your GitHub repo **Settings -> Secrets and variables -> Actions**.

### Required Secrets (Secrets tab)

| Secret Name | What to Put |
| :--- | :--- |
| `VPS_HOST` | Your VPS IP address or domain (e.g. `203.0.113.10`) |
| `VPS_USER` | SSH username on VPS (e.g. `deploy` or `root`) |
| `VPS_SSH_KEY` | Private SSH key matching `~/.ssh/authorized_keys` on your VPS |
| `GHCR_PAT` | GitHub Personal Access Token (classic) with `read:packages` scope so the VPS can pull private GHCR images |

### Optional Environment Sync Secrets (Secrets tab)

If you want GitHub Actions to update `.env.server`, `.env.web`, or `.env.admin` on the VPS automatically on every deploy, add these base64-encoded secrets (otherwise manage `.env.*` directly on the VPS):

| Secret Name | Target File on VPS |
| :--- | :--- |
| `ENV_SERVER_B64` | `/opt/meeo-mono/.env.server` |
| `ENV_WEB_B64` | `/opt/meeo-mono/.env.web` |
| `ENV_ADMIN_B64` | `/opt/meeo-mono/.env.admin` |

### Optional Public Build Variables (Variables tab)

Next.js bakes `NEXT_PUBLIC_*` values into the browser bundle during `next build` (inside `deploy.yml`). Add these under **Variables** if needed:

- `VPS_APP_DIR` (defaults to `/opt/meeo-mono`)
- `NEXT_PUBLIC_API_URL`, `BACKEND_INTERNAL_URL`, `NEXT_PUBLIC_BACKEND_INTERNAL_URL`, `NEXT_PUBLIC_WS_URL`
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY`
- `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_MEASUREMENT_ID`, `NEXT_PUBLIC_FIREBASE_WEB_PUSH_CERTIFICATION`

---

## 4. Optimized Multi-Stage Dockerfile Templates

Because `meeo-mono` is a `pnpm` + Turborepo monorepo, Docker builds run from the **root** (`context: .`) and use `turbo prune <app> --docker` so only the required workspace files are copied.

### A. Next.js (`output: 'standalone'`) — ~120 MB

Enabled in [apps/meeo-web/next.config.ts](file:///e:/e-com/meeo-mono/apps/meeo-web/next.config.ts) and [apps/admin-dash/next.config.ts](file:///e:/e-com/meeo-mono/apps/admin-dash/next.config.ts). Next.js traces only the exact `node_modules` files needed at runtime into `.next/standalone`.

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

### B. Node.js / Fastify + Prisma (`node:22-alpine`)

Compiles TypeScript + Prisma in `builder`, installs only production `dependencies` in `prod-deps` (`pnpm install --prod --frozen-lockfile`), and copies `dist/` + generated Prisma client into a slim Alpine runner as non-root `node`. See [apps/server/Dockerfile](file:///e:/e-com/meeo-mono/apps/server/Dockerfile).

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

- `CGO_ENABLED=0` produces a fully static binary with zero C library dependencies.
- `-ldflags="-s -w"` strips debug symbols for a smaller binary.
- `distroless/static-debian12:nonroot` has no shell or package manager, minimizing attack surface (you can also use `FROM scratch` if no CA certs/timezone files are needed).

---

## 5. Zero-Downtime Rollout (No 502 Errors)

With standard `docker compose up -d <service>`, Docker stops the old container *before* starting the new one — causing a brief `502 Bad Gateway` while Next.js or Node.js boots.

To eliminate downtime completely, use **`docker rollout`** alongside a reverse proxy (**Caddy** or **Nginx**) inside the same Docker Compose network:

### Step 1: Install `docker rollout` on your VPS (one-time)

```bash
mkdir -p ~/.docker/cli-plugins
curl -fsSL https://raw.githubusercontent.com/wowu/docker-rollout/main/docker-rollout -o ~/.docker/cli-plugins/docker-rollout
chmod +x ~/.docker/cli-plugins/docker-rollout
```

### Step 2: Use `expose:` Instead of Host `ports:` Behind Caddy or Nginx

`docker rollout` starts a second container briefly before stopping the old one, so services **must not bind host ports directly** (and must not hardcode `container_name`).

1. In `docker-compose.prod.yml`, change app `ports:` (`"127.0.0.1:3000:3000"`) to `expose:` (`"3000"`, `"3001"`, `"5000"`).
2. Add **Caddy** (automatic HTTPS + zero-config Docker DNS load balancing) to `docker-compose.prod.yml`:

```yaml
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy-data:/data
      - caddy-config:/config
    networks:
      - meeo-network
```

Example `Caddyfile`:

```caddy
meeo.yourdomain.com {
    reverse_proxy /api/v1/* server:5000
    reverse_proxy /socket.io/* server:5000
    reverse_proxy meeo-web:3000
}

admin.yourdomain.com {
    reverse_proxy admin-dash:3001
}
```

### Step 3: Roll Out Updates Without Dropping Traffic

In `.github/workflows/deploy.yml`, replace `docker compose ... up -d --no-deps ... "$svc"` with:

```bash
GHCR_OWNER="$GHCR_OWNER" docker rollout -f docker-compose.prod.yml "$svc"
```

What happens during rollout:
1. Starts a **new** container on `meeo-network`.
2. Waits until the container's Docker `HEALTHCHECK` passes (`/ping` for `server`, `/` for `meeo-web`, `/login` for `admin-dash`).
3. Caddy/Nginx automatically routes new requests to the healthy container.
4. Sends `SIGTERM` to the old container so in-flight requests finish cleanly (`apps/server/src/server.ts` already handles `SIGTERM`/`SIGINT` graceful shutdown).

*(If you use Nginx instead of Caddy, add `resolver 127.0.0.11 valid=5s;` and use a variable in `proxy_pass http://$upstream;` so Nginx refreshes Docker container IPs every 5 seconds.)*

---

## 6. Safe Environment & `.env` Syncing

Never commit `.env` files to git or copy them into Docker images.

### Rule 1: Keep Secrets Out of Images
- [.dockerignore](file:///e:/e-com/meeo-mono/.dockerignore) excludes all `.env*` files and Firebase JSON keys.
- Runtime secrets (`DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`, SMTP, payment keys) are loaded at container start via `env_file:` in [docker-compose.prod.yml](file:///e-com/meeo-mono/docker-compose.prod.yml).

### Rule 2: Two Ways to Manage `.env` on the VPS

1. **Manage directly on VPS (simplest)**: SSH once and create `/opt/meeo-mono/.env.server`, `.env.web`, and `.env.admin` (`chmod 600 .env.*`). Leave `ENV_*_B64` empty in GitHub Secrets — the deploy script preserves your VPS `.env.*` files untouched.
2. **Sync automatically from GitHub Secrets**: Encode each `.env` file as base64 and store it in GitHub Secrets (`ENV_SERVER_B64`, `ENV_WEB_B64`, `ENV_ADMIN_B64`):
   - **Linux / macOS**: `base64 -w 0 .env.server` (on macOS: `base64 -i .env.server | tr -d '\n'`)
   - **PowerShell (Windows)**:
     ```powershell
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("apps\server\.env"))
     ```
   - On every deploy, `deploy.yml` writes a temporary file with `umask 077` (owner read/write only) and atomically `mv`s it into place before restarting changed containers.

---

## 7. First-Time VPS Setup Checklist

Run once on a fresh Ubuntu/Debian VPS:

```bash
# 1. Install Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sh

# 2. Create app folder with restricted permissions
sudo mkdir -p /opt/meeo-mono
sudo chown "$USER":"$USER" /opt/meeo-mono
cd /opt/meeo-mono

# 3. Create your runtime env files (or set ENV_*_B64 in GitHub Secrets)
touch .env.server .env.web .env.admin
chmod 600 .env.server .env.web .env.admin
```

Then push to `main` (or run **Actions -> Build and Deploy Stack -> Run workflow** with `force_deploy_all: true`).
