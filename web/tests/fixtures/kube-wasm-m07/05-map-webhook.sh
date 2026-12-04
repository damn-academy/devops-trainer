# Lesson deep.mutating: the stamp and the outside clerk.
kubectl create namespace shop
#file need-team.yaml
#file team-stamp.yaml
#file guard-webhook.yaml
kubectl apply -f need-team.yaml
sleep 2
kubectl -n shop run order --image=trainer/web:1.0
kubectl apply -f team-stamp.yaml
sleep 2
kubectl -n shop run order --image=trainer/web:1.0
kubectl -n shop get pod order --show-labels
#loose order\s.*run=order,team=shop
kubectl -n shop run other --image=trainer/web:1.0 --labels=team=blog --dry-run=server -o jsonpath='{.metadata.labels}'
kubectl get mutatingadmissionpolicies
#loose team-stamp
kubectl apply -f guard-webhook.yaml
sleep 2
kubectl -n shop create deployment web --image=trainer/web:1.0
kubectl -n shop run plain --image=trainer/web:1.0
kubectl get validatingwebhookconfigurations
#loose guard\s+1
kubectl patch validatingwebhookconfiguration guard --type=json -p '[{"op":"replace","path":"/webhooks/0/failurePolicy","value":"Ignore"}]'
sleep 2
kubectl -n shop create deployment web --image=trainer/web:1.0
