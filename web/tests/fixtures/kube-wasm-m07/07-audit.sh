# Lesson deep.audit: the log book. `cluster audit` prints the trainer's view
# of the API server's audit log: changes and refusals, one JSON event per line.
kubectl create namespace shop
kubectl -n shop create configmap settings --from-literal=color=blue
kubectl -n shop create rolebinding bob-edit --clusterrole=edit --user=bob
kubectl -n shop create rolebinding carol-edit --clusterrole=edit --user=carol
kubectl -n shop delete configmap settings --as=bob
kubectl -n shop delete pod x --as=alice
#file replicas-limit-warn.yaml
kubectl apply -f replicas-limit-warn.yaml
sleep 2
kubectl -n shop create deployment big --image=trainer/web:1.0 --replicas=7
cluster audit
#audit
kubectl -n shop delete rolebinding bob-edit
