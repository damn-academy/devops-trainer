// Shared bits of the containers block: sources, terminal setups, doc refs.

import { bi } from '../../core/i18n';
import type { Check, DocRef, Facts, SourceLink, TerminalSetup } from '../../core/types';
import { parseBytes } from '../../engine/dsim/util';

export const wikiRu = (title: string): SourceLink => ({ title: `${title} — Википедия`, url: `https://ru.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` });

export const SRC = {
  whatIsContainer: { title: 'What is a container? — Docker Docs', url: 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/' },
  whatIsImage: { title: 'What is an image? — Docker Docs', url: 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/' },
  namespaces: { title: 'namespaces(7) — Linux manual page', url: 'https://man7.org/linux/man-pages/man7/namespaces.7.html' },
  pidNs: { title: 'pid_namespaces(7) — Linux manual page', url: 'https://man7.org/linux/man-pages/man7/pid_namespaces.7.html' },
  cgroups: { title: 'cgroups(7) — Linux manual page', url: 'https://man7.org/linux/man-pages/man7/cgroups.7.html' },
  capabilities: { title: 'capabilities(7) — Linux manual page', url: 'https://man7.org/linux/man-pages/man7/capabilities.7.html' },
  overlayfs: { title: 'Overlay Filesystem — The Linux Kernel documentation', url: 'https://docs.kernel.org/filesystems/overlayfs.html' },
  runtimeSpec: { title: 'OCI Runtime Specification', url: 'https://github.com/opencontainers/runtime-spec' },
  imageSpec: { title: 'OCI Image Format Specification', url: 'https://github.com/opencontainers/image-spec' },
  distSpec: { title: 'OCI Distribution Specification', url: 'https://github.com/opencontainers/distribution-spec/blob/main/spec.md' },
  kubevirt: { title: 'KubeVirt user guide', url: 'https://kubevirt.io/user-guide/' },
  cozystack: { title: 'Cozystack documentation', url: 'https://cozystack.io/docs/' },
  run: { title: 'docker container run — Docker Docs', url: 'https://docs.docker.com/reference/cli/docker/container/run/' },
  dockerfile: { title: 'Dockerfile reference — Docker Docs', url: 'https://docs.docker.com/reference/dockerfile/' },
  cache: { title: 'Docker build cache — Docker Docs', url: 'https://docs.docker.com/build/cache/' },
  multistage: { title: 'Multi-stage builds — Docker Docs', url: 'https://docs.docker.com/build/building/multi-stage/' },
  volumes: { title: 'Volumes — Docker Docs', url: 'https://docs.docker.com/engine/storage/volumes/' },
  bind: { title: 'Bind mounts — Docker Docs', url: 'https://docs.docker.com/engine/storage/bind-mounts/' },
  bridge: { title: 'Bridge network driver — Docker Docs', url: 'https://docs.docker.com/engine/network/drivers/bridge/' },
  logging: { title: 'Configure logging drivers — Docker Docs', url: 'https://docs.docker.com/engine/logging/configure/' },
  compose: { title: 'Docker Compose — Docker Docs', url: 'https://docs.docker.com/compose/' },
  startup: { title: 'Control startup order in Compose — Docker Docs', url: 'https://docs.docker.com/compose/how-tos/startup-order/' },
  composeSpec: { title: 'The Compose Specification', url: 'https://github.com/compose-spec/compose-spec/blob/main/spec.md' },
  security: { title: 'Docker Engine security — Docker Docs', url: 'https://docs.docker.com/engine/security/' },
  rootless: { title: 'Rootless mode — Docker Docs', url: 'https://docs.docker.com/engine/security/rootless/' },
  seccomp: { title: 'Seccomp security profiles for Docker — Docker Docs', url: 'https://docs.docker.com/engine/security/seccomp/' },
  lizrice: { title: 'Liz Rice — Containers From Scratch', url: 'https://github.com/lizrice/containers-from-scratch' },
  iximiuz: { title: 'iximiuz Labs — Container filesystem from scratch', url: 'https://labs.iximiuz.com/tutorials/container-filesystem-from-scratch' },
  tini: { title: 'tini — a tiny but valid init for containers', url: 'https://github.com/krallin/tini' },
  k8sRuContainers: { title: 'Контейнеры — Kubernetes (документация на русском)', url: 'https://kubernetes.io/ru/docs/concepts/containers/' },
  k8sRuImages: { title: 'Образы — Kubernetes (документация на русском)', url: 'https://kubernetes.io/ru/docs/concepts/containers/images/' },
  habrUnshare: { title: 'Хабр: контейнер своими руками через unshare и cgroups', url: 'https://habr.com/ru/articles/880354' },
  habrPivot: { title: 'Хабр: chroot против pivot_root', url: 'https://habr.com/ru/articles/880342' },
  habrOverlay: { title: 'Хабр: OverlayFS в Docker', url: 'https://habr.com/ru/post/701950' },
  habrManifest: { title: 'Хабр (OTUS): что внутри manifest.json образа', url: 'https://habr.com/ru/companies/otus/articles/859256' },
  habrCgroups: { title: 'Хабр: cgroups v1 и v2', url: 'https://habr.com/ru/articles/858780' },
} satisfies Record<string, SourceLink>;

export const RU = {
  vm: wikiRu('Виртуальная машина'),
  hypervisor: wikiRu('Гипервизор'),
  containerisation: wikiRu('Контейнеризация'),
  docker: wikiRu('Docker'),
  sha: wikiRu('SHA-2'),
  init: wikiRu('Init'),
  zombie: wikiRu('Процесс-зомби'),
  signal: wikiRu('Сигнал (Unix)'),
};

/** A machine with Docker and the usual images already pulled, real-time waits shortened. */
export const dockerHost = (extra: Partial<TerminalSetup> = {}, docker: Record<string, unknown> = {}): TerminalSetup => ({
  hostname: 'trainer',
  ...extra,
  ext: { docker: { pull: ['alpine:3.22', 'nginx:1.30-alpine'], ...docker }, ...(extra.ext ?? {}) },
});

export const help = (sub: string, anchor = 'OPTIONS', line?: string): DocRef => ({ page: `help/docker-${sub}`, anchor, line });
export const web = (path: string, anchor?: string, line?: string): DocRef => ({ page: `web/docs.docker.com/${path}`, anchor, line });

type LogContainer = { name: string; image: string; state: string; hostConfig: { logConfig: { type: string; config: Record<string, string> } } };
const logContainer = (f: Facts, name: string) => ((f.containers as LogContainer[] | undefined) ?? []).find((c) => c.name === name);
const ROTATING = ['json-file', 'local'];
const MiB10 = 10 * 1024 * 1024;

/**
 * "Run <name> so that its log takes at most three files of 10 MB." Reads the
 * log options the way Docker does: the size takes the units of
 * `docker run --memory` (10m, 10M, 10mb, 10MiB, 10240k all mean 10 MiB), the
 * json-file and local drivers both rotate, and a failure says what is missing
 * without naming the flag the learner is asked to find in the help.
 */
export function logRotationCheck(name: string, image: string): Check {
  const opts = (f: Facts) => logContainer(f, name)?.hostConfig.logConfig;
  const size = (f: Facts) => {
    const v = opts(f)?.config['max-size'];
    return v === undefined ? undefined : parseBytes(v);
  };
  const files = (f: Facts) => {
    const v = opts(f)?.config['max-file'];
    return v === undefined ? undefined : Number(v);
  };
  return {
    when: (f) => {
      const c = logContainer(f, name);
      return !!c && c.state === 'running' && ROTATING.includes(c.hostConfig.logConfig.type) && size(f) === MiB10 && files(f) === 3;
    },
    fail: [
      {
        if: (f) => !logContainer(f, name),
        say: bi(`Контейнера \`${name}\` сейчас нет. Запустите новый контейнер с именем \`${name}\` из образа \`${image}\` и добавьте к команде настройки журнала.`, `There is no \`${name}\` container now. Run a new container named \`${name}\` from the image \`${image}\` and add the log settings to the command.`),
      },
      {
        if: (f) => logContainer(f, name)?.state !== 'running',
        say: bi(`Контейнер \`${name}\` есть, но не работает, а журнал пишет только работающий контейнер. Запустите его командой \`docker start ${name}\`.`, `The \`${name}\` container exists but is not running, and only a running container writes a log. Start it with \`docker start ${name}\`.`),
      },
      {
        if: (f) => !ROTATING.includes(opts(f)?.type ?? ''),
        say: bi(`Журнал контейнера \`${name}\` пишет драйвер, который не хранит его в файлах контейнера, поэтому ограничить эти файлы нечем. Оставьте драйвер по умолчанию \`json-file\` или выберите \`local\`.`, `The log of \`${name}\` goes to a driver that does not keep it in the container's files, so there are no files to limit. Keep the default \`json-file\` driver or choose \`local\`.`),
      },
      {
        if: (f) => size(f) === undefined,
        say: bi(`У контейнера \`${name}\` не ограничен размер одного файла журнала. Найдите в справке \`docker run\`, какой параметр драйвера журнала задаёт этот размер.`, `The size of one log file of \`${name}\` is not limited. Find in the \`docker run\` help which option of the log driver sets that size.`),
      },
      {
        if: (f) => size(f) !== MiB10,
        say: bi(`Размер одного файла журнала у \`${name}\` ограничен, но не десятью мегабайтами. Docker читает размер с единицей измерения: \`10m\` означает 10 МБ, а число без единицы считается в байтах.`, `The size of one log file of \`${name}\` is limited, but not to 10 MB. Docker reads the size with a unit: \`10m\` means 10 MB, and a number without a unit counts bytes.`),
      },
      {
        if: (f) => files(f) === undefined,
        say: bi(`Размер файла ограничен, но число файлов журнала не задано, и драйвер хранит столько файлов, сколько у него задано по умолчанию. Найдите в справке параметр, который задаёт число файлов, и поставьте три.`, `The file size is limited, but the number of log files is not set, so the driver keeps as many files as its default. Find the option that sets the number of files in the help and set it to three.`),
      },
      {
        if: (f) => files(f) !== 3,
        say: bi(`Число файлов журнала у \`${name}\` задано, но не равно трём.`, `The number of log files of \`${name}\` is set, but it is not three.`),
      },
    ],
  };
}
