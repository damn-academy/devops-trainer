# trainer-charts

[English](README.md) · Русский

Собственный репозиторий Helm курса, `training`, в виде настоящих чартов. Уроки Kubernetes ставят из него приложения после `helm repo add training https://charts.example.test`. В симуляторе этот репозиторий и его чарты изображает `web/src/engine/kube-lite/helm.ts`, а на сервере компании (в серверной лаборатории) работают эти чарты, которые раздаёт под тем же зарезервированным именем медиа-под пространства. Чарт отсюда создаёт те же объекты, что и отрисовка в симуляторе, поэтому одна и та же проверка оценивает релиз в обоих местах.

## Что здесь лежит

| Чарт | Версия | Объекты | Значения по умолчанию |
|---|---|---|---|
| `podinfo` | 1.0.0 | Service и Deployment с именем релиза | `replicaCount: 1`, `image: trainer/web:1.0`, `service: {port: 80, type: ClusterIP}`, `env: {}`, `resources: {}` |
| `nginx-web` | 1.0.0 | Service и Deployment | то же с `image: nginx:1.27` |
| `postgres-like` | 1.0.0 | безголовый Service и StatefulSet с заявкой `data` | `trainer/web:1.0` на порту 5432, `persistence: {enabled: true, size: 1Gi, storageClass: csi-hostpath-sc}` |

На каждом объекте стоят метки `app.kubernetes.io/name` (имя чарта) и `app.kubernetes.io/instance` (имя релиза), и поды выбираются по обеим. `values.schema.json` не пропускает отрицательное или дробное `replicaCount` и порт вне диапазона 1–65535, а без репозитория или тега образа отрисовка завершается ошибкой. Тег, переданный числом (`--set image.tag=2.0`), сохраняет десятичную точку.

## Как его раздают

`tools/server-lab/images/build.sh` упаковывает чарты с помощью Helm в образ `kuberoot-host` как каталог `/opt/dtlab-charts/charts.example.test` с файлом `index.yaml` (функция `training_charts`). Медиа-под пространства раздаёт этот каталог по HTTPS (`server-lab-agent --charts`), а шлюз направляет к нему машину `learner`: имя хоста указывает на медиа-под, а его центру сертификации машина доверяет. Хосты в зоне `.test` раздаются в каждом пространстве, с интернетом или без него.

## Как попробовать

```bash
helm lint tools/trainer-charts/*/
helm template shop tools/trainer-charts/podinfo --set replicaCount=2
```

## Лицензия

Apache License 2.0, текст в файле [LICENSE](../../LICENSE).
