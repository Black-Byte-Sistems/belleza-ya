import type { ReactNode } from 'react';

interface PanelHeadingProps {
  readonly title: string;
  readonly hint?: string | undefined;
  readonly action?: ReactNode;
}

export function PanelHeading({ title, hint, action }: PanelHeadingProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-[1_1_12rem]">
        <h2 className="panel-title font-display text-[28px] leading-tight text-crema sm:text-3xl">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-suave">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

interface PanelFieldLabelProps {
  readonly label: string;
  readonly className?: string;
  readonly children: ReactNode;
}

export function PanelFieldLabel({ label, className = '', children }: PanelFieldLabelProps) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="block text-sm font-medium text-suave">{label}</span>
      {children}
    </label>
  );
}
