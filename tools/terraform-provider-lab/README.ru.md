# terraform-provider-lab

[English](README.md) · Русский

terraform-provider-lab — провайдер Terraform и OpenTofu для облака во вкладке DevOps Trainer (`api.cloud.lab`). Его контракт задан в [`web/src/engine/cloud/openapi.yaml`](../../web/src/engine/cloud/openapi.yaml), а само облако описано в [`web/src/engine/cloud`](../../web/src/engine/cloud/README.ru.md). Каждый `lab_vm` — это настоящая Linux-машина, которую v86 эмулирует прямо во вкладке браузера. С этим провайдером уроки IaC учат описывать в коде сети, машины, балансировщики, DNS и бакеты и применять описание командой `tofu apply` к облаку, которое живёт на странице, так что ученику не нужен аккаунт у настоящего облачного провайдера. Провайдер установлен в образ лаборатории, поэтому `tofu init` работает там без интернета.

## Что умеет

| Ресурс | Что важно знать |
|---|---|
| `lab_network`, `lab_subnet` | сеть — это один VLAN на коммутаторе лаборатории |
| `lab_security_group` | правила `rules` меняются на работающих машинах без пересоздания |
| `lab_ssh_key` | ключи для `lab_vm.ssh_key_ids` |
| `lab_vm` | создание запускает машину, и apply ждёт, пока гостевая система загрузится |
| `lab_disk` | пустой диск, который подключается через `lab_vm.disk_ids` |
| `lab_lb` | балансировщик HTTP с виртуальным адресом |
| `lab_dns_zone`, `lab_dns_record` | зоны внутри `.lab` |
| `lab_bucket`, `lab_object` | хранилище, совместимое с S3, по адресу `s3.cloud.lab` |

Источники данных: `lab_images`, `lab_flavors`, `lab_network`, `lab_subnet`.

Каждый ресурс можно импортировать командой `tofu import` по идентификатору или по имени. Запись DNS импортируется как `<зона>/<запись>`, объект — как `<бакет>/<ключ>`. При чтении провайдер заново берёт из API все атрибуты, поэтому правки, сделанные в панели «Облако», видны в следующем плане как расхождение. Ресурс, удалённый в обход Terraform, план создаёт заново, а объект, у которого изменился ETag, план обновляет.

Провайдер умеет только то, что умеет API облака, поэтому на него распространяются ограничения облака: число машин ограничено памятью вкладки и квотами проекта, балансировщики работают только с HTTP, а в объектном хранилище нет составной загрузки. До облака провайдер дотягивается только там, где доступен `api.cloud.lab`: на машинах вкладки или на рабочей станции через мост, подобный тому, что использует описанный ниже тест.

## Как устроено

`main.go` запускает провайдер функцией `providerserver.Serve` из Terraform Plugin Framework под адресом `registry.opentofu.org/lab/lab`. Версия задаётся при сборке флагом `-X main.version=...`, а флаг `-debug` запускает провайдер для отладчика и печатает `TF_REATTACH_PROVIDERS`. Код лежит в `internal/lab`:

- `provider.go` читает настройки и регистрирует ресурсы и источники данных;
- `client.go` — клиент HTTP для API и для S3, включая долгий опрос операций;
- `common.go` содержит общие части схем (метки) и вспомогательные функции;
- `res_network.go` (сети, подсети, SSH-ключи), `res_security_group.go`, `res_vm.go` (машины и диски), `res_lb.go`, `res_dns.go` и `res_bucket.go` (бакеты и объекты) описывают ресурсы, а `data.go` — источники данных.

На медленные изменения API возвращает операцию, и провайдер ждёт её завершения запросом `GET /v1/operations/{id}?wait=30`. Одна операция может длиться до `operation_timeout` секунд (по умолчанию 900), а у каждого запроса HTTP таймаут 75 секунд, чтобы долгому опросу хватало времени.

### Настройка

```hcl
provider "lab" {
  # endpoint          = "http://api.cloud.lab/v1"   # LAB_ENDPOINT
  # s3_endpoint       = "http://s3.cloud.lab"       # LAB_S3_ENDPOINT
  # token             = "..."                       # LAB_TOKEN, секрет ключа доступа
  # project           = "default"                   # LAB_PROJECT
  # operation_timeout = 900                         # секунды на одну медленную операцию
}
```

