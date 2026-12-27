import { useState } from "react";
import { Handle, Position } from "@xyflow/react";
import cn from "classnames";

import { Text } from "@/shared/ui/text/text";

import styles from "./database-schema.module.scss";

export type DatabaseSchemaColumnType = {
  title: string;
  type: string;
  description?: string;
  is_pk?: boolean;
  is_fk?: boolean;
  is_nullable?: boolean;
  default_value?: string | null;
  allowed_values?: string[] | null;
};

export type DatabaseSchemaNodeType = {
  data: {
    label: string;
    description: string;
    columns: DatabaseSchemaColumnType[];
  };
};

const formatAllowedValues = (values?: string[] | null): string | null => {
  if (!values || values.length === 0) {
    return null;
  }
  return values.map((val) => `'${val}'`).join(", ");
};

export const DatabaseSchema = ({ data }: DatabaseSchemaNodeType) => {
  const [showDescription, setShowDescription] = useState(false);

  const hasDetails = data.columns.some((column) =>
    Boolean(column.description || (column.allowed_values && column.allowed_values.length > 0)),
  );

  return (
    <div
      className={cn(styles.card, hasDetails && styles.clickable)}
      onClick={() => setShowDescription((v) => !v)}
    >
      <div className={styles.innerContent}>
        <Text size="1.2vw">{data.label}</Text>
        <Text color="grayMid" size="1vw">{data.description}</Text>

        <div className={styles.rowsBlock}>
          {data.columns.map((entry) => {
            const allowedText = formatAllowedValues(entry.allowed_values);
            const rowTitle = allowedText
              ? `Допустимые значения: ${allowedText}`
              : undefined;

            return (
              <div key={entry.title} className={styles.row} title={rowTitle}>
                <Handle
                  type="target"
                  position={Position.Left}
                  id={`target:${entry.title}`}
                  className={cn(styles.handle, styles.handleTarget)}
                />
                <Handle
                  type="source"
                  position={Position.Left}
                  id={`source-left:${entry.title}`}
                  className={cn(styles.handle, styles.handleTarget)}
                />

                <div className={styles.columnMeta}>
                  <Text>{entry.title}</Text>
                  <div className={styles.badges}>
                    {entry.is_pk ? (
                      <span className={cn(styles.badge, styles.badgePk)}>PK</span>
                    ) : null}
                    {entry.is_fk ? (
                      <span className={cn(styles.badge, styles.badgeFk)}>FK</span>
                    ) : null}
                    {entry.is_nullable === false ? (
                      <span className={cn(styles.badge, styles.badgeNotNull)}>NOT NULL</span>
                    ) : null}
                    {entry.default_value ? (
                      <span
                        className={cn(styles.badge, styles.badgeDefault)}
                        title={`DEFAULT ${entry.default_value}`}
                      >
                        DEFAULT
                      </span>
                    ) : null}
                  </div>
                </div>

                {showDescription && hasDetails ? (
                  <div className={styles.detailText}>
                    {entry.description ? (
                      <Text color="grayMid">{entry.description}</Text>
                    ) : null}
                    {allowedText ? (
                      <span className={styles.allowedValues}>
                        Значения: {allowedText}
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <Text color="grayMid">{entry.type}</Text>
                )}

                <Handle
                  type="source"
                  position={Position.Right}
                  id={`source:${entry.title}`}
                  className={cn(styles.handle, styles.handleSource)}
                />
                <Handle
                  type="target"
                  position={Position.Right}
                  id={`target-right:${entry.title}`}
                  className={cn(styles.handle, styles.handleSource)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
