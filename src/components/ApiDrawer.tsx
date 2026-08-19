import { useState, type ReactNode } from "react";
import { IconClose, IconCopy, IconCheck, IconExternal, IconGitHub, IconCode, IconZap } from "./Icons";

interface Snippet {
  id: string;
  title: string;
  note: string;
  code: string;
}

const SNIPPETS: Snippet[] = [
  {
    id: "init",
    title: "安装与初始化",
    note: "v6 起 init 变为异步方法，构造器只接收配置",
    code: `import MindElixir from 'mind-elixir'

const mind = new MindElixir({
  el: '#map',              // 容器元素
  direction: MindElixir.SIDE,
  allowUndo: true,
  keypress: true,
  theme: myTheme,          // 可选自定义主题
})

await mind.init(data)      // 异步装载数据`,
  },
  {
    id: "bus",
    title: "事件总线",
    note: "所有数据变更与视图状态都经过 bus 广播",
    code: `mind.bus.addListener('operation', op => {
  console.log(op.name, op.target)
  // addChild / removeNodes / finishEdit ...
})

mind.bus.addListener('selectNodes', nodes => {})
mind.bus.addListener('scale', s => {})
mind.bus.addListener('changeDirection', d => {})`,
  },
  {
    id: "ops",
    title: "节点操作",
    note: "操作方法均为异步，作用对象是 Topic 元素",
    code: `const tpc = mind.currentNode   // 当前选中节点

await mind.addChild(tpc)             // 子节点
await mind.insertSibling('after', tpc) // 同级节点
await mind.insertParent(tpc)         // 父节点
await mind.setNodeTopic(tpc, '新主题')
await mind.removeNodes([tpc])

mind.undo()  // allowUndo: true 时可用
mind.redo()`,
  },
  {
    id: "data",
    title: "数据模型",
    note: "getData() 返回的纯 JSON 可直接持久化",
    code: `type MindElixirData = {
  nodeData: {
    id: string
    topic: string
    children?: NodeObj[]
    tags?: string[]
    branchColor?: string  // 覆盖调色板
    expanded?: boolean
  }
  arrows?: Arrow[]       // 节点关联线
  summaries?: Summary[]  // 分支概要
  meta?: Record<string, any>
}`,
  },
  {
    id: "theme",
    title: "主题定制",
    note: "palette 决定主分支配色，cssVar 控制画布变量",
    code: `const theme = {
  name: 'Verdant',
  type: 'light',
  palette: ['#0E7C66', '#C0731D', '#40628A'],
  cssVar: {
    '--root-bgcolor': '#182420',
    '--main-bgcolor': '#ffffff',
    '--selected': '#0E7C66',
    '--bgcolor': 'transparent',
    // ...共二十余个变量
  },
}

mind.changeTheme(theme, true)  // 运行时热切换`,
  },
];

const KW = /\b(import|from|const|let|new|await|type|export|return|true|false)\b/g;

function Hi({ code }: { code: string }): ReactNode {
  return code.split("\n").map((line, i) => {
    const parts: ReactNode[] = [];
    const commentIdx = line.indexOf("//");
    const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
    const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : "";

    let last = 0;
    let m: RegExpExecArray | null;
    const re = new RegExp(
      `('[^']*')|${KW.source}|(\\b[A-Za-z_$][\\w$]*(?=\\())`,
      "g"
    );
    let key = 0;
    while ((m = re.exec(codePart)) !== null) {
      if (m.index > last) parts.push(codePart.slice(last, m.index));
      if (m[1]) {
        parts.push(
          <span key={key++} className="c-str">
            {m[1]}
          </span>
        );
      } else if (m[2]) {
        parts.push(
          <span key={key++} className="c-kw">
            {m[2]}
          </span>
        );
      } else {
        parts.push(
          <span key={key++} className="c-fn">
            {m[3]}
          </span>
        );
      }
      last = m.index + m[0].length;
    }
    if (last < codePart.length) parts.push(codePart.slice(last));

    return (
      <span key={i}>
        {parts}
        {commentPart && <span className="c-com">{commentPart}</span>}
        {"\n"}
      </span>
    );
  });
}

