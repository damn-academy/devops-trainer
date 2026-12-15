# Lab draft: c1.billing-vm — «Машина с программой расчёта счетов» / "A machine with the invoicing program"

Lesson: `cozystack-app-teams.lab-billing-vm` (module 8). Phase 2 turns this draft into code in `c1/labs/` against the engine's VM facts (stream E5).

Sources: `packages/apps/vm-disk` and `packages/apps/vm-instance` (values, README, `templates/vm.yaml`), `packages/system/vm-default-images/values.yaml` (16 images of 20Gi each, names such as `ubuntu-24.04`), `packages/system/kubevirt-instancetypes` (`u1.small`: 1 CPU, 2Gi), golden `07-vm.txt` (DataVolume, PVC, VM, VMI, launcher pod, `virtctl console` up to the login prompt), cloud-init cloud-config examples. Engine facts from E5: the guest is an Alpine Linux in v86 whatever image the disk names, cloud-init `users`, `write_files` and `runcmd` are applied at first boot, `lsblk` shows the system disk and each data disk with their ordered sizes, nginx is installed in the guest (BusyBox there has no `httpd`).

## Prepare

- Tenant `academy` (namespace `tenant-academy`), the learner acts as its `admin`.
- The default image collection in `cozy-public` (at least `ubuntu-24.04`).
- No VMDisk or VMInstance named `system`, `data` or `billing` in the tenant.
- Files in the editor: `disks.yaml` and `billing.yaml` (blanks below).

## Steps

### 1. Order two disks / Заказать два диска

RU. Программе расчёта счетов нужна машина с двумя дисками: на системном диске стоит Linux из коллекции образов, а на втором, пустом, будут лежать данные программы, чтобы систему можно было переустановить, не трогая их. Допишите `disks.yaml` и примените его.

EN. The invoicing program needs a machine with two disks: the system disk carries Linux from the image collection, and the second, empty one will hold the program's data, so that the system can be reinstalled without touching it. Complete `disks.yaml` and apply it.

Blank:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: system
  namespace: tenant-academy
spec:
  source:
    image:
      name: ___
  storage: ___
  storageClass: replicated
---
apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: data
  namespace: tenant-academy
spec:
  storage: ___
  storageClass: replicated
```

Goal `disks-ordered`: VMDisk `system` with `source.image.name: ubuntu-24.04` and `storage` of at least 20Gi, VMDisk `data` with no `source` and `storage: 3Gi`. Fact: the apps' specs.

### 2. Watch CDI fill the system disk / Проследить, как CDI наполняет диск

RU. Системный диск получает копию образа из коллекции, а пустой диск готов сразу. Следите за DataVolume обоих дисков, пока оба не станут `Succeeded`.

EN. The system disk gets a copy of the collection image, while the empty disk is ready at once. Watch the DataVolumes of both disks until both are `Succeeded`.

Goal `disks-ready`: both VMDisk apps Ready and WorkloadsReady, DataVolumes `vm-disk-system` and `vm-disk-data` in phase `Succeeded`, and the learner listed DataVolumes or PVCs at least once. Fact: app conditions, DataVolume status, command log.

### 3. Build the machine / Собрать машину

RU. Допишите `billing.yaml`: тип `u1.small`, сначала системный диск, потом диск данных, и описание cloud-init, которое создаёт пользователя `learner` с паролем, кладёт страницу `/srv/index.html` и оставляет отметку `/tmp/cloud-init-ran`. Примените файл и дождитесь, пока машина станет готовой.

EN. Complete `billing.yaml`: the type `u1.small`, the system disk first and the data disk second, and a cloud-init description that creates the user `learner` with a password, puts the page `/srv/index.html` in place and leaves the mark `/tmp/cloud-init-ran`. Apply the file and wait until the machine is ready.

Blank:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: billing
  namespace: tenant-academy
spec:
  runStrategy: Always
  instanceType: ___
  instanceProfile: ubuntu
  disks:
  - name: ___
    bus: virtio
  - name: ___
    bus: sata
  cloudInit: |
    #cloud-config
    users:
      - name: learner
        plain_text_passwd: lab-password
        lock_passwd: false
    write_files:
      - path: ___
        content: hello-from-billing
    runcmd:
      - [sh, -c, 'echo configured > /tmp/cloud-init-ran']
```

Goal `vm-ready`: VMInstance `billing` Ready and WorkloadsReady, VMI `vm-instance-billing` Running with instance type `u1.small` and two disks in the order `system`, `data`, cloud-init user-data that creates `learner` and writes `/srv/index.html`. Fact: app conditions, `vms` facts (disks, instanceType, cloud-init).

### 4. Log in through the serial console / Войти через последовательную консоль

RU. Откройте последовательную консоль машины командой `virtctl console vm-instance-billing`, войдите как `learner` и убедитесь, что cloud-init отработал: отметка и страница на месте.

EN. Open the machine's serial console with `virtctl console vm-instance-billing`, log in as `learner` and make sure cloud-init has run: the mark and the page are in place.

Goal `guest-login`: the learner logged in to the v86 guest as `learner` and read `/tmp/cloud-init-ran` (for example with `cat`). Fact: `vms` guest session (login user, commands run).

### 5. Find both disks / Найти оба диска

RU. Выведите блочные устройства гостевой системы и найдите среди них системный диск на 20 ГиБ и диск данных на 3 ГиБ.

EN. List the guest's block devices and find among them the 20 GiB system disk and the 3 GiB data disk.

Goal `disks-seen`: the learner ran `lsblk` (or `cat /proc/partitions`) in the guest, and the guest shows two disks with sizes 20Gi and 3Gi. Fact: guest commands and the guest's disk list.

### 6. Final goal: the web service on port 8080 / Итоговая цель: веб-сервис на порту 8080

RU. Без подсказки запустите в гостевой системе веб-сервер, который отдаёт каталог `/srv` на порту 8080, и проверьте его ответ изнутри машины.

EN. With no hint, start a web server in the guest that serves the folder `/srv` on port 8080, and check its answer from inside the machine.

Goal `service-listens`: a process in the guest listens on TCP 8080 and returns `hello-from-billing` for `/`, and the learner fetched it from inside the guest (`curl` or `wget` to `127.0.0.1:8080`). Fact: guest listeners and guest commands. Accept nginx with a config the learner wrote, `python3 -m http.server` if the image has Python, or any other server the guest has.

Open point for phase 2: the guest image has nginx but no BusyBox `httpd`. The lesson does not name a server; the hint after the first failed check should mention that nginx is installed and that it needs a config with `listen 8080` and `root /srv`.
