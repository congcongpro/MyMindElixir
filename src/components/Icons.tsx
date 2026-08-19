import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function make(node: ReactNode, displayName: string) {
  function Icon({ size = 18, ...rest }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...rest}
      >
        {node}
      </svg>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}

/** 品牌标记：三节点分子结构 */
export const LogoMark = make(
  <>
    <circle cx="12" cy="5.2" r="2.5" fill="currentColor" stroke="none" />
    <circle cx="5.4" cy="17.6" r="2.3" />
    <circle cx="18.6" cy="17.6" r="2.3" />
    <path d="M10.8 7.3 6.6 15.5M13.2 7.3l4.2 8.2M7.7 17.6h8.6" />
  </>,
  "LogoMark"
);

export const IconChild = make(
  <>
    <rect x="3" y="9" width="6.5" height="6.5" rx="1.6" />
    <path d="M9.5 12.2h3.5M13 6.5v11.5M13 6.5h3M13 18h3" />
    <rect x="16" y="4.2" width="4.6" height="4.6" rx="1.3" />
    <rect x="16" y="15.7" width="4.6" height="4.6" rx="1.3" />
  </>,
  "IconChild"
);

export const IconSibling = make(
  <>
    <rect x="3.5" y="3.5" width="8" height="5.6" rx="1.6" />
    <rect x="3.5" y="14.9" width="8" height="5.6" rx="1.6" />
    <path d="M7.5 9.1v5.8M17.5 11.5v6M14.5 14.5h6" />
  </>,
  "IconSibling"
);

export const IconTrash = make(
  <>
    <path d="M4 7h16M9.5 7V4.8A1 1 0 0 1 10.5 4h3a1 1 0 0 1 1 .8V7" />
    <path d="M6.2 7l.9 12.1a1 1 0 0 0 1 .9h7.8a1 1 0 0 0 1-.9L17.8 7" />
    <path d="M10 11v5.5M14 11v5.5" />
  </>,
  "IconTrash"
);

export const IconUndo = make(
  <>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h9.5a6 6 0 0 1 0 12H10" />
  </>,
  "IconUndo"
);

export const IconRedo = make(
  <>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9h-9.5a6 6 0 0 0 0 12H14" />
  </>,
  "IconRedo"
);

export const IconExpand = make(
  <>
    <path d="M6 8.5 12 3l6 5.5" />
    <path d="M6 15.5 12 21l6-5.5" />
  </>,
  "IconExpand"
);

export const IconCollapse = make(
  <>
    <path d="M6 4.5 12 10l6-5.5" />
    <path d="M6 19.5 12 14l6 5.5" />
  </>,
  "IconCollapse"
);

export const IconDirLeft = make(
  <>
    <circle cx="17.6" cy="12" r="2.6" />
    <circle cx="6" cy="6.4" r="2" />
    <circle cx="6" cy="17.6" r="2" />
    <path d="m15.2 10.8-7.4-3.5M15.2 13.2l-7.4 3.5" />
  </>,
  "IconDirLeft"
);

export const IconDirRight = make(
  <>
    <circle cx="6.4" cy="12" r="2.6" />
    <circle cx="18" cy="6.4" r="2" />
    <circle cx="18" cy="17.6" r="2" />
    <path d="m8.8 10.8 7.4-3.5M8.8 13.2l7.4 3.5" />
  </>,
  "IconDirRight"
);

export const IconDirSide = make(
  <>
    <circle cx="12" cy="12" r="2.5" />
    <circle cx="3.8" cy="8" r="1.7" />
    <circle cx="3.8" cy="16" r="1.7" />
    <circle cx="20.2" cy="8" r="1.7" />
    <circle cx="20.2" cy="16" r="1.7" />
    <path d="m9.7 10.9-4.4-2.2M9.7 13.1l-4.4 2.2M14.3 10.9l4.4-2.2M14.3 13.1l4.4 2.2" />
  </>,
  "IconDirSide"
);

export const IconDirDown = make(
  <>
    <circle cx="12" cy="5.6" r="2.5" />
    <circle cx="6.2" cy="18" r="2" />
    <circle cx="17.8" cy="18" r="2" />
    <path d="M10.9 7.8 7.2 16.2M13.1 7.8l3.7 8.4" />
  </>,
  "IconDirDown"
);

export const IconZoomIn = make(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3M8 11h6M11 8v6" />
  </>,
  "IconZoomIn"
);

export const IconZoomOut = make(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3M8 11h6" />
  </>,
  "IconZoomOut"
);

export const IconFit = make(
  <>
    <path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3" />
    <rect x="9" y="9" width="6" height="6" rx="1.2" />
  </>,
  "IconFit"
);

export const IconCenter = make(
  <>
    <circle cx="12" cy="12" r="3.4" />
    <path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5" />
  </>,
  "IconCenter"
);

export const IconFocus = make(
  <>
    <circle cx="12" cy="12" r="8.2" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <path d="M12 3.8v2.4M12 17.8v2.4M3.8 12h2.4M17.8 12h2.4" />
  </>,
  "IconFocus"
);

export const IconTarget = IconFocus;

