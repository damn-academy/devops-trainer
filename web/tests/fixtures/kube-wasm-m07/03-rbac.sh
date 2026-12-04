# Lesson deep.rbac: what you may do.
kubectl create namespace shop
kubectl create namespace blog
kubectl -n shop create serviceaccount ci
kubectl -n shop get pods --as=alice
kubectl -n shop create role pod-reader --verb=get,list,watch --resource=pods
kubectl -n shop create rolebinding alice-reads --role=pod-reader --user=alice
kubectl auth can-i list pods -n shop --as=alice
kubectl auth can-i delete pods -n shop --as=alice
kubectl auth can-i list pods -n blog --as=alice
kubectl -n shop get pods --as=alice
kubectl -n shop delete pod x --as=alice
kubectl -n shop get role pod-reader -o yaml
#loose rules:\n- apiGroups:\n  - ""\n  resources:\n  - pods\n  verbs:\n  - get\n  - list\n  - watch
kubectl -n blog create rolebinding devs-view --clusterrole=view --group=devs
kubectl auth can-i list configmaps -n blog --as=bob --as-group=devs
kubectl auth can-i list configmaps -n shop --as=bob --as-group=devs
kubectl auth can-i get secrets -n blog --as=bob --as-group=devs
kubectl auth can-i --list -n blog --as=bob --as-group=devs
#loose configmaps\s+\[\]\s+\[\]\s+\[get list watch\]
kubectl -n shop create role deployer --verb=get,list,create,update,patch --resource=deployments
kubectl -n shop create rolebinding ci-deployer --role=deployer --serviceaccount=shop:ci
kubectl auth can-i create deployments -n shop --as=system:serviceaccount:shop:ci
kubectl auth can-i delete deployments -n shop --as=system:serviceaccount:shop:ci
kubectl auth can-i get secrets -n shop --as=system:serviceaccount:shop:ci
kubectl -n shop create role role-admin --verb=create,get,list --resource=roles,rolebindings
kubectl -n shop create rolebinding alice-roles --role=role-admin --user=alice
kubectl -n shop create role deleter --verb=delete --resource=pods --as=alice
kubectl -n shop create role reader2 --verb=get --resource=pods --as=alice
