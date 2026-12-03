# Lesson 3: the APIService objects of a CRD group, the storage version migration API.
#file crd-v1.yaml
kubectl apply -f crd-v1.yaml
kubectl wait --for=condition=Established crd/websites.web.example.com --timeout=30s
kubectl get apiservices v1.web.example.com
kubectl get apiservices
#loose v1\.web\.example\.com\s+Local\s+True
kubectl api-resources --api-group=storagemigration.k8s.io
