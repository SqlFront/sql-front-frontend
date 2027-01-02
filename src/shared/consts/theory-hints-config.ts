import type { TheoryTermKey } from "./theory-terms";

export type TheoryHint = {
  phrase: string;
  term: TheoryTermKey;
};

export const theoryHintsConfig: Record<string, TheoryHint> = {
  "0.1": { phrase: "Составьте список", term: "select" },
  "0.2": { phrase: "проведенные в Сталинграде", term: "where" },
  "0.3": { phrase: "Найдите количество", term: "count" },
  "0.4": { phrase: "отсортированный в хронологическом порядке", term: "order_by" },
  "0.5": { phrase: "солдат и наград, которые они получили", term: "join" },
  "0.6": { phrase: "начинающейся на «Иванов»", term: "like" },
  "0.7": { phrase: "(в любом регистре)", term: "ilike" },
  "0.8": { phrase: "есть «пушка»", term: "regex" },
  "0.9": { phrase: "«Петрович» или «Иванович»", term: "or" },
  "0.10": { phrase: "не содержащих слово «стрелков»", term: "not" },
  "0.13": { phrase: "в каждой воинской части", term: "group_by" },
  "0.14": { phrase: "Рассчитайте средний возраст", term: "avg" },
  "0.15": { phrase: "общее количество снаряжения каждого типа", term: "sum" },
  "0.16": { phrase: "самую раннюю и позднюю даты", term: "min_max" },
  "0.17": { phrase: "Создайте строку, объединяющую", term: "concat" },
  "0.18": { phrase: "количество уникальных городов", term: "distinct" },
  "0.21": { phrase: "выборочную дисперсию", term: "variance" },
  "0.22": { phrase: "Разделите части по проценту живых солдат", term: "case" },
  "0.23": { phrase: "Учитывайте только год начала", term: "extract" },
  "0.26": { phrase: "округлите до целого", term: "round" },
  "0.27": { phrase: "длившиеся более 30 дней", term: "date_diff" },
  "0.31": { phrase: "старше всех в своем подразделении", term: "subquery" },
  "0.32": { phrase: "не были ликвидированы", term: "is_null" },
  "1.1": { phrase: "превышает 1000 единиц", term: "having" },
  "1.2": { phrase: "присвойте им ранги", term: "window_rank" },
  "1.3": { phrase: "статусы «убит» и «пропал без вести»", term: "in" },
  "1.4": { phrase: "первого и последнего солдата", term: "first_last_value" },
  "1.6": { phrase: "12 января 1943 года", term: "date_literal" },
  "1.7": { phrase: "(< 18, 18-25, > 25)", term: "between" },
  "1.8": { phrase: "трёхмесячное скользящее среднее", term: "window_frame" },
  "1.10": { phrase: "накопительный итог", term: "running_total" },
  "1.11": { phrase: "пары солдат, призванных из одного города", term: "self_join" },
  "1.16": { phrase: "более трех лет", term: "interval" },
  "1.18": { phrase: "UNION ALL", term: "union" },
  "1.19": { phrase: "RANK и DENSE_RANK", term: "rank_vs_dense" },
  "1.20": { phrase: "ROW_NUMBER()", term: "row_number" },
  "1.21": { phrase: "LAG()", term: "lag_lead" },
  "2.5": { phrase: "PERCENT_RANK()", term: "percent_rank" },
  "2.6": { phrase: "по каждой воинской части", term: "left_join" },
  "2.7": { phrase: "стандартное отклонение", term: "stddev" },
  "2.11": { phrase: "Сгенерируйте календарь месяцев от 1 до 12", term: "generate_series" },
  "3.1": { phrase: "Создайте схему podpolye", term: "create_schema" },
  "3.2": { phrase: "Настройте базу quest_sandbox", term: "alter_database" },
  "3.3": { phrase: "Создайте таблицу podpolye.depots", term: "create_table" },
  "3.4": { phrase: "ограничение-проверку", term: "check" },
  "3.5": { phrase: "внешний ключ", term: "foreign_key" },
  "3.6": { phrase: "Внесите в podpolye.depots три склада", term: "insert" },
  "3.7": { phrase: "по умолчанию текущая", term: "default" },
  "3.8": { phrase: "добавьте столбец cargo_ru", term: "add_column" },
  "3.9": { phrase: "обычный, не уникальный индекс", term: "index" },
  "3.10": { phrase: "Создайте представление podpolye.depot_load", term: "view" },
  "3.11": { phrase: "Первичный ключ должен быть составным", term: "composite_pk" },
  "3.12": { phrase: "два донесения с одинаковым текстом в журнал попадать не должны", term: "unique" },
  "4.1": { phrase: "Заведите три роли", term: "role" },
  "4.2": { phrase: "все привилегии", term: "grant" },
  "4.3": { phrase: "только чтение и добавление строк", term: "privileges" },
  "4.4": { phrase: "Отберите у роли spies все права", term: "revoke_columns" },
  "4.5": { phrase: "Включите на таблице podpolye.safehouses защиту строк", term: "rls" },
  "4.6": { phrase: "учётную запись grisha, которая может входить в систему", term: "login_member" },
  "4.7": { phrase: "Отберите у PUBLIC все права", term: "public_role" },
  "4.8": { phrase: "Задайте право по умолчанию", term: "default_privileges" },
  "4.9": { phrase: "так, чтобы она могла передавать это право другим ролям", term: "grant_option" },
  "4.10": { phrase: "принудительную защиту строк", term: "force_rls" },
  "5.1": { phrase: "Напишите скалярную функцию", term: "function" },
  "5.2": { phrase: "Напишите табличную функцию", term: "table_function" },
  "5.3": { phrase: "Напишите хранимую процедуру", term: "procedure" },
  "5.4": { phrase: "триггерную функцию", term: "trigger" },
  "5.5": { phrase: "вызывается ошибка", term: "raise_exception" },
};

export const getTheoryHint = (missionId?: string, taskId?: string): TheoryHint | undefined => {
  if (!missionId || !taskId) {
    return undefined;
  }
  return theoryHintsConfig[`${missionId}.${taskId}`];
};