export default function ApiDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);

  if (!open) return null;

  const copy = async (s: Snippet) => {
    try {
      await navigator.clipboard.writeText(s.code);
      setCopied(s.id);
      setTimeout(() => setCopied(null), 1400);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <>
      <div className="anim-backdrop fixed inset-0 z-40 bg-[#10201a]/45" onClick={onClose} />
      <div className="anim-drawer fixed right-0 top-0 z-50 flex h-full w-full max-w-[460px] flex-col border-l border-line bg-mist shadow-lift dark:border-[#263630] dark:bg-[#111b16]">
        {/* header */}
        <header className="flex items-center gap-3 border-b border-line px-5 py-4 dark:border-[#263630]">
          <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-[#182420] text-[#74d3b6] dark:bg-[#0d1512]">
            <IconCode size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[15px] font-bold tracking-tight text-ink dark:text-[#e6efe8]">
              API 速查
            </h2>
            <p className="truncate font-mono text-[10.5px] text-fog">
              SSShooter/mind-elixir-core · v6.0.0-next.4 · MIT
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-fog transition hover:bg-line/60 hover:text-ink active:scale-90 dark:hover:bg-[#22312a] dark:hover:text-[#e6efe8]"
          >
            <IconClose size={16} />
          </button>
        </header>

        {/* body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 slim-scroll">
          {/* patch notes */}
          <section className="anim-rise mb-5 rounded-xl border border-[#e3c99a] bg-[#f9efdd] p-3.5 dark:border-[#4a3a1c] dark:bg-[#241d0f]">
            <h3 className="mb-2 flex items-center gap-1.5 text-[12.5px] font-bold text-[#8a5312] dark:text-[#e0a458]">
              <IconZap size={12} />
              补丁说明 · 本实验台对 mind-elixir dist 打了 5 个补丁
            </h3>
            <ul className="flex list-disc flex-col gap-1 pl-4 text-[11px] leading-relaxed text-[#6b5a3a] dark:text-[#b8a878]">
              <li>
                <b>拖放校验放开根节点（两处缺一不可）</b>：① validate 去掉
                <code className="mx-0.5 rounded bg-black/10 px-1 font-mono text-[10px]">e.nodeObj.parent</code>
                条件（移植 issues 开发者 diff）；② 根节点的父容器是整棵树，
                <code className="mx-0.5 rounded bg-black/10 px-1 font-mono text-[10px]">contains()</code>
                恒为真会二次拦截，需对 <code className="mx-0.5 rounded bg-black/10 px-1 font-mono text-[10px]">.me-root</code>
                目标置 false —— <b>原 diff 思路可行，但只改①仍拖不进，必须两处同改</b>
              </li>
              <li>
                <b>移入根节点保留方向</b>：moveNodes 的目标为根时保留原
                <code className="mx-0.5 rounded bg-black/10 px-1 font-mono text-[10px]">direction</code>
                （缺省 0），防止分支乱跳侧
              </li>
              <li>
                <b>拖拽排序命中区扩大</b>：插入位置检测从仅认节点文字扩大到整个节点（含 padding），上下拖动排序不再需要精确对准
              </li>
              <li>
                <b>框选跟随 mouseSelectionButton</b>：pointerdown 的 BoxSelect 分支改为按
                <code className="mx-0.5 rounded bg-black/10 px-1 font-mono text-[10px]">mouseSelectionButton</code>
                判定，配合该选项=2 实现「左键拖空白平移 / 左键拖节点排序 / 右键拖拽框选 / 右键单击菜单」
              </li>
              <li>
                <b>平移边界保持官方默认</b>：v6-next 的「中心钳制」（导图至少挡住半个画布、不会完全移出）为刻意设计，已恢复
              </li>
            </ul>
            <p className="mt-2 text-[10px] leading-relaxed text-[#8a7a55] dark:text-[#8f8158]">
              生产项目建议用 patch-package 固化这些修改：npx patch-package mind-elixir
            </p>
          </section>

          <p className="mb-5 text-[12px] leading-relaxed text-fog dark:text-[#9db3a6]">
            本实验台正是基于下方 API 构建：左侧工具栏对应节点操作方法，底部状态栏订阅{" "}
            <code className="rounded bg-line/50 px-1 font-mono text-[11px] text-moss-deep dark:bg-[#22312a] dark:text-[#74d3b6]">
              operation
            </code>{" "}
            事件，深浅色切换调用{" "}
            <code className="rounded bg-line/50 px-1 font-mono text-[11px] text-moss-deep dark:bg-[#22312a] dark:text-[#74d3b6]">
              changeTheme
            </code>
            。
          </p>

          <div className="flex flex-col gap-5">
            {SNIPPETS.map((s, idx) => (
              <section key={s.id} className="anim-rise" style={{ animationDelay: `${idx * 55}ms` }}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-[11px] font-bold text-amber">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="text-[13px] font-bold text-ink dark:text-[#dbe7de]">{s.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(s)}
                    className="flex items-center gap-1.5 rounded-md border border-line bg-white px-2 py-1 text-[10.5px] font-medium text-fog transition hover:border-moss/50 hover:text-moss-deep active:scale-95 dark:border-[#2c3b33] dark:bg-[#182620] dark:text-[#9db3a6] dark:hover:text-[#74d3b6]"
                  >
                    {copied === s.id ? <IconCheck size={12} /> : <IconCopy size={12} />}
                    {copied === s.id ? "已复制" : "复制"}
                  </button>
                </div>
                <p className="mb-2 text-[11px] text-fog-2">{s.note}</p>
                <pre className="code-block">
                  <Hi code={s.code} />
                </pre>
              </section>
            ))}
          </div>
        </div>

        {/* footer */}
        <footer className="flex items-center gap-2 border-t border-line px-5 py-3.5 dark:border-[#263630]">
          <a
            href="https://github.com/SSShooter/mind-elixir-core"
            target="_blank"
            rel="noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#182420] px-3 py-2 text-[12px] font-bold text-[#e8f0ea] transition hover:bg-[#22352c] active:scale-[0.98] dark:bg-[#e9efe6] dark:text-[#101714] dark:hover:bg-white"
          >
            <IconGitHub size={15} />
            在 GitHub 查看源码
          </a>
          <a
            href="https://www.npmjs.com/package/mind-elixir"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-[12px] font-bold text-ink-3 transition hover:border-moss/50 hover:text-moss-deep active:scale-[0.98] dark:border-[#2c3b33] dark:bg-[#182620] dark:text-[#cfe0d5] dark:hover:text-[#74d3b6]"
          >
            <IconExternal size={14} />
            npm
          </a>
        </footer>
      </div>
    </>
  );
}
