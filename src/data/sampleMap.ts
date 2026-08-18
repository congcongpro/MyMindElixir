import type { MindElixirData } from "mind-elixir";

/**
 * 示例导图：用 mind-elixir 自己的文档作为演示数据 ——
 * 这张图本身就是在介绍这个库。
 */
export function sampleMap(): MindElixirData {
  return {
    direction: 2,
    meta: { title: "Mind Elixir 上手地图", author: "mind-elixir-core" },
    nodeData: {
      id: "root-me",
      topic: "Mind Elixir",
      expanded: true,
      children: [
        {
          id: "start",
          topic: "快速上手",
          expanded: true,
          children: [
            { id: "start-1", topic: "npm i mind-elixir" },
            { id: "start-2", topic: "new MindElixir({ el })" },
            { id: "start-3", topic: "await mind.init(data)", tags: ["async"] },
            { id: "start-4", topic: "框架无关 · 原生 DOM 渲染" },
            { id: "start-5", topic: "内置拖拽 / 框选 / 缩放平移" },
          ],
        },
        {
          id: "data",
          topic: "数据模型",
          expanded: true,
          children: [
            { id: "data-1", topic: "nodeData：{ id, topic, children }" },
            { id: "data-2", topic: "节点可带 tags / icons / hyperLink / image" },
            { id: "data-3", topic: "branchColor 指定分支色" },
            { id: "data-4", topic: "meta 存放整图元数据" },
            { id: "data-5", topic: "arrows / summaries 关联线与概要" },
          ],
        },
        {
          id: "api",
          topic: "核心方法",
          expanded: true,
          children: [
            { id: "api-1", topic: "addChild / insertSibling / insertParent" },
            { id: "api-2", topic: "removeNodes · reshapeNode" },
            { id: "api-3", topic: "setNodeTopic · beginEdit" },
            { id: "api-4", topic: "undo / redo", tags: ["allowUndo"] },
            { id: "api-5", topic: "getData / getDataString" },
            { id: "api-6", topic: "scaleFit · toCenter · scale" },
            { id: "api-7", topic: "focusNode · expandNodeAll" },
          ],
        },
        {
          id: "bus",
          topic: "事件总线 bus",
          expanded: true,
          children: [
            { id: "bus-1", topic: "operation — 所有数据变更" },
            { id: "bus-2", topic: "selectNodes — 选中变化" },
            { id: "bus-3", topic: "scale / move / changeDirection" },
            { id: "bus-4", topic: "before 钩子可拦截操作", tags: ["高级"] },
          ],
        },
        {
          id: "theme",
          topic: "主题定制",
          expanded: true,
          children: [
            { id: "theme-1", topic: "palette 主分支色板" },
            { id: "theme-2", topic: "cssVar 二十余个画布变量" },
            { id: "theme-3", topic: "changeTheme 运行时热切换" },
            { id: "theme-4", topic: "generateMainBranch 自定义连线" },
          ],
        },
        {
          id: "eco",
          topic: "生态",
          expanded: true,
          children: [
            {
              id: "eco-1",
              topic: "GitHub: SSShooter/mind-elixir-core",
              hyperLink: "https://github.com/SSShooter/mind-elixir-core",
            },
            { id: "eco-2", topic: "mind-elixir-react / vue 封装" },
            { id: "eco-3", topic: "Lite 只读精简版" },
            { id: "eco-4", topic: "plaintextConverter 纯文本互转" },
            { id: "eco-5", topic: "LayoutSsr 服务端布局" },
          ],
        },
      ],
    },
  };
}

export function blankMap(topic = "未命名导图"): MindElixirData {
  return {
    direction: 2,
    meta: { title: topic },
    nodeData: {
      id: "root-" + Date.now().toString(36),
      topic,
      expanded: true,
      children: [],
    },
  };
}
