# Exam cards on the CRD: printer columns, categories, short names.
#file crd-domain.yaml
#file sites.yaml
kubectl apply -f crd-domain.yaml
kubectl wait --for=condition=Established crd/websites.web.example.com --timeout=30s
kubectl apply -f sites.yaml
kubectl get websites
kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/additionalPrinterColumns","value":[{"name":"Replicas","type":"integer","jsonPath":".spec.replicas"}]}]'
sleep 2
kubectl get websites
kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/versions/0/additionalPrinterColumns/-","value":{"name":"Domain","type":"string","jsonPath":".spec.domain","priority":1}}]'
sleep 2
kubectl get websites
kubectl get websites -o wide
kubectl get all
kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/names/categories","value":["all"]}]'
sleep 2
kubectl get all
kubectl get site
kubectl patch crd websites.web.example.com --type=json -p '[{"op":"add","path":"/spec/names/shortNames/-","value":"site"}]'
sleep 2
kubectl get site
