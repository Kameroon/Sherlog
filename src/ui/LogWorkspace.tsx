import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProviderChoice } from '../ai/createProvider';
import type { ReactNode } from 'react';
import type { StorageScope } from '../auth/storageScope';
import type { Preparation } from '../core/preparation';
import type { LogProfile } from '../core/profiles';
import type { RedactionRuleId } from '../core/redact';
import type { ScanResult } from '../core/scanLog';
import type { EntryPosition, EntryText } from '../sources/readEntryText';
import type { NeighbourLines } from '../sources/readNeighbourLines';
import { ErrorBrowser } from './ErrorBrowser';
import { countOf, formatCount } from './format';
import { Logo } from './Logo';
import { PreparationScreen } from './PreparationScreen';
import { ProviderSettings } from './ProviderSettings';
import type { FolderDependencies } from './FolderSource';
import type { AiDependencies } from './ProviderSettings';
import { SourcePicker } from './SourcePicker';
import { Steps } from './Steps';
import type { StepNumber } from './Steps';
import type { UrlDependencies } from './UrlSource';
import { useLogScan } from './useLogScan';
import type { ScanDependencies, ScanState } from './useLogScan';

interface LogWorkspaceProps {
  /** Replaces the worker and the format detection; used by the tests. */
  dependencies?: Partial<ScanDependencies>;
  /** Shown at the right of the top bar: who is signed in. */
  identity?: ReactNode;
  /** Whose key and settings the provider panel keeps; `null` while the identity is being read. */
  storageScope?: StorageScope | null;
  /** Replaces the storage and the network of the provider panel; used by the tests. */
  aiDependencies?: Partial<AiDependencies>;
  /** Replaces the folder picker and its store; used by the tests. */
  folderDependencies?: Partial<FolderDependencies>;
  /** Replaces the network of the URL source; used by the tests. */
  urlDependencies?: Partial<UrlDependencies>;
}

interface ScanSummaryProps {
  result: ScanResult;
  recorded: number;
  focusTarget: (element: HTMLElement | null) => void;
}

function ScanSummary({ result, recorded, focusTarget }: ScanSummaryProps) {
  // Past the record limit the later errors were counted but not fingerprinted, so the distinct count is a minimum.
  const distinct = `${result.limitReached ? 'au moins ' : ''}${countOf(result.fingerprints.length, 'distincte', 'distinctes')}`;
  return (
    <>
      <p className="result-title" ref={focusTarget} tabIndex={-1}>
        Analyse terminée sur votre ordinateur.
      </p>
      <p className="result-sentence">
        {countOf(result.entries, 'entrée lue', 'entrées lues')}
        {result.errors === 0 ? ', aucune erreur.' : `, ${countOf(result.errors, 'erreur', 'erreurs')} (${distinct}).`}
      </p>
      {result.errors === 0 && <p>Aucune erreur trouvée dans ce journal.</p>}
      {result.limitReached && (
        <p className="notice notice-warning">
          {formatCount(result.errors)} erreurs ont été trouvées, seules les {formatCount(recorded)} premières sont enregistrées.
        </p>
      )}
      {result.truncatedEntries > 0 && (
        <p className="notice notice-warning">
          {result.truncatedEntries > 1
            ? `${formatCount(result.truncatedEntries)} entrées très longues : seul leur début`
            : '1 entrée très longue : seul son début'}{' '}
          a servi à regrouper les erreurs identiques{result.ignoredPerRule.length > 0 ? ' et à appliquer vos règles' : ''}.
        </p>
      )}
    </>
  );
}

/** The step shown as current for each stage of the path from a log to its errors; once errors were found, the next is the sending. */
function stepOf(state: ScanState): StepNumber {
  switch (state.phase) {
    case 'idle':
    case 'detecting':
    case 'failed':
      return 1;
    case 'ready':
      return 2;
    case 'analysing':
      return 3;
    case 'analysed':
      return state.records.length > 0 ? 4 : 3;
  }
}

