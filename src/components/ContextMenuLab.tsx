import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type MindElixir from "mind-elixir";
import { cn } from "../lib/utils";
import {
  IconFlask,
  IconZap,
  IconChevronDown,
  IconMouseRight,
  IconPulse,
  IconChild,
  IconSibling,
  IconEdit,
  IconTrash,
  IconLink,
  IconLinkBoth,
  IconSummary,
} from "./Icons";

/**
 * 右键菜单实验室
 * ------------------------------------------------------------------
 * 研究发现（mind-elixir@6.0.0-next.4 · src/mouse.ts + src/plugin/contextMenu.ts）：
 *
 * contextmenu 事件处理链：
 *   ① t.preventDefault()                      —— 浏览器菜单永远被压掉
 *   ② setTimeout(..., 200)                    —— 固定 200ms 才广播 showContextMenu
 *   ③ 守卫 panHelper.moved || ptState∉{Idle,Pan} —— 命中即静默 return
 *   ④ 插件再验 target.classList.contains('me-tpc') —— 不命中也静默 return
 *
 * 因为 ① 已经 preventDefault，③④ 的任何失败都"毫无反馈"——
 * 这就是官网 demo"按两次才弹一次"的根源：
 *   · 落点在 .me-parent 的 padding（节点文字两侧各 30px）→ ④ 静默丢弃
 *   · 按住时手抖 ≥1px（moved 无阈值）→ ③ 静默丢弃
 *
 * 本组件提供：
 *   · 事件遥测：把每次右键的 target / moved / ptState / 原生判定结果打出来
 *   · 增强补丁：capture 阶段拦截，0ms 响应 + padding 区域也算命中
 */

type Mode = "native" | "patched";
type Verdict = "ok200" | "dropTarget" | "dropMoved" | "dropState" | "browser" | "patched" | "patchedMiss" | "ui";

interface LogEntry {
  id: number;
  ts: string;
  target: string;
  moved: boolean;
  pt: string;
  verdict: Verdict;
}

interface MenuState {
  x: number;
  y: number;
  tpc: HTMLElement;
  isRoot: boolean;
}

/** 与源码一致的状态机枚举（src/mouse.ts: a = { Idle:0, Pinch:1, DragWait:2, Drag:3, Pan:4, BoxSelect:5 }） */
const PT_NAME: Record<number, string> = {
  0: "Idle",
  1: "Pinch",
  2: "DragWait",
  3: "Drag",
  4: "Pan",
  5: "BoxSelect",
};

const VERDICT_META: Record<Verdict, { label: string; cls: string }> = {
  ok200: { label: "200ms 后显示", cls: "bg-[#3a2c14] text-[#e0a458]" },
  dropTarget: { label: "静默丢弃·命中", cls: "bg-[#3a221c] text-[#e07b5f]" },
  dropMoved: { label: "静默丢弃·抖动", cls: "bg-[#3a221c] text-[#e07b5f]" },
  dropState: { label: "静默丢弃·状态", cls: "bg-[#3a221c] text-[#e07b5f]" },
  browser: { label: "浏览器菜单", cls: "bg-[#22312a] text-[#9db3a6]" },
  patched: { label: "增强·即时显示", cls: "bg-[#123a30] text-[#74d3b6]" },
  patchedMiss: { label: "增强·空白处", cls: "bg-[#22312a] text-[#9db3a6]" },
  ui: { label: "界面元素", cls: "bg-[#22312a] text-[#9db3a6]" },
};

function targetLabel(t: EventTarget | null): string {
  const el = t as HTMLElement | null;
  if (!el || !(el instanceof Element)) return "…";
  if (el.closest("[data-lab]")) return "实验面板";
  if (el.closest(".me-tpc")) return ".me-tpc";
  if (el.closest(".me-parent")) return ".me-parent·padding";
  if (el.closest(".map-container")) return ".map-container";
  return "画布外";
}

