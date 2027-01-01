import { TheoryHint } from "@/shared/consts/theory-hints-config";
import { MarkdownText } from "@/shared/ui/markdown-text/markdown-text";
import { TheoryTerm } from "@/shared/ui/theory-term/theory-term";

type TaskDescriptionProps = {
  text?: string;
  hint?: TheoryHint;
  variant?: "light" | "dark";
};

export const TaskDescription = ({
  text,
  hint,
  variant = "light",
}: TaskDescriptionProps) => {
  return (
    <MarkdownText
      text={text}
      variant={variant}
      highlightPhrase={
        hint
          ? {
              phrase: hint.phrase,
              render: (phrase) => <TheoryTerm term={hint.term}>{phrase}</TheoryTerm>,
            }
          : undefined
      }
    />
  );
};
