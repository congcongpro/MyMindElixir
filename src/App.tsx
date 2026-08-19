import { useCallback, useEffect, useRef, useState } from "react";
import MindElixir from "mind-elixir";
import "mind-elixir/style";
import type { MindElixirData, NodeObj, Operation } from "mind-elixir";

import { LAB_LIGHT, LAB_DARK } from "./lib/theme";
import { sampleMap, blankMap } from "./data/sampleMap";
import { cn, countTree, downloadJson, OP_LABEL, opTopic, DIRECTION_LABEL } from "./lib/utils";

import ToolRail from "./components/ToolRail";
import Inspector, { type InspectorStats } from "./components/Inspector";
import ApiDrawer from "./components/ApiDrawer";
import ContextMenuLab from "./components/ContextMenuLab";
import {
  LogoMark,
  IconSun,
  IconMoon,
  IconNew,
  IconImport,
  IconExport,
  IconCode,
  IconGitHub,
} from "./components/Icons";

interface Toast {
  id: number;
  msg: string;
  tone: "ok" | "warn" | "err";
}

interface LastOp {
  label: string;
  topic: string;
  ts: number;
}

const ME_VERSION = "6.0.0-next.4";

export default function App() {
  /* ---------------- state ---------------- */
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState<NodeObj | null>(null);
  const [stats, setStats] = useState<InspectorStats>({ count: 0, depth: 0, main: 0, arrows: 0, summaries: 0 });
  const [scalePct, setScalePct] = useState(100);
  const [direction, setDirection] = useState<number>(MindElixir.SIDE);
  const [compact, setCompact] = useState(false);
  const [lastOp, setLastOp] = useState<LastOp | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [topicVersion, setTopicVersion] = useState(0);

  /* ---------------- refs ---------------- */
  const mapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const mindRef = useRef<MindElixir | null>(null);
  const rootIdRef = useRef<string>("");
  const selectedRef = useRef<NodeObj | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);
  const committedTitle = useRef("");

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  const pushToast = useCallback((msg: string, tone: Toast["tone"] = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  const refreshStats = useCallback(() => {
    const m = mindRef.current;
    if (!m) return;
    const data = m.getData();
    const t = countTree(data.nodeData);
    setStats({
      count: t.count,
      depth: t.depth,
      main: t.main,
      arrows: m.arrows?.length ?? 0,
      summaries: m.summaries?.length ?? 0,
    });
  }, []);

  /* ---------------- mind-elixir lifecycle ---------------- */
  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;

    const mind = new MindElixir({
      el,
      direction: MindElixir.SIDE,
      editable: true,
      contextMenu: true,
      toolBar: false,
      keypress: true,
      allowUndo: true,
      mouseSelectionButton: 2,
      // 注意：overflowHidden: true 会跳过鼠标交互模块(src/mouse.ts)的安装，
      // 导致点选/右键/平移全部失效 —— 画布裁剪交给 CSS 的 overflow:hidden 即可
      overflowHidden: false,
      newTopicName: "新分支",
      theme: LAB_LIGHT,
    });
    mindRef.current = mind;

    let disposed = false;
    const data = sampleMap();
    rootIdRef.current = data.nodeData.id;

    mind.init(data).then((err) => {
      if (disposed) return;
      if (err) {
        setInitError(err.message || "初始化失败");
        return;
      }
      setReady(true);
      committedTitle.current = (mind.meta?.title as string) ?? data.nodeData.topic;
      setTitle(committedTitle.current);
      setDirection(mind.direction);
      setScalePct(Math.round((mind.scaleVal ?? 1) * 100));
      const t = countTree(data.nodeData);
      setStats({ count: t.count, depth: t.depth, main: t.main, arrows: 0, summaries: 0 });
    });

    mind.bus.addListener("operation", (op: Operation) => {
      setLastOp({
        label: OP_LABEL[op.name] ?? op.name,
        topic: opTopic(op.target),
        ts: Date.now(),
      });
      refreshStats();
      const sel = selectedRef.current;
      if (sel && ["finishEdit", "reshapeNode", "setNodeTopic"].includes(op.name)) {
        const t = op.target as NodeObj;
        if (t && t.id === sel.id) setTopicVersion((v) => v + 1);
      }
    });
    mind.bus.addListener("selectNodes", (nodes) => setSelected(nodes[0] ?? null));
    mind.bus.addListener("unselectNodes", (nodes) =>
      setSelected((prev) => (prev && nodes.some((x) => x.id === prev.id) ? null : prev))
    );
    mind.bus.addListener("expandNode", () => {
      refreshStats();
      setSelected((s) => (s ? { ...s } : s));
    });
    mind.bus.addListener("scale", (s) => setScalePct(Math.round(s * 100)));
    mind.bus.addListener("changeDirection", (d) => setDirection(d));

    return () => {
      disposed = true;
      mind.destroy();
      mindRef.current = null;
    };
  }, [refreshStats]);

  /* ---------------- 鲁棒鼠标映射（不依赖 dist 补丁） ----------------
   * mind-elixir 的 BoxSelect 分支把"左键拖空白"硬编码进了框选路径，
   * 导致想要的"左键平移 / 右键框选"在 node_modules 补丁缺失时会双双失效。
   * 这里在捕获阶段直接接管：
   *   · 左键 + 空白  → 自己调 mind.move 平移（stopPropagation，绕开会"死机"的 BoxSelect 分支）
   *   · 右键 + 空白  → 预置 ptState=5(BoxSelect) 让内置 viselect 正常框选
   *   · 左键 + 节点  → 不干预，交给引擎做拖拽排序
   *   · 右键 + 节点  → 不干预，交给引擎弹上下文菜单
   */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !ready) return;

    let panning = false;
    let pid: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const isBlank = (t: EventTarget | null): boolean => {
      const el = t as HTMLElement | null;
      if (!el || !(el instanceof Element)) return false;
      if (!el.closest(".map-container")) return false;
      return !el.closest(".me-tpc");
    };

    const onDown = (e: PointerEvent) => {
      const m = mindRef.current as (MindElixir & { ptState?: number }) | null;
      if (!m || e.pointerType !== "mouse") return;
      if (e.button === 0 && isBlank(e.target)) {
        panning = true;
        pid = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        e.stopPropagation();
        e.preventDefault();
      } else if (e.button === 2 && isBlank(e.target)) {
        m.ptState = 5; // BoxSelect，放行给内置框选库
      }
    };
    const onMove = (e: PointerEvent) => {
      const m = mindRef.current;
      if (!panning || e.pointerId !== pid || !m) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      m.move(dx, dy);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === pid) {
        panning = false;
        pid = null;
      }
    };

    stage.addEventListener("pointerdown", onDown, true);
    stage.addEventListener("pointermove", onMove, true);
    stage.addEventListener("pointerup", onUp, true);
    stage.addEventListener("pointercancel", onUp, true);
    return () => {
      stage.removeEventListener("pointerdown", onDown, true);
      stage.removeEventListener("pointermove", onMove, true);
      stage.removeEventListener("pointerup", onUp, true);
      stage.removeEventListener("pointercancel", onUp, true);
    };
  }, [ready]);

  /* ---------------- actions ---------------- */
  const mind = () => mindRef.current;
  const rootTpc = () => {
    const m = mind();
    return m ? m.findEle(rootIdRef.current) : null;
  };

  const doAddChild = () => {
    const m = mind();
    if (!m || !ready) return;
    void m.addChild(m.currentNode ?? rootTpc() ?? undefined);
  };
  const doAddSibling = () => {
    const m = mind();
    if (!m || !ready || !m.currentNode) return;
    if (m.currentNode.nodeObj.id === rootIdRef.current) return;
    void m.insertSibling("after", m.currentNode);
  };
  const doDelete = () => {
    const m = mind();
    if (!m || !ready || !m.currentNode) return;
    if (m.currentNode.nodeObj.id === rootIdRef.current) return;
    void m.removeNodes([m.currentNode]);
    pushToast("节点已删除（Ctrl+Z 可撤销）", "warn");
  };
  const doRename = () => {
    const m = mind();
    if (!m || !ready) return;
    void m.beginEdit(m.currentNode ?? rootTpc() ?? undefined);
  };
  const doCommitTopic = (text: string) => {
    const m = mind();
    if (!m || !ready || !m.currentNode) return;
    void m.setNodeTopic(m.currentNode, text);
  };
  const doUndo = () => {
    const m = mind();
    if (!m || !ready) return;
    m.undo?.();
    refreshStats();
    setTopicVersion((v) => v + 1);
  };
  const doRedo = () => {
    const m = mind();
    if (!m || !ready) return;
    m.redo?.();
    refreshStats();
    setTopicVersion((v) => v + 1);
  };
  const doExpandAll = () => {
    const m = mind();
    const tpc = rootTpc();
    if (!m || !tpc) return;
    m.expandNodeAll(tpc, true);
    pushToast("已展开全部节点");
  };
  const doCollapseAll = () => {
    const m = mind();
    const tpc = rootTpc();
    if (!m || !tpc) return;
    m.expandNodeAll(tpc, false);
    pushToast("已收起全部节点");
  };
  const doToggleExpand = () => {
    const m = mind();
    if (!m || !m.currentNode) return;
    const collapsed = m.currentNode.nodeObj.expanded === false;
    m.expandNode(m.currentNode, collapsed);
  };
  const doFocus = () => {
    const m = mind();
    if (!m) return;
    if (m.isFocusMode) {
      m.cancelFocus();
    } else {
      const tpc = m.currentNode ?? rootTpc();
      if (tpc) m.focusNode(tpc);
    }
  };
  /* 节点属性编辑：tags / hyperLink / image 等字段经 reshapeNode 合并写入 */
  const doReshape = (patch: Partial<NodeObj>) => {
    const m = mind();
    const sel = selectedRef.current;
    if (!m || !sel) return;
    const tpc = m.findEle(sel.id);
    if (!tpc) return;
    void m.reshapeNode(tpc, patch).then(() => {
      refreshStats();
      setTopicVersion((v) => v + 1);
    });
  };

  const doDirection = (d: number) => {
    const m = mind();
    if (!m || !ready) return;
    const fns = [m.initLeft, m.initRight, m.initSide, m.initDown];
    fns[d]?.call(m);
    setDirection(d);
  };
  const doZoomIn = () => mind()?.scale((mind()?.scaleVal ?? 1) * 1.25);
  const doZoomOut = () => mind()?.scale((mind()?.scaleVal ?? 1) / 1.25);
  const doFit = () => mind()?.scaleFit();
  const doCenter = () => mind()?.toCenter();
  const doCompact = () => {
    const m = mind();
    if (!m) return;
    m.changeCompact(!m.compact);
    setCompact(!!m.compact);
    pushToast(m.compact ? "紧凑模式已开启" : "紧凑模式已关闭");
  };

  const doExport = useCallback(() => {
    const m = mindRef.current;
    if (!m || !ready) return;
    const data = m.getData();
    const out: MindElixirData = {
      ...data,
      meta: { ...(data.meta ?? {}), title: title || data.nodeData.topic },
    };
    const name = `${(title || data.nodeData.topic).replace(/[\\/:*?"<>|\s]+/g, "_")}.json`;
    downloadJson(name, out);
    pushToast(`已导出 ${name}`);
  }, [ready, title, pushToast]);

  const handleImport = async (file: File) => {
    const m = mindRef.current;
    if (!m || !ready) return;
    try {
      const parsed = JSON.parse(await file.text()) as MindElixirData;
      if (typeof parsed?.nodeData?.topic !== "string") throw new Error("bad shape");
      m.refresh(parsed);
      rootIdRef.current = parsed.nodeData.id;
      m.clearHistory?.();
      m.toCenter();
      setSelected(null);
      setDirection(m.direction);
      setCompact(!!m.compact);
      committedTitle.current = (m.meta?.title as string) ?? parsed.nodeData.topic;
      setTitle(committedTitle.current);
      refreshStats();
      pushToast(`导入成功 · ${countTree(parsed.nodeData).count} 个节点`);
    } catch {
      pushToast("导入失败：不是有效的 MindElixir JSON", "err");
    }
  };

  const doNewMap = () => {
    const m = mindRef.current;
    if (!m || !ready) return;
    const d = blankMap();
    m.refresh(d);
    rootIdRef.current = d.nodeData.id;
    m.clearHistory?.();
    m.toCenter();
    setSelected(null);
    setLastOp(null);
    committedTitle.current = d.nodeData.topic;
    setTitle(d.nodeData.topic);
    refreshStats();
    pushToast("已新建空白画布");
  };

  const doToggleTheme = () => {
    const next = !dark;
    setDark(next);
    mindRef.current?.changeTheme(next ? LAB_DARK : LAB_LIGHT, true);
    pushToast(next ? "已切换到墨夜主题" : "已切换到纸面主题");
  };

  const commitTitle = (v: string) => {
    const m = mindRef.current;
    if (!m) return;
    m.meta = { ...(m.meta ?? {}), title: v };
    if (v && v !== committedTitle.current) {
      committedTitle.current = v;
      pushToast("标题已更新");
    }
    setTitle(v);
  };

  /* ---------------- global keys ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        doExport();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doExport]);

  /* ---------------- derived ---------------- */
  const kind: "root" | "main" | "child" = !selected
    ? "root"
    : !selected.parent
      ? "root"
      : !(selected.parent as NodeObj).parent
        ? "main"
        : "child";

  /* ================= render ================= */
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col overflow-hidden bg-paper font-body text-ink",
        dark && "dark bg-[#0f1713] text-[#e6ece7]"
      )}
    >
      {/* ---------- top bar ---------- */}
      <header className="relative z-40 flex h-[54px] shrink-0 items-center gap-3 border-b border-white/[0.06] bg-[#18241e] px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-[#0E7C66]/25 text-[#67c9ad] ring-1 ring-white/10">
            <LogoMark size={18} />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[15px] font-bold tracking-tight text-[#eef4ee]">
                Mind Elixir
              </span>
              <span className="rounded-[5px] bg-[#C0731D]/25 px-1.5 py-px font-mono text-[9px] font-medium tracking-[0.14em] text-[#e0a458]">
                LAB
              </span>
            </div>
            <div className="text-[10px] font-medium tracking-wide text-[#7d9184]">
              思维导图引擎 · 实验台
            </div>
          </div>
          <span className="ml-1 hidden rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] text-[#7d9184] xl:inline">
            v{ME_VERSION}
          </span>
          <span
            title={
              "已应用的 mind-elixir 补丁（见 API 速查 → 补丁说明）：\n" +
              "① 子节点可拖入根节点（validate 双重修复）\n" +
              "② 拖拽排序命中区扩大到整个节点\n" +
              "③ 左键拖动 / 左键平移 / 右键框选（mouseSelectionButton=2）\n" +
              "④ 平移边界保持官方默认\n\n" +
              "看不到此徽章 = 浏览器缓存了旧构建，请 Ctrl+Shift+R 强制刷新"
            }
            className="ml-1 flex items-center gap-1.5 rounded-md border border-[#e0a458]/40 bg-[#C0731D]/20 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-[0.1em] text-[#e0a458]"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e0a458] opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#e0a458]" />
            </span>
            PATCH v3
          </span>
        </div>

        {/* map title */}
        <div className="flex flex-1 justify-center">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={(e) => commitTitle(e.target.value.trim() || "未命名导图")}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            placeholder="未命名导图"
            spellCheck={false}
            className="w-[min(400px,36vw)] rounded-lg border border-transparent bg-transparent px-3 py-1.5 text-center text-[13px] font-medium text-[#eef4ee] outline-none transition placeholder:text-[#5c6f63] focus:border-white/15 focus:bg-white/[0.05]"
          />
        </div>

        {/* actions */}
        <div className="flex items-center gap-1">
          <TopBtn tip="切换深浅色主题" onClick={doToggleTheme}>
            {dark ? <IconSun size={15} /> : <IconMoon size={15} />}
          </TopBtn>
          <TopBtn tip="新建空白导图" onClick={doNewMap}>
            <IconNew size={15} />
            <span className="hidden md:inline">新建</span>
          </TopBtn>
          <TopBtn tip="导入 JSON" onClick={() => fileRef.current?.click()}>
            <IconImport size={15} />
            <span className="hidden md:inline">导入</span>
          </TopBtn>
          <TopBtn tip="导出 JSON（Ctrl+S）" onClick={doExport}>
            <IconExport size={15} />
            <span className="hidden md:inline">导出</span>
          </TopBtn>
          <div className="mx-1.5 h-5 w-px bg-white/10" />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-[#0E7C66] px-3 text-[12px] font-bold text-[#eafff6] shadow-[0_4px_14px_-4px_rgb(14_124_102/0.6)] transition hover:bg-[#0a5f4e] active:scale-95"
          >
            <IconCode size={14} />
            API 速查
          </button>
          <a
            href="https://github.com/SSShooter/mind-elixir-core"
            target="_blank"
            rel="noreferrer"
            title="GitHub 仓库"
            className="ml-1 grid h-8 w-8 place-items-center rounded-lg text-[#93a69a] transition hover:bg-white/[0.07] hover:text-[#e8f0ea] active:scale-90"
          >
            <IconGitHub size={16} />
          </a>
        </div>
      </header>

      {/* ---------- body ---------- */}
      <div className="flex min-h-0 flex-1">
        <ToolRail
          hasSelection={!!selected}
          isRootSelected={kind === "root"}
          direction={direction}
          compact={compact}
          onChild={doAddChild}
          onSibling={doAddSibling}
          onDelete={doDelete}
          onUndo={doUndo}
          onRedo={doRedo}
          onExpandAll={doExpandAll}
          onCollapseAll={doCollapseAll}
          onDirection={doDirection}
          onZoomIn={doZoomIn}
          onZoomOut={doZoomOut}
          onFit={doFit}
          onCenter={doCenter}
          onToggleCompact={doCompact}
        />

        {/* canvas */}
        <main ref={stageRef} className="relative min-w-0 flex-1">
          <div className="canvas-dots absolute inset-0 bg-[#e7ede6] dark:bg-[#0e1613]" />
          <div className="canvas-tint absolute inset-0" />
          <div ref={mapRef} className="absolute inset-0" />
          <div className="canvas-vignette pointer-events-none absolute inset-0" />

          {/* 右键菜单实验室 */}
          <ContextMenuLab
            ready={ready}
            mindRef={mindRef}
            stageRef={stageRef}
            onMutate={refreshStats}
            notify={pushToast}
          />

          {/* first-run hint */}
          {ready && !lastOp && (
            <div className="anim-rise pointer-events-none absolute right-4 top-4 z-20 flex items-center gap-2 rounded-lg border border-line bg-white/85 px-3 py-2 font-mono text-[10.5px] text-fog shadow-sm backdrop-blur-sm dark:border-[#2c3b33] dark:bg-[#141f1a]/85 dark:text-[#9db3a6]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-moss" />
              左键拖节点排序 · 右键拖拽框选 · 右键菜单见左下实验室
            </div>
          )}

          {/* splash / error */}
          {!ready && (
            <div className="absolute inset-0 z-30 grid place-items-center bg-[#e7ede6]/80 dark:bg-[#0e1613]/85">
              {initError ? (
                <div className="anim-rise max-w-sm rounded-xl border border-coral/40 bg-white px-6 py-5 text-center shadow-pop dark:bg-[#182620]">
                  <p className="font-display text-[15px] font-bold text-coral">画布初始化失败</p>
                  <p className="mt-2 font-mono text-[11px] leading-relaxed text-fog">{initError}</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <span className="anim-breathe grid h-14 w-14 place-items-center rounded-2xl bg-[#182420] text-[#67c9ad] shadow-lift">
                    <LogoMark size={26} />
                  </span>
                  <p className="font-mono text-[11px] tracking-[0.2em] text-fog">
                    MOUNTING CANVAS…
                  </p>
                </div>
              )}
            </div>
          )}
        </main>

        <Inspector
          selected={selected}
          kind={kind}
          stats={stats}
          topicVersion={topicVersion}
          onCommitTopic={doCommitTopic}
          onRename={doRename}
          onAddChild={doAddChild}
          onAddSibling={doAddSibling}
          onToggleExpand={doToggleExpand}
          onFocus={doFocus}
          onDelete={doDelete}
          onReshape={doReshape}
          notify={pushToast}
        />
      </div>

      {/* ---------- status bar ---------- */}
      <footer className="relative z-40 flex h-[34px] shrink-0 items-center gap-4 border-t border-white/[0.06] bg-[#131d18] px-4">
        <div
          key={lastOp?.ts ?? 0}
          className={cn(
            "flex min-w-0 items-center gap-2 rounded-md px-2 py-0.5",
            lastOp && "anim-flash"
          )}
        >
          <span className="ping-wrap inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#4fbfa4] text-[#4fbfa4]" />
          <span className="truncate text-[11px] text-[#9db3a6]">
            {lastOp ? (
              <>
                <span className="font-bold text-[#cfe0d5]">{lastOp.label}</span>
                <span className="ml-1">{lastOp.topic}</span>
              </>
            ) : (
              "就绪 — 点击任意节点开始"
            )}
          </span>
        </div>

        <div className="hidden flex-1 items-center justify-center gap-3 lg:flex">
          {[
            ["Tab", "子节点"],
            ["Enter", "同级"],
            ["Del", "删除"],
            ["Ctrl Z", "撤销"],
          ].map(([k, d]) => (
            <span key={k} className="flex items-center gap-1.5 text-[10px] text-[#647a6e]">
              <span className="rounded border border-white/12 bg-white/[0.05] px-1.5 py-px font-mono text-[9.5px] text-[#9db3a6]">
                {k}
              </span>
              {d}
            </span>
          ))}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-3 font-mono text-[10.5px] text-[#7d9184]">
          <span>
            <b className="text-[#cfe0d5]">{stats.count}</b> 节点
          </span>
          <span className="text-white/15">|</span>
          <span>
            <b className="text-[#cfe0d5]">{scalePct}%</b> 缩放
          </span>
          <span className="text-white/15">|</span>
          <span>{DIRECTION_LABEL[direction]}</span>
          {compact && (
            <span className="rounded bg-[#C0731D]/25 px-1.5 py-px text-[9px] font-bold tracking-widest text-[#e0a458]">
              COMPACT
            </span>
          )}
        </div>
      </footer>

      {/* ---------- overlays ---------- */}
      <ApiDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImport(f);
          e.target.value = "";
        }}
      />

      <div className="pointer-events-none fixed bottom-12 right-4 z-[70] flex flex-col items-end gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-toast flex items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-2.5 text-[12.5px] font-medium text-ink shadow-pop dark:border-[#2c3b33] dark:bg-[#1b2822] dark:text-[#e6efe8]"
          >
            <span
              className={cn(
                "inline-block h-2 w-2 shrink-0 rounded-full",
                t.tone === "ok" && "bg-moss",
                t.tone === "warn" && "bg-amber",
                t.tone === "err" && "bg-coral"
              )}
            />
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}

function TopBtn({
  children,
  onClick,
  tip,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tip: string;
}) {
  return (
    <button
      type="button"
      title={tip}
      onClick={onClick}
      className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium text-[#b9c8bd] transition hover:bg-white/[0.07] hover:text-[#eef4ee] active:scale-95"
    >
      {children}
    </button>
  );
}