/**
 * The page's working area and its top bar (logo, steps, identity): choose a log, prepare it, analyse it on demand, read
 * the errors. Each stage is the user's decision; nothing is analysed or sent by itself.
 */
export function LogWorkspace({ dependencies, identity, storageScope = null, aiDependencies, folderDependencies, urlDependencies }: LogWorkspaceProps) {
  // What the settings panel says is usable to send with; the panel only exists once errors were found.
  const [provider, setProvider] = useState<ProviderChoice | null>(null);
  const { state, chooseFile, chooseText, changePreparation, changeMasking, changeProfile, analyse, cancel, readText, readNeighbours } = useLogScan(dependencies);

  // Each stage replaces the previous one, and the button that was clicked goes away: without moving the focus to the
  // new stage, a keyboard user lands on the page body. Not on the first render, which must not steal the focus, and not
  // when a setting changes after an analysis: the screen stays as it is and the user is in the middle of editing it.
  const focusTarget = useRef<HTMLElement | null>(null);
  const shownPhase = useRef(state.phase);
  useEffect(() => {
    if (shownPhase.current !== state.phase) {
      shownPhase.current = state.phase;
      if (!(state.phase === 'ready' && state.settingsChanged)) {
        focusTarget.current?.focus();
      }
    }
  }, [state]);
  const setFocusTarget = useCallback((element: HTMLElement | null): void => {
    focusTarget.current = element;
  }, []);

  return (
    <>
      <header className="topbar">
        <Logo />
        <Steps current={stepOf(state)} />
        {identity}
      </header>
      <main className="content">
        {/* The title and the four ways to give a log stay at the top whatever the stage: another log is one click away at any time. */}
        <Hero titleRef={state.phase === 'idle' ? setFocusTarget : undefined} />
        <SourcePicker
          onFile={(file) => void chooseFile(file)}
          onText={(text) => void chooseText(text)}
          scope={storageScope}
          folderDependencies={folderDependencies}
          urlDependencies={urlDependencies}
        />
        <Trust />
        <Stage
          state={state}
          sendSettings={<ProviderSettings scope={storageScope} onChoiceChange={setProvider} {...aiDependencies} />}
          provider={provider}
          aiFetch={aiDependencies?.fetchImpl}
          siteOrigin={aiDependencies?.siteOrigin}
          setFocusTarget={setFocusTarget}
          onPreparationChange={changePreparation}
          onMaskingChange={changeMasking}
          onProfileChange={changeProfile}
          onAnalyse={analyse}
          onCancel={cancel}
          readText={readText}
          readNeighbours={readNeighbours}
        />
      </main>
    </>
  );
}

/** The page's title and what it does, at the top of every stage. */
function Hero({ titleRef }: { titleRef?: (element: HTMLElement | null) => void }) {
  return (
    <section className="hero">
      <h1 ref={titleRef} tabIndex={titleRef === undefined ? undefined : -1}>
        Prêt à <span className="accent">enquêter</span>&nbsp;?
      </h1>
      <p>Sherlog isole les erreurs de vos journaux et vous explique chacune d’elles.</p>
    </section>
  );
}

/** What stays on the user's side, said where the user chooses a log. */
function Trust() {
  return (
    <p className="trust">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2 2 4-4" />
      </svg>
      Vos journaux restent dans votre navigateur. Seuls des extraits masqués partent vers le fournisseur d’IA que vous choisissez.
    </p>
  );
}

interface StageProps {
  state: ScanState;
  /** The provider's settings, which go in the sending panel once errors were found. */
  sendSettings: ReactNode;
  /** What the user chose in those settings, once it is usable; `null` until then. */
  provider: ProviderChoice | null;
  aiFetch: typeof fetch | undefined;
  siteOrigin: string | undefined;
  setFocusTarget: (element: HTMLElement | null) => void;
  onPreparationChange: (preparation: Preparation) => void;
  onMaskingChange: (masking: ReadonlySet<RedactionRuleId>) => void;
  onProfileChange: (profile: LogProfile) => void;
  onAnalyse: () => void;
  onCancel: () => void;
  readText: (position: EntryPosition) => Promise<EntryText>;
  readNeighbours: (position: EntryPosition) => Promise<NeighbourLines>;
}

