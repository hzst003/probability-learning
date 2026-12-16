import type { Phase01TocItem } from "../types";

interface KnowledgeTocProps {
  items: Phase01TocItem[];
}

export function KnowledgeToc({ items }: KnowledgeTocProps) {
  return (
    <aside className="hidden w-52 shrink-0 xl:block">
      <div className="sticky top-24 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-[#0F172A]">本课知识目录</h2>
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="block rounded-lg px-2 py-1.5 text-sm text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#2563EB]"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
