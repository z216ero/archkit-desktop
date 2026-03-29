import type { CSSProperties, SVGProps } from 'react';
import type { IconName } from '../shared/icon-ids';

type IconProps = {
  name: IconName;
  className?: string;
  label?: string;
  style?: CSSProperties;
};

function Svg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

function IconPath({ name }: { name: IconName }) {
  switch (name) {
    case 'app-logo':
      return (
        <>
          <path d="M4.5 18.5 12 4l7.5 14.5" />
          <path d="M8.4 11.1h7.2" />
          <path d="M7.1 13.9h9.8" />
          <path d="M10 18.5 12 14l2 4.5" />
        </>
      );
    case 'project':
      return (
        <>
          <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
          <path d="M3.5 10.5h17" />
        </>
      );
    case 'systems':
      return (
        <>
          <rect x="4" y="4" width="6" height="6" rx="1.5" />
          <rect x="14" y="4" width="6" height="6" rx="1.5" />
          <rect x="9" y="14" width="6" height="6" rx="1.5" />
          <path d="M10 7h4" />
          <path d="M12 10v4" />
        </>
      );
    case 'system':
      return (
        <>
          <rect x="4" y="5" width="16" height="12" rx="2" />
          <path d="M9 19h6" />
          <path d="M12 17v2" />
        </>
      );
    case 'backend':
      return (
        <>
          <rect x="4" y="5" width="16" height="4" rx="1.5" />
          <rect x="4" y="10.5" width="16" height="4" rx="1.5" />
          <rect x="4" y="16" width="16" height="3" rx="1.5" />
          <circle cx="8" cy="7" r="0.9" fill="currentColor" stroke="none" />
          <circle cx="8" cy="12.5" r="0.9" fill="currentColor" stroke="none" />
        </>
      );
    case 'frontend':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="12" rx="2" />
          <path d="M8.5 19.5h7" />
          <path d="M12 16.5v3" />
          <path d="m9 9-2 3 2 3" />
          <path d="m15 9 2 3-2 3" />
        </>
      );
    case 'database':
      return (
        <>
          <ellipse cx="12" cy="6.5" rx="6.5" ry="2.8" />
          <path d="M5.5 6.5v8c0 1.6 2.9 2.9 6.5 2.9s6.5-1.3 6.5-2.9v-8" />
          <path d="M5.5 10.5c0 1.6 2.9 2.9 6.5 2.9s6.5-1.3 6.5-2.9" />
        </>
      );
    case 'external':
      return (
        <>
          <path d="M14 5h5v5" />
          <path d="m19 5-7 7" />
          <path d="M10 7H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3" />
        </>
      );
    case 'job':
    case 'jobs':
      return (
        <>
          <circle cx="12" cy="12" r="7.5" />
          <path d="M12 8v4l2.8 1.8" />
        </>
      );
    case 'file-storage':
      return (
        <>
          <path d="M4.5 8.5h15" />
          <path d="M5.5 8.5V6.8A1.8 1.8 0 0 1 7.3 5h9.4a1.8 1.8 0 0 1 1.8 1.8v1.7" />
          <rect x="4.5" y="8.5" width="15" height="10.5" rx="2" />
          <path d="M8.5 12.5h7" />
          <path d="M8.5 15.5h7" />
        </>
      );
    case 'stack':
      return (
        <>
          <path d="m12 4 8 4-8 4-8-4 8-4Z" />
          <path d="m4 12 8 4 8-4" />
          <path d="m4 16 8 4 8-4" />
        </>
      );
    case 'docs':
      return (
        <>
          <path d="M7 4.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V6A1.5 1.5 0 0 1 7.5 4.5Z" />
          <path d="M14 4.5V9h4" />
          <path d="M9 12.5h6" />
          <path d="M9 16h6" />
        </>
      );
    case 'configs':
      return (
        <>
          <circle cx="12" cy="12" r="2.3" />
          <path d="M12 4.8v2" />
          <path d="M12 17.2v2" />
          <path d="m6.9 6.9 1.4 1.4" />
          <path d="m15.7 15.7 1.4 1.4" />
          <path d="M4.8 12h2" />
          <path d="M17.2 12h2" />
          <path d="m6.9 17.1 1.4-1.4" />
          <path d="m15.7 8.3 1.4-1.4" />
        </>
      );
    case 'integrations':
      return (
        <>
          <rect x="4" y="6" width="6" height="6" rx="1.5" />
          <rect x="14" y="12" width="6" height="6" rx="1.5" />
          <path d="M10 9h2a2 2 0 0 1 2 2v1" />
          <path d="m14.5 10.5 1.5 1.5-1.5 1.5" />
        </>
      );
    case 'notes':
      return (
        <>
          <path d="M6.5 4.5h11A1.5 1.5 0 0 1 19 6v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18V6a1.5 1.5 0 0 1 1.5-1.5Z" />
          <path d="M8.5 8.5h7" />
          <path d="M8.5 12h7" />
          <path d="M8.5 15.5h4.5" />
        </>
      );
    case 'api':
      return (
        <>
          <path d="M8 8 5 12l3 4" />
          <path d="M16 8l3 4-3 4" />
          <path d="m13.5 6.5-3 11" />
        </>
      );
    case 'procedures':
      return (
        <>
          <path d="M6.5 5.5h11A1.5 1.5 0 0 1 19 7v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 17V7a1.5 1.5 0 0 1 1.5-1.5Z" />
          <path d="M8.5 9h7" />
          <path d="M8.5 12h4.5" />
          <path d="M8.5 15h7" />
        </>
      );
    case 'overview':
    case 'landscape':
      return (
        <>
          <path d="M4.5 17.5 9 11l3 3 4.5-6 3 9.5H4.5Z" />
          <path d="M7.5 7.5h.01" />
        </>
      );
    case 'close':
      return (
        <>
          <path d="m7 7 10 10" />
          <path d="M17 7 7 17" />
        </>
      );
    case 'chevron-down':
      return <path d="m6 9 6 6 6-6" />;
    case 'chevron-right':
      return <path d="m9 6 6 6-6 6" />;
    default:
      return <rect x="5" y="5" width="14" height="14" rx="2" />;
  }
}

export function Icon({ name, className, label, style }: IconProps) {
  const accessibilityProps = label
    ? {
        role: 'img',
        'aria-label': label,
      }
    : {
        'aria-hidden': true,
      };

  return (
    <span className={['icon', className].filter(Boolean).join(' ')} style={style}>
      <Svg {...accessibilityProps}>
        <IconPath name={name} />
      </Svg>
    </span>
  );
}
