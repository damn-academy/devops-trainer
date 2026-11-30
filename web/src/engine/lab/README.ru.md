# Поставщики лабораторий

[English](README.md) · Русский

Урок или экзамен с машинами описывает, что ему нужно (машины с классом ОС, сети с адресами и портами коммутатора, дополнительные диски, кластер), но не говорит, на чём эти машины запустить. В этой папке лежит вторая половина такого договора: интерфейс поставщика, который реализует каждая среда, способная выполнить такое описание, и поставщик для самого браузера. Поэтому один и тот же урок может идти в эмуляторе во вкладке, в локальной лаборатории dtlab, в Kubernetes компании или на её собственных Linux-серверах, а его проверки читают одни и те же факты `dt.facts/v1`, где бы ни находились машины. Подробный замысел описан в [`design/13-lab-contract.ru.md`](../../../../design/13-lab-contract.ru.md).

## Что умеет

- `provider.ts` описывает типы. `LabProvider` содержит методы `supports(spec)` и `start(spec, { key, fresh?, progress? })`, второй из них возвращает сеанс `LabSession`, а `LabMachine` — это машина с командами от root (`exec`), фактами (`facts(scopes)`), терминалом, событиями `cmd.done` и, для экзаменов, необязательным методом `collect()`, который запускает сценарий сбора фактов, ничего не меняющий на машине.
- `ProviderId` называет четыре среды: `browser`, `dtlab`, `kubernetes` и `byo` (собственные серверы компании).
- `browser.ts` экспортирует `browserProvider`, который запускает машины описания как машины v86 на коммутаторе страницы. Машины Alpine загружают образ `lab-node`, машины класса `installer` — образ `lab-installer`, а адреса, MAC, шлюзы, порты, объём памяти и дополнительные диски берутся из описания. За пределы вкладки ничего не уходит.
- Браузерный сеанс сохраняет работу ученика между посещениями под ключом `lab-<key>-<machine>`, если не запрошен чистый запуск (как при попытке сдать экзамен). После подготовки каждой машины он делает её снимок, поэтому `reset()` возвращает машины к этому моменту.

Два вида описаний браузерный поставщик не принимает, и `supports()` объясняет причину. Это кластер Kubernetes из нескольких машин, который не помещается во вкладку, и машины Ubuntu, потому что во вкладке работает Alpine. Машину, которая загрузила установленную систему со своего диска, нельзя вернуть из снимка, поэтому в таком случае `reset()` ничего не сбрасывает и возвращает имя этой машины.

## Как устроено

Само описание — это тип `LabSpec` из `web/src/core/lab-spec.ts`. Там же находятся функции `specProblems()`, `needsVM()` и `wireSpec()` и адрес по умолчанию `10.0.0.<11+i>/24`, который браузер даёт машине с номером `i`, если урок адреса не указал. Описания уроков, появившиеся раньше этого типа (`RealLabProps`, `NetLabSpec`, `RealLab`), переводятся в него рядом с собственными типами в `web/src/blocks/linux/reallab/spec.ts`, `web/src/blocks/networks/reallab/spec.ts` и `web/src/app/real/spec.ts`.

Поставщики лежат там же, где код их среды:

| Поставщик | Файл | Среда |
|---|---|---|
| `browserProvider` | `browser.ts` (здесь) | машины v86 через `V86Lab` (`web/src/engine/v86/lab.ts`) |
| `dtlabProvider`, `dtlabSession` | [`../locallab/provider.ts`](../locallab/README.ru.md) | локальная лаборатория dtlab на компьютере ученика |
| `serverProvider('kubernetes' \| 'byo', signIn)` | [`../serverlab/provider.ts`](../serverlab/README.ru.md) | серверная лаборатория компании |

`browserProvider.start()` загружает `V86Lab` по требованию, создаёт по узлу на каждую машину описания, запускает их по очереди и сообщает виджету о ходе работы (`create`, `boot`, `setup`, `ready`) для строки состояния. Новая машина выполняет строки `setup` из описания от root, а машина, восстановленная из сохранённого состояния, их пропускает. `dispose()` сохраняет состояние и освобождает эмуляторы, а `destroy()` освобождает их без сохранения.

