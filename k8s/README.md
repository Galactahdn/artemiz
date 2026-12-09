# ARTEMIZ en Kubernetes

Manifiestos para desplegar ARTEMIZ en Minikube o k3s usando las imagenes
publicadas en Docker Hub:

- `alwbrije/artemiz-backend:latest`
- `alwbrije/artemiz-frontend:latest`

## Requisitos

- `kubectl` conectado al cluster.
- Minikube o k3s en ejecucion.
- Las imagenes publicadas en Docker Hub. Si el repositorio es privado, crea un
  `imagePullSecret` y agregalo a los Deployments.
- El archivo `database/BD` para inicializar el esquema de PostgreSQL.

## Componentes

| Archivo | Recursos |
| --- | --- |
| `01-config-secret.yaml` | `ConfigMap/artemiz-config`, `Secret/artemiz-secret` |
| `02-postgres.yaml` | `PVC/artemiz-pg-pvc` (1Gi), `Deployment/artemiz-db`, `Service/artemiz-db` (ClusterIP, 5432) |
| `03-backend.yaml` | `Deployment/artemiz-backend`, `Service/backend` (ClusterIP, 3000) |
| `04-frontend.yaml` | `ConfigMap/artemiz-frontend-nginx`, `Deployment/artemiz-frontend`, `Service/artemiz-frontend` (NodePort, 30080) |

El Service del backend se llama exactamente `backend` porque el proxy de nginx
apunta a `http://backend:3000`.

## Antes de desplegar

1. Edita `k8s/01-config-secret.yaml` y cambia los valores de ejemplo del
   `Secret` (`DB_PASSWORD`, `JWT_SECRET`, `MAIL_USER`, `MAIL_PASS` y
   `RECAPTCHA_SECRET_KEY`). No uses los valores de ejemplo en produccion.
2. Verifica que las imagenes esten publicadas:

   ```bash
   docker pull alwbrije/artemiz-backend:latest
   docker pull alwbrije/artemiz-frontend:latest
   ```

3. La imagen del frontend debe haberse construido con `VITE_API_URL=/api`
   (como en el `Dockerfile` de la raiz) para que el navegador use el proxy de
   nginx.
4. Opcional: para habilitar la recuperacion de contrasena por correo,
   descomenta y ajusta `SMTP_HOST`, `SMTP_PORT` y `SMTP_FROM` en el
   `ConfigMap/artemiz-config`. El Deployment mapea `MAIL_USER`/`MAIL_PASS` del
   Secret a `SMTP_USER`/`SMTP_PASS`, que es lo que lee el backend.

## Desplegar en Minikube

```bash
minikube start
kubectl apply -f k8s/
kubectl get pods,svc
```

Espera a que PostgreSQL este listo:

```bash
kubectl wait --for=condition=ready pod -l app=artemiz-db --timeout=180s
```

La base se crea vacia. Inicializa el esquema con el mismo SQL que usa Docker
Compose (solo la primera vez):

```bash
kubectl exec -i deploy/artemiz-db -- sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < database/BD
kubectl rollout restart deploy/artemiz-backend
```

Espera a que arranquen backend y frontend:

```bash
kubectl get pods -w
```

Abre el frontend desde el navegador:

```bash
minikube service artemiz-frontend --url
```

Tambien puedes usar el NodePort directamente:

```bash
minikube ip
# Luego abre http://<IP-DE-MINIKUBE>:30080
```

El frontend sirve la SPA y reenvia `/api` al Service `backend`; no necesitas
exponer el backend por separado.

## Desplegar en k3s

```bash
kubectl apply -f k8s/
kubectl get pods,svc
```

Accede desde el navegador a:

```text
http://<IP-DEL-NODO>:30080
```

Asegurate de que el puerto `30080` este permitido en el firewall del nodo.
En k3s no se usa `minikube service`; el NodePort se publica directamente en el
nodo.

## Detener y limpiar

Detener Minikube:

```bash
minikube stop
```

Para eliminar los recursos del cluster:

```bash
kubectl delete -f k8s/
```

> Al eliminar el PVC `artemiz-pg-pvc` se borran los datos de PostgreSQL.

## Notas

- La imagen publicada del frontend trae un `nginx.conf` pensado para Docker
  Compose, con `resolver 127.0.0.11`. Ese resolver no existe dentro de
  Kubernetes, por lo que `04-frontend.yaml` crea el ConfigMap
  `artemiz-frontend-nginx` y lo monta sobre `/etc/nginx/conf.d/default.conf`
  con una configuracion equivalente, pero compatible con Kubernetes.
- El entrypoint de nginx puede mostrar un aviso de que no puede modificar
  `default.conf`; es normal porque el ConfigMap se monta como solo lectura.
- PostgreSQL persiste en `artemiz-pg-pvc`. Si el PVC queda en `Pending`,
  revisa que el cluster tenga una StorageClass por defecto.
- La base de datos local `artemiz_db` no se usa ni se modifica: el cluster crea
  su propia base en el PVC.
- En `NODE_ENV=production` el backend no imprime los codigos de recuperacion en
  los logs; configura SMTP para recibirlos por correo.
