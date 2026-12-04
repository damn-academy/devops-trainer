# Lesson 2: schema limits, enum, required, CEL rules with self and oldSelf, defaults.
#file website-crd.yaml
#file big.yaml
#file gold.yaml
#file empty.yaml
#file https.yaml
#file shop.yaml
kubectl apply -f website-crd.yaml
kubectl wait --for=condition=Established crd/websites.web.example.com --timeout=30s
kubectl apply -f big.yaml
kubectl apply -f gold.yaml
kubectl apply -f empty.yaml
kubectl apply -f https.yaml
kubectl apply -f shop.yaml
kubectl get ws shop -o jsonpath={.spec}
kubectl patch ws shop --type=merge -p '{"spec":{"domain":"store.example.com"}}'
kubectl patch ws shop --type=merge -p '{"spec":{"tls":false,"domain":null}}'
kubectl patch ws shop --type=merge -p '{"spec":{"tls":false}}'
kubectl get ws shop -o jsonpath={.spec}
kubectl explain website.spec
