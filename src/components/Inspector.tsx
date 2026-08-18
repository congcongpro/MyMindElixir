import { useEffect, useRef, useState } from "react";
import type { NodeObj } from "mind-elixir";
import { cn } from "../lib/utils";
import { IconEdit, IconChild, IconSibling, IconTrash, IconFocus, IconExpand, IconCollapse, IconTarget } from "./Icons";

export interface InspectorStats {
  count: number;
  depth: number;
  main: number;
  arrows: number;
  summaries: number;
}

export interface InspectorProps {
  selected: NodeObj | null;
  kind: "root" | "main" | "child";
  stats: InspectorStats;
  topicVersion: number;
  onCommitTopic: (text: string) => void;
  onRename: () => void;
  onAddChild: () => void;
  onAddSibling: () => void;
  onToggleExpand: () => void;
  onFocus: () => void;
  onDelete: () => void;
}

const SHORTCUTS: Array<[string[], string]> = [
  [["Tab"], "新增子节点"],
  [["Enter"], "新增同级节点"],
  [["双击"], "就地编辑文字"],
  [["Delete"], "删除所选节点"],
  [["Ctrl", "Z"], "撤销"],
  [["Ctrl", "Y"], "重做"],
  [["Space", "拖拽"], "平移画布"],
  [["Ctrl", "滚轮"], "缩放画布"],
  [["右键"], "节点上下文菜单"],
];

function SectionTitle({ zh, en }: { zh: string; en: string }) {
  return (
    <div className="flex items-baseline gap-2 px-1">
      <span className="text-[12px] font-bold tracking-wide text-ink dark:text-[#cfe0d5]">{zh}</span>
      <span className="font-display text-[9.5px] font-semibold uppercase tracking-[0.18em] text-fog-2">
        {en}
      </span>
      <div className="h-px flex-1 self-center bg-line dark:bg-[#263630]" />
    </div>
  );
}

