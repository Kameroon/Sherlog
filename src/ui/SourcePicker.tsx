import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { StorageScope } from '../auth/storageScope';
import { FolderSource } from './FolderSource';
import type { FolderDependencies } from './FolderSource';
import { Tip } from './Tip';
import { UrlSource } from './UrlSource';
import type { UrlDependencies } from './UrlSource';

interface SourcePickerProps {
  onFile: (file: File) => void;
  onText: (text: string) => void;
  /** Whose kept folder this is; `null` while the identity is being read. */
  scope?: StorageScope | null;
  /** Replaces the folder picker and its store; used by the tests. */
  folderDependencies?: Partial<FolderDependencies>;
  /** Replaces the network of the URL source; used by the tests. */
  urlDependencies?: Partial<UrlDependencies>;
}

type SourceKind = 'file' | 'folder' | 'url' | 'text';

/** Drawn with the stroke colour of the tile: decorative, the title next to it names the source. */
const ICON_PATHS: Readonly<Record<SourceKind, string>> = {
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  url: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
  text: 'M8 4h8a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 12h6M9 16h4',
};

interface SourceTileProps {
  kind: SourceKind;
  title: string;
  /** The usual way in, drawn with the accent colour. */
  highlighted?: boolean;
  children: ReactNode;
}

/** One way to give a log: its icon, its title, then what it needs. The tiles sit side by side on a wide window. */
function SourceTile({ kind, title, highlighted = false, children }: SourceTileProps) {
  return (
    <div className={highlighted ? 'source-tile is-highlighted' : 'source-tile'}>
      <span className="source-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d={ICON_PATHS[kind]} />
        </svg>
      </span>
      <h2 className="source-title">{title}</h2>
      {children}
    </div>
  );
}

/** What the tiles open under themselves: the address form, or the field to paste into. One at a time. */
type Panel = 'url' | 'text';

/**
 * The ways to give Sherlog a log, one tile each, side by side: a file, a folder (Chrome and Edge), a file of an allowed
 * storage account, or text pasted from a terminal or Docker. A tile holds a sentence and one button; what needs room (the
 * address form, the field to paste into, the files of a folder) opens under the tiles, across their width, when the user
 * asks for it. Choosing only reads the beginning to recognise the format: nothing is analysed or sent.
 */
export function SourcePicker({ onFile, onText, scope = null, folderDependencies, urlDependencies }: SourcePickerProps) {
  // Kept here, not in the field: closing the block and opening it again does not lose what was pasted.
  const [text, setText] = useState('');
  const [open, setOpen] = useState<Panel | null>(null);
  const pasting = open === 'text';
  const pasteField = useRef<HTMLTextAreaElement>(null);
  const urlField = useRef<HTMLInputElement>(null);
  // The folder source draws its list of files here, under the tiles: the node is known once this component is mounted.
  const [folderPanel, setFolderPanel] = useState<HTMLElement | null>(null);
  const pastePanelId = useId();
  const urlPanelId = useId();
  const toggle = (panel: Panel): void => {
    setOpen(open === panel ? null : panel);
  };
  useEffect(() => {
    // The user opened a block to type or paste at once: its field is the next thing they need.
    if (open === 'text') {
      pasteField.current?.focus();
    } else if (open === 'url') {
      urlField.current?.focus();
    }
  }, [open]);

  return (
    <div className="source-picker">
      <SourceTile kind="file" title="Un fichier" highlighted>
        <p className="hint">Le fichier est lu dans ce navigateur : il n’est ni envoyé, ni modifié.</p>
        <Tip text="Ouvre le sélecteur de fichiers. Le fichier est lu dans ce navigateur : il n’est ni envoyé, ni analysé, ni modifié.">
          {(describedBy) => (
            <label className="button-primary file-button">
              Choisir un fichier
              <input
                type="file"
                className="visually-hidden"
                aria-describedby={describedBy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  // The tiles stay on screen after a choice: emptied, the field fires a change again when the same file is chosen again (to read it afresh).
                  event.target.value = '';
                  if (file !== undefined) {
                    onFile(file);
                  }
                }}
              />
            </label>
          )}
        </Tip>
      </SourceTile>

      <SourceTile kind="folder" title="Un dossier">
        <FolderSource scope={scope} onFile={onFile} panel={folderPanel} {...folderDependencies} />
      </SourceTile>

      <SourceTile kind="url" title="Une adresse">
        <p className="hint">Lien SAS en lecture seule d’un fichier du compte autorisé.</p>
        <Tip text="Affiche, sous les quatre blocs, le formulaire où saisir l’adresse du fichier. Rien n’est téléchargé avant que vous le demandiez.">
          {(describedBy) => (
            <button
              type="button"
              className="button-secondary"
              aria-expanded={open === 'url'}
              aria-controls={urlPanelId}
              aria-describedby={describedBy}
              onClick={() => {
                toggle('url');
              }}
            >
              Saisir l’adresse
            </button>
          )}
        </Tip>
      </SourceTile>

      <SourceTile kind="text" title="Du texte collé">
        <p className="hint">Copié depuis un terminal ou Docker.</p>
        <Tip text="Affiche, sous les quatre blocs, le champ où coller le texte. Rien n’est lu ni envoyé avant que vous le demandiez.">
          {(describedBy) => (
            <button
              type="button"
              className="button-secondary"
              aria-expanded={pasting}
              aria-controls={pastePanelId}
              aria-describedby={describedBy}
              onClick={() => {
                toggle('text');
              }}
            >
              Coller du texte
            </button>
          )}
        </Tip>
      </SourceTile>

      {/* Kept mounted when closed: a download that is going on goes on, and what was typed stays. */}
      <div id={urlPanelId} className="source-panel" hidden={open !== 'url'}>
        <UrlSource onFile={onFile} inputRef={urlField} {...urlDependencies} />
      </div>

      <div id={pastePanelId} className="source-panel" hidden={!pasting}>
        {pasting && (
          <div className="source-form">
            <div className="field">
              <label htmlFor={`${pastePanelId}-field`}>Collez ici des logs que vous avez copiés</label>
              <textarea
                id={`${pastePanelId}-field`}
                ref={pasteField}
                className="text-area"
                rows={6}
                spellCheck={false}
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                }}
              />
            </div>
            <Tip text="Lit le texte du champ dans ce navigateur pour que vous puissiez le préparer. Il n’est ni envoyé ni analysé à ce stade.">
              {(describedBy) => (
                <button
                  type="button"
                  className="button-secondary"
                  aria-describedby={describedBy}
                  disabled={text.trim() === ''}
                  onClick={() => {
                    onText(text);
                  }}
                >
                  Lire le texte collé
                </button>
              )}
            </Tip>
          </div>
        )}
      </div>

      <div ref={setFolderPanel} className="source-folder" />
    </div>
  );
}
