import { useId, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { ProviderChoice } from '../ai/createProvider';
import { PROVIDER_NAMES } from '../ai/provider';
import type { IdenticalErrors } from '../core/identicalErrors';
import { latestOccurrence } from '../core/identicalErrors';
import { REDACTION_RULES, rulesForSending } from '../core/redact';
import type { RedactionRuleId } from '../core/redact';
import type { ErrorRecord } from '../core/scanLog';
import type { EntryPosition, EntryText } from '../sources/readEntryText';
import type { NeighbourLines } from '../sources/readNeighbourLines';
import { ExactText } from './ExactText';
import { FoldablePanel } from './FoldablePanel';
import { countOf, formatCount } from './format';
import type { AnalysisByFingerprint, AnalysisEntry } from './analysisState';
import type { SendProgress } from './useAnalyses';

interface SendPanelProps {
  records: readonly ErrorRecord[];
  groups: ReadonlyMap<number, IdenticalErrors>;
  /** The fingerprints the user chose, in the order they were chosen. */
  chosen: ReadonlySet<number>;
  fileName: string;
  /** The masking rules the user chose in the preparation; the ones on by default are applied whatever they are. */
  masking: ReadonlySet<RedactionRuleId>;
  /** `true` when the format has dates: otherwise the most recent occurrence cannot be told from the times. */
  hasDate: boolean;
  /** `true` when errors past the record limit were not recorded, so that counts are minimums. */
  countIsMinimum: boolean;
  readText: (position: EntryPosition) => Promise<EntryText>;
  readNeighbours: (position: EntryPosition) => Promise<NeighbourLines>;
  onRemove: (fingerprintId: number) => void;
  onClear: () => void;
  /** Takes the user to the analysis of an error, which is shown in its detail, away from this panel. */
  onShowAnalysis: (fingerprintId: number) => void;
  /** What the user chose in the settings, once it is usable; `null` until then. */
  provider: ProviderChoice | null;
  /** What was asked of the model for each fingerprint. */
  analyses: AnalysisByFingerprint;
  /** `null` when nothing is being sent. */
  progress: SendProgress | null;
  onSend: () => void;
  onCancelSend: () => void;
  /** The choice of the provider and its key, shown between the errors chosen and the button. */
  children?: ReactNode;
}

interface ItemProps extends Pick<SendPanelProps, 'fileName' | 'masking' | 'countIsMinimum' | 'readText' | 'readNeighbours'> {
  record: ErrorRecord;
  /** What was asked of the model for this error, if anything. */
  analysis: AnalysisEntry | undefined;
  /** Number of the error in the log, from 1. */
  number: number;
  group: IdenticalErrors;
  byTime: boolean;
  hasDate: boolean;
  onRemove: () => void;
  onShowAnalysis: () => void;
}

function SendItem({ record, analysis, number, group, byTime, hasDate, onRemove, onShowAnalysis, ...reading }: ItemProps) {
  const [shown, setShown] = useState(false);
  const textId = useId();
  const itemId = useId();
  const time = record.timestamp ?? 'sans heure';
  const title = `Erreur ${formatCount(number)} · ${time} · ${record.message}${group.count > 1 ? ` · ${formatCount(group.count)} erreurs identiques` : ''}`;
  const which = group.count > 1 ? `, ${byTime ? 'la plus récente' : `la dernière lue (${hasDate ? 'aucune heure exploitable' : 'ce format n’a pas de date'})`}` : '';
  return (
    <li>
      <FoldablePanel id={itemId} nested className="send-item" title={title}>
        <p className="small-note">{`Occurrence envoyée : erreur ${formatCount(number)} (${time})${which}.`}</p>
        <div className="actions">
          <button type="button" className="button-secondary" aria-expanded={shown} aria-controls={textId} onClick={() => setShown(!shown)}>
            {shown ? 'Masquer le texte exact' : 'Voir le texte exact'}
          </button>
          <button type="button" className="button-link" aria-label={`Retirer l’erreur ${formatCount(number)} de l’envoi`} onClick={onRemove}>
            Retirer
          </button>
        </div>
        <div id={textId}>{shown && <ExactText record={record} number={number} group={group} {...reading} />}</div>
        {analysis?.status === 'running' && <p className="small-note">Analyse en cours…</p>}
        {analysis?.status === 'done' && (
          <p className="small-note">
            Analyse reçue.{' '}
            <button type="button" className="button-link" aria-label={`Voir l’analyse de l’erreur ${formatCount(number)}`} onClick={onShowAnalysis}>
              Voir l’analyse
            </button>
          </p>
        )}
        {analysis?.status === 'failed' && (
          <p className="notice notice-error" role="alert">
            {analysis.message}
          </p>
        )}
      </FoldablePanel>
    </li>
  );
}

/**
 * The errors the user chose to have explained, and for each the exact text that would leave the browser: masked,
 * the lines around the error included, cut to the limit with the cut said. Nothing is sent from here: the provider is
 * chosen in the settings shown below the errors, but the sending comes with the analysis (the prompt that holds the
 * log as data is its work, `docs/PROMPTS.md`), and the button says so. This text is what comes from the log;
 * the instructions to the model and a random delimiter are added at sending time.
 *
 * It renders two siblings, so that its parent decides where the second sticks: the panel with the errors and the
 * settings, and the sending bar (count, what the click does, the button, the progress, and why an analysis failed:
 * the user who clicked must see the failure without looking for it). The bar sticks to the bottom
 * of the window for as long as the results are on screen (`.send-bar` in `index.css`): the user chooses an error in
 * the detail and sends it without scrolling down to the panel. It is not part of the panel, because a sticky element
 * only sticks inside its parent: placed in the panel, it would appear only once the panel itself was in view.
 */
export function SendPanel({ records, groups, chosen, fileName, masking, hasDate, countIsMinimum, readText, readNeighbours, onRemove, onClear, onShowAnalysis, provider, analyses, progress, onSend, onCancelSend, children }: SendPanelProps) {
  const id = useId();
  const items = useMemo(
    () =>
      [...chosen].flatMap((fingerprintId) => {
        const latest = latestOccurrence(records, fingerprintId, hasDate);
        const group = groups.get(fingerprintId);
        const record = latest === null ? undefined : records[latest.index];
        return latest === null || group === undefined || record === undefined ? [] : [{ fingerprintId, record, number: latest.index + 1, group, byTime: latest.byTime }];
      }),
    [chosen, records, groups, hasDate],
  );
  const analysed = items.filter((item) => analyses.get(item.fingerprintId)?.status === 'done').length;
  const failures = items.flatMap((item) => {
    const entry = analyses.get(item.fingerprintId);
    return entry?.status === 'failed' ? [entry.message] : [];
  });
  const applied = REDACTION_RULES.filter((rule) => rulesForSending(masking).has(rule.id)).map((rule) => rule.label);

  return (
    <>
      <section className="panel send-panel" aria-labelledby={`${id}-title`}>
        <h2 id={`${id}-title`}>Envoi à l’IA</h2>
        <p className="small-note">
          Vous choisissez les erreurs à faire expliquer, une par erreur distincte ; le texte envoyé est celui de l’occurrence retenue. Il est tout ce qui vient de votre journal : les consignes données au modèle s’y ajoutent au moment de l’envoi.
        </p>
        {masking.size === 0 && (
          <p className="notice notice-warning">
            Aucun masquage choisi dans la préparation : seuls les masquages automatiques sont appliqués à l’envoi.
          </p>
        )}
        <p className="small-note">Masquages appliqués : {applied.join(', ')}.</p>
        {items.length === 0 ? (
          <p>Aucune erreur choisie.</p>
        ) : (
          <>
            <ul className="send-items">
              {items.map((item) => (
                <SendItem
                  key={item.fingerprintId}
                  record={item.record}
                  analysis={analyses.get(item.fingerprintId)}
                  number={item.number}
                  group={item.group}
                  byTime={item.byTime}
                  hasDate={hasDate}
                  fileName={fileName}
                  masking={masking}
                  countIsMinimum={countIsMinimum}
                  readText={readText}
                  readNeighbours={readNeighbours}
                  onRemove={() => {
                    onRemove(item.fingerprintId);
                  }}
                  onShowAnalysis={() => {
                    onShowAnalysis(item.fingerprintId);
                  }}
                />
              ))}
            </ul>
            {items.length > 1 && (
              <button type="button" className="button-link" onClick={onClear}>
                Tout retirer
              </button>
            )}
          </>
        )}
        {children}
      </section>
      <section className="send-bar" aria-label="Barre d’envoi">
        <div className="send-bar-text">
          <p className="send-bar-count">{countOf(items.length, 'erreur choisie', 'erreurs choisies')}</p>
          <p className="small-note">
            {provider === null
              ? 'Choisissez un fournisseur et donnez sa clé dans les réglages du panneau « Envoi à l’IA », plus bas, pour pouvoir envoyer.'
              : items.length === 0
                ? 'Le bouton s’active quand une erreur est choisie : cochez « Faire expliquer cette erreur par l’IA » dans le détail d’une erreur.'
                : `Au clic, le texte exact de chaque erreur choisie part vers ${provider.provider === 'anthropic' ? 'Anthropic (api.anthropic.com)' : `${PROVIDER_NAMES.ollama} sur cet ordinateur (localhost:11434)`}, modèle ${provider.model}. Rien n’est envoyé avant.`}
          </p>
          {progress !== null && (
            <p className="hint" role="status">
              {`Analyse ${formatCount(progress.done + 1)} sur ${formatCount(progress.total)}…`}
            </p>
          )}
          {progress === null && analysed > 0 && (
            <p className="hint" role="status">
              {`Analyse terminée : ${formatCount(analysed)} sur ${formatCount(items.length)}.`}
            </p>
          )}
          {/* Without role="alert": the item of the panel and the detail already announce the same failure. This one is for the eyes: the bar is the only place of the sending always on screen. */}
          {progress === null && failures[0] !== undefined && (
            <p className="notice notice-error">
              {failures.length > 1 ? `${formatCount(failures.length)} analyses ont échoué. La première : ` : 'L’analyse a échoué : '}
              {failures[0]}
            </p>
          )}
        </div>
        <div className="actions">
          <button type="button" className="button-primary" disabled={items.length === 0 || provider === null || progress !== null} onClick={onSend}>
            Envoyer à l’IA
          </button>
          {progress !== null && (
            <button type="button" className="button-secondary" onClick={onCancelSend}>
              Annuler
            </button>
          )}
        </div>
      </section>
    </>
  );
}
