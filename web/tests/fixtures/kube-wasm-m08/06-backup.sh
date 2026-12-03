# Design lab: the Backup kind with required fields, limits, a default and two CEL rules.
#file backup-crd.yaml
#file nightly.yaml
#file bad-cron.yaml
#file bad-keep.yaml
kubectl apply -f backup-crd.yaml
kubectl wait --for=condition=Established crd/backups.ops.example.com --timeout=30s
kubectl apply -f nightly.yaml
kubectl get backup nightly -o jsonpath={.spec}
kubectl apply -f bad-cron.yaml
kubectl apply -f bad-keep.yaml
kubectl patch backup nightly --type=merge -p '{"spec":{"target":"blog-db"}}'
kubectl get backups
