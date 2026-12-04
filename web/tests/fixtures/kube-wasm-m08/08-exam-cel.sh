# Exam cards on CEL: a rule across two fields of spec and a rule on one field.
#file website-crd.yaml
#file vip.yaml
#file outside.yaml
kubectl apply -f website-crd.yaml
kubectl wait --for=condition=Established crd/websites.web.example.com --timeout=30s
kubectl apply -f vip.yaml
kubectl delete website vip
kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/schema/openAPIV3Schema/properties/spec/x-kubernetes-validations/-","value":{"rule":"self.tier != \"premium\" || self.replicas >= 2","message":"premium sites need at least two replicas"}}]'
sleep 2
kubectl apply -f vip.yaml
kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/schema/openAPIV3Schema/properties/spec/properties/image/x-kubernetes-validations","value":[{"rule":"self.startsWith(\"registry.example.com/\")","message":"images must come from registry.example.com"}]}]'
sleep 2
kubectl apply -f outside.yaml
kubectl get websites
