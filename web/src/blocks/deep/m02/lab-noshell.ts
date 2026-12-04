// Practice lesson of module 2: «Отладка без оболочки» (module-02/text-2.ru.md,
// «Практика модуля и лабораторные»). The condition states the result, not the
// steps; the check reads the node. `lab-pods vault-agent` starts the pod with
// UPSTREAM from the ConfigMap vault-agent-config and then puts a new address
// into the ConfigMap: the pod spec shows only the reference, the ConfigMap the
// new address, and the process keeps the old one, readable only from its own
// /proc/<pid>/environ.

import { bi } from '../../../core/i18n';
import { out } from '../lab';
import { lab, practiceLesson } from '../practice';
import { API_SETUP, kubeLab, nodeMachine, podNamed, podsProbe, restarts, type DeepGoal } from './node';
import { M, src } from './sources';

/** The address the process started with. */
export const VAULT_UPSTREAM = 'http://10.20.0.13:8201';
/** The address `lab-pods vault-agent` puts into the ConfigMap after the start. */
export const VAULT_NEW = 'http://10.20.0.31:8201';
export const VAULT_FILE = '/var/run/agent.lock';

const debugNotesProbe = { id: 'debugtxt', on: 'node', cmd: 'cat /root/debug.txt 2>/dev/null; true' };

export const HW_NOSHELL_TASKS: DeepGoal[] = [
  {
    id: 'answer',
    prompt: bi(
      `Под \`vault-agent\` работает из образа, в котором нет ничего, кроме одного исполняемого файла. Не перезапуская под и не меняя его описание, узнайте, с каким значением переменной \`UPSTREAM\` работает процесс приложения и какой файл приложение держит открытым в каталоге \`/var/run\`. Запишите оба ответа в \`/root/debug.txt\`. Работайте так, как работали бы с узлом, на который у вас нет входа: через \`kubectl\`.`,
      `The pod \`vault-agent\` runs from an image with nothing but one executable. Without restarting the pod or changing its spec, find the value of the \`UPSTREAM\` variable the application’s process works with, and which file the application holds open under \`/var/run\`. Write both answers into \`/root/debug.txt\`. Work as you would with a node you cannot log in to: through \`kubectl\`.`,
    ),
    reads: ['pods', 'debugtxt'],
    check: {
      when: (f) => {
        const p = podNamed(f, 'vault-agent');
        const txt = out(f, 'debugtxt');
        return (p?.spec?.ephemeralContainers ?? []).length > 0 && restarts(p, 'agent') === 0 && txt.includes(VAULT_UPSTREAM) && !txt.includes(VAULT_NEW) && txt.includes(VAULT_FILE);
      },
      fail: [
        { if: (f) => restarts(podNamed(f, 'vault-agent'), 'agent') > 0, say: bi('Приложение перезапускалось, а по условию его трогать нельзя. Пересоздайте под командой `lab-pods vault-agent` и начните заново.', 'The application restarted, and the task says not to touch it. Recreate the pod with `lab-pods vault-agent` and start over.') },
        { if: (f) => (podNamed(f, 'vault-agent')?.spec?.ephemeralContainers ?? []).length === 0, say: bi('В поде пока нет отладочного контейнера.', 'The pod has no debugging container yet.') },
        { if: (f) => out(f, 'debugtxt').includes(VAULT_NEW), say: bi('В `/root/debug.txt` записан адрес из ConfigMap, а процесс запущен с прежним значением.', '`/root/debug.txt` holds the address from the ConfigMap, while the process was started with the earlier value.') },
        { if: () => true, say: bi('В `/root/debug.txt` нет верного значения переменной или пути к файлу.', '`/root/debug.txt` does not hold the right variable value or file path.') },
      ],
    },
    hints: {
      H1: bi('Значение из ConfigMap kubelet подставляет в переменную окружения один раз, при создании контейнера, поэтому ни описание пода, ни сам ConfigMap не покажут, с каким адресом работает процесс. Нужен отладочный контейнер, который видит процессы приложения.', 'The kubelet puts a ConfigMap value into an environment variable once, when it creates the container, so neither the pod spec nor the ConfigMap shows the address the process works with. You need a debugging container that sees the application’s processes.'),
      H2: bi('Переменные процесса лежат в `/proc/<номер>/environ`, открытые файлы — в `/proc/<номер>/fd`.', 'A process’s variables are in `/proc/<number>/environ`, its open files in `/proc/<number>/fd`.'),
    },
    explain: bi(
      'Описание пода показывает только ссылку `configMapKeyRef`, а ConfigMap уже хранит новый адрес. Процесс же работает с окружением, которое получил при запуске, и прочитать его можно только в `/proc/1/environ` самого процесса, из отладочного контейнера с флагом `--target`.',
      'The pod spec shows only the `configMapKeyRef` reference, and the ConfigMap already holds the new address. The process, however, works with the environment it got at start, and you can read it only in the process’s own `/proc/1/environ`, from a debugging container with `--target`.',
    ),
  },
];

export const HW_NOSHELL_LAB = kubeLab({
  id: 'm02.lab-noshell',
  machines: [nodeMachine(bi('узел node-1 с control planeм и подом vault-agent', 'node node-1 with the control plane and the pod vault-agent'), [...API_SETUP, 'lab-pods vault-agent >/dev/null 2>&1; true'])],
  probes: [podsProbe, debugNotesProbe],
  tasks: HW_NOSHELL_TASKS,
});

const STORY = bi(
  'Приложение в поде `vault-agent` берёт адрес своего сервера из переменной окружения, а переменная получает значение из ConfigMap `vault-agent-config`. Система выкладки подставила туда неверный адрес, потом исправила ConfigMap, но приложение по-прежнему отправляет запросы не туда. В образе нет оболочки, а перезапускать под нельзя.',
  'The application in the pod `vault-agent` takes its server address from an environment variable, and the variable gets its value from the ConfigMap `vault-agent-config`. The deployment system put a wrong address there, then fixed the ConfigMap, but the application still sends requests to the wrong place. The image has no shell, and the pod must not be restarted.',
);

export const hwNoshell = practiceLesson({
  id: 'deep.m02.lab-noshell',
  title: bi('Лабораторная: отладка без оболочки', 'Lab: debugging without a shell'),
  summary: STORY,
  intro: STORY,
  minutes: 30,
  theory: { slug: 'pod-debug', title: bi('Отладка пода: события, журналы и ephemeral-контейнер', 'Debugging a pod: events, logs and an ephemeral container') },
  sources: src([M.ephemeral, M.debugPod], [M.ephemeral, M.debugPod]),
  sections: [lab('lab', HW_NOSHELL_LAB)],
});