export default function Inspector(p: InspectorProps) {
  const [draft, setDraft] = useState("");
  const editingRef = useRef(false);

  useEffect(() => {
    setDraft(p.selected?.topic ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.selected?.id, p.topicVersion]);

  const commit = () => {
    if (p.selected && draft.trim() && draft.trim() !== p.selected.topic) {
      p.onCommitTopic(draft.trim());
    }
  };

  const isRoot = p.kind === "root";
  const hasChildren = (p.selected?.children?.length ?? 0) > 0;
  const collapsed = p.selected?.expanded === false;

  return (
    <aside className="z-30 flex w-[298px] shrink-0 flex-col gap-5 overflow-y-auto border-l border-line bg-mist px-4 py-4 slim-scroll dark:border-[#263630] dark:bg-[#121c17]">
      {/* ------- node card ------- */}
      <section className="flex flex-col gap-3">
        <SectionTitle zh="节点检查器" en="Inspector" />
        {p.selected ? (
          <div className="anim-rise rounded-xl border border-line bg-white p-3.5 shadow-[0_1px_0_rgb(20_31_26/0.03)] dark:border-[#263630] dark:bg-[#182620]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-[10.5px] font-bold tracking-wide",
                  isRoot && "bg-[#182420] text-[#e9efe6] dark:bg-[#e9efe6] dark:text-[#182420]",
                  p.kind === "main" && "bg-moss-soft text-moss-deep dark:bg-[#123a30] dark:text-[#74d3b6]",
                  p.kind === "child" && "bg-amber-soft text-[#8a5312] dark:bg-[#3a2c14] dark:text-[#e0a458]"
                )}
              >
                {isRoot ? "根节点" : p.kind === "main" ? "主分支" : "子节点"}
              </span>
              <span className="truncate font-mono text-[10px] text-fog-2" title={p.selected.id}>
                #{p.selected.id}
              </span>
            </div>

            <textarea
              rows={3}
              value={draft}
              onFocus={() => (editingRef.current = true)}
              onBlur={() => {
                editingRef.current = false;
                commit();
              }}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  (e.target as HTMLTextAreaElement).blur();
                }
              }}
              spellCheck={false}
              className="w-full resize-none rounded-lg border border-line bg-paper/70 px-3 py-2 text-[13px] font-medium leading-relaxed text-ink outline-none transition focus:border-moss focus:bg-white focus:ring-2 focus:ring-moss/20 dark:border-[#2c3b33] dark:bg-[#101a15] dark:text-[#e6efe8] dark:focus:border-[#4fbfa4]"
            />
            <p className="mt-1.5 text-[10.5px] text-fog-2">
              失焦或回车自动写入 · 子节点 {p.selected.children?.length ?? 0} 个
            </p>

            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <ActionBtn icon={IconEdit} label="就地重命名" onClick={p.onRename} />
              <ActionBtn icon={IconChild} label="新增子节点" onClick={p.onAddChild} />
              <ActionBtn
                icon={IconSibling}
                label="新增同级节点"
                onClick={p.onAddSibling}
                disabled={isRoot}
              />
              {hasChildren ? (
                <ActionBtn
                  icon={collapsed ? IconExpand : IconCollapse}
                  label={collapsed ? "展开此分支" : "收起此分支"}
                  onClick={p.onToggleExpand}
                />
              ) : (
                <ActionBtn icon={IconFocus} label="聚焦此节点" onClick={p.onFocus} />
              )}
              {hasChildren && (
                <ActionBtn icon={IconFocus} label="聚焦此节点" onClick={p.onFocus} />
              )}
              <ActionBtn
                icon={IconTrash}
                label="删除节点"
                onClick={p.onDelete}
                disabled={isRoot}
                danger
              />
            </div>
          </div>
        ) : (
          <div className="anim-rise flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-line-2 px-4 py-8 text-center dark:border-[#2c3b33]">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-moss-soft text-moss dark:bg-[#12302a] dark:text-[#4fbfa4]">
              <IconTarget size={20} />
            </span>
            <p className="text-[13px] font-bold text-ink dark:text-[#dbe7de]">尚未选中节点</p>
            <p className="text-[11.5px] leading-relaxed text-fog">
              单击画布中的任意节点开始编辑；
              <br />
              双击节点可直接就地改名。
            </p>
          </div>
        )}
      </section>

      {/* ------- stats ------- */}
      <section className="flex flex-col gap-3">
        <SectionTitle zh="图谱统计" en="Stats" />
        <div className="grid grid-cols-3 gap-1.5">
          <StatCell label="节点" value={p.stats.count} accent />
          <StatCell label="深度" value={p.stats.depth} />
          <StatCell label="主分支" value={p.stats.main} />
          <StatCell label="关联线" value={p.stats.arrows} />
          <StatCell label="概要" value={p.stats.summaries} />
          <StatCell label="引擎" value="v6" />
        </div>
      </section>

      {/* ------- shortcuts ------- */}
      <section className="flex flex-col gap-3">
        <SectionTitle zh="快捷键" en="Shortcuts" />
        <div className="flex flex-col gap-[7px] rounded-xl border border-line bg-white px-3.5 py-3 dark:border-[#263630] dark:bg-[#182620]">
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={desc} className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-fog dark:text-[#9db3a6]">{desc}</span>
              <span className="flex shrink-0 gap-1">
                {keys.map((k) => (
                  <kbd key={k} className="kbd">
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-auto px-1 pb-1 font-mono text-[9.5px] leading-relaxed text-fog-2">
        POWERED BY mind-elixir-core
        <br />
        DOM-based · framework-agnostic
      </p>
    </aside>
  );
}

function ActionBtn({
  icon: Icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: typeof IconEdit;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-lg border border-line bg-paper/60 px-2 py-1.5 text-[11px] font-medium text-ink-3 transition-all duration-150",
        "hover:border-moss/50 hover:bg-moss-soft hover:text-moss-deep active:scale-[0.97]",
        danger &&
          "hover:border-coral/50 hover:bg-[#f6e2dd] hover:text-coral dark:hover:bg-[#3a221c] dark:hover:text-[#e07b5f]",
        disabled && "cursor-not-allowed opacity-35 hover:border-line hover:bg-paper/60 hover:text-ink-3",
        "dark:border-[#2c3b33] dark:bg-[#131f19] dark:text-[#b9cbbf] dark:hover:bg-[#12302a] dark:hover:text-[#74d3b6]"
      )}
    >
      <Icon size={13.5} />
      <span className="truncate">{label}</span>
    </button>
  );
}

function StatCell({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-lg border border-line bg-white px-2 py-2 text-center transition-colors hover:border-moss/40 dark:border-[#263630] dark:bg-[#182620]">
      <div
        className={cn(
          "font-display text-[19px] font-bold leading-none",
          accent ? "text-moss dark:text-[#4fbfa4]" : "text-ink dark:text-[#e6efe8]"
        )}
      >
        {value}
      </div>
      <div className="mt-1 text-[9.5px] font-medium tracking-wider text-fog-2">{label}</div>
    </div>
  );
}
