# Lesson deep.service-accounts: a pass for a program.
kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true
kubectl create namespace shop
kubectl -n shop get serviceaccounts
kubectl -n shop create token ci
kubectl -n shop create serviceaccount ci
kubectl -n shop get serviceaccounts
kubectl -n shop create token ci --duration=10m -o yaml
#loose ^apiVersion: authentication\.k8s\.io/v1\nkind: TokenRequest[\s\S]*expirationSeconds: 600[\s\S]*token: eyJ
kubectl config set-credentials ci --token=$(kubectl -n shop create token ci)
kubectl config set-context ci --cluster=tls --user=ci --namespace=shop
kubectl --context=ci auth whoami
kubectl --context=ci get pods
kubectl -n shop run app --image=trainer/web:1.0 --dry-run=server -o yaml
kubectl -n shop get pods
kubectl -n shop run app --image=trainer/web:1.0 --overrides='{"spec":{"serviceAccountName":"ghost"}}'
kubectl -n shop delete serviceaccount ci
sleep 12
kubectl --context=ci auth whoami
kubectl -n shop create serviceaccount ci
sleep 12
kubectl --context=ci auth whoami
