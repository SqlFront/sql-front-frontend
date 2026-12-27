import { useCallback, useMemo, useState } from "react";

import CodeMirror from "@uiw/react-codemirror";
import { sql } from "@codemirror/lang-sql";

import { TaskCluesDrawer } from "@/shared/ui/task-clues-drawer/task-clues-drawer";
import { Button } from "@/shared/ui/button/button";
import { Text } from "@/shared/ui/text/text";
import { ERDiagramType } from "@/shared/types/er-diagram-types";
import {
  ResultQueryDataType,
  SandboxAccessType,
  SubmissionResultType,
  TaskClueData,
} from "@/shared/types/task-type";
import { TheoryHint } from "@/shared/consts/theory-hints-config";
import { TaskDescription } from "@/shared/ui/task-description/task-description";
import { HistoryNote as HistoryNoteType } from "@/shared/consts/history-notes";
import { HistoryNote } from "@/shared/ui/history-note/history-note";
import { QuestClueData } from "@/shared/types/quest-types";
import { lightCodeMirrorTheme } from "@/shared/ui/code-mirror/code-mirror-theme-light";
import { darkCodeMirrorTheme } from "../code-mirror/code-mirror-theme-dark";
import { Title } from "@/shared/ui/title/title";
import { Link } from "@/shared/ui/link/link";
import { colorConfigByType } from "@/shared/consts/color-config-by-type";

import styles from "./task-block.module.scss";
import { ResultTable } from "../result-table/result-table";
import { DatabaseInfoDrawer } from "../database-info-drawer/database-info-drawer";

const SELECT_TERMINATORS = new Set([
  "FROM",
  "WHERE",
  "GROUP",
  "HAVING",
  "WINDOW",
  "UNION",
  "INTERSECT",
  "EXCEPT",
  "ORDER",
  "LIMIT",
  "OFFSET",
  "FETCH",
  "INTO",
  "FOR",
]);

const DML_MISSIONS = new Set(["0", "1", "2"]);

