# Exam cards on finalizers: namespaces held by objects whose operator is gone.
#file backup-crd.yaml
#file crd-domain.yaml
#file db.yaml
#file promo.yaml
kubectl apply -f backup-crd.yaml
kubectl apply -f crd-domain.yaml
kubectl wait --for=condition=Established crd/backups.ops.example.com crd/websites.web.example.com --timeout=30s
kubectl apply -f db.yaml
kubectl apply -f promo.yaml
kubectl delete namespace db --wait=false
kubectl delete namespace promo --wait=false
sleep 8
kubectl get namespace db -o jsonpath='{.status.conditions[?(@.type=="NamespaceFinalizersRemaining")].message}'
kubectl get namespace promo -o jsonpath='{.status.conditions[?(@.type=="NamespaceFinalizersRemaining")].message}'
kubectl -n db patch backup nightly --type=merge -p '{"metadata":{"finalizers":null}}'
kubectl -n promo patch website landing --type=merge -p '{"metadata":{"finalizers":null}}'
sleep 8
kubectl get namespace db
kubectl get namespace promo -o jsonpath='{.status.conditions[?(@.type=="NamespaceFinalizersRemaining")].message}'
kubectl -n promo patch website sale --type=merge -p '{"metadata":{"finalizers":null}}'
sleep 8
kubectl get namespace promo
