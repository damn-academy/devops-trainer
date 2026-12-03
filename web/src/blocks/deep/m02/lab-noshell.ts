// Practice lesson of module 2: «Отладка без оболочки» (module-02/text-2.ru.md,
// «Практика модуля и лабораторные»). The condition states the result, not the
// steps; the check reads the node.

import { bi } from '../../../core/i18n';
import { out } from '../lab';
import { lab, practiceLesson } from '../practice';
import { API_SETUP, kubeLab, nodeMachine, podNamed, podsProbe, restarts, type DeepGoal } from './node';
import { M, src } from './sources';

export const VAULT_UPSTREAM = 'http://10.20.0.13:8201';
export const VAULT_FILE = '/var/run/agent.lock';

const debugNotesProbe = { id: 'debugtxt', on: 'node', cmd: 'cat /root/debug.txt 2>/dev/null; true' };

export const HW_NOSHELL_TASKS: DeepGoal[] = [
  {
    id: 'answer',
    prompt: bi(
      `Под \`vault-agent\` работает из образа, в котором нет ничего, кроме одного исполняемого файла. Не перезапуская под и не меняя его описание, узнайте значение переменной \`UPSTREAM\` в процессе приложения и какой файл приложение держит открытым в каталоге \`/var/run\`. Запишите оба ответа в \`/root/debug.txt\`.`,
      `The pod \`vault-agent\` runs from an image with nothing but one executable. Without restarting the pod or changing its spec, find the value of the \`UPSTREAM\` variable in the application’s process and which file the application holds open under \`/var/run\`. Write both answers into \`/root/debug.txt\`.`,
    ),
    reads: ['pods', 'debugtxt'],
    check: {
      when: (f) => {
        const p = podNamed(f, 'vault-agent');
        const txt = out(f, 'debugtxt');
        return (p?.spec?.ephemeralContainers ?? []).length > 0 && restarts(p, 'agent') === 0 && txt.includes(VAULT_UPSTREAM) && txt.includes(VAULT_FILE);
      },
      fail: [
        { if: (f) => restarts(podNamed(f, 'vault-agent'), 'agent') > 0, say: bi('Приложение перезапускалось, а по условию его трогать нельзя. Пересоздайте под командой `lab-pods vault-agent` и начните заново.', 'The application restarted, and the task says not to touch it. Recreate the pod with `lab-pods vault-agent` and start over.') },
        { if: (f) => (podNamed(f, 'vault-agent')?.spec?.ephemeralContainers ?? []).length === 0, say: bi('В поде пока нет отладочного контейнера.', 'The pod has no debugging container yet.') },
        { if: () => true, say: bi('В `/root/debug.txt` нет верного значения переменной или пути к файлу.', '`/root/debug.txt` does not hold the right variable value or file path.') },
      ],
    },
    hints: {
      H1: bi('Нужен отладочный контейнер, который видит процессы приложения.', 'You need a debugging container that sees the application’s processes.'),
      H2: bi('Переменные процесса лежат в `/proc/<номер>/environ`, открытые файлы — в `/proc/<номер>/fd`.', 'A process’s variables are in `/proc/<number>/environ`, its open files in `/proc/<number>/fd`.'),
    },
  },
];

export const HW_NOSHELL_LAB = kubeLab({
  id: 'm02.lab-noshell',
  machines: [nodeMachine(bi('узел node-1 с управляющим слоем и подом vault-agent', 'node node-1 with the control plane and the pod vault-agent'), [...API_SETUP, 'lab-pods vault-agent >/dev/null 2>&1; true'])],
  probes: [podsProbe, debugNotesProbe],
  tasks: HW_NOSHELL_TASKS,
});

export const hwNoshell = practiceLesson({
  id: 'deep.m02.lab-noshell',
  title: bi('Отладка без оболочки', 'Debugging without a shell'),
  summary: bi(
    'Приложение в поде `vault-agent` получило адрес своего сервера из переменной окружения, которую подставила система выкладки, и теперь отправляет запросы не туда. В образе нет оболочки, а перезапускать под нельзя.',
    'The application in the pod `vault-agent` got its server address from an environment variable set by the deployment system, and now sends requests to the wrong place. The image has no shell, and the pod must not be restarted.',
  ),
  intro: bi(
    'Приложение в поде `vault-agent` получило адрес своего сервера из переменной окружения, которую подставила система выкладки, и теперь отправляет запросы не туда. В образе нет оболочки, а перезапускать под нельзя.',
    'The application in the pod `vault-agent` got its server address from an environment variable set by the deployment system, and now sends requests to the wrong place. The image has no shell, and the pod must not be restarted.',
  ),
  minutes: 30,
  theory: { slug: 'pod-debug', title: bi('Отладка пода: события, журналы и ephemeral-контейнер', 'Debugging a pod: events, logs and an ephemeral container') },
  sources: src([M.ephemeral, M.debugPod], [M.ephemeral, M.debugPod]),
  sections: [lab('lab', HW_NOSHELL_LAB)],
});
