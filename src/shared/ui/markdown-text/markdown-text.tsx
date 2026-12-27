import { Fragment, ReactNode } from "react";
import cn from "classnames";

import styles from "./markdown-text.module.scss";

export type MarkdownTextHighlight = {
  phrase: string;
  render: (_text: string) => ReactNode;
};

export type MarkdownTextProps = {
  text?: string;
  variant?: "light" | "dark";
  className?: string;
  highlightPhrase?: MarkdownTextHighlight;
};

type InlineNode =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "bold"; children: InlineNode[] }
  | { type: "break" };

const PARAGRAPH_SPLIT_PATTERN = /(?:\r?\n){2,}/;

const findClosingBold = (input: string, from: number): number => {
  let i = from;

  while (i < input.length) {
    if (input[i] === "`") {
      const codeEnd = input.indexOf("`", i + 1);
      if (codeEnd > i + 1) {
        i = codeEnd + 1;
        continue;
      }
    }

    if (input[i] === "*" && input[i + 1] === "*") {
      return i;
    }

    i += 1;
  }

  return -1;
};

const parseInlineMarkdown = (input: string): InlineNode[] => {
  const nodes: InlineNode[] = [];
  let plainBuffer = "";
  let i = 0;

  const flushPlain = () => {
    if (plainBuffer.length > 0) {
      nodes.push({ type: "text", value: plainBuffer });
      plainBuffer = "";
    }
  };

  while (i < input.length) {
    const ch = input[i];

    if (ch === "\r" && input[i + 1] === "\n") {
      flushPlain();
      nodes.push({ type: "break" });
      i += 2;
      continue;
    }

    if (ch === "\n") {
      flushPlain();
      nodes.push({ type: "break" });
      i += 1;
      continue;
    }

    if (ch === "`") {
      const closeIndex = input.indexOf("`", i + 1);
      if (closeIndex > i + 1) {
        flushPlain();
        nodes.push({ type: "code", value: input.slice(i + 1, closeIndex) });
        i = closeIndex + 1;
        continue;
      }

      plainBuffer += ch;
      i += 1;
      continue;
    }

    if (ch === "*" && input[i + 1] === "*") {
      const closeIndex = findClosingBold(input, i + 2);
      if (closeIndex > i + 2) {
        flushPlain();
        nodes.push({
          type: "bold",
          children: parseInlineMarkdown(input.slice(i + 2, closeIndex)),
        });
        i = closeIndex + 2;
        continue;
      }

      plainBuffer += "**";
      i += 2;
      continue;
    }

    plainBuffer += ch;
    i += 1;
  }

  flushPlain();
  return nodes;
};

const getPlainText = (nodes: InlineNode[]): string => {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
        case "code":
          return node.value;
        case "break":
          return "\n";
        case "bold":
          return getPlainText(node.children);
      }
    })
    .join("");
};

const getNodeLength = (node: InlineNode): number => {
  switch (node.type) {
    case "text":
    case "code":
      return node.value.length;
    case "break":
      return 1;
    case "bold":
      return getPlainText(node.children).length;
  }
};

const sliceInlineNodes = (
  nodes: InlineNode[],
  start: number,
  end: number,
): InlineNode[] => {
  if (start >= end) {
    return [];
  }

  const result: InlineNode[] = [];
  let offset = 0;

  for (const node of nodes) {
    const nodeLen = getNodeLength(node);
    const nodeStart = offset;
    const nodeEnd = offset + nodeLen;
    offset = nodeEnd;

    if (nodeEnd <= start) {
      continue;
    }

    if (nodeStart >= end) {
      break;
    }

    const localStart = Math.max(0, start - nodeStart);
    const localEnd = Math.min(nodeLen, end - nodeStart);

    if (node.type === "break") {
      result.push(node);
    } else if (node.type === "text" || node.type === "code") {
      const sliced = node.value.slice(localStart, localEnd);
      if (sliced.length > 0) {
        result.push({ type: node.type, value: sliced });
      }
    } else {
      const slicedChildren = sliceInlineNodes(node.children, localStart, localEnd);
      if (slicedChildren.length > 0) {
        result.push({ type: "bold", children: slicedChildren });
      }
    }
  }

  return result;
};

const renderInlineNode = (node: InlineNode, key: string): ReactNode => {
  switch (node.type) {
    case "text":
      return <Fragment key={key}>{node.value}</Fragment>;
    case "code":
      return (
        <code key={key} className={styles.inlineCode}>
          {node.value}
        </code>
      );
    case "bold":
      return (
        <strong key={key}>
          {node.children.map((child, idx) =>
            renderInlineNode(child, `${key}-${idx}`),
          )}
        </strong>
      );
    case "break":
      return <br key={key} />;
  }
};

