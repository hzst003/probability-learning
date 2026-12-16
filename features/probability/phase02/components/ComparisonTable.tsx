import type { Phase02Comparison } from "../types";
import { RichText } from "./RichText";

interface ComparisonTableProps {
  data: Phase02Comparison;
}

export function ComparisonTable({ data }: ComparisonTableProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-base font-semibold text-[#0F172A]">{data.title}</h3>
      {data.intro ? (
        <p className="text-sm leading-7 text-[#475569]">
          <RichText text={data.intro} />
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[560px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#EFF6FF]">
              {data.headers.map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="border-b border-[#BFDBFE] px-3 py-2.5 font-semibold text-[#1D4ED8]"
                >
                  <RichText text={header} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={rowIndex % 2 === 0 ? "bg-white" : "bg-[#F8FAFC]"}
              >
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
                      className="border-b border-[#E2E8F0] px-3 py-2.5 align-top leading-6 text-[#334155]"
                    >
                      <RichText text={cell} />
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.note ? (
        <p className="rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-sm leading-7 text-[#9A3412]">
          <RichText text={data.note} />
        </p>
      ) : null}
    </div>
  );
}

