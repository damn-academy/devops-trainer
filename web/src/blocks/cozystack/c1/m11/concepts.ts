// Concepts of module 11 «GitOps в тенанте»: GitOps itself, Flux's
// GitRepository and Kustomization (with drift correction and prune), and the
// platform's orders applied from Git through a remote kubeconfig. Flux
// itself (`cozy.flux`) is C0's. Facts: Flux v2 documentation (GitRepository,
// Kustomization, kubeConfig, prune by inventory and the prune annotation) and the
// workshop lab 5 «Инфраструктура в Git», re-checked for Cozystack 1.8.0.

import type { Concept } from '../../../../core/types';
import { concept as c } from '../m10/shared';

export const M11_CONCEPTS: Concept[] = [
  c('cozy.gitops', 'git-source', ['GitOps', 'GitOps'], [
    'GitOps — подход, при котором желаемое состояние системы хранится в репозитории Git, а программа в кластере постоянно сверяет с ним настоящее состояние и устраняет расхождения. Изменения вносят коммитом, а не командой в кластере, поэтому история репозитория отвечает, кто, когда и зачем поменял настройку.',
    'GitOps is an approach in which the desired state of a system is kept in a Git repository, and a program in the cluster keeps comparing the real state with it and removes any difference. Changes are made with a commit, not with a command in the cluster, so the repository’s history tells who changed a setting, when and why.',
  ]),
  c('cozy.git-repository', 'git-source', ['GitRepository', 'GitRepository'], [
    'GitRepository — объект Flux группы `source.toolkit.fluxcd.io`, по которому контроллер источников (source-controller) раз в интервал скачивает свежую версию ветки из репозитория. Сам он ничего в кластер не применяет, а только хранит скачанную версию для объектов Kustomization.',
    'A GitRepository is a Flux object of the `source.toolkit.fluxcd.io` group from which the source-controller downloads a fresh revision of a branch once per interval. It applies nothing to the cluster itself and only keeps the downloaded revision for Kustomization objects.',
  ], { ru: ['GitRepository'], en: ['GitRepositories'] }),
  c('cozy.flux-kustomization', 'git-source', ['Kustomization Flux', 'Flux Kustomization'], [
    'Kustomization Flux — объект группы `kustomize.toolkit.fluxcd.io`, по которому kustomize-controller берёт из версии GitRepository одну папку (`path`) и применяет её манифесты в кластер. Раз в интервал он применяет их снова и возвращает из Git прежние значения полей, которые кто-то поменял в кластере в обход Git; с `prune: true` он удаляет объекты, файлы которых исчезли из репозитория, а с `wait: true` считает применение законченным, только когда объекты стали готовы.',
    'A Flux Kustomization is an object of the `kustomize.toolkit.fluxcd.io` group from which kustomize-controller takes one directory (`path`) of a GitRepository revision and applies its manifests to the cluster. Every interval it applies them again and restores the fields someone changed in the cluster outside Git; with `prune: true` it deletes the objects whose files left the repository, and with `wait: true` it counts an apply as finished only once the objects are ready.',
  ], { ru: ['Kustomization'], en: ['Kustomization', 'Kustomizations'] }),
  c('cozy.platform-from-git', 'git-source', ['заказы платформы из Git', 'platform orders from Git'], [
    'Заказы платформы из Git — приложения тенанта, манифесты которых лежат в репозитории команды и применяются Flux. Kustomization с полем `kubeConfig.secretRef` применяет папку не в свой кластер, а в API-сервер платформы по kubeconfig отдельной сервисной учётной записи с ролью `cozy:tenant:admin`, которую заводит платформенная команда (в курсе это `flux` с секретом `flux-kubeconfig`), поэтому заказы проходят обычный путь через cozystack-api и с правами уровня `admin`.',
    'Platform orders from Git are a tenant’s applications whose manifests are kept in the team’s repository and applied by Flux. A Kustomization with the `kubeConfig.secretRef` field applies its directory to the platform’s API server instead of its own cluster with the kubeconfig of a separate service account that the platform team creates and binds to the `cozy:tenant:admin` role (in this course, `flux` with the `flux-kubeconfig` secret), so the orders take the usual path through cozystack-api, with the permissions of the `admin` level.',
  ]),
];
