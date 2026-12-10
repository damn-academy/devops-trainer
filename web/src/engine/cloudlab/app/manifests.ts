// The manifests of DuckEats as they go into the lab's git repository: the
// Deployment and Service (step "app via GitOps") and the autoscaler (step
// "autoscaling"). Requests of 300m CPU against nodes of 2 CPU leave room for
// about six pods a node, so a big load makes the autoscaler ask for more pods
// than the cluster can place, and the rest stay Pending.

export const DEPLOYMENT = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: duckeats
  namespace: duckeats
  labels:
    app: duckeats
spec:
  replicas: 2
  selector:
    matchLabels:
      app: duckeats
  template:
    metadata:
      labels:
        app: duckeats
    spec:
      containers:
      - name: duckeats
        image: ghcr.io/damn-academy/duckeats:1.0.0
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
            memory: 128Mi
          limits:
            cpu: 600m
            memory: 256Mi
        readinessProbe:
          httpGet:
            path: /healthz
            port: http
`;

export const SERVICE = `apiVersion: v1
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
`;

/** With the autoscaler in git, the Deployment above should drop spec.replicas, or Flux and the autoscaler fight over it. */
export const HPA = `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: duckeats
  namespace: duckeats
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: duckeats
  minReplicas: 2
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 50
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 30
`;
