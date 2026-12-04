# Lesson deep.vap: the sieve.
kubectl create namespace shop
kubectl create namespace blog
#file replicas-limit.yaml
#file replicas-limit-warn.yaml
#file registry.yaml
#file registry-done.yaml
#file team-label.yaml
#file team-label-fixed.yaml
#file big.yaml
kubectl apply -f replicas-limit.yaml
sleep 2
kubectl get validatingadmissionpolicies
#loose replicas-limit\s+1\s+<unset>
kubectl get validatingadmissionpolicybindings
#loose replicas-limit-shop\s+replicas-limit\s+<unset>
kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7
kubectl apply -f big.yaml
kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7 --dry-run=server
kubectl -n blog create deployment big --image=trainer/web:1.0 --replicas=7
kubectl -n shop create deployment small --image=trainer/web:1.0 --replicas=2
kubectl -n shop patch deployment small -p '{"spec":{"replicas":8}}'
kubectl -n shop scale deployment small --replicas=9
kubectl apply -f replicas-limit-warn.yaml
sleep 2
kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7
kubectl apply -f registry.yaml
sleep 2
kubectl -n shop run hub --image=nginx:1.29
kubectl apply -f registry-done.yaml
sleep 2
kubectl -n shop run hub --image=nginx:1.29
kubectl -n shop run lab --image=registry.lab/web:1.0
kubectl apply -f team-label.yaml
sleep 2
kubectl -n shop create deployment nolabel --image=registry.lab/web:1.0
kubectl apply -f team-label-fixed.yaml
sleep 2
kubectl -n shop create deployment nolabel --image=registry.lab/web:1.0
