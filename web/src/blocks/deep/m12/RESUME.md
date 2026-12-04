# Модуль 12 (Наблюдаемость и автоскейлинг): состояние на 2026-12-03, пауза

Этот файл должен лежать в ~/projects/damn-academy/deep/module-12/RESUME.md; агент работал в изолированном worktree и не мог писать туда, поэтому файл в ветке feat/deep-m12.

## Состояние
Кода модуля нет. Неймспейсов на кластере воркшопов не создавалось. Сделано только чтение: BRIEF-COMMON, BRIEF-MODULE, STRUCTURE, COURSE-PLAN (раздел «Модуль 12»), устройство deep/ на main (там только модуль 1), состав PR #140 (m10, lab-deep) и #141 (m09, kube-lite), возможности kube-lite.

## Что уже есть в kube-lite (web/src/engine/kube-lite/addons.ts)
- metrics-server, kubectl top, контроллер HPA (только CPU averageUtilization, стабилизация уменьшения 5 мин без behavior), `cluster load DEPLOYMENT CPU`.
- Аддоны prometheus/node-exporter/kube-state-metrics: фиксированные цели, /api/v1/targets, /api/v1/alerts, query только `up`. ServiceMonitor нет, kubectl autoscale нет, VPA и resize нет.

## План (черновой)
1. Метрики и модель pull — lab-deep v86, по-настоящему: cpu.stat, memory.current, memory.events процесса в контрольной группе; маленький экспортёр (CGI под BusyBox httpd, записывается командами setup, без пересборки образа) отдаёт /metrics с именами как у cAdvisor; два опроса дают rate руками.
2. Prometheus в кластере, ServiceMonitor, эндпоинты kubelet/cAdvisor — kube-lite: CRD ServiceMonitor в аддоне prometheus, цели по селектору Service и имени порта, простые запросы.
3. Логи и трассировки, OpenTelemetry — kube-lite (logs --previous, -l --prefix) и живая модель трассы.
4. HPA — kube-lite: kubectl autoscale, behavior.scaleDown, память.
5. VPA и изменение ресурсов на месте — kube-lite (subresource resize, resizePolicy, условия PodResizePending/PodResizeInProgress, рекомендации VPA); порция в lab-deep: запись cpu.max без перезапуска процесса.
6. Cluster Autoscaler и Karpenter кратко — живая модель и вопросы.
Практика: lab-throttle (lab-deep), lab-hpa-broken и lab-servicemonitor (kube-lite); final и экзамен deep.exam.m12 с пулами.

## Следующий шаг
Посмотреть шаблон сим-лаборатории и экзамена в PR #134 (m04: shared.ts, setups.ts, exam.ts), проверить, как исполняются команды setup в lab-deep (пройдёт ли многострочный heredoc), затем расширять kube-lite (ServiceMonitor, autoscale, resize) и писать уроки в web/src/blocks/deep/m12/. Перед PR убрать этот файл из ветки.
