# lab-kube: настоящий узел Kubernetes в браузере

Здесь лежит гостевая часть профиля v86 `lab-kube`, на котором работает модуль 2 курса Kubernetes Deep Dive («От контейнера к поду: kubelet и жизнь пода»). Машина — Alpine 3.24 для x86 с containerd, crun, kubelet, crictl и модулями CNI; etcd и kube-apiserver запускаются, только когда их просит урок. Всё работает из собственных файлов машины, без реестра образов и без сети.

Скрипт `build-lab-image.mjs` (функция `kubeOverlay`) раскладывает эти файлы по образу:

| Файл | Где в образе | Что делает |
|---|---|---|
| `lab-kube.initd` | `/etc/init.d/lab-kube` | служба загрузки, запускает подготовку узла |
| `setup.sh` | `/usr/libexec/dt/lab-kube-setup` | включает контроллеры cgroup v2, монтирует tmpfs в `/run`, `/var/lib/containerd` и `/var/lib/kubelet` (overlayfs не работает поверх 9p), делает корень разделяемым, запускает containerd, собирает образы и запускает kubelet без API-сервера; повторный запуск ничего не меняет, поэтому каждая лабораторная вызывает его первым |
| `kubelet-start` | `/usr/libexec/dt/lab-kube/kubelet-start` | запускает или перезапускает kubelet под именем `node-1`, с настройками подключения к API-серверу, если они есть |
| `images` | `/usr/libexec/dt/lab-kube/images` | собирает вручную три образа OCI и загружает их в containerd: `busybox:1.37` (статический BusyBox), `localhost/pause:lab` (catatonit под именем `/pause`) и `lab/noshell:1` (единственный файл `/server`) |
| `containerd.toml`, `10-lab.conflist`, `99-loopback.conf`, `crictl.yaml`, `kubelet.yaml` | `/usr/libexec/dt/lab-kube/` | настройки, которые подготовка копирует на место |
| `noshell/server.c`, `noshell/server.i386`, `noshell/server.amd64`, `noshell/server.arm64` | `/usr/libexec/dt/lab-kube/noshell-server` | приложение образа без оболочки: держит открытым `/var/run/agent.lock`, печатает `$UPSTREAM` и завершается с кодом 0 по TERM; собрано статически для i386 (`gcc -static -Os`), а для серверной лаборатории ещё для amd64 и arm64 (`zig cc`, команды записаны в `server.c`) |
| `lab-api` | `/usr/local/bin/lab-api` | `up` запускает etcd и kube-apiserver и регистрирует узел, `down` возвращает kubelet к работе без API-сервера |
| `lab-pods` | `/usr/local/bin/lab-pods` | создаёт поды урока 5 (`quiet`), лабораторных (`vault-agent`, `logger`) и экзамена модуля (`exam`) |
| `lab-break` | `/usr/local/bin/lab-break` | `pods`: четыре неисправных пода для лабораторной 2 |

Те же файлы работают и вне браузера. Серверная лаборатория (`tools/server-lab`, `kit.go`) раздаёт их по адресу `/agent/kit/lab-kube/` вместе со сценарием установки: виртуальная машина Alpine в пространстве запускает его из cloud-init, а зарегистрированный сервер Alpine компании получает его от страницы перед подготовкой урока. Сценарий ставит те же пакеты, раскладывает файлы по тем же путям, берёт двоичный файл `noshell` под архитектуру машины, переключает OpenRC на cgroup v2 и запускает `lab-kube`, а для лабораторий с API-сервером ещё и `lab-kube-api`. `images` собирает образы под архитектуру самой машины, поэтому узел одинаков на i386, amd64 и arm64.

В управляющем слое нет планировщика и диспетчера контроллеров: в подах уроков записано `nodeName: node-1`, а модуль допуска ServiceAccount выключен. Etcd на i386 запускается только с `ETCD_UNSUPPORTED_ARCH=386`, а kube-apiserver обращается к kubelet по внутреннему адресу узла.

Эталонные решения всех лабораторных модуля лежат в `tests/deep-sol-m02.ts`: тест `tests/deep-reallab-v86.test.ts` вводит их в эмулятор в CI, а `tests/deep-m02-reference.test.ts` выполняет их на любом узле, подготовленном так же, и применяет к результату проверку каждого задания.

## Лицензия

Apache 2.0, как и весь репозиторий.
