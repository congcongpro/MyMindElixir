import { useEffect, useRef, useState, type ReactNode } from "react";
import type { NodeObj } from "mind-elixir";
import { cn } from "../lib/utils";
import {
  IconEdit,
  IconChild,
  IconSibling,
  IconTrash,
  IconFocus,
  IconExpand,
  IconCollapse,
  IconTarget,
  IconClose,
  IconTag,
  IconImage,
  IconLink,
} from "./Icons";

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
  onReshape: (patch: Partial<NodeObj>) => void;
  notify: (msg: string) => void;
}

const SHORTCUTS: Array<[string[], string]> = [
  [["左键拖节点"], "移动 / 调换顺序"],
  [["左键拖空白"], "平移画布"],
  [["右键拖拽"], "框选多个节点"],
  [["右键单击"], "上下文菜单"],
  [["双击"], "就地编辑文字"],
  [["Tab"], "新增子节点"],
  [["Enter"], "新增同级节点"],
  [["Delete"], "删除所选节点"],
  [["Ctrl", "Z"], "撤销"],
  [["Ctrl", "滚轮"], "缩放画布"],
];

const INPUT_CLS =
  "rounded-md border border-line bg-paper/70 px-2 py-1 text-[11px] text-ink outline-none transition focus:border-moss focus:ring-1 focus:ring-moss/25 dark:border-[#2c3b33] dark:bg-[#101a15] dark:text-[#e6efe8] dark:focus:border-[#4fbfa4]";
const MINI_BTN =
  "shrink-0 rounded-md border border-line bg-white px-2 py-1 text-[10.5px] font-bold text-ink-3 transition hover:border-moss/50 hover:text-moss-deep active:scale-95 dark:border-[#2c3b33] dark:bg-[#131f19] dark:text-[#b9cbbf] dark:hover:text-[#74d3b6]";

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

      {/* ------- node attributes ------- */}
      {p.selected && (
        <section className="flex flex-col gap-3">
          <SectionTitle zh="节点属性" en="Attributes" />
          <AttrEditor
            key={p.selected.id + ":" + p.topicVersion}
            node={p.selected}
            onReshape={p.onReshape}
            notify={p.notify}
          />
        </section>
      )}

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

/* ---------------- 节点属性编辑器（tags / hyperLink / image） ---------------- */

