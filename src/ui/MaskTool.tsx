import { useId } from 'react';
import { REDACTION_RULES } from '../core/redact';
import type { RedactionRuleId } from '../core/redact';
import { countOf } from './format';
import { Tip } from './Tip';
import { ToolPanel } from './ToolPanel';

interface MaskToolProps {
  /** The rules that are on. */
  masking: ReadonlySet<RedactionRuleId>;
  onChange: (masking: ReadonlySet<RedactionRuleId>) => void;
  /** What each rule finds in the entries that are kept, whether or not it is on. */
  occurrences: Readonly<Record<RedactionRuleId, number>>;
  /** `true` when `occurrences` only cover the beginning of the source. */
  forTheBeginning: boolean;
}

/**
 * Chooses what is hidden before anything is shown or sent: one card per rule with a switch, what it would hide, and a
 * tooltip that says what the rule does (on hover and on keyboard focus). Hiding is a best effort (the preview of what
 * is sent is the real control, ADR-015) and the rules that are on by default are applied to what is sent whatever is
 * switched here.
 */
export function MaskTool({ masking, onChange, occurrences, forTheBeginning }: MaskToolProps) {
  const id = useId();
  const toggle = (ruleId: RedactionRuleId, on: boolean): void => {
    const next = new Set(masking);
    if (on) {
      next.add(ruleId);
    } else {
      next.delete(ruleId);
    }
    onChange(next);
  };

  return (
    <ToolPanel title="Masquer les données sensibles" className="mask-tool">
      <p className="period-help">
        Les données cochées sont remplacées par une étiquette dans l’aperçu et dans ce qui sera envoyé. C’est un meilleur effort : l’aperçu de ce qui est envoyé fait foi.
      </p>
      <ul className="mask-rules">
        {REDACTION_RULES.map((rule) => {
          const found = occurrences[rule.id];
          const on = masking.has(rule.id);
          const nameId = `${id}-${rule.id}-name`;
          const countId = `${id}-${rule.id}-count`;
          return (
            <li key={rule.id} className={on ? 'mask-card is-on' : 'mask-card'}>
              <Tip text={rule.description}>
                {(describedBy) => (
                  <label className="mask-card-label">
                    {/* The switch is drawn by the card; the box stays in the page for the keyboard and the screen reader. */}
                    <input
                      type="checkbox"
                      className="visually-hidden"
                      checked={on}
                      aria-labelledby={nameId}
                      aria-describedby={`${countId} ${describedBy}`}
                      onChange={(event) => {
                        toggle(rule.id, event.target.checked);
                      }}
                    />
                    <span id={nameId} className="mask-card-name">
                      {rule.label} <span className="mask-placeholder">{rule.placeholder}</span>
                      {!rule.enabledByDefault && <span className="mask-option"> (option)</span>}
                    </span>
                    <span className="mask-switch" aria-hidden="true" />
                    <span id={countId} className="rule-count">
                      {found === 0 ? 'aucune trouvée' : countOf(found, 'trouvée', 'trouvées')}
                      {found > 0 && forTheBeginning ? ' dans le début du fichier' : ''}
                    </span>
                  </label>
                )}
              </Tip>
            </li>
          );
        })}
      </ul>
      {masking.size === 0 && (
        <p className="notice notice-warning">
          Aucun masquage choisi : le texte est montré tel qu’il est dans le journal. Les adresses e-mail, les jetons, clés et mots de passe, les adresses IP et les cartes seront tout de même masqués à l’envoi.
        </p>
      )}
    </ToolPanel>
  );
}
