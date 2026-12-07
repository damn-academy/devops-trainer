# Lesson deep.pod-security: three levels.
kubectl create namespace secure
kubectl create namespace legacy
#file web.yaml
#file web-restricted.yaml
kubectl -n secure run before --image=trainer/web:1.0
kubectl label namespace secure pod-security.kubernetes.io/enforce=restricted
kubectl -n secure run web --image=trainer/web:1.0
kubectl apply -f web.yaml
kubectl apply -f web-restricted.yaml
kubectl -n secure create deployment api --image=trainer/web:1.0
sleep 4
kubectl -n secure get deployment api
#loose api\s+0/1\s+0\s+0
kubectl -n secure get events --field-selector=reason=FailedCreate
#loose FailedCreate\s+replicaset/api-[a-z0-9]+\s+Error creating: pods "api-[a-z0-9]+-[a-z0-9]+" is forbidden: violates PodSecurity "restricted:latest"
kubectl -n legacy run old --image=trainer/web:1.0
kubectl -n legacy run root --image=trainer/web:1.0 --overrides='{"spec":{"hostNetwork":true}}'
kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=restricted
kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=baseline
kubectl label namespace legacy pod-security.kubernetes.io/enforce=baseline pod-security.kubernetes.io/warn=restricted
kubectl -n legacy run another --image=trainer/web:1.0
kubectl -n legacy run priv --image=trainer/web:1.0 --overrides='{"spec":{"containers":[{"name":"priv","image":"trainer/web:1.0","securityContext":{"privileged":true}}]}}'
kubectl -n legacy run caps --image=trainer/web:1.0 --overrides='{"spec":{"containers":[{"name":"caps","image":"trainer/web:1.0","securityContext":{"capabilities":{"add":["NET_ADMIN"]}}}]}}'
kubectl -n legacy run host --image=trainer/web:1.0 --overrides='{"spec":{"hostPID":true}}'
kubectl get namespace legacy --show-labels
#loose pod-security\.kubernetes\.io/enforce=baseline,pod-security\.kubernetes\.io/warn=restricted