export interface ContextMenuLabProps {
  ready: boolean;
  mindRef: RefObject<MindElixir | null>;
  stageRef: RefObject<HTMLElement | null>;
  onMutate: () => void;
  notify: (msg: string) => void;
}

let logSeq = 0;

export default function ContextMenuLab({ ready, mindRef, stageRef, onMutate, notify }: ContextMenuLabProps) {
  const patchActive = (window as { __ME_LAB_PATCH__?: string }).__ME_LAB_PATCH__;
  const [mode, setMode] = useState<Mode>("native");
  const [collapsed, setCollapsed] = useState(false);
  const [events, setEvents] = useState<LogEntry[]>([]);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const patchedRef = useRef(false);
  patchedRef.current = mode === "patched";

  const pushLog = useCallback((e: MouseEvent, verdict: Verdict) => {
    const m = mindRef.current as (MindElixir & { ptState?: number }) | null;
    const moved = !!m?.panHelper?.moved;
    const pt = PT_NAME[m?.ptState ?? 0] ?? "?";
    setEvents((prev) =>
      [
        {
          id: ++logSeq,
          ts: new Date().toLocaleTimeString("zh-CN", { hour12: false }),
          target: targetLabel(e.target),
          moved,
          pt,
          verdict,
        },
        ...prev,
      ].slice(0, 8)
    );
  }, [mindRef]);

  /** 按源码逻辑计算原生管线的判定结果 */
  const nativeVerdict = useCallback(
    (e: MouseEvent): Verdict => {
      const el = e.target as HTMLElement | null;
      if (el instanceof Element && el.closest("[data-lab]")) return "ui";
      const inMap = !!(el && el instanceof Element && el.closest(".map-container"));
      if (!inMap) return "browser";
      const m = mindRef.current as (MindElixir & { ptState?: number }) | null;
      const moved = !!m?.panHelper?.moved;
      const pt = m?.ptState ?? 0;
      if (moved) return "dropMoved";
      if (pt !== 0 && pt !== 4) return "dropState";
      const hit = !!(el && el instanceof Element && el.classList.contains("me-tpc"));
      return hit ? "ok200" : "dropTarget";
    },
    [mindRef]
  );

  /* ------- 遥测监听（冒泡阶段，两种模式都工作） ------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !ready) return;
    const onCtx = (e: MouseEvent) => {
      if ((e as MouseEvent & { __lab?: boolean }).__lab) return; // 增强模式已记录
      pushLog(e, nativeVerdict(e));
    };
    stage.addEventListener("contextmenu", onCtx);
    return () => stage.removeEventListener("contextmenu", onCtx);
  }, [ready, stageRef, pushLog, nativeVerdict]);

  /* ------- 增强补丁（capture 阶段拦截原生 200ms 管线） ------- */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !ready || mode !== "patched") return;
    const onCtx = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el || el.closest("[data-lab]")) return; // 面板自身不劫持
      e.preventDefault();
      e.stopPropagation();
      (e as MouseEvent & { __lab?: boolean }).__lab = true;

      const tpc = (el.closest(".me-tpc") ??
        el.closest(".me-parent")?.querySelector(":scope > .me-tpc")) as HTMLElement | null;
      if (!tpc || !mindRef.current) {
        pushLog(e, "patchedMiss");
        setMenu(null);
        return;
      }
      pushLog(e, "patched");
      try {
        mindRef.current.selectNode(tpc as never);
      } catch {
        /* noop */
      }
      setMenu({ x: e.clientX, y: e.clientY, tpc, isRoot: !!tpc.closest(".me-root") });
    };
    stage.addEventListener("contextmenu", onCtx, true);
    return () => stage.removeEventListener("contextmenu", onCtx, true);
  }, [ready, mode, stageRef, mindRef, pushLog]);

  /* ------- 关闭菜单：点别处 / Esc ------- */
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  /* 模式切回原生时收起自定义菜单 */
  useEffect(() => {
    if (mode === "native") setMenu(null);
  }, [mode]);

  const act = useCallback(
    async (run: (m: MindElixir, tpc: never) => Promise<unknown>, msg: string) => {
      const m = mindRef.current;
      const tpc = menu?.tpc;
      setMenu(null);
      if (!m || !tpc) return;
      try {
        await run(m, tpc as never);
        notify(msg);
        onMutate();
      } catch {
        /* 操作被 before 钩子拦截等 */
      }
    },
    [menu, mindRef, notify, onMutate]
  );

  /** 复刻官方 demo 的连线交互：随后点击任意目标节点完成 createArrow */
  const startLink = useCallback(
    (bidirectional: boolean) => {
      const m = mindRef.current;
      const from = menu?.tpc;
      setMenu(null);
      if (!m || !from) return;
      notify(bidirectional ? "请点击目标节点，创建双向关联线" : "请点击目标节点，完成连线");
      const onPick = (ev: Event) => {
        const e = ev as MouseEvent;
        e.preventDefault();
        const el = e.target as HTMLElement | null;
        const tpc = el?.closest?.(".me-tpc") as HTMLElement | null;
        if (tpc && tpc !== from) {
          m.createArrow(from as never, tpc as never, bidirectional ? { bidirectional: true } : undefined);
          notify(bidirectional ? "双向关联线已创建" : "关联线已创建");
          onMutate();
        } else {
          notify("已取消连线");
        }
      };
      m.map.addEventListener("click", onPick, { once: true });
    },
    [menu, mindRef, notify, onMutate]
  );

  if (!ready) return null;

  interface MenuItem {
    icon: typeof IconChild;
    label: string;
    kbd: string;
    disabled: boolean;
    danger?: boolean;
    run: () => void;
  }
  const items: MenuItem[] = menu
    ? [
        {
          icon: IconChild,
          label: "新增子节点",
          kbd: "Tab",
          disabled: false,
          run: () => act((m, t) => m.addChild(t), "已新增子节点"),
        },
        {
          icon: IconSibling,
          label: "新增同级节点",
          kbd: "Enter",
          disabled: menu.isRoot,
          run: () => act((m, t) => m.insertSibling("after", t), "已新增同级节点"),
        },
        {
          icon: IconEdit,
          label: "重命名节点",
          kbd: "双击",
          disabled: false,
          run: () => act((m, t) => m.beginEdit(t), "进入就地编辑"),
        },
        {
          icon: IconLink,
          label: "添加关联线",
          kbd: "点目标",
          disabled: false,
          run: () => startLink(false),
        },
        {
          icon: IconLinkBoth,
          label: "双向关联线",
          kbd: "点目标",
          disabled: false,
          run: () => startLink(true),
        },
        {
          icon: IconSummary,
          label: "添加概要",
          kbd: "多选",
          disabled: false,
          run: () =>
            act(
              async (m) => {
                m.createSummary();
              },
              "概要已创建"
            ),
        },
        {
          icon: IconTrash,
          label: "删除节点",
          kbd: "Del",
          disabled: menu.isRoot,
          danger: true,
          run: () => act((m, t) => m.removeNodes([t]), "节点已删除"),
        },
      ]
    : [];

  const MENU_W = 208;
  const MENU_H = items.length * 37 + 14;
  const mx = menu ? Math.min(menu.x, window.innerWidth - MENU_W - 12) : 0;
  const my = menu ? Math.min(menu.y, window.innerHeight - MENU_H - 12) : 0;

  return (
    <>
      {/* ============ 实验面板 ============ */}
      <div
        data-lab
        className="anim-rise absolute bottom-4 left-4 z-30 w-[312px] select-none rounded-xl border border-white/10 bg-[#101a15]/[0.94] text-[#dbe7de] shadow-pop backdrop-blur-md"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* header */}
        <button
          type="button"
          className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left"
          onClick={() => setCollapsed((c) => !c)}
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0E7C66]/25 text-[#74d3b6] ring-1 ring-[#0E7C66]/40">
            <IconFlask size={15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[13px] font-bold leading-tight tracking-tight">
              右键菜单实验室
            </span>
            <span className="block font-mono text-[9.5px] text-[#647a6e]">
              src/mouse.ts · contextmenu pipeline
            </span>
          </span>
          <IconMouseRight size={16} className="hidden text-[#647a6e] sm:block" />
          <IconChevronDown
            size={15}
            className={cn("text-[#647a6e] transition-transform duration-200", collapsed && "rotate-180")}
          />
        </button>

        {/* 补丁装载状态：读取库模块注入的全局标记 */}
        <div
          className={cn(
            "mx-3.5 mb-2 flex items-center gap-2 rounded-md px-2.5 py-1.5 font-mono text-[10px] font-bold",
            patchActive
              ? "bg-[#12302a] text-[#74d3b6] ring-1 ring-[#0E7C66]/40"
              : "bg-[#3a221c] text-[#e07b5f] ring-1 ring-[#B4452F]/40"
          )}
        >
          <span
            className={cn(
              "inline-block h-1.5 w-1.5 shrink-0 rounded-full",
              patchActive ? "bg-[#4fbfa4]" : "anim-breathe bg-[#e07b5f]"
            )}
          />
          {patchActive
            ? `库补丁已装载 ${patchActive} · 拖入根节点/右键框选已启用`
            : "库补丁未装载（浏览器缓存了旧版）— 请强制刷新 Ctrl+Shift+R"}
        </div>

        {!collapsed && (
          <>
            {/* mode switch */}
            <div className="mx-3.5 mb-3 grid grid-cols-2 gap-1 rounded-lg bg-black/30 p-1">
              <button
                type="button"
                onClick={() => setMode("native")}
                className={cn(
                  "rounded-md px-2 py-1.5 text-[11.5px] font-bold transition-all duration-150",
                  mode === "native"
                    ? "bg-[#22312a] text-[#e8f0ea] shadow-sm ring-1 ring-white/10"
                    : "text-[#647a6e] hover:text-[#9db3a6]"
                )}
              >
                原生行为
              </button>
              <button
                type="button"
                onClick={() => setMode("patched")}
                className={cn(
                  "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11.5px] font-bold transition-all duration-150",
                  mode === "patched"
                    ? "bg-[#0E7C66] text-[#eafff7] shadow-sm"
                    : "text-[#647a6e] hover:text-[#74d3b6]"
                )}
              >
                <IconZap size={11} />
                增强补丁
              </button>
            </div>

            {/* root causes */}
            <div className="mx-3.5 mb-3 flex flex-col gap-[7px] rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5">
              <Cause n="1" tone="amber" text={<>事件经 <Mono>setTimeout(…, 200)</Mono> 固定延迟才广播</>} />
              <Cause n="2" tone="coral" text={<>守卫 <Mono>panHelper.moved</Mono> 无阈值，按住抖动 1px 即静默丢弃</>} />
              <Cause n="3" tone="coral" text={<>插件只认 <Mono>target ∈ .me-tpc</Mono>，节点两侧 30px padding 落点全静默</>} />
            </div>

            {/* event log */}
            <div className="mx-3.5 mb-3 overflow-hidden rounded-lg border border-white/[0.06] bg-black/35">
              <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-2.5 py-1.5">
                <IconPulse size={11} className="text-[#4fbfa4]" />
                <span className="text-[10px] font-bold tracking-[0.14em] text-[#647a6e]">
                  CONTEXTMENU 事件遥测
                </span>
              </div>
              <div className="max-h-[128px] overflow-y-auto slim-scroll">
                {events.length === 0 ? (
                  <p className="px-2.5 py-3 font-mono text-[10.5px] text-[#4d6156]">
                    等待右键事件 — 去节点上点一下试试
                  </p>
                ) : (
                  events.map((ev) => (
                    <div
                      key={ev.id}
                      className="anim-rise flex items-center gap-2 border-b border-white/[0.04] px-2.5 py-[5px] last:border-0"
                    >
                      <span className="font-mono text-[9.5px] tabular-nums text-[#4d6156]">{ev.ts}</span>
                      <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-[#9db3a6]">
                        {ev.target}
                      </span>
                      {ev.verdict !== "patched" && ev.verdict !== "patchedMiss" && (
                        <span
                          className={cn(
                            "font-mono text-[9px]",
                            ev.moved ? "text-[#e07b5f]" : "text-[#4d6156]"
                          )}
                          title={`panHelper.moved=${ev.moved} · ptState=${ev.pt}`}
                        >
                          {ev.moved ? "moved!" : `st:${ev.pt}`}
                        </span>
                      )}
                      <span
                        className={cn(
                          "shrink-0 rounded px-1.5 py-[2px] text-[9px] font-bold",
                          VERDICT_META[ev.verdict].cls
                        )}
                      >
                        {VERDICT_META[ev.verdict].label}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* hint */}
            <div className="border-t border-white/[0.07] px-3.5 py-2.5">
              {mode === "native" ? (
                <p className="text-[10.5px] leading-relaxed text-[#647a6e]">
                  复现方法：右键对准节点文字<strong className="text-[#e0a458]">边缘的空白</strong>，或按住时
                  <strong className="text-[#e07b5f]">轻微晃动</strong>——菜单静默消失，无任何提示。
                </p>
              ) : (
                <p className="text-[10.5px] leading-relaxed text-[#647a6e]">
                  已启用 capture 拦截：<strong className="text-[#74d3b6]">0ms 弹出</strong>、padding 区域算命中、
                  不受 moved 守卫影响。对比两种模式的遥测标签。
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {/* ============ 增强模式自定义菜单 ============ */}
      {menu && mode === "patched" && (
        <div
          data-lab-menu
          ref={menuRef}
          className="anim-toast fixed z-[75] overflow-hidden rounded-[10px] border border-white/10 bg-[#141f1a] py-[7px] shadow-pop"
          style={{ left: mx, top: my, width: MENU_W }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <p className="flex items-center gap-1.5 px-3 pb-1.5 pt-0.5 font-mono text-[9px] tracking-[0.14em] text-[#4d6156]">
            <IconZap size={9} className="text-[#4fbfa4]" />
            PATCHED · 0MS
          </p>
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              disabled={it.disabled}
              onClick={it.run}
              className={cn(
                "flex w-full items-center gap-2.5 px-3 py-[7px] text-left text-[12.5px] font-medium transition-colors duration-100",
                it.disabled
                  ? "cursor-not-allowed text-[#3d4f45]"
                  : it.danger
                    ? "text-[#e0a08d] hover:bg-[#3a221c]"
                    : "text-[#dbe7de] hover:bg-[#1d2b24]",
                !it.disabled && "active:bg-[#243630]"
              )}
            >
              <it.icon size={14} className={it.disabled ? "" : it.danger ? "text-[#e07b5f]" : "text-[#74d3b6]"} />
              <span className="flex-1">{it.label}</span>
              <kbd className="font-mono text-[9px] text-[#4d6156]">{it.kbd}</kbd>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Mono({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-black/40 px-1 py-px font-mono text-[10px] text-[#e2b06c]">{children}</code>
  );
}

function Cause({ n, tone, text }: { n: string; tone: "amber" | "coral"; text: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span
        className={cn(
          "mt-px grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full font-mono text-[9px] font-bold",
          tone === "amber" ? "bg-[#3a2c14] text-[#e0a458]" : "bg-[#3a221c] text-[#e07b5f]"
        )}
      >
        {n}
      </span>
      <p className="text-[10.5px] leading-relaxed text-[#9db3a6]">{text}</p>
    </div>
  );
}