Факты везде собирают одни и те же сценарии, `factsScript` и `labFactsScript` из `web/src/engine/v86`, поэтому цель урока никогда не знает, какая среда ответила. Лаборатории запускают виджеты `web/src/blocks/linux/reallab/widget.ts` и `web/src/blocks/networks/reallab/widget.ts`: они получают описание и поставщика и не выясняют, какой это поставщик. Панель экзамена `web/src/app/real/panel.ts` пользуется сеансом dtlab.

Файла `module.ts` в папке нет: это библиотека, которую импортируют блоки и страницы, а не модуль, который находит `web/src/core/registry.ts`. Контракты модулей описаны в [`web/CONTRACTS.md`](../../../CONTRACTS.md).

## Как запустить отдельно

Браузерный поставщик запускает тот же эмулятор v86, который отдельно показывает песочница с настоящим Linux: <https://damn.academy/#/sandbox/v86>. Локально курс с образом лаборатории запускается командами `npm ci`, `npm run fetch:v86`, `npm run build:lab-image` и `npm run dev` в папке `web`.

Чтобы запустить собственное описание из кода, передайте его поставщику:

```ts
import { browserProvider } from './browser';
import type { LabSpec } from '../../core/lab-spec';

const spec: LabSpec = {
  id: 'two-machines',
  machines: [
    { name: 'web', os: 'alpine', nics: [{ network: 'lan', address: '10.0.0.11/24' }], setup: ['rc-service nginx start'] },
    { name: 'client', os: 'alpine', nics: [{ network: 'lan', address: '10.0.0.12/24' }] },
  ],
  networks: [{ name: 'lan', cidr: '10.0.0.0/24' }],
};

const why = await browserProvider.supports(spec);
if (why !== true) throw new Error(why);
const session = await browserProvider.start(spec, { key: 'demo', progress: (p) => console.log(p.phase, p.machine) });
const web = session.machine('web');
console.log(await web.exec('ip -4 addr show eth0'));
await web.mountTerminal(document.querySelector('#term')!, { rows: 16 });
```

Новая среда становится доступна всем урокам, как только она реализует `LabProvider` и возвращает машины, которые собирают факты теми же сценариями.

## Тесты

- `web/tests/lab-spec.test.ts` проверяет, как уроки и экзамены переводятся в описания: машины Alpine получают адреса вкладки, лаборатории, которым мало контейнера, распознаются, порты доступа и магистральные порты сохраняются, а экзамены на Ubuntu превращаются в кластер kubeadm. Тест запускается вместе с `npm test`.
- `web/tests/serverlab.test.ts` и `web/src/engine/locallab/client.test.ts` проверяют серверную сторону интерфейса и сторону dtlab и тоже запускаются вместе с `npm test`.
- Машины браузерного поставщика проверяются на настоящем эмуляторе командой `V86_LAB=1 npx vitest run tests/v86-lab-integration.test.ts` и командой `npm run test:e2e:v86` (`web/e2e/real-lab.spec.ts`, включается переменной `E2E_V86=1`). Обеим сначала нужны `npm run fetch:v86` и `npm run build:lab-image`.

## Как помочь проекту

Интерфейс лежит в `web/src/engine/lab/provider.ts`, описание — в `web/src/core/lab-spec.ts`, а его копия на Go — в `tools/server-lab/spec.go`, поэтому описание нужно менять в обоих местах сразу. Перед отправкой изменения в `web` должны пройти `npm run typecheck` и `npm test`, а если менялась сторона Go, то и `go test ./...` в `tools/server-lab`. Общие правила собраны в [CONTRIBUTING.ru.md](../../../../CONTRIBUTING.ru.md).

## Лицензия

Apache License 2.0, текст в файле [LICENSE](../../../../LICENSE). Проект живёт в организации [damn-academy](https://github.com/damn-academy) на GitHub, и мы рады любому вкладу.
