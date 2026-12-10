import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import cn from "classnames";

import { TheoryTermKey, theoryTerms } from "@/shared/consts/theory-terms";
import { reportAchievementEvent } from "@/shared/utils/report-achievement-event";

import styles from "./theory-term.module.scss";

type TheoryTermProps = {
  term: TheoryTermKey;
  children: React.ReactNode;
};

const EDGE_MARGIN = 12;

export const TheoryTerm = ({ term, children }: TheoryTermProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [placement, setPlacement] = useState<"top" | "bottom">("top");
  const rootRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLSpanElement>(null);
  const data = theoryTerms[term];

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const updatePosition = useCallback(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const rect = root.getBoundingClientRect();
    const above = rect.top - EDGE_MARGIN;
    const below = window.innerHeight - rect.bottom - EDGE_MARGIN;
    const needed = (contentRef.current?.scrollHeight ?? 0) + window.innerWidth * 0.013 + 16;
    const nextPlacement = needed <= above || above >= below ? "top" : "bottom";
    const space = nextPlacement === "top" ? above : below;
    setPlacement(nextPlacement);
    root.style.setProperty("--hint-space", `${Math.max(0, space)}px`);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  useLayoutEffect(() => {
    if (isOpen) {
      updatePosition();
    }
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let frame = 0;
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updatePosition);
    };

    const handleScroll = (event: Event) => {
      if (rootRef.current && rootRef.current.contains(event.target as Node)) {
        return;
      }
      scheduleUpdate();
    };

    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("scroll", handleScroll, true);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        close();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [isOpen, close, updatePosition]);

  return (
    <span className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={cn(styles.term, { [styles.termActive]: isOpen })}
        onClick={toggle}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        {children}
      </button>
      {isOpen && (
        <span
          className={cn(styles.popover, styles[placement])}
          role="dialog"
          aria-label={data.title}
        >
          <span className={styles.content} ref={contentRef} tabIndex={0}>
            <span className={styles.header}>
              <span className={styles.title}>{data.title}</span>
              <button
                type="button"
                className={styles.close}
                onClick={close}
                aria-label="Закрыть"
              >
                ×
              </button>
            </span>
            <span className={styles.text}>{data.text}</span>
            <code className={styles.syntax}>{data.syntax}</code>
            <a
              className={styles.link}
              href={data.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => reportAchievementEvent("theory_doc_opened", term)}
            >
              Подробнее в документации
            </a>
          </span>
          <span className={styles.arrow} aria-hidden="true" />
        </span>
      )}
    </span>
  );
};
