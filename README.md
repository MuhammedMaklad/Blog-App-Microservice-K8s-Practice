# Blog App — Microservice + K8s Practice

A blog application with a Node.js/TypeScript backend (Express) and a static frontend (Nginx), designed for local development via Docker Compose and deployed to Kubernetes.

## Architecture

### Kubernetes (Production)

```
                        ┌──────────────┐
                        │  blog.local  │
                        │  (Ingress)   │
                        └──────┬───────┘
                               │
                    ┌──────────┴──────────┐
                    ▼                     ▼
           ┌────────────────┐   ┌────────────────┐
           │ frontend-svc   │   │ backend-svc    │
           │ ClusterIP:80   │   │ ClusterIP:3000 │
           └───────┬────────┘   └───────┬────────┘
                   │                    │
           ┌───────▼────────┐   ┌───────▼────────┐
           │ frontend Pod   │   │ backend Pod    │
           │ x2 replicas    │   │ x2 replicas    │
           │ nginx:alpine   │   │ node:22-alpine │
           └────────────────┘   └───────┬────────┘
                                        │
                                   ┌────▼────┐
                                   │  PVC    │
                                   │ 500Mi   │
                                   └────┬────┘
                                        │
                                   ┌────▼────┐
                                   │  PV     │
                                   │ hostPath│
                                   │ 1Gi     │
                                   └─────────┘
```

### Docker Compose (Development)

```
┌──────────────┐       ┌──────────────────────┐
│              │  :80  │                      │
│   Browser    │──────>│  Nginx (frontend)    │
│              │       │  nginx:alpine        │
└──────────────┘       │  port 8080:80        │
        │              └──────────┬───────────┘
        │ HTTP                    │ /api/* proxy
        ▼                         ▼
┌──────────────┐       ┌──────────────────────┐
│              │       │                      │
│  localhost   │       │  Node.js (backend)   │
│  :3000       │<──────│  node:22-alpine      │
│  (direct)    │       │  port 3000           │
└──────────────┘       │  nodemon hot-reload  │
                        └──────────┬───────────┘
                                   │
                                   ▼
                        ┌──────────────────────┐
                        │                      │
                        │  blog-data volume    │
                        │  (JSON file storage) │
                        └──────────────────────┘
```

## Project Structure

```
├── backend/            Express API (TypeScript, port 3000)
│   ├── src/
│   │   ├── config/     App configuration & constants
│   │   ├── controller/ Route handlers
│   │   ├── models/     Data models
│   │   ├── routes/     Express route definitions
│   │   ├── service/    Business logic
│   │   └── index.ts    App entry point
│   ├── Dockerfile      Production multi-stage build
│   ├── nodemon.json    Dev hot-reload config
│   ├── package.json
│   └── tsconfig.json
├── frontend/           Static site served by Nginx (port 80)
│   ├── index.html      Blog UI with vanilla JS
│   ├── nginx.conf      Reverse proxy /api/ to backend
│   └── Dockerfile
├── k8s/                Kubernetes manifests (see k8s/README.md)
└── docker-compose.yml  Dev environment
```

## Quick Start (Docker Compose)

```bash
docker compose up -d
```

- **Frontend:** http://localhost:8080
- **Backend API:** http://localhost:3000
- **Health check:** http://localhost:3000/health

Backend source changes in `backend/src/` are hot-reloaded automatically (nodemon + ts-node). Frontend changes require a container restart.

## API Endpoints

| Method | Path            | Description       |
| ------ | --------------- | ----------------- |
| GET    | `/health`       | Health check      |
| GET    | `/api/v1/posts` | List all posts    |
| POST   | `/api/v1/posts` | Create a new post |

### Create a post

```json
{
  "title": "Hello World",
  "body": "This is my first post"
}
```

## Kubernetes Deployment

See [k8s/README.md](k8s/README.md) for detailed manifests and apply order.

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/storage/pv.yaml
kubectl apply -f k8s/storage/pvc.yaml
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/ingress.yaml
```
