# Lesson 1: a kind the cluster does not know, the CRD, discovery, pruning, explain.
#file crd.yaml
#file blog.yaml
#file typo.yaml
kubectl get websites
kubectl apply -f crd.yaml
kubectl wait --for=condition=Established crd/websites.web.example.com --timeout=30s
kubectl get crd
kubectl api-resources --api-group=web.example.com
kubectl apply -f blog.yaml
kubectl get websites
kubectl get ws blog -o jsonpath={.spec}
kubectl apply -f typo.yaml
kubectl apply -f typo.yaml --validate=false
kubectl get ws typo -o jsonpath={.spec}
kubectl explain website.spec
kubectl get crd websites.web.example.com -o jsonpath={.status.storedVersions}
