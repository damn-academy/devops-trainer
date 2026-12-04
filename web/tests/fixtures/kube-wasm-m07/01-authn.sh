# Lesson deep.authn: who the API server thinks you are.
kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true
kubectl config set-credentials stranger --token=not-a-real-token
kubectl config set-context stranger --cluster=tls --user=stranger
#file alice.key
#file alice-csr.yaml
kubectl auth whoami
kubectl --context=alice auth whoami
kubectl apply -f alice-csr.yaml
kubectl get csr
kubectl certificate approve alice
sleep 2
kubectl get csr
kubectl get csr alice -o jsonpath='{.status.certificate}' | base64 -d > alice.crt
kubectl config set-credentials alice --client-certificate=alice.crt --client-key=alice.key --embed-certs=true
kubectl config set-context alice --cluster=tls --user=alice
kubectl --context=alice auth whoami
kubectl --context=alice get pods
kubectl --context=stranger get pods
kubectl --context=stranger auth whoami
kubectl --as=alice --as-group=devs auth whoami
kubectl certificate deny alice
