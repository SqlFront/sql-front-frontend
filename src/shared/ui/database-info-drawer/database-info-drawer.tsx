import { useMemo, useState } from "react";

import { Drawer, DrawerProps } from "@/shared/ui/drawer/drawer";
import { Title } from "@/shared/ui/title/title";
import { ERDiagramType } from "@/shared/types/er-diagram-types";
import { SandboxAccessType } from "@/shared/types/task-type";

import { ERDiagram } from "./er-diagram";
import styles from "./database-info-drawer.module.scss";

const hasSandboxAccessEntries = (access?: SandboxAccessType | null): boolean => {
  if (!access) {
    return false;
  }
  return (
    access.roles.length > 0 ||
    access.memberships.length > 0 ||
    access.schema_grants.length > 0 ||
    access.table_grants.length > 0 ||
    access.column_grants.length > 0 ||
    access.default_privs.length > 0 ||
    access.policies.length > 0
  );
};

export const DatabaseInfoDrawer = ({
  isOpen,
  onClose,
  databaseEdges,
  databaseNodes,
  sceneId,
  missionId,
  sandboxAccess,
}: DrawerProps &
  ERDiagramType & {
    sceneId?: string;
    missionId?: string;
    sandboxAccess?: SandboxAccessType | null;
  }) => {
  const [isEnvHelpOpen, setIsEnvHelpOpen] = useState(false);

  const shownDatabaseNodes = useMemo(() => {
    if (!databaseNodes) {
      return;
    }

    return sceneId
      ? databaseNodes.filter(({ data }) => Array.isArray(data.sceneId) && data.sceneId?.includes(sceneId))
      : databaseNodes;
  }, [sceneId, databaseNodes]);

  const shownDatabaseEdges = useMemo(() => {
    if (!databaseEdges) {
      return;
    }
    if (!shownDatabaseNodes) {
      return databaseEdges;
    }
    const visibleNodeIds = new Set(shownDatabaseNodes.map((node) => node.id));
    return databaseEdges.filter(
      (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target),
    );
  }, [databaseEdges, shownDatabaseNodes]);

  const isDmlMission =
    missionId === "0" || missionId === "1" || missionId === "2";
  const isDdlDclMission = missionId === "3" || missionId === "4";
  const isMission4 = missionId === "4";
  const isMission5 = missionId === "5";

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      width="60vw"
      padding="4vw 2vw 2vw 4vw"
    >
      <div className={styles.drawerContent}>
        <Title
          as="p"
          size="5vw"
          color="red"
          margin="0 0 1vw"
        >
          схема базы данных
        </Title>

        <div className={styles.envHelpWrapper}>
          <button
            type="button"
            className={styles.envHelpToggle}
            aria-expanded={isEnvHelpOpen}
            onClick={() => setIsEnvHelpOpen((prev) => !prev)}
          >
            <span>Справка среды выполнения (PostgreSQL 15)</span>
            <span aria-hidden="true">{isEnvHelpOpen ? "▲" : "▼"}</span>
          </button>

          {isEnvHelpOpen ? (
            <div className={styles.envHelpBody}>
              <ul className={styles.envList}>
                <li>
                  <strong>DateStyle = ISO, MDY:</strong> строка{" "}
                  <code>&apos;12.01.1943&apos;</code> интерпретируется как 1 декабря 1943 (
                  <code>1943-12-01</code>). Указывайте даты в ISO-формате{" "}
                  <code>&apos;YYYY-MM-DD&apos;</code>, например{" "}
                  <code>&apos;1943-01-12&apos;</code>.
                </li>
                <li>
                  <strong>Сортировка строк (C / UTF-8 collation):</strong> кириллица
                  сравнивается побайтово по кодам UTF-8, поэтому буква{" "}
                  <code>&apos;ё&apos;</code>/<code>&apos;Ё&apos;</code> идёт после{" "}
                  <code>&apos;я&apos;</code>/<code>&apos;Я&apos;</code> (
                  <code>&apos;Фролов&apos; &lt; &apos;Фёдоров&apos;</code>).
                </li>
                {isDmlMission ? (
                  <li>
                    <strong>Политика SELECT *:</strong> разрешён в «выполнить» для
                    просмотра данных, но при отправке («Отправить») перечисляйте столбцы
                    явно (баллы при отклонении не списываются).
                  </li>
                ) : null}
                {isMission5 ? (
                  <li>
                    <strong>Транзакционность (Миссия 5):</strong> процедуры и триггеры
                    проверяются внутри транзакции с откатом (<code>ROLLBACK</code>);{" "}
                    <code>COMMIT</code> и <code>ROLLBACK</code> внутри процедур запрещены.
                  </li>
                ) : null}
              </ul>

              {isMission4 ? (
                <div className={styles.accessSection}>
                  <p className={styles.accessTitle}>
                    Роли, права и RLS песочницы (Миссия 4)
                  </p>
                  {hasSandboxAccessEntries(sandboxAccess) && sandboxAccess ? (
                    <table className={styles.accessTable}>
                      <thead>
                        <tr>
                          <th>Объект / категория</th>
                          <th>Детали</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sandboxAccess.roles.length > 0 ? (
                          <tr>
                            <td>Роли</td>
                            <td>
                              {sandboxAccess.roles
                                .map(
                                  (r) =>
                                    `${r.name} (${r.login ? "LOGIN" : "NOLOGIN"}${r.can_create_role ? ", CREATEROLE" : ""})`,
                                )
                                .join("; ")}
                            </td>
                          </tr>
                        ) : null}
                        {sandboxAccess.memberships.length > 0 ? (
                          <tr>
                            <td>Членства</td>
                            <td>
                              {sandboxAccess.memberships
                                .map(
                                  (m) =>
                                    `${m.member} → ${m.role}${m.admin_option ? " (ADMIN OPTION)" : ""}`,
                                )
                                .join("; ")}
                            </td>
                          </tr>
                        ) : null}
                        {sandboxAccess.schema_grants.length > 0 ? (
                          <tr>
                            <td>Права на схемы</td>
                            <td>
                              {sandboxAccess.schema_grants
                                .map(
                                  (g) =>
                                    `${g.schema}: ${g.grantee} [${g.privileges.join(", ")}]`,
                                )
                                .join("; ")}
                            </td>
                          </tr>
                        ) : null}
                        {sandboxAccess.table_grants.length > 0 ? (
                          <tr>
                            <td>Права на таблицы</td>
                            <td>
                              {sandboxAccess.table_grants
                                .map(
                                  (g) =>
                                    `${g.table}: ${g.grantee} [${g.privileges.join(", ")}]${g.grantable?.length ? ` (GRANT OPTION: ${g.grantable.join(", ")})` : ""}`,
                                )
                                .join("; ")}
                            </td>
                          </tr>
                        ) : null}
                        {sandboxAccess.column_grants.length > 0 ? (
                          <tr>
                            <td>Права на столбцы</td>
                            <td>
                              {sandboxAccess.column_grants
                                .map(
                                  (g) =>
                                    `${g.table}.${g.column}: ${g.grantee} [${g.privilege}]`,
                                )
                                .join("; ")}
                            </td>
                          </tr>
                        ) : null}
                        {sandboxAccess.default_privs.length > 0 ? (
                          <tr>
                            <td>Права по умолчанию</td>
                            <td>
                              {sandboxAccess.default_privs
                                .map(
                                  (d) =>
                                    `${d.schema} (${d.object_type}${d.for_role ? `, FOR ${d.for_role}` : ""}): ${d.grantee} [${d.privilege}]`,
                                )
                                .join("; ")}
                            </td>
                          </tr>
                        ) : null}
                        {sandboxAccess.policies.length > 0 ? (
                          <tr>
                            <td>Политики RLS</td>
                            <td>
                              {sandboxAccess.policies
                                .map((p) => {
                                  const parts = [
                                    `${p.table}.${p.name} (${p.command} → ${p.roles.join(", ")})`,
                                  ];
                                  if (p.using) {
                                    parts.push(`USING (${p.using})`);
                                  }
                                  if (p.with_check) {
                                    parts.push(`WITH CHECK (${p.with_check})`);
                                  }
                                  return parts.join(" ");
                                })
                                .join("; ")}
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  ) : (
                    <p>Начальные роли, привилегии и политики RLS не заданы.</p>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {isDdlDclMission && shownDatabaseNodes && shownDatabaseNodes.length === 0 ? (
          <div className={styles.emptySandboxNote}>
            В текущей задаче начальных таблиц нет (чистая песочница).
          </div>
        ) : null}

        <div className={styles.diagramContainer}>
          <ERDiagram
            databaseNodes={shownDatabaseNodes}
            databaseEdges={shownDatabaseEdges}
          />
        </div>
      </div>
    </Drawer>
  );
};