Без токена провайдер не работает. Токен — это секрет ключа доступа: панель «Облако» на странице показывает секрет первого ключа проекта `default`, а ещё страница может записать его в `/etc/dt/cloud.env`, который на машинах лаборатории читает `/etc/profile.d/lab-cloud.sh`.

### В образе лаборатории

Сборщик образа `web/scripts/build-lab-image.mjs` (через `web/scripts/iac.mjs`) сам пересобирает провайдер, если исходники новее двоичного файла. Готовый файл он кладёт в локальное зеркало провайдеров образа по пути `/usr/share/terraform/plugins/registry.opentofu.org/lab/lab/0.1.0/linux_386/`, а такую же копию — под `registry.terraform.io`. Кроме того, он записывает `~/.tofurc` и `~/.terraformrc` для `root` и `learner`, чтобы `tofu init` работал без интернета, и кладёт пример конфигурации в `/usr/share/doc/lab-cloud/examples/vm/`.

## Как запустить отдельно

Облако и рабочая станция с OpenTofu и этим провайдером есть на странице песочницы <https://damn.academy/#/sandbox/cloud>. На машине лаборатории достаточно такой конфигурации:

```hcl
terraform {
  required_providers {
    lab = { source = "lab/lab", version = "~> 0.1" }
  }
}

provider "lab" {}

data "lab_images" "all" {}

resource "lab_vm" "web" {
  name   = "web-1"
  flavor = "lab.small"
  image  = data.lab_images.all.names[0]
}
```

```bash
export LAB_TOKEN=<секрет из панели «Облако»>
tofu init && tofu apply
```

Сборка для машин лаборатории (linux/386):

```bash
CGO_ENABLED=0 GOOS=linux GOARCH=386 go build -trimpath -ldflags "-s -w -X main.version=0.1.0" \
  -o dist/linux_386/terraform-provider-lab_v0.1.0 .
```

Для своего компьютера провайдер собирается командой `go build -o terraform-provider-lab .`. Чтобы пользоваться им с рабочей станции, направьте `LAB_ENDPOINT` и `LAB_S3_ENDPOINT` на мост HTTP к облаку и положите двоичный файл в локальное зеркало провайдеров, как это делает `web/tests/terraform-provider-lab.test.ts`.

## Тесты

```bash
cd web
TF_LAB=1 npx vitest run tests/terraform-provider-lab.test.ts   # OpenTofu на компьютере против API облака (поддельные машины)
V86_TF=1 npx vitest run tests/terraform-v86.test.ts --silent=false   # внутри v86, настоящая машина
```

Первый тест собирает провайдер для текущего компьютера с помощью Go, один раз скачивает OpenTofu (`web/scripts/fetch-tofu.mjs`) и проходит init, plan, apply, обнаружение расхождений, import и destroy, храня состояние в S3 вкладки. Второму нужны `npm run fetch:v86` и `npm run build:lab-image`; он создаёт машину, которая отвечает на ping и SSH. Собственных модульных тестов у модуля Go нет, но CI выполняет здесь `go vet ./...` и `go test ./...`, и это компилирует все пакеты.

## Как помочь проекту

Провайдер лежит в `tools/terraform-provider-lab`, а API, к которому он обращается, — в `web/src/engine/cloud`. Новый атрибут или ресурс сначала должен появиться в API и в `openapi.yaml`. Перед отправкой изменения здесь должны пройти `go vet ./...` и `go test ./...`, а запуск `TF_LAB=1 npx vitest run tests/terraform-provider-lab.test.ts` в папке `web` проверяет, что провайдер по-прежнему работает с OpenTofu. Общие правила собраны в [CONTRIBUTING.ru.md](../../CONTRIBUTING.ru.md).

## Лицензия

Apache License 2.0, текст в файле [LICENSE](../../LICENSE). Проект живёт в организации [damn-academy](https://github.com/damn-academy) на GitHub, и мы рады любому вкладу.
