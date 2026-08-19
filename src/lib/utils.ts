import type { NodeObj } from "mind-elixir";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export interface TreeStats {
  count: number;
  depth: number;
  main: number;
}

/** 递归统计节点数与最大深度 */
export function countTree(node: NodeObj | undefined | null): TreeStats {
  if (!node) return { count: 0, depth: 0, main: 0 };
  let count = 0;
  let depth = 0;
  const walk = (n: NodeObj, d: number) => {
    count += 1;
    if (d > depth) depth = d;
    n.children?.forEach((c) => walk(c, d + 1));
  };
  walk(node, 1);
  return { count, depth, main: node.children?.length ?? 0 };
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

/** operation 事件名 → 中文标签 */
export const OP_LABEL: Record<string, string> = {
  addChild: "新增子节点",
  insertSibling: "新增同级节点",
  insertParent: "插入父节点",
  removeNodes: "删除节点",
  copyNodes: "复制节点",
  beginEdit: "开始编辑",
  finishEdit: "完成编辑",
  reshapeNode: "改写节点",
  setNodeTopic: "修改主题",
  moveNodesIn: "移入节点",
  moveNodesBefore: "上移节点",
  moveNodesAfter: "下移节点",
  rmSubline: "移除子线",
  createArrow: "创建关联线",
  removeArrow: "删除关联线",
  reshapeArrow: "调整关联线",
  finishEditArrowLabel: "编辑关联标签",
  createSummary: "创建概要",
  removeSummary: "删除概要",
  finishEditSummary: "编辑概要",
};

export const DIRECTION_LABEL = ["仅左侧", "仅右侧", "双侧分布", "向下布局"] as const;

export function opTopic(target: unknown): string {
  if (Array.isArray(target)) {
    const first = target[0] as NodeObj | undefined;
    const suffix = target.length > 1 ? ` 等 ${target.length} 项` : "";
    return first ? `「${truncate(first.topic, 10)}」${suffix}` : "";
  }
  const n = target as NodeObj | undefined;
  return n ? `「${truncate(n.topic, 12)}」` : "";
}

export function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + "…" : s;
}
