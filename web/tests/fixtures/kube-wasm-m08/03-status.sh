# Lesson 2: the status subresource, generation, printer columns, kubectl wait and observedGeneration.
#file website-crd.yaml
#file shop.yaml
kubectl apply -f website-crd.yaml
kubectl wait --for=condition=Established crd/websites.web.example.com --timeout=30s
kubectl apply -f shop.yaml
kubectl get websites
kubectl patch ws shop --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True"}]}}'
kubectl get ws shop -o jsonpath={.status}
kubectl patch ws shop --subresource=status --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True"}]}}'
kubectl get websites
kubectl wait ws/shop --for=condition=Ready --timeout=10s
kubectl get ws shop -o jsonpath={.metadata.generation}
kubectl patch ws shop --type=merge -p '{"spec":{"replicas":2}}'
kubectl get ws shop -o jsonpath={.metadata.generation}
kubectl patch ws shop --subresource=status --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True","observedGeneration":1}]}}'
kubectl wait ws/shop --for=condition=Ready --timeout=3s
kubectl patch ws shop --subresource=status --type=merge -p '{"status":{"conditions":[{"type":"Ready","status":"True","observedGeneration":2}]}}'
kubectl wait ws/shop --for=condition=Ready --timeout=3s
kubectl label ws shop team=web
kubectl get ws shop -o jsonpath={.metadata.generation}
kubectl get websites -o wide
