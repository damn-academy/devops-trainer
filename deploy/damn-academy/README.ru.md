# damn.academy в своём Kubernetes

[English](README.md) · Русский

Этот Helm-чарт ставит всю платформу damn.academy в кластер компании, школы или отдельного человека одной командой и обновляет её другой. Он запускает сайт курса, сервис обратной связи, который собирает сообщения учеников, и, если его включить, серверную лабораторию, в которой учебные машины работают в том же кластере. Прогресс учеников, как и на damn.academy, хранится в их браузерах, поэтому обновление его не затрагивает.

## Что ставится

| Часть | Что это | Объекты Kubernetes |
|---|---|---|
| Сайт курса | `ghcr.io/damn-academy/site`: nginx с собранным курсом и машинами v86 | Deployment и Service `<release>-web`, ConfigMap `<release>-web` с `site-config.json` |
| Сервис обратной связи | `ghcr.io/damn-academy/feedback`: сообщения учеников, переписка и страница `/admin`, база SQLite | Deployment, Service и PersistentVolumeClaim `<release>-feedback`, Secret `<release>-feedback` с токеном администратора |
| Резервные копии (по желанию) | копии базы по расписанию в бакет S3 или на второй том | CronJob `<release>-feedback-backup` |
| Ingress | сайт на `https://<host>/`, сервис на `/api/feedback` и `/admin` | Ingress `<release>-web` и `<release>-feedback` |
| Серверная лаборатория (по желанию) | чарт [deploy/server-lab](../server-lab/README.ru.md) как зависимость; сайт сам подключает её `server-lab.json` | всё, что создаёт тот чарт |

Образы собраны для linux/amd64 и linux/arm64. Версия чарта и образов — это версия платформы.

## Установка

```sh
helm install academy oci://ghcr.io/damn-academy/charts/damn-academy \
  -n academy --create-namespace \
  --set host=academy.example.com \
  --set ingress.className=nginx \
  --set ingress.tlsSecret=academy-tls
```

Токен администратора для `https://academy.example.com/admin` (пользователь `token`):

```sh
kubectl -n academy get secret academy-feedback -o jsonpath='{.data.ADMIN_TOKEN}' | base64 -d
```

Все настройки описаны в [README.md](README.md) и в `values.yaml`.

## Обновление

| Где установлено | Команда |
|---|---|
| Kubernetes | `helm upgrade academy oci://ghcr.io/damn-academy/charts/damn-academy -n academy --reset-then-reuse-values` |
| Ноутбук ученика | `dtlab self-update` |
| Серверы компании в лаборатории | ничего: `server-lab-agent` обновляется сам после обновления шлюза; агент, установленный с выпуска 0.3.0, этого ещё не умеет, и его нужно один раз заменить вручную (см. ниже) |
| Закрытая сеть | `python3 mirror.py registry.corp.example/academy`, затем `helm upgrade … -f values-mirror.yaml` |

Агент научился обновляться сам после выпуска 0.3.0. Поэтому агент, скачанный со шлюза этого выпуска, после обновления продолжает работать, но остаётся прежней программой. На каждом сервере его нужно один раз заменить от root: скачать `curl -fo /usr/local/bin/server-lab-agent.new https://lab.example.com/agent/download/amd64` (`arm64` на серверах ARM), переместить файл командой `mv` на место агента и перезапустить службу агента. Дальше агент обновляется сам.

Ключ `--reset-then-reuse-values` (Helm 3.14 и новее) сохраняет ваши настройки, а всё остальное берёт из нового чарта. С привычным `--reuse-values` Helm оставил бы и значения по умолчанию из старого чарта: серверная лаборатория осталась бы на прежних образах, хотя Helm сообщил бы, что обновление прошло успешно.

При запуске сервис обратной связи применяет к базе новые миграции схемы, только вперёд, и перед этим сохраняет копию базы рядом с ней (`feedback.sqlite.before-v<N>`). Страница курса раз в день сверяет свою версию с последним выпуском платформы и сообщает в подвале, если вышел новый; на damn.academy и без сети она ничего не показывает, а `web.updateCheck=false` выключает проверку.

## Резервные копии

```sh
helm upgrade academy oci://ghcr.io/damn-academy/charts/damn-academy -n academy --reset-then-reuse-values \
  --set feedback.backup.enabled=true \
  --set feedback.backup.s3.bucket=academy-backups \
  --set feedback.backup.s3.endpoint=https://minio.example.com \
  --set feedback.backup.s3.existingSecret=academy-backup-s3 \
  --set feedback.backup.restoreWhenEmpty=true
```

Без `s3.bucket` копии пишутся на второй том. С `restoreWhenEmpty=true` сервис, запущенный на пустом томе, сначала восстанавливает самую свежую копию. Восстановление конкретной копии описано в [README.md](README.md#backups).

## Без интернета

```sh
helm pull oci://ghcr.io/damn-academy/charts/damn-academy --version 0.4.0 --untar
python3 damn-academy/scripts/mirror.py registry.corp.example/academy --chart damn-academy
helm install academy oci://registry.corp.example/academy/charts/damn-academy --version 0.4.0 \
  -n academy --create-namespace -f values-mirror.yaml --set host=academy.corp.example --set web.updateCheck=false
```

Скрипт берёт список образов из `values.yaml` чарта и его зависимостей, копирует их и сам чарт в реестр компании и пишет `values-mirror.yaml`.

## Лицензия

Apache License 2.0, см. [LICENSE](../../LICENSE).
