/** The step the user is on: 1 choose the log, 2 prepare it, 3 analyse it, 4 send it to an AI. */
export type StepNumber = 1 | 2 | 3 | 4;

interface StepLabel {
  readonly label: string;
  /** Shown smaller, after the label. */
  readonly note?: string;
}

const STEPS: readonly StepLabel[] = [{ label: 'Choisir' }, { label: 'Préparer', note: '(facultatif)' }, { label: 'Analyser' }, { label: 'Envoyer à l’IA' }];

const SENDING_STEP: StepNumber = 4;

interface StepsProps {
  current: StepNumber;
}

/**
 * Where the user is on the way from a log to its errors and to an explanation; it sits in the top bar, on every screen.
 * The last step is shown from the start so that the whole path is visible: its dashed disc says it cannot be reached yet
 * (screen readers are told in words). It is reached once the analysis has found errors, which is where the provider is
 * chosen and the errors are sent.
 */
export function Steps({ current }: StepsProps) {
  return (
    <ol className="steps" aria-label="Étapes">
      {STEPS.map(({ label, note }, index) => {
        const step = index + 1;
        const done = step < current;
        const notReached = step === SENDING_STEP && current < SENDING_STEP;
        return (
          <li key={label} className={done ? 'is-done' : notReached ? 'is-unavailable' : undefined} aria-current={step === current ? 'step' : undefined}>
            <span>
              {label}
              {note !== undefined && <small className="steps-note"> {note}</small>}
              {done && <span className="visually-hidden"> (terminée)</span>}
              {notReached && <span className="visually-hidden"> (pas encore disponible)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
