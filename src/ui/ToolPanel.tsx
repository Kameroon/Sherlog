import { useId } from 'react';
import type { ReactNode } from 'react';

interface ToolPanelProps {
  title: string;
  /** Classes added to the panel, for the layout of the tool that uses it. */
  className?: string;
  children: ReactNode;
}

/** What one tab of the preparation shows: the tool, under its title. It is always open: the tabs decide what is on screen. */
export function ToolPanel({ title, className = '', children }: ToolPanelProps) {
  const titleId = useId();
  return (
    <section className={`panel tool-panel ${className}`.trim()} aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      {children}
    </section>
  );
}
