# Kubernetes Manifests — Blog App

This directory contains Kubernetes manifests for a microservice blog application, organized into five areas: namespace, backend, frontend, storage, and ingress.

---

## `namespace.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: blog-app
```

- **Purpose:** Creates a dedicated Kubernetes namespace called `blog-app` to isolate all blog resources.
- **Why it matters:** Without this, all resources would land in the `default` namespace, mixing with other workloads. A dedicated namespace keeps things organized and makes RBAC, network policies, and cleanup easier.
- **Apply first:** All other manifests reference `namespace: blog-app`, so this should be applied first.

---

## `backend/`

### `deployment.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend-deployment
  namespace: blog-app
  labels:
    app: backend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
    spec:
      containers:
      - name: blog-api
        image: blog-api:latest
        imagePullPolicy: Never
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        volumeMounts:
        - name: blog-storage
          mountPath: /data
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"
      volumes:
      - name: blog-storage
        persistentVolumeClaim:
          claimName: blog-data-pvc
```

- **Replicas:** 2 instances for basic high-availability.
- **Image:** Uses a local `blog-api:latest` image with `imagePullPolicy: Never` — suitable for local dev clusters (minikube, kind, k3s) where images are loaded directly.
- **Port:** Container listens on 3000 (Node.js default).
- **Env:** Sets `NODE_ENV=production`.
- **Resources:** Requests 128Mi/100m, limits at 256Mi/200m — lightweight and suitable for single-node clusters.
- **Volume:** Mounts a persistent volume at `/data` using PVC `blog-data-pvc`.

### `service.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: backend-service
  namespace: blog-app
  labels:
    app: backend
spec:
  selector:
    app: backend
  ports:
  - port: 3000
    targetPort: 3000
    protocol: TCP
  type: ClusterIP
```

- **Type:** `ClusterIP` — internal-only access, not exposed outside the cluster.
- **Selector:** Routes traffic to any Pod with label `app: backend` (matching the Deployment's template).
- **Port mapping:** Service port 3000 → container port 3000.
- **Use case:** Frontend services or ingress controllers within the cluster use this service to reach the backend API.

---

## `frontend/`

### `deployment.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend-deployment
  namespace: blog-app
  labels:
    app: frontend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
      - name: blog-frontend
        image: blog-frontend:latest
        resources:
          requests:
            memory: "64Mi"
            cpu: "50m"
          limits:
            memory: "128Mi"
            cpu: "100m"
        ports:
        - containerPort: 80
```

- **Replicas:** 2 instances for basic high-availability.
- **Image:** Uses a local `blog-frontend:latest` image — suitable for local dev clusters where images are loaded directly.
- **Port:** Container listens on port 80 (HTTP).
- **Resources:** Requests 64Mi/50m, limits at 128Mi/100m — lighter than the backend since it's a static frontend.
- **No volume:** Unlike the backend, the frontend is stateless and does not mount persistent storage.

### `service.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: frontend-service
  namespace: blog-app
  labels:
    app: frontend
spec:
  selector:
    app: frontend
  ports:
  - port: 80
    targetPort: 80
    protocol: TCP
  type: ClusterIP
```

- **Type:** `ClusterIP` — internal-only access.
- **Selector:** Routes traffic to any Pod with label `app: frontend`.
- **Port mapping:** Service port 80 → container port 80.
- **Use case:** The Ingress routes `/` requests here.

---

## `storage/`

### `pv.yaml`

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: blog-data-pv
  labels:
    type: local
    app: blog
spec:
  capacity:
    storage: 1Gi
  volumeMode: Filesystem
  accessModes:
  - ReadWriteOnce
  persistentVolumeReclaimPolicy: Retain
  storageClassName: manual
  hostPath:
    path: /mnt/data/blog
    type: DirectoryOrCreate
```

- **Provisioning:** Statically provisioned (no StorageClass auto-provisioner).
- **Storage:** 1 GiB, `ReadWriteOnce` (single-node read-write).
- **Backend:** Uses `hostPath` — maps to `/mnt/data/blog` on the node. `DirectoryOrCreate` ensures the directory exists.
- **Reclaim policy:** `Retain` — if the PVC is deleted, the PV is not automatically reclaimed, preventing accidental data loss.
- **Storage class:** `manual` — matches PVCs that also specify `storageClassName: manual`.
- **Label:** `app: blog` — used by the PVC's label selector for binding.
- **Note:** `hostPath` is fine for local dev/single-node clusters, but in production you'd use a network-backed volume (e.g., EBS, NFS, CSI driver).

### `pvc.yaml`

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: blog-data-pvc
  namespace: blog-app
spec:
  storageClassName: manual
  resources:
    requests:
      storage: 500Mi
  volumeMode: Filesystem
  accessModes:
  - ReadWriteOnce
  selector:
    matchLabels:
      app: blog
```

- **Request:** 500 MiB of storage.
- **Access mode:** `ReadWriteOnce`.
- **Binding:** Uses a label selector (`app: blog`) plus `storageClassName: manual` to match the statically provisioned PV (`blog-data-pv`).
- **Namespace:** Lives in `blog-app`, same as the Deployment that consumes it.

---

## `ingress.yaml`

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: blog-ingress
  namespace: blog-app
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/ssl-redirect: "false"
spec:
  ingressClassName: nginx
  rules:
  - host: blog.local
    http:
      paths:
      - path: "/"
        pathType: Prefix
        backend:
          service:
            name: frontend-service
            port:
              number: 80
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: backend-service
            port:
              number: 3000
```

- **Ingress controller:** Uses `nginx` ingress class — requires an nginx ingress controller installed in the cluster.
- **Host:** Routes traffic for `blog.local` (add this to your `/etc/hosts` or use a wildcard DNS like `nip.io`).
- **Rules:**
  - `/` → `frontend-service:80` — serves the frontend UI.
  - `/api` → `backend-service:3000` — proxies API requests to the backend.
- **Annotations:**
  - `rewrite-target: /` — strips path prefixes before forwarding (e.g., `/api/users` becomes `/users` to the backend).
  - `ssl-redirect: "false"` — disables automatic HTTPS redirect for local development.

---

## Overall Architecture

```
[blog.local]
     |
[blog-ingress] (nginx)
     |                  \
[frontend-service]    [backend-service]
     |                  |
[frontend-deployment] [backend-deployment]
  (2 Pods, port 80)   (2 Pods, port 3000)
                          |
                     [blog-data-pvc]
                          |
                     [blog-data-pv]
                  (hostPath: /mnt/data/blog)
```

---

## Order of Application

1. `namespace.yaml` — create the namespace first
2. `storage/pv.yaml` — create persistent volume
3. `storage/pvc.yaml` — claim storage (binds to PV)
4. `backend/deployment.yaml` — deploy the backend
5. `backend/service.yaml` — expose the backend internally
6. `frontend/deployment.yaml` — deploy the frontend
7. `frontend/service.yaml` — expose the frontend internally
8. `ingress.yaml` — route external traffic to frontend and backend

---

## Resolved Issues

| File | Issue | Fix | Status |
|---|---|---|---|
| `backend/deployment.yaml` | `claimName: blog-data-pv` referenced the PV instead of the PVC | Changed to `claimName: blog-data-pvc` | ✅ Fixed |
| `storage/pvc.yaml` | Missing `storageClassName: manual` prevented binding to the static PV | Added `storageClassName: manual` | ✅ Fixed |
