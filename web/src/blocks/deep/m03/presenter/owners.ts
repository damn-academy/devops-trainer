// Presenter layer of deep.owners (module 3).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const OWNERS_PRESENTER: Record<string, PresenterNote> = {
  "idea": { minutes: 5, note: bi("Расскажите про бирки в общежитии без экрана. Подчеркните, что бирка висит на вещи, а не в списке у коменданта, и спросите, что будет с вещами, если бирку срезать.", "Tell the dormitory-tags picture without the screen. Stress that the tag hangs on the thing, not in the warden’s list, and ask what happens to the things if the tag is cut off."), answer: bi("Вещи со срезанной биркой никто не выбросит, но и никто за ними не следит, пока новый хозяин их не заберёт.", "Nobody throws away things with a cut tag, but nobody looks after them either, until a new owner claims them.") },
  "tags": { minutes: 12, note: bi("Перед повторным `apply` попросите группу предсказать, пересоздадутся ли поды.", "Before the second `apply` ask the group to predict whether the pods are recreated."), answer: bi("У пода `ownerReferences` с `kind: ReplicaSet`; после повторного `apply` имена подов прежние; обычное удаление уносит набор реплик и поды.", "The pod has `ownerReferences` with `kind: ReplicaSet`; after the second `apply` the pod names are the same; a plain delete takes the ReplicaSet and the pods away.") },
  "ways": { minutes: 5 },
  "look-threads-intro": { minutes: 1 },
  "look-threads": { minutes: 6, skip: bi("Покажите только `background` и `orphan`.", "Show only `background` and `orphan`.") },
  "check": { minutes: 3, answer: bi("После `--cascade=orphan` набор реплик и поды продолжают работать без владельца. Новый Deployment с тем же шаблоном забирает их себе, поды не пересоздаются.", "After `--cascade=orphan` the ReplicaSet and pods keep running without an owner. A new Deployment with the same template adopts them; the pods are not recreated.") },
  "summary": { minutes: 2 },
};
