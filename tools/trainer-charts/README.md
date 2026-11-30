# trainer-charts

English · [Русский](README.ru.md)

The course's own Helm repository, `training`, as real charts. The Kubernetes lessons install from it with `helm repo add training https://charts.example.test`; in the simulator the repository and its charts are modelled by `web/src/engine/kube-lite/helm.ts`, and on the company's server (the server lab) they are these charts, served by the space's media pod under the same reserved host name. A chart here renders the same objects as the simulator's renderer, so one check judges a release on both.

## What it holds

| Chart | Version | Objects | Default values |
|---|---|---|---|
| `podinfo` | 1.0.0 | Service and Deployment named after the release | `replicaCount: 1`, `image: trainer/web:1.0`, `service: {port: 80, type: ClusterIP}`, `env: {}`, `resources: {}` |
| `nginx-web` | 1.0.0 | Service and Deployment | the same with `image: nginx:1.27` |
| `postgres-like` | 1.0.0 | headless Service and StatefulSet with a claim `data` | `trainer/web:1.0` on port 5432, `persistence: {enabled: true, size: 1Gi, storageClass: csi-hostpath-sc}` |

Every object carries `app.kubernetes.io/name` (the chart) and `app.kubernetes.io/instance` (the release), and pods are selected by both. `values.schema.json` refuses a negative or fractional `replicaCount` and a port outside 1–65535, and a missing image repository or tag fails the render. A tag given as a number (`--set image.tag=2.0`) keeps its decimal point.

## How it is served

`tools/server-lab/images/build.sh` packages the charts with Helm into the `kuberoot-host` image as `/opt/dtlab-charts/charts.example.test` with an `index.yaml` (`training_charts`). The media pod of a space serves that directory over HTTPS (`server-lab-agent --charts`), and the gateway points the space's `learner` machine at it: the host resolves to the media pod and its CA is trusted. Hosts under `.test` are served in every space, with or without internet.

## Trying it

```bash
helm lint tools/trainer-charts/*/
helm template shop tools/trainer-charts/podinfo --set replicaCount=2
```

## License

Apache License 2.0, see [LICENSE](../../LICENSE).
