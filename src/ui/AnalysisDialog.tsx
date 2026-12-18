import { useEffect, useRef } from 'react';
import { AnalysisView } from './AnalysisView';
import type { AnalysisEntry } from './analysisState';
import { formatCount } from './format';
import type { SendProgress } from './useAnalyses';

/** What the model said of one error of the run, with the title that tells which error it is. */
export interface DialogResult {
  readonly fingerprintId: number;
  readonly title: string;
  readonly entry: AnalysisEntry;
  /** Errors identical to this one, itself included. */
  readonly twins: number;
}

interface AnalysisDialogProps {
  /** The analysis under way, or `null`: shown as a loader over the whole page. */
  progress: SendProgress | null;
  /** Who is asked, for the loader: « claude-haiku-5-5 (Anthropic) ». */
  who: string;
  onCancel: () => void;
  /** What the run that just ended produced, or `null`: shown at the centre of the screen. */
  results: readonly DialogResult[] | null;
  onClose: () => void;
}

/**
 * The sending, as the user sees it: a loader that greys the whole page while the model is asked, then, at the end, what
 * it answered, at the centre of the screen. One modal dialog (the browser's own: the page behind is inert, the focus
 * stays in the dialog, and it goes back to the button that was clicked when the dialog closes). It is the sending's
 * outcome that cannot be missed: the analysis also lives in the detail of the error, far from the button that was clicked.
 * Escape closes the results; it does nothing during the loader, which has its own « Annuler » button.
 */
export function AnalysisDialog({ progress, who, onCancel, results, onClose }: AnalysisDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const phase = progress !== null ? 'loading' : results !== null ? 'results' : 'closed';

  useEffect(() => {
    const element = dialog.current;
    if (element === null) {
      return;
    }
    if (phase !== 'closed' && !element.open) {
      element.showModal();
    } else if (phase === 'closed' && element.open) {
      element.close();
    }
    // The title tells a screen reader what the dialog is about, each time its content changes from the loader to the results.
    if (phase !== 'closed') {
      title.current?.focus();
    }
  }, [phase]);

  return (
    <dialog
      ref={dialog}
      className="analysis-dialog"
      aria-labelledby="analysis-dialog-title"
      onCancel={(event) => {
        // The browser would close the dialog by itself: the state decides, or the loader would hide a run that goes on.
        event.preventDefault();
        if (phase === 'results') {
          onClose();
        }
      }}
    >
      {progress !== null && (
        <div className="analysis-dialog-loading">
          <span className="spinner" aria-hidden="true" />
          <h2 id="analysis-dialog-title" ref={title} tabIndex={-1}>
            Analyse en cours…
          </h2>
          <p role="status">{`Erreur ${formatCount(Math.min(progress.done + 1, progress.total))} sur ${formatCount(progress.total)} · ${who}`}</p>
          <progress className="progress" aria-label="Progression de l’analyse par l’IA" max={progress.total} value={progress.done} />
          <p className="hint">Cela peut prendre quelques secondes. Le résultat s’affichera ici dès qu’il est reçu.</p>
          <button type="button" className="button-secondary" onClick={onCancel}>
            Annuler
          </button>
        </div>
      )}
      {progress === null && results !== null && (
        <div className="analysis-dialog-results">
          <header>
            <h2 id="analysis-dialog-title" ref={title} tabIndex={-1}>
              Résultat de l’analyse de l’IA
            </h2>
            <button type="button" className="button-primary" onClick={onClose}>
              Fermer
            </button>
          </header>
          <div className="analysis-dialog-body">
            {results.map((result) => (
              <section key={result.fingerprintId} className="analysis-dialog-item" aria-label={result.title}>
                <h3>{result.title}</h3>
                <AnalysisView entry={result.entry} twins={result.twins} />
              </section>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
