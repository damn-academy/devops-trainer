# Lesson 3: two served versions, the storage switch, storedVersions, reading in either version, deprecation.
#file crd-alpha.yaml
#file old.yaml
#file crd-v1.yaml
kubectl apply -f crd-alpha.yaml
kubectl wait --for=condition=Established crd/websites.web.example.com --timeout=30s
kubectl get crd websites.web.example.com -o jsonpath={.status.storedVersions}
kubectl api-resources --api-group=web.example.com
kubectl apply -f old.yaml
kubectl get websites.v1alpha1.web.example.com old -o jsonpath={.spec}
kubectl get websites.v1.web.example.com old -o jsonpath={.spec}
kubectl apply -f crd-v1.yaml
kubectl get crd websites.web.example.com -o jsonpath={.status.storedVersions}
kubectl get websites.v1alpha1.web.example.com old -o yaml
kubectl get websites.v1.web.example.com old -o jsonpath={.spec}
kubectl get websites
kubectl get website old -o jsonpath={.apiVersion}
kubectl label website old team=web
kubectl get websites.v1alpha1.web.example.com old -o jsonpath={.spec}
kubectl patch crd websites.web.example.com --type=json -p '[{"op":"replace","path":"/spec/versions/0/served","value":false}]'
sleep 2
kubectl get websites.v1alpha1.web.example.com old
kubectl get websites old -o jsonpath={.spec}
kubectl get crd websites.web.example.com -o jsonpath={.status.storedVersions}
