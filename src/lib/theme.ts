import type { Theme } from "mind-elixir";

/**
 * 自定义 Mind Elixir 主题。
 * v6-next 的主题结构：palette（主分支色板，按分支顺序循环）+ cssVar（画布变量）。
 * `--bgcolor` 设为 transparent，让外层工作台的点阵纸面透出来。
 */

export const LAB_LIGHT: Theme = {
  name: "Verdant Lab",
  type: "light",
  palette: [
    "#0E7C66",
    "#C0731D",
    "#40628A",
    "#8A4A6C",
    "#B4452F",
    "#5E7F3B",
    "#2E6E73",
    "#9C5A24",
  ],
  cssVar: {
    "--node-gap-x": "34px",
    "--node-gap-y": "12px",
    "--main-gap-x": "70px",
    "--main-gap-y": "44px",
    "--root-radius": "16px",
    "--main-radius": "11px",
    "--root-color": "#F2EFE4",
    "--root-bgcolor": "#182420",
    "--root-border-color": "rgba(24,36,32,0)",
    "--main-border": "",
    "--main-color": "#24312C",
    "--main-bgcolor": "#FFFFFF",
    "--main-bgcolor-transparent": "rgba(255,255,255,0.88)",
    "--topic-padding": "4px",
    "--color": "#46554D",
    "--bgcolor": "transparent",
    "--selected": "#0E7C66",
    "--accent-color": "#C0731D",
    "--panel-color": "#24312C",
    "--panel-bgcolor": "#FFFFFF",
    "--panel-border-color": "#E2E7DD",
    "--map-padding": "64px 96px",
  },
};

export const LAB_DARK: Theme = {
  name: "Ink Lab",
  type: "dark",
  palette: [
    "#4FBFA4",
    "#E0A458",
    "#7FA3CC",
    "#C585A8",
    "#E07B5F",
    "#9DB86B",
    "#5FA8AE",
    "#C98F4F",
  ],
  cssVar: {
    "--node-gap-x": "34px",
    "--node-gap-y": "12px",
    "--main-gap-x": "70px",
    "--main-gap-y": "44px",
    "--root-radius": "16px",
    "--main-radius": "11px",
    "--root-color": "#101714",
    "--root-bgcolor": "#E9EFE6",
    "--root-border-color": "rgba(233,239,230,0)",
    "--main-border": "",
    "--main-color": "#DCE7DE",
    "--main-bgcolor": "#22312A",
    "--main-bgcolor-transparent": "rgba(34,49,42,0.88)",
    "--topic-padding": "4px",
    "--color": "#B4C4B9",
    "--bgcolor": "transparent",
    "--selected": "#4FBFA4",
    "--accent-color": "#E0A458",
    "--panel-color": "#DCE7DE",
    "--panel-bgcolor": "#1B2822",
    "--panel-border-color": "#2C3B33",
    "--map-padding": "64px 96px",
  },
};
