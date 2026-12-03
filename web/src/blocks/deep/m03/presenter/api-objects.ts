// Presenter layer of deep.api-objects (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const API_OBJECTS_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5, note: bi("Расскажите образ мастерской без экрана: заказчик пишет в бланке, что хочет, мастер дописывает, что сделано. Спросите группу, кто в кластере мастер; ответ «контроллер» пригодится в пятом уроке.", "Tell the repair-shop picture without the screen: the customer writes what they want on the form, the worker adds what is done. Ask the group who the worker is in a cluster; the answer “a controller” will be needed in lesson five.") },
  "form": { minutes: 2, note: bi("Покажите четыре строки бланка и две стрелки: кто пишет заказ, кто пометку.", "Show the four lines of the form and the two arrows: who writes the order, who writes the note.") },
  "first-how": { minutes: 1 },
  "first": { minutes: 10, note: bi("Ведущий выполняет шаги сам, группа повторяет. На шаге с `-o yaml` найдите глазами `spec` и `status` и покажите, что `status` в файле не было.", "The presenter runs the steps, the group repeats them. At the `-o yaml` step find `spec` and `status` and show that `status` was not in the file."), answer: bi("`status` дописал контроллер; после правки файла и `kubectl apply` поле `readyReplicas` догоняет `replicas` за несколько секунд.", "The controller wrote `status`; after editing the file and running `kubectl apply`, `readyReplicas` catches up with `replicas` within seconds.") },
  "parts": { minutes: 4 },
  "groups": { minutes: 3 },
  "groups-try": { minutes: 5, answer: bi("Deployment лежит в группе `apps`, версия `v1`, короткое имя `deploy`.", "Deployment is in the `apps` group, version `v1`, short name `deploy`."), skip: bi("Покажите `kubectl api-resources` со своего экрана, а `kubectl explain` оставьте на самостоятельную работу.", "Show `kubectl api-resources` on your screen and leave `kubectl explain` for self-study.") },
  "check": { minutes: 3, answer: bi("Поле `status` перепишет контроллер, подов не прибавится. Список Deployment в `shop` запрашивается по адресу `/apis/apps/v1/namespaces/shop/deployments`.", "The controller overwrites `status`, and no pods are added. The list of Deployments in `shop` is requested at `/apis/apps/v1/namespaces/shop/deployments`.") },
  "summary": { minutes: 2 },
};
