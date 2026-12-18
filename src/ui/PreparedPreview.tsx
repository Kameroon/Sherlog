import { useId } from 'react';
import { MAX_PREVIEW_LINES } from '../core/previewHead';
import type { HeadPreview } from '../core/previewHead';
import { formatCount, formatSize } from './format';

interface PreparedPreviewProps {
  preview: HeadPreview;
  /** Name of the log, for the caption. */
  name: string;
  /** Bytes read from the source for the preview. */
  headBytes: number;
  /** Size of the whole source. */
  sourceBytes: number;
  /** `true` when the preview covers the whole source. */
  complete: boolean;
  /** `true` to show the lines as they are in the log instead of masked. */
  showOriginal?: boolean;
  onShowOriginalChange: (showing: boolean) => void;
}

function tagOf(line: HeadPreview['lines'][number]): string {
  if (line.kind === 'columns') {
    return 'colonnes';
  }
  if (line.kind === 'continuation') {
    return '';
  }
  if (line.ignored) {
    return 'écartée';
  }
  return line.isError ? 'erreur' : '';
}

/**
 * The first lines of the log as the preparation sees them: headers apart from the lines that continue them, errors
 * marked, and the lines of entries that are left out struck through. Text only: a log line is never markup. The button
 * shows the lines as they are in the log, before the masking. Always open: it is what the settings above act on.
 */
export function PreparedPreview({ preview, name, headBytes, sourceBytes, complete, showOriginal = false, onShowOriginalChange }: PreparedPreviewProps) {
  const where = complete
    ? `${formatCount(preview.totalLines)} lignes lues dans ce navigateur`
    : `début du fichier (${formatSize(headBytes)} sur ${formatSize(sourceBytes)}) : ${formatCount(preview.totalLines)} lignes`;
  const hidden = preview.totalLines - preview.lines.length;
  const titleId = useId();

  return (
    <section className="panel prep-view" aria-labelledby={titleId}>
      <div className="prep-view-head">
        <h2 id={titleId}>Aperçu du journal préparé</h2>
        <span className="badge">{showOriginal ? 'texte d’origine' : 'après vos réglages'}</span>
        <button
          type="button"
          className="button-secondary prep-view-original"
          aria-pressed={showOriginal}
          onClick={() => {
            onShowOriginalChange(!showOriginal);
          }}
        >
          Voir le texte d’origine
        </button>
      </div>
      <p className="small-note">
        {name} · {where}.{hidden > 0 ? ` Aperçu des ${MAX_PREVIEW_LINES} premières.` : ''}
      </p>
      {showOriginal && <p className="small-note">Le texte d’origine reste sur cet écran : il n’est ni envoyé ni gardé. Il disparaît quand vous quittez la préparation.</p>}
      {/* The preview scrolls in its own box, so that the button that starts the analysis stays within reach: the box is a stop for the keyboard. */}
      <div className="excerpt-scroll" role="region" aria-label="Lignes de l’aperçu" tabIndex={0}>
        <ol className="excerpt" aria-label="Premières lignes du journal">
          {preview.lines.map((line) => {
            const classes = [line.kind === 'header' ? 'is-header' : 'is-continuation'];
            if (line.isError) {
              classes.push('is-error');
            }
            if (line.ignored) {
              classes.push('is-ignored');
            }
            return (
              <li key={line.number} className={classes.join(' ')}>
                <span className="line-no">{line.number}</span>
                <span className="line-tag">{tagOf(line)}</span>
                <span>
                  {showOriginal ? line.originalText : line.text}
                  {(showOriginal ? line.originalCut : line.cut) ? '…' : ''}
                  {line.ignored && <span className="visually-hidden"> (écartée)</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <ul className="legend">
        <li>Lignes barrées : écartées par vos réglages</li>
        <li>Lignes en rouge : erreurs gardées</li>
      </ul>
    </section>
  );
}
