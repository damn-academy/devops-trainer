# Lesson deep.authn: a request that carries no credentials is system:anonymous.
# kubectl does not send such a request for a kubeconfig user without any credentials
# on an https cluster: it asks for a user name and a password first. A user with a
# user name and a password (basic authentication, which kube-apiserver no longer
# checks) sends a request the server cannot tie to anyone, so it is anonymous.
kubectl config set-cluster tls --server=https://127.0.0.1:6443 --insecure-skip-tls-verify=true
kubectl config set-credentials guest --username=guest --password=guest
kubectl config set-context guest --cluster=tls --user=guest
kubectl --context=guest auth whoami
kubectl --context=guest get pods
kubectl --context=guest auth can-i list pods
kubectl config set-credentials stranger --token=not-a-real-token
kubectl config set-context stranger --cluster=tls --user=stranger
kubectl --context=stranger auth whoami
