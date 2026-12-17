import type { Phase03DataTable } from "../types";
import { RichText } from "../../phase02/components/RichText";

interface DataTableProps {
  table: Phase03DataTable;
}

/** 案例数据表：第一列作为行标题，支持高亮行 */
export function DataTable({ table }: DataTableProps) {
  const highlight = new Set(table.highlightRows ?? []);

  return (
    <div className="space-y-2">
      <h3 className="text-base font-semibold text-[#0F172A]">{table.title}</h3>
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[420px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#EFF6FF]">
              {table.headers.map((header, headerIndex) => (
                <th
                  key={`${headerIndex}-${header}`}
                  scope="col"
                  className="border-b border-[#BFDBFE] px-3 py-2.5 font-semibold text-[#1D4ED8]"
                >
                  <RichText text={header} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => {
              const isHighlight = highlight.has(rowIndex);
              const rowClass = isHighlight
                ? "bg-[#F0FDF4]"
                : rowIndex % 2 === 0
                  ? "bg-white"
                  : "bg-[#F8FAFC]";
              return (
                <tr key={rowIndex} className={rowClass}>
                  {row.map((cell, cellIndex) =>
                    cellIndex === 0 ? (
                      <th
                        key={cellIndex}
                        scope="row"
                        className="border-b border-[#E2E8F0] px-3 py-2.5 align-top font-medium text-[#0F172A]"
                      >
                        <RichText text={cell} />
                      </th>
                    ) : (
                      <td
                        key={cellIndex}
                        className={`border-b border-[#E2E8F0] px-3 py-2.5 align-top leading-6 ${
                          isHighlight ? "font-semibold text-[#166534]" : "text-[#334155]"
                        }`}
                      >
                        <RichText text={cell} />
                      </td>
                    ),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {table.note ? (
        <p className="rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-sm leading-7 text-[#9A3412]">
          <RichText text={table.note} />
        </p>
      ) : null}
    </div>
  );
}