/** What comes under the choice of a log: the reading, the refusal, the preparation, the analysis and its results. */
function Stage({ state, sendSettings, provider, aiFetch, siteOrigin, setFocusTarget, onPreparationChange, onMaskingChange, onProfileChange, onAnalyse, onCancel, readText, readNeighbours }: StageProps) {
  switch (state.phase) {
    case 'idle':
      return null;
    case 'detecting':
      return (
        <p className="hint source-status" role="status" ref={setFocusTarget} tabIndex={-1}>
          Lecture du début du journal…
        </p>
      );
    case 'failed':
      return (
        <p className="notice notice-error source-status" role="alert" ref={setFocusTarget} tabIndex={-1}>
          {state.message}
        </p>
      );
    case 'ready':
    case 'analysed': {
      if (state.detection.status === 'structured') {
        return (
          <section className="panel" aria-label="Journal choisi">
            <h2 ref={setFocusTarget} tabIndex={-1}>
              {state.name}
            </h2>
            <p className="notice notice-warning">Ce journal semble être du JSON, un format pas encore pris en charge. Choisissez un autre journal ci-dessus.</p>
          </section>
        );
      }
      const analysed = state.phase === 'analysed';
      return (
        <>
          <PreparationScreen
            name={state.name}
            source={state.source}
            head={state.head}
            complete={state.complete}
            profile={state.profile}
            recognised={state.detection.status === 'detected' ? state.detection.profile : null}
            unrecognisedReason={state.detection.status === 'unrecognized' ? state.detection.reason : null}
            onProfileChange={onProfileChange}
            preparation={state.preparation}
            onPreparationChange={onPreparationChange}
            masking={state.masking}
            onMaskingChange={onMaskingChange}
            result={analysed ? state.result : null}
            settingsChanged={state.phase === 'ready' && state.settingsChanged}
            onAnalyse={analysed ? undefined : onAnalyse}
            titleRef={analysed ? undefined : setFocusTarget}
          />
          {analysed && (
            <section className="panel" aria-label="Résultat de l’analyse">
              <ScanSummary result={state.result} recorded={state.records.length} focusTarget={setFocusTarget} />
              {state.records.length > 0 && <ErrorBrowser
                  records={state.records}
                  readText={readText}
                  readNeighbours={readNeighbours}
                  limitReached={state.result.limitReached}
                  fileName={state.name}
                  masking={state.masking}
                  hasDate={state.profile !== null && !state.profile.limited}
                  sendSettings={sendSettings}
                  provider={provider}
                  aiFetch={aiFetch}
                  siteOrigin={siteOrigin}
                />}
            </section>
          )}
        </>
      );
    }
    case 'analysing': {
      const total = state.source.size;
      const percent = total === 0 ? 0 : Math.floor((state.bytesRead / total) * 100);
      return (
        <section className="panel" aria-label="Analyse en cours">
          <h2 ref={setFocusTarget} tabIndex={-1}>
            {state.name}
          </h2>
          {/* Fixed text, announced once: the figures below change ten times a second and stay out of the live region. */}
          <p role="status">Analyse en cours…</p>
          <p>
            {percent} %, {countOf(state.records.length, 'erreur trouvée', 'erreurs trouvées')}.
          </p>
          <progress className="progress" aria-label="Progression de l’analyse" max={total} value={state.bytesRead} />
          <div className="actions">
            <button type="button" className="button-secondary" onClick={onCancel}>
              Annuler
            </button>
          </div>
        </section>
      );
    }
  }
}
