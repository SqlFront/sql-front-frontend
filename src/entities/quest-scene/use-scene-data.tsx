import { useEffect } from "react";
import { useRouter } from "next/router";

import { useAppDispatch, useAppSelector } from "@/shared/hooks/redux";
import { getProfileInfo } from "@/store/reducers/actions/profile-action";
import { getQuestProgress } from "@/store/reducers/actions/quest-action";
import { questsSelectors } from "@/store/reducers/quests-slice";
import { isQuestId } from "@/shared/utils/is-quest-id";

export const useSceneData = () => {
  const router = useRouter();
  const { questId } = router.query;

  const dispatch = useAppDispatch();
  const quest = useAppSelector((state) => {
    if (!isQuestId(questId)) {
      return undefined;
    }

    return questsSelectors.selectById(state, questId);
  });

  useEffect(() => {
    if (!isQuestId(questId)) {
      return;
    }

    dispatch(getQuestProgress(questId));
    dispatch(getProfileInfo());
  }, [dispatch, questId]);

  return quest;
};
