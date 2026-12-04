kubectl create namespace shop
#file images-by-digest.yaml
kubectl apply -f images-by-digest.yaml
sleep 2
kubectl get validatingadmissionpolicies
#loose images-by-digest\s+1\s+<unset>
kubectl get validatingadmissionpolicybindings
#loose images-by-digest-shop\s+images-by-digest\s+<unset>
kubectl -n shop run web --image=registry.lab/shop/web:1.4
kubectl -n shop run hub --image=nginx:1.29
kubectl -n shop run pinned --image=registry.lab/shop/web:1.4@sha256:22bc60ca54a319176d4818fe8dd2454fd0d32fe085fac9ee6f7755f2d27d44fb --dry-run=server
kubectl -n shop run bare --image=registry.lab/shop/web@sha256:22bc60ca54a319176d4818fe8dd2454fd0d32fe085fac9ee6f7755f2d27d44fb --dry-run=server
kubectl -n shop run other --image=docker.io/library/nginx@sha256:22bc60ca54a319176d4818fe8dd2454fd0d32fe085fac9ee6f7755f2d27d44fb --dry-run=server
kubectl -n default run web --image=registry.lab/shop/web:1.4 --dry-run=server
kubectl -n shop get pods