function AttrEditor({
  node,
  onReshape,
  notify,
}: {
  node: NodeObj;
  onReshape: (patch: Partial<NodeObj>) => void;
  notify: (msg: string) => void;
}) {
  const [tagInput, setTagInput] = useState("");
  const [linkInput, setLinkInput] = useState(node.hyperLink ?? "");
  const [imgUrl, setImgUrl] = useState(node.image?.url ?? "");
  const [imgW, setImgW] = useState<number>(node.image?.width ?? 180);
  const [imgH, setImgH] = useState<number>(node.image?.height ?? 100);

  const tags = (node.tags ?? []).map((t) => (typeof t === "string" ? t : t.text));

  const addTag = () => {
    const v = tagInput.trim();
    if (!v) return;
    if (tags.includes(v)) {
      notify("标签已存在");
      return;
    }
    onReshape({ tags: [...tags, v] });
    setTagInput("");
    notify(`已添加标签「${v}」`);
  };

  const applyLink = () => {
    const v = linkInput.trim();
    onReshape({ hyperLink: v || undefined });
    notify(v ? "超链接已更新" : "超链接已移除");
  };

  const applyImage = () => {
    if (!imgUrl.trim()) {
      notify("请先填写图片地址");
      return;
    }
    onReshape({
      image: { url: imgUrl.trim(), width: imgW || 180, height: imgH || 100, fit: "contain" },
    });
    notify("图片已更新");
  };

  return (
    <div className="anim-rise flex flex-col gap-3.5 rounded-xl border border-line bg-white p-3.5 dark:border-[#263630] dark:bg-[#182620]">
      {/* tags */}
      <AttrRow icon={IconTag} label="标签" hint="节点下方的小徽章">
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.length === 0 && <span className="text-[10.5px] text-fog-2">暂无标签</span>}
          {tags.map((t) => (
            <span
              key={t}
              className="flex items-center gap-1 rounded-md bg-moss-soft px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-moss-deep dark:bg-[#12302a] dark:text-[#74d3b6]"
            >
              {t}
              <button
                type="button"
                aria-label={`移除标签 ${t}`}
                onClick={() => {
                  onReshape({ tags: tags.filter((x) => x !== t) });
                  notify(`已移除标签「${t}」`);
                }}
                className="grid h-3.5 w-3.5 place-items-center rounded-sm transition hover:bg-coral/25 hover:text-coral dark:hover:text-[#e07b5f]"
              >
                <IconClose size={8} />
              </button>
            </span>
          ))}
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTag()}
            placeholder="回车添加"
            className={cn(INPUT_CLS, "w-[84px]")}
          />
        </div>
      </AttrRow>

      {/* hyperLink */}
      <AttrRow icon={IconLink} label="超链接" hint="节点文字右侧的跳转图标">
        <div className="flex gap-1.5">
          <input
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyLink()}
            placeholder="https://…"
            spellCheck={false}
            className={cn(INPUT_CLS, "min-w-0 flex-1")}
          />
          <button type="button" onClick={applyLink} className={MINI_BTN}>
            应用
          </button>
          {node.hyperLink && (
            <a
              href={node.hyperLink}
              target="_blank"
              rel="noreferrer"
              className={cn(MINI_BTN, "grid place-items-center")}
              title={node.hyperLink}
            >
              打开
            </a>
          )}
        </div>
      </AttrRow>

      {/* image */}
      <AttrRow icon={IconImage} label="图片" hint="显示在节点文字上方">
        <input
          value={imgUrl}
          onChange={(e) => setImgUrl(e.target.value)}
          placeholder="图片地址或 data URI"
          spellCheck={false}
          className={cn(INPUT_CLS, "w-full")}
        />
        <div className="mt-1.5 flex items-center gap-1.5">
          <input
            type="number"
            min={40}
            max={640}
            value={imgW}
            onChange={(e) => setImgW(Number(e.target.value))}
            className={cn(INPUT_CLS, "w-[62px]")}
            aria-label="宽度"
          />
          <span className="text-[10px] text-fog-2">×</span>
          <input
            type="number"
            min={40}
            max={640}
            value={imgH}
            onChange={(e) => setImgH(Number(e.target.value))}
            className={cn(INPUT_CLS, "w-[62px]")}
            aria-label="高度"
          />
          <button type="button" onClick={applyImage} className={MINI_BTN}>
            应用
          </button>
          {node.image && (
            <button
              type="button"
              onClick={() => {
                onReshape({ image: undefined });
                setImgUrl("");
                notify("图片已移除");
              }}
              className={cn(MINI_BTN, "hover:border-coral/50 hover:text-coral dark:hover:text-[#e07b5f]")}
            >
              移除
            </button>
          )}
        </div>
        {node.image?.url && (
          <img
            src={node.image.url}
            alt="节点图片预览"
            className="mt-2 max-h-16 rounded-md border border-line object-contain dark:border-[#2c3b33]"
          />
        )}
      </AttrRow>
    </div>
  );
}

function AttrRow({
  icon: Icon,
  label,
  hint,
  children,
}: {
  icon: typeof IconTag;
  label: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline gap-1.5">
        <Icon size={12} className="text-moss dark:text-[#4fbfa4]" />
        <span className="text-[11px] font-bold text-ink dark:text-[#dbe7de]">{label}</span>
        <span className="text-[9.5px] text-fog-2">{hint}</span>
      </div>
      {children}
    </div>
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