const renderInlineWithHighlight = (
  nodes: InlineNode[],
  highlight: MarkdownTextHighlight | undefined,
  keyPrefix: string,
  state: { matched: boolean },
): ReactNode[] => {
  if (state.matched || !highlight?.phrase) {
    return nodes.map((node, idx) => renderInlineNode(node, `${keyPrefix}-${idx}`));
  }

  const plainText = getPlainText(nodes);
  const matchStart = plainText.indexOf(highlight.phrase);

  if (matchStart === -1) {
    return nodes.map((node, idx) => renderInlineNode(node, `${keyPrefix}-${idx}`));
  }

  const matchEnd = matchStart + highlight.phrase.length;
  let offset = 0;

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    const nodeLen = getNodeLength(node);
    const nodeStart = offset;
    const nodeEnd = offset + nodeLen;
    offset = nodeEnd;

    if (matchStart >= nodeStart && matchEnd <= nodeEnd) {
      if (node.type === "text") {
        state.matched = true;
        const before = node.value.slice(0, matchStart - nodeStart);
        const matched = node.value.slice(
          matchStart - nodeStart,
          matchEnd - nodeStart,
        );
        const after = node.value.slice(matchEnd - nodeStart);

        return [
          ...nodes
            .slice(0, i)
            .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${idx}`)),
          before ? <Fragment key={`${keyPrefix}-${i}-before`}>{before}</Fragment> : null,
          <Fragment key={`${keyPrefix}-${i}-hit`}>
            {highlight.render(matched)}
          </Fragment>,
          after ? <Fragment key={`${keyPrefix}-${i}-after`}>{after}</Fragment> : null,
          ...nodes
            .slice(i + 1)
            .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${i + 1 + idx}`)),
        ];
      }

      if (node.type === "code") {
        state.matched = true;
        const before = node.value.slice(0, matchStart - nodeStart);
        const matched = node.value.slice(
          matchStart - nodeStart,
          matchEnd - nodeStart,
        );
        const after = node.value.slice(matchEnd - nodeStart);

        return [
          ...nodes
            .slice(0, i)
            .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${idx}`)),
          <code key={`${keyPrefix}-${i}-code`} className={styles.inlineCode}>
            {before}
            {highlight.render(matched)}
            {after}
          </code>,
          ...nodes
            .slice(i + 1)
            .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${i + 1 + idx}`)),
        ];
      }

      if (node.type === "bold") {
        return [
          ...nodes
            .slice(0, i)
            .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${idx}`)),
          <strong key={`${keyPrefix}-${i}-bold`}>
            {renderInlineWithHighlight(
              node.children,
              highlight,
              `${keyPrefix}-${i}-b`,
              state,
            )}
          </strong>,
          ...nodes
            .slice(i + 1)
            .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${i + 1 + idx}`)),
        ];
      }

      state.matched = true;
      return [
        ...nodes
          .slice(0, i)
          .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${idx}`)),
        <Fragment key={`${keyPrefix}-${i}-hit`}>
          {highlight.render(highlight.phrase)}
        </Fragment>,
        ...nodes
          .slice(i + 1)
          .map((n, idx) => renderInlineNode(n, `${keyPrefix}-${i + 1 + idx}`)),
      ];
    }
  }

  state.matched = true;
  const beforeNodes = sliceInlineNodes(nodes, 0, matchStart);
  const afterNodes = sliceInlineNodes(nodes, matchEnd, plainText.length);

  return [
    ...beforeNodes.map((n, idx) => renderInlineNode(n, `${keyPrefix}-pre-${idx}`)),
    <Fragment key={`${keyPrefix}-hit`}>
      {highlight.render(highlight.phrase)}
    </Fragment>,
    ...afterNodes.map((n, idx) => renderInlineNode(n, `${keyPrefix}-post-${idx}`)),
  ];
};

export const MarkdownText = ({
  text,
  variant = "light",
  className,
  highlightPhrase,
}: MarkdownTextProps) => {
  if (!text) {
    return null;
  }

  const paragraphs = text
    .split(PARAGRAPH_SPLIT_PATTERN)
    .filter((paragraph) => paragraph.length > 0);

  if (paragraphs.length === 0) {
    return null;
  }

  const highlightState = { matched: false };

  return (
    <span className={cn(styles.root, styles[variant], className)}>
      {paragraphs.map((paragraph, index) => (
        <span key={`p-${index}`} className={styles.paragraph}>
          {renderInlineWithHighlight(
            parseInlineMarkdown(paragraph),
            highlightPhrase,
            `p-${index}`,
            highlightState,
          )}
        </span>
      ))}
    </span>
  );
};
