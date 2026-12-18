import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

export interface PreparationTab {
  /** Stable name of the tab, used to tell which one is selected. */
  readonly id: string;
  readonly label: string;
  /** How many settings the tab holds, shown next to its label; absent when there is nothing to count. */
  readonly count?: number;
  readonly panel: ReactNode;
}

interface PreparationTabsProps {
  /** The tabs, in order; the first one is selected at first. */
  tabs: readonly PreparationTab[];
  /** Names the group of tabs for a screen reader. */
  label: string;
}

/**
 * Tabs for the settings of the preparation: one tool on screen at a time, the others kept (hidden, not removed) so that
 * what the user typed or ticked in them is still there when they come back. Arrow keys, Home and End move between the
 * tabs, and the tab that gets the focus is the one shown (the tabs pattern with automatic activation).
 */
export function PreparationTabs({ tabs, label }: PreparationTabsProps) {
  const base = useId();
  const [selected, setSelected] = useState(tabs[0]?.id);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  const select = (id: string | undefined): void => {
    if (id !== undefined) {
      setSelected(id);
      buttons.current.get(id)?.focus();
    }
  };
  const onKeyDown = (event: KeyboardEvent, index: number): void => {
    const last = tabs.length - 1;
    const target = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (target !== undefined) {
      event.preventDefault();
      select(tabs[target]?.id);
    }
  };

  return (
    <div className="prep-tabs">
      <div role="tablist" aria-label={label} className="tablist">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              if (element === null) {
                buttons.current.delete(tab.id);
              } else {
                buttons.current.set(tab.id, element);
              }
            }}
            type="button"
            role="tab"
            id={`${base}-${tab.id}-tab`}
            className="tab"
            aria-selected={tab.id === selected}
            aria-controls={`${base}-${tab.id}-panel`}
            // Only the selected tab is a stop of the Tab key: the arrows move between the tabs.
            tabIndex={tab.id === selected ? 0 : -1}
            onClick={() => {
              select(tab.id);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, index);
            }}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && <span className="badge tab-count">{tab.count}</span>}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} role="tabpanel" id={`${base}-${tab.id}-panel`} aria-labelledby={`${base}-${tab.id}-tab`} className="tabpanel" hidden={tab.id !== selected}>
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
