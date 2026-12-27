import { Table } from "@/shared/ui/table/table";
import { Text } from "@/shared/ui/text/text";
import { ResultQueryDataType } from "@/shared/types/task-type";
import { colorConfigByType } from "@/shared/consts/color-config-by-type";

const isExtractedTableData = (
  data: ResultQueryDataType | string,
): data is ResultQueryDataType => {
  return (
    typeof data === "object" &&
    data !== null &&
    "columns" in data &&
    "data" in data &&
    Array.isArray(data.columns) &&
    Array.isArray(data.data)
  );
};

export const ResultTable = ({
  type,
  data,
}: {
  type: "task" | "quest",
  data: ResultQueryDataType | string,
}) => {
  if (isExtractedTableData(data)) {
    const tableVariant = type === "quest" ? "dark" : "light";

    if (data.user_output && data.test_output) {
      return (
        <>
          <Text
            margin="0 0 0.4vw"
            color={colorConfigByType[type]}
          >
            Результат вашего запроса
          </Text>
          <Table
            variant={tableVariant}
            data={{ columns: data.user_output.columns, data: data.user_output.data }}
            height="22vh"
          />
          <Text
            margin="0.4vw 0 0.8vw"
            color={colorConfigByType[type]}
          >
            Всего строк: {data.user_output.row_count}
          </Text>

          <Text
            margin="0 0 0.4vw"
            color={colorConfigByType[type]}
          >
            Результат скрытого теста
          </Text>
          <Table
            variant={tableVariant}
            data={{ columns: data.test_output.columns, data: data.test_output.data }}
            height="22vh"
          />
          <Text
            margin="0.4vw 0 0"
            color={colorConfigByType[type]}
          >
            Всего строк: {data.test_output.row_count}
          </Text>
        </>
      );
    }

    const resultData = { columns: data.columns, data: data.data };

    return (
      <>
        <Table
          variant={tableVariant}
          data={resultData}
          height="30vh"
        />
        <Text
          margin="0.5vw 0 0"
          color={colorConfigByType[type]}
        >
          Всего строк: {data.row_count}
        </Text>
      </>
    );
  }

  return (
    <Text color={colorConfigByType[type]}>{data}</Text>
  );
};
