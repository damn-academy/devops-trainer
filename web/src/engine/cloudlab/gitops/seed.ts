// The duckeats repository as the platform team hands it over: plain
// manifests and a kustomization. hpa.yaml is commented out; in the autoscaling
// part the learners enable it, list it in kustomization.yaml and drop the fixed
// replica count from the Deployment so that the HPA owns it.

export const DUCKEATS_IMAGE = 'ghcr.io/damn-academy/duckeats:1.0';

export const DUCKEATS_FILES: Record<string, string> = {
  'README.md': `# duckeats

Manifests of the DuckEats order service. Flux applies this directory to the
cluster; change the app by committing here, not with kubectl.

- namespace.yaml: the duckeats namespace
- deployment.yaml: the web app (reads DATABASE_URL from the orders-db-app secret)
- service.yaml: the duckeats Service on port 80
- hpa.yaml: the autoscaler, disabled until you turn it on
`,
  'kustomization.yaml': `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - namespace.yaml
  - deployment.yaml
  - service.yaml
  # - hpa.yaml
`,
  'namespace.yaml': `apiVersion: v1
kind: Namespace
metadata:
  name: duckeats
`,
  'deployment.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: duckeats
  namespace: duckeats
  labels:
    app: duckeats
spec:
  # Delete this line when the HPA takes over the replica count.
  replicas: 2
  selector:
    matchLabels:
      app: duckeats
  template:
    metadata:
      labels:
        app: duckeats
    spec:
      # Keep the copies of the app on different nodes, so that losing one
      # node is less likely to take the whole app down.
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: kubernetes.io/hostname
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              app: duckeats
      containers:
        - name: web
          image: ${DUCKEATS_IMAGE}
          ports:
            - name: http
              containerPort: 8080
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: orders-db-app
                  key: uri
          resources:
            requests:
              cpu: 300m
              memory: 64Mi
            limits:
              cpu: 600m
              memory: 128Mi
          readinessProbe:
            httpGet:
              path: /healthz
              port: http
            periodSeconds: 5
            failureThreshold: 3
          livenessProbe:
            httpGet:
              path: /healthz
              port: http
            periodSeconds: 10
            failureThreshold: 6
`,
  'service.yaml': `apiVersion: v1
kind: Service
metadata:
  name: duckeats
  namespace: duckeats
  labels:
    app: duckeats
spec:
  selector:
    app: duckeats
  ports:
    - name: http
      port: 80
      targetPort: http
`,
  'hpa.yaml': `## To turn it on: uncomment this file (sed -i 's/^# //' hpa.yaml), add hpa.yaml to
## the resources in kustomization.yaml and delete "replicas: 2" from
## deployment.yaml, so that Flux stops resetting the replica count the
## autoscaler chooses.
# apiVersion: autoscaling/v2
# kind: HorizontalPodAutoscaler
# metadata:
#   name: duckeats
#   namespace: duckeats
# spec:
#   scaleTargetRef:
#     apiVersion: apps/v1
#     kind: Deployment
#     name: duckeats
#   minReplicas: 2
#   maxReplicas: 20
#   metrics:
#     - type: Resource
#       resource:
#         name: cpu
#         target:
#           type: Utilization
#           averageUtilization: 50
#   behavior:
#     scaleDown:
#       stabilizationWindowSeconds: 30
`,
};
