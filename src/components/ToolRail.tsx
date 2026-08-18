import type { ComponentType, SVGProps } from "react";
import { cn } from "../lib/utils";
import {
  IconChild,
  IconSibling,
  IconTrash,
  IconUndo,
  IconRedo,
  IconExpand,
  IconCollapse,
  IconDirLeft,
  IconDirRight,
  IconDirSide,
  IconDirDown,
  IconZoomIn,
  IconZoomOut,
  IconFit,
  IconCenter,
  IconCompact,
} from "./Icons";

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

function RailBtn({
  icon: Icon,
  tip,
  onClick,
  active,
  disabled,
  danger,
}: {
  icon: IconType;
  tip: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      data-tip={tip}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group relative grid h-9 w-9 place-items-center rounded-[10px] transition-all duration-150",
        "text-[#93a69a] hover:bg-white/[0.07] hover:text-[#e8f0ea] active:scale-90",
        active && "bg-[#0E7C66]/25 text-[#74d3b6] ring-1 ring-[#0E7C66]/50",
        danger && !disabled && "hover:bg-[#B4452F]/20 hover:text-[#f0a08d]",
        disabled && "cursor-not-allowed opacity-30 hover:bg-transparent hover:text-[#93a69a]"
      )}
    >
      <Icon size={17} />
    </button>
  );
}

function Divider() {
  return <div className="my-1.5 h-px w-6 bg-white/10" />;
}

export interface ToolRailProps {
  hasSelection: boolean;
  isRootSelected: boolean;
  direction: number;
  compact: boolean;
  onChild: () => void;
  onSibling: () => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onDirection: (d: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onCenter: () => void;
  onToggleCompact: () => void;
}

export default function ToolRail(p: ToolRailProps) {
  return (
    <aside className="z-30 flex w-[54px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-white/[0.06] bg-[#18241e] py-3 slim-scroll">
      <RailBtn icon={IconChild} tip="新增子节点（Tab）" onClick={p.onChild} />
      <RailBtn
        icon={IconSibling}
        tip="新增同级节点（Enter）"
        onClick={p.onSibling}
        disabled={p.isRootSelected || !p.hasSelection}
      />
      <RailBtn
        icon={IconTrash}
        tip={p.isRootSelected ? "根节点不可删除" : "删除节点（Delete）"}
        onClick={p.onDelete}
        danger
        disabled={p.isRootSelected || !p.hasSelection}
      />

      <Divider />

      <RailBtn icon={IconUndo} tip="撤销（Ctrl+Z）" onClick={p.onUndo} />
      <RailBtn icon={IconRedo} tip="重做（Ctrl+Y）" onClick={p.onRedo} />

      <Divider />

      <RailBtn icon={IconExpand} tip="展开全部" onClick={p.onExpandAll} />
      <RailBtn icon={IconCollapse} tip="收起全部" onClick={p.onCollapseAll} />

      <Divider />

      <RailBtn
        icon={IconDirLeft}
        tip="仅左侧布局"
        active={p.direction === 0}
        onClick={() => p.onDirection(0)}
      />
      <RailBtn
        icon={IconDirRight}
        tip="仅右侧布局"
        active={p.direction === 1}
        onClick={() => p.onDirection(1)}
      />
      <RailBtn
        icon={IconDirSide}
        tip="双侧布局"
        active={p.direction === 2}
        onClick={() => p.onDirection(2)}
      />
      <RailBtn
        icon={IconDirDown}
        tip="向下布局（组织结构图）"
        active={p.direction === 3}
        onClick={() => p.onDirection(3)}
      />

      <Divider />

      <RailBtn icon={IconZoomIn} tip="放大" onClick={p.onZoomIn} />
      <RailBtn icon={IconZoomOut} tip="缩小" onClick={p.onZoomOut} />
      <RailBtn icon={IconFit} tip="缩放至适应画布" onClick={p.onFit} />
      <RailBtn icon={IconCenter} tip="回到中心" onClick={p.onCenter} />

      <Divider />

      <RailBtn
        icon={IconCompact}
        tip="紧凑模式（缩小节点间距）"
        active={p.compact}
        onClick={p.onToggleCompact}
      />
    </aside>
  );
}