const isTagStartChar = (ch: string): boolean => {
  return (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_";
};

const isTagChar = (ch: string): boolean => {
  return isTagStartChar(ch) || (ch >= "0" && ch <= "9");
};

const readDollarTagEnd = (input: string, start: number): number => {
  let i = start + 1;
  if (i < input.length && input[i] === "$") {
    return i;
  }
  if (i >= input.length || !isTagStartChar(input[i])) {
    return -1;
  }
  i += 1;
  while (i < input.length && isTagChar(input[i])) {
    i += 1;
  }
  return i < input.length && input[i] === "$" ? i : -1;
};

const maskSqlLiteralsAndComments = (input: string): string => {
  const out: string[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];
    const next = input[i + 1];

    // Single-line comment: -- ...
    if (ch === "-" && next === "-") {
      i += 2;
      while (i < len && input[i] !== "\n") {
        i += 1;
      }
      out.push(" ");
      continue;
    }

    // Block comment (PostgreSQL supports nesting): /* ... */
    if (ch === "/" && next === "*") {
      i += 2;
      let depth = 1;
      while (i < len && depth > 0) {
        if (input[i] === "/" && input[i + 1] === "*") {
          depth += 1;
          i += 2;
        } else if (input[i] === "*" && input[i + 1] === "/") {
          depth -= 1;
          i += 2;
        } else {
          i += 1;
        }
      }
      out.push(" ");
      continue;
    }

    // Single-quoted string literal with '' escapes
    if (ch === "'") {
      i += 1;
      while (i < len) {
        if (input[i] === "'") {
          if (input[i + 1] === "'") {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      out.push(" _lit_ ");
      continue;
    }

    // Double-quoted identifier with "" escapes
    if (ch === "\"") {
      i += 1;
      while (i < len) {
        if (input[i] === "\"") {
          if (input[i + 1] === "\"") {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      out.push(" _ident_ ");
      continue;
    }

    // Dollar-quoted string literal: $$...$$ or $tag$...$tag$
    if (ch === "$") {
      const tagEnd = readDollarTagEnd(input, i);
      if (tagEnd !== -1) {
        const tag = input.slice(i, tagEnd + 1);
        const closeIndex = input.indexOf(tag, tagEnd + 1);
        if (closeIndex !== -1) {
          i = closeIndex + tag.length;
        } else {
          i = len;
        }
        out.push(" _lit_ ");
        continue;
      }
    }

    out.push(ch);
    i += 1;
  }

  return out.join("");
};

const SQL_TOKEN_PATTERN = /[(),;.*]|[A-Za-z_][A-Za-z0-9_$]*|\d+(?:\.\d+)?|\S/g;

export const hasSelectStar = (query: string): boolean => {
  const masked = maskSqlLiteralsAndComments(query);
  const tokens = masked.match(SQL_TOKEN_PATTERN);
  if (!tokens) {
    return false;
  }

  const selectStack: {
    baseDepth: number;
    expectItemStart: boolean;
    skipDistinctOnDepth: number | null;
    awaitDistinctOnParen: boolean;
  }[] = [];
  let parenDepth = 0;

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const upper = token.toUpperCase();
    const top = selectStack[selectStack.length - 1];

    if (token === "(") {
      parenDepth += 1;
      if (top && top.awaitDistinctOnParen) {
        top.awaitDistinctOnParen = false;
        top.skipDistinctOnDepth = parenDepth;
      }
      continue;
    }

    if (token === ")") {
      if (top && top.skipDistinctOnDepth === parenDepth) {
        top.skipDistinctOnDepth = null;
        top.expectItemStart = true;
      }
      while (
        selectStack.length > 0 &&
        selectStack[selectStack.length - 1].baseDepth >= parenDepth
      ) {
        selectStack.pop();
      }
      parenDepth = Math.max(0, parenDepth - 1);
      continue;
    }

    if (top && top.skipDistinctOnDepth !== null) {
      continue;
    }

    if (upper === "SELECT") {
      selectStack.push({
        baseDepth: parenDepth,
        expectItemStart: true,
        skipDistinctOnDepth: null,
        awaitDistinctOnParen: false,
      });
      continue;
    }

    if (!top || parenDepth !== top.baseDepth) {
      continue;
    }

    if (token === "*" && top.expectItemStart) {
      return true;
    }

    if (token === "." && tokens[i + 1] === "*") {
      return true;
    }

    if (token === ",") {
      top.expectItemStart = true;
      continue;
    }

    if (token === ";" || SELECT_TERMINATORS.has(upper)) {
      selectStack.pop();
      continue;
    }

    if (top.expectItemStart && (upper === "DISTINCT" || upper === "ALL")) {
      if (upper === "DISTINCT" && tokens[i + 1]?.toUpperCase() === "ON") {
        top.awaitDistinctOnParen = true;
        i += 1;
      }
      continue;
    }

    top.expectItemStart = false;
  }

  return false;
};

type DefaultTaskBlock = {
  isSolved?: boolean;
  isTaskReady?: boolean;
  isSubmitting?: boolean;
  submission?: SubmissionResultType | null;
  submitError?: string | null;
  missionId?: string;
  sandboxAccess?: SandboxAccessType | null;
  task: string;
  onChange: (_: string) => void;
  value: string;
  queryRunHandle: () => void;
  submitSolution: () => void;
  resultData: string | ResultQueryDataType | null;
  getClue: () => void;
  theoryHint?: TheoryHint;
  historyNote?: HistoryNoteType;
  sceneId?: string | null;
  nextTask?: {
    taskId: number | null;
    missionId: number | null;
  } | null;
};

type TaskBlockType =
  (DefaultTaskBlock & ERDiagramType & {
    type: "task";
    clueData: TaskClueData;
  }) |
  (DefaultTaskBlock & ERDiagramType & {
    type: "quest";
    clueData: QuestClueData;
  });

export const TaskBlock = ({
  type,
  isSolved,
  isTaskReady,
  isSubmitting = false,
  submission = null,
  submitError = null,
  missionId,
  sandboxAccess = null,
  task,
  sceneId,
  clueData,
  databaseNodes,
  databaseEdges,
  onChange,
  value,
  queryRunHandle,
  submitSolution,
  resultData,
  getClue,
  theoryHint,
  historyNote,
  nextTask,
}: TaskBlockType) => {
  const [isDatabaseInfoOpen, setIsDatabaseInfoOpen] = useState(false);
  const [isTaskCluesOpen, setIsTaskCluesOpen] = useState(false);

  const toggleDatabaseInfo = useCallback(() => {
    setIsDatabaseInfoOpen((prev) => !prev);
  }, [setIsDatabaseInfoOpen]);

  const toggleTaskClues = useCallback(() => {
    setIsTaskCluesOpen((prev) => !prev);
  }, [setIsTaskCluesOpen]);

  const isClueExist = type === "task" || (type === "quest" && clueData?.isQuestHasClue);

  const showSelectStarWarning = useMemo(() => {
    if (type !== "task" || !missionId || !DML_MISSIONS.has(missionId)) {
      return false;
    }
    return hasSelectStar(value);
  }, [type, missionId, value]);

  const isSubmitDisabled = !value.trim() || isTaskReady === false || isSubmitting;

  const renderVerdictBanner = () => {
    if (type !== "task") {
      return null;
    }

    if (submitError) {
      return (
        <div
          className={`${styles.verdictBanner} ${styles.verdictWarning}`}
          role="alert"
        >
          <p className={styles.verdictTitle}>
            Запрос не принят на проверку (баллы не списаны)
          </p>
          <p className={styles.verdictHint}>{submitError}</p>
        </div>
      );
    }

    if (!submission) {
      return null;
    }

    if (submission.is_correct) {
      const heading = submission.was_solved_before
        ? submission.message || "Правильно! За повторное решение баллы не начисляются"
        : `Задача решена! +${submission.points_earned}`;

      return (
        <div
          className={`${styles.verdictBanner} ${styles.verdictSuccess}`}
          role="status"
        >
          <p className={styles.verdictTitle}>{heading}</p>
          {submission.hint ? (
            <p className={styles.verdictHint}>{submission.hint}</p>
          ) : null}
        </div>
      );
    }

    const heading = submission.was_solved_before
      ? submission.message || "Ответ неверный! За повторное решение баллы не списываются"
      : `Задача не решена (-${submission.points_penalty})`;

    return (
      <div
        className={`${styles.verdictBanner} ${styles.verdictError}`}
        role="status"
      >
        <p className={styles.verdictTitle}>{heading}</p>
        {submission.hint ? (
          <p className={styles.verdictHint}>{submission.hint}</p>
        ) : null}
      </div>
    );
  };

  return (
    <>
      <DatabaseInfoDrawer
        isOpen={isDatabaseInfoOpen}
        onClose={toggleDatabaseInfo}
        databaseNodes={databaseNodes}
        databaseEdges={databaseEdges}
        sceneId={type === "quest" && sceneId ? sceneId : undefined}
        missionId={type === "task" ? missionId : undefined}
        sandboxAccess={type === "task" ? sandboxAccess : null}
      />
      {isClueExist
        ? <TaskCluesDrawer
            isOpen={isTaskCluesOpen}
            type={type}
            isUserHasClue={clueData.isUserHasClue}
            getClue={getClue}
            clue={clueData.clue}
            clueCost={type === "task" ? clueData.clueCost : undefined}
            isUserHasExpectedResult={type === "task" ? clueData.isUserHasExpectedResult : undefined}
            getExpectedResult={type === "task" ? clueData.getExpectedResult : undefined}
            expectedResult={type === "task" ? clueData.expectedResult : undefined}
            expectedResultCost={type === "task" ? clueData.expectedResultCost : undefined}
            onClose={toggleTaskClues}
          />
        : null
      }
      <div className={styles.taskBlockContainer}>
        <Text color={colorConfigByType[type]}>
          <TaskDescription
            text={task}
            hint={theoryHint}
            variant={type === "quest" ? "dark" : "light"}
          />
        </Text>
        <CodeMirror
          className={styles.codeWindow}
          height="10vw"
          theme={type === "quest" ? darkCodeMirrorTheme: lightCodeMirrorTheme}
          value={value}
          onChange={onChange}
          extensions={[sql()]}
          editable={true}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLine: true,
            highlightSelectionMatches: true,
            foldGutter: false,
            autocompletion: false,
            completionKeymap: false,
          }}
        />
        {showSelectStarWarning ? (
          <div className={styles.selectStarWarning} role="note">
            SELECT * разрешён для просмотра в «выполнить», но при финальной отправке («Отправить») перечислите столбцы явно (баллы при отклонении не списываются).
          </div>
        ) : null}
        <div className={styles.spaceBetween}>
          <div className={`${styles.spaceBetween} ${styles.buttonsLeftWidth}`}>
            <Button
              color={colorConfigByType[type]}
              width="10vw"
              padding=".5vw 2vw"
              onClick={queryRunHandle}
            >
              выполнить
            </Button>
            <Button
              color={colorConfigByType[type]}
              width="2.5vw"
              padding="0.5vw"
              onClick={toggleDatabaseInfo}
            >
              i
            </Button>
          </div>
          {isClueExist
            ? <Button
                color={colorConfigByType[type]}
                width="10vw"
                padding=".5vw 2vw"
                onClick={toggleTaskClues} 
              >
                {`Подсказк${type === "task" ? "и" : "а"}`}
              </Button>
            : null}
        </div>

        <div className={`${styles.spaceBetween} ${styles.resultHeader}`}>
          <Title
            color={isSolved ? "black" : "red"}
            as="p"
            size="3vw"
          >
            Результат
          </Title>
          <Button
            type="submit"
            color={isSolved ? "black" : "red"}
            width="10vw"
            padding=".5vw 2vw"
            onClick={submitSolution}
            disabled={isSubmitDisabled}
          >
            {isSubmitting ? "Проверка..." : "Отправить"}
          </Button>
        </div>
        {renderVerdictBanner()}
        {resultData ?
          <ResultTable
            type={type}
            data={resultData}
          />
          : null
        }
        {type === "task" && isSolved && historyNote && <HistoryNote note={historyNote} />}
        {type === "task" && isSolved && 
          <div className={styles.toMissionsButtonContainer}>
            <Link
              href="/missions"
              variant="button"
            >
              Ко всем заданиям
            </Link>
            {nextTask && nextTask.taskId && (
              <Link
                href={`/missions/${nextTask.missionId}/task/${nextTask.taskId}`}
                variant="button"
                margin="0 0 0 1vw"
              >
                Следующая задача
              </Link>
            )}
          </div>
        }
      </div>
    </>
  );
};