export const IconCompact = make(
  <>
    <path d="M4 8.2h16M4 12h11M4 15.8h16" />
  </>,
  "IconCompact"
);

export const IconNew = make(
  <>
    <path d="M14 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V7.5z" />
    <path d="M14 3v4.5h4.5" />
    <path d="M12 11.5v6M9 14.5h6" />
  </>,
  "IconNew"
);

export const IconImport = make(
  <>
    <path d="M12 3.5v10M8.5 10l3.5 3.5L15.5 10" />
    <path d="M4 16.5v2A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-2" />
  </>,
  "IconImport"
);

export const IconExport = make(
  <>
    <path d="M12 13.5v-10M8.5 7 12 3.5 15.5 7" />
    <path d="M4 16.5v2A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-2" />
  </>,
  "IconExport"
);

export const IconCode = make(
  <>
    <path d="m8 6.5-5.5 5.5L8 17.5M16 6.5l5.5 5.5L16 17.5" />
  </>,
  "IconCode"
);

export const IconSun = make(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
  </>,
  "IconSun"
);

export const IconMoon = make(
  <>
    <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 6.8 6.8 0 0 0 20 14.5z" />
  </>,
  "IconMoon"
);

export const IconClose = make(
  <>
    <path d="m6 6 12 12M18 6 6 18" />
  </>,
  "IconClose"
);

export const IconCopy = make(
  <>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 14.5V6a2 2 0 0 1 2-2h8.5" />
  </>,
  "IconCopy"
);

export const IconCheck = make(
  <>
    <path d="m4.5 12.5 5 5L19.5 7" />
  </>,
  "IconCheck"
);

export const IconEdit = make(
  <>
    <path d="M16.8 3.5a2.4 2.4 0 0 1 3.7 3.7L8.2 19.5 3.5 20.5l1-4.7z" />
  </>,
  "IconEdit"
);

export const IconExternal = make(
  <>
    <path d="M13.5 4.5H19.5V10.5" />
    <path d="M19.5 4.5 11 13" />
    <path d="M19.5 14v4a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2h4" />
  </>,
  "IconExternal"
);

export const IconLink = make(
  <>
    <path d="M10.5 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2" />
    <path d="M13.5 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2" />
  </>,
  "IconLink"
);

export const IconLinkBoth = make(
  <>
    <path d="M8 7h9.5a3.5 3.5 0 0 1 0 7H14" />
    <path d="m16 10.5 2.5 3.5-2.5 3.5" />
    <path d="M16 17H6.5a3.5 3.5 0 0 1 0-7H10" />
    <path d="m8 13.5-2.5-3.5L8 6.5" />
  </>,
  "IconLinkBoth"
);

export const IconSummary = make(
  <>
    <path d="M8 4c-2 0-2.5 1-2.5 2.5v2C5.5 10 4.5 11 3.5 12c1 1 2 2 2 3.5v2C5.5 19 6 20 8 20" />
    <path d="M12 8h8M12 12h8M12 16h5" />
  </>,
  "IconSummary"
);

export const IconTag = make(
  <>
    <path d="M3.5 5.5v5.6c0 .5.2 1 .6 1.4l7.4 7.4a1.9 1.9 0 0 0 2.7 0l5.3-5.3a1.9 1.9 0 0 0 0-2.7L12.1 4.5a1.9 1.9 0 0 0-1.4-.6H5.1a1.6 1.6 0 0 0-1.6 1.6Z" />
    <circle cx="8.2" cy="8.2" r="1.3" fill="currentColor" stroke="none" />
  </>,
  "IconTag"
);

export const IconImage = make(
  <>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m5 18 4.8-4.8a1.4 1.4 0 0 1 2 0l2.7 2.7 2-2a1.4 1.4 0 0 1 2 0L20.5 16" />
  </>,
  "IconImage"
);

export const IconGitHub = make(
  <path
    d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.75 2.69 1.25 3.34.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.2.67.8.55A10.52 10.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"
    fill="currentColor"
    stroke="none"
  />,
  "IconGitHub"
);

export const IconFlask = make(
  <>
    <path d="M10 2.5v6.2L4.6 18a2.4 2.4 0 0 0 2.1 3.5h10.6a2.4 2.4 0 0 0 2.1-3.5L14 8.7V2.5" />
    <path d="M8.2 2.5h7.6M7.3 14.5h9.4" />
  </>,
  "IconFlask"
);

export const IconZap = make(
  <path d="M13 2.5 4.5 13.5H11l-1 8L18.5 10.5H12l1-8z" />,
  "IconZap"
);

export const IconChevronDown = make(<path d="m6 9.5 6 6 6-6" />, "IconChevronDown");

export const IconMouseRight = make(
  <>
    <rect x="7" y="2.8" width="10" height="18.4" rx="5" />
    <path d="M12 2.8v6.4" />
    <path d="M12.5 5.6h3.2a1.6 1.6 0 0 1 1.6 1.6v1.2h-4.8z" fill="currentColor" stroke="none" />
  </>,
  "IconMouseRight"
);

export const IconPulse = make(
  <path d="M2.5 12h4l2.5-7 4.5 14 2.5-7h5.5" />,
  "IconPulse"
);
