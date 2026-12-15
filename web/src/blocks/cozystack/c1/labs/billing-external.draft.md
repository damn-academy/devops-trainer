# Lab draft: c1.billing-external — «Машина отвечает снаружи» / "The machine answers from outside"

Lesson: `cozystack-app-teams.lab-billing-external` (module 8). Phase 2 turns this draft into code in `c1/labs/` against the engine's VM and network facts (streams E5 and E2).

Sources: `packages/apps/vm-instance` (values `external`, `externalMethod` `PortList`/`WholeIP`, `externalPorts` default `[22]`; `templates/service.yaml`: Service `vm-instance-<name>`, type LoadBalancer when `external`, headless with `65535/TCP` otherwise, as in golden `07-vm.txt`), `packages/system/kubevirt/templates/kubevirt-cr.yaml` (`vmRolloutStrategy: LiveUpdate`), `packages/system/kubevirt-instancetypes` (`u1.small` 1 CPU 2Gi, `u1.medium` 1 CPU 4Gi), the KubeVirt user guide on rollout strategies and live migration. Engine facts from E5: the external address comes from the in-tab MetalLB pool, `curl` from the terminal reaches the guest's port through the Service, `u1.small` to `u1.medium` is applied live by a migration to a new `virt-launcher` pod, a reduction or a disk change sets `RestartRequired`.

## Prepare

- State of lab `c1.billing-vm`: VMInstance `billing` Running with disks `system` and `data`, user `learner`, `/srv/index.html` with `hello-from-billing`, and a web server listening on 8080 in the guest. If the tab has no saved state, the lab creates the machine and starts nginx on 8080 in the guest itself.
- The learner acts as `admin` of tenant `academy`.
- File in the editor: `billing.yaml`, the machine's manifest from the previous lab.

## Steps

### 1. Look at the machine's Service / Посмотреть Service машины

RU. Бухгалтерия будет открывать отчёты программы из другого офиса. Сначала посмотрите, какой Service платформа создала для машины `billing` и есть ли у него внешний адрес.

EN. Accounting will open the program's reports from another office. First look at the Service the platform created for the machine `billing` and whether it has an external address.

Goal `svc-seen`: the learner listed Services of `tenant-academy`, and `vm-instance-billing` is headless (`ClusterIP None`) at that moment. Fact: command log and Service state.

### 2. Open an external address / Открыть внешний адрес

RU. Допишите в `billing.yaml` внешний адрес с портом веб-сервиса, примените файл и дождитесь, пока Service получит адрес.

EN. Add to `billing.yaml` an external address with the web service's port, apply the file and wait until the Service gets an address.

Blank:

```yaml
spec:
  external: ___
  externalMethod: PortList
  externalPorts:
  - ___
```

Goal `external-on`: VMInstance `billing` has `external: true` and `externalPorts` containing 8080; Service `vm-instance-billing` is of type LoadBalancer with an address from the MetalLB pool and port 8080. Fact: app spec, `services` facts. The "Что вы увидели" block of the lesson says that the list `[8080]` replaced the default `[22]`; if the engine models it, an optional check shows that `curl` or `ssh` to port 22 of the external address is refused.

### 3. Call the machine from outside / Обратиться к машине снаружи

RU. Отправьте из терминала запрос на внешний адрес машины и порт 8080 и получите страницу, которую положил cloud-init.

EN. Send a request from the terminal to the machine's external address and port 8080 and get the page cloud-init put in place.

Goal `curl-external`: a `curl` from the terminal to the LoadBalancer address on port 8080 got HTTP 200 with `hello-from-billing`, answered by the guest of `billing`. Fact: `services` curl results (address, code, who answered).

### 4. Final goal: more memory without a restart / Итоговая цель: больше памяти без перезапуска

RU. Без подсказки добавьте машине `billing` памяти, сменив тип на `u1.medium`, и убедитесь, что изменение дошло до работающей машины без перезапуска: у VMI 4 ГиБ памяти, а условия RestartRequired нет.

EN. With no hint, give the machine `billing` more memory by changing its type to `u1.medium`, and make sure the change reached the running machine without a restart: the VMI has 4 GiB of memory and there is no RestartRequired condition.

Goal `type-live`: VMInstance `billing` has `instanceType: u1.medium`; VMI `vm-instance-billing` reports 4Gi of guest memory and moved to a new `virt-launcher` pod; the VM has no `RestartRequired` condition; the guest kept its boot id (no reboot); the learner read the VMI's memory or the VM's conditions at least once after the change. Fact: `vms` facts (instanceType on the VMI, memory, launcher pod, conditions, guest boot id) and command log.
