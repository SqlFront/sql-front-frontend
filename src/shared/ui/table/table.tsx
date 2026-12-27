import cn from "classnames";

import styles from "./table.module.scss";

type TableCellValue = number | string | boolean | null;

type TableProps = {
  variant?: "dark" | "light";
  data: {
    columns: string[];
    data: TableCellValue[][];
  };
  displayData?: (string | null)[][];
  height?: string;
};

const EDGE_WHITESPACE_CHAR = /\s/;

const splitEdgeWhitespace = (value: string): [string, string, string] | null => {
  const len = value.length;
  let start = 0;
  while (start < len && EDGE_WHITESPACE_CHAR.test(value[start])) {
    start += 1;
  }

  let end = len;
  while (end > start && EDGE_WHITESPACE_CHAR.test(value[end - 1])) {
    end -= 1;
  }

  if (start === 0 && end === len) {
    return null;
  }

  return [value.slice(0, start), value.slice(start, end), value.slice(end)];
};

const renderCell = (
  rawValue: TableCellValue | undefined,
  displayValue?: string | null,
) => {
  if (rawValue === null || rawValue === undefined) {
    return <span className={styles.nullBadge}>NULL</span>;
  }

  if (typeof rawValue === "boolean") {
    return displayValue ?? (rawValue ? "true" : "false");
  }

  if (typeof rawValue === "number") {
    return displayValue ?? String(rawValue);
  }

  if (typeof rawValue === "string") {
    const parts = splitEdgeWhitespace(rawValue);
    if (parts) {
      const [leading, middle, trailing] = parts;
      return (
        <>
          {leading ? (
            <span className={styles.whitespaceEdge} title="Краевые пробелы">
              {leading}
            </span>
          ) : null}
          {middle}
          {trailing ? (
            <span className={styles.whitespaceEdge} title="Краевые пробелы">
              {trailing}
            </span>
          ) : null}
        </>
      );
    }
  }

  return rawValue;
};

export const Table = ({
  data: { columns, data },
  displayData,
  height,
  variant = "light",
}: TableProps) => {
  return (
    <div
      className={styles.tableWrapper}
      style={height ? ({ "--height": height } as React.CSSProperties) : undefined}
    >
      <table
        className={cn(styles.table, {
          [styles.dark]: variant === "dark",
          [styles.light]: variant === "light",
        })}
      >
        <thead className={styles.header}>
          <tr>
            {columns.map((columnName, index) => (
              <th key={`column-${index}`}>{columnName}</th>
            ))}
          </tr>
        </thead>
        <tbody className={styles.body}>
          {data.map((row, rowIndex) => (
            <tr key={`row-${rowIndex}`}>
              {row.map((cell, colIndex) => (
                <td key={`data-${colIndex}`}>
                  {renderCell(cell, displayData?.[rowIndex]?.[colIndex])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
