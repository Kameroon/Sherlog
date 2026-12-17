import { storageScopeOf } from './auth/storageScope';
import { useClientPrincipal } from './auth/useClientPrincipal';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { IdentityBar } from './ui/IdentityBar';
import { LogWorkspace } from './ui/LogWorkspace';

/** Application shell: the signed-in identity, shown in the top bar of the working area where a log is chosen, analysed and read. */
export function App() {
  const principalState = useClientPrincipal();

  return (
    <ErrorBoundary>
      <LogWorkspace storageScope={storageScopeOf(principalState)} identity={<IdentityBar state={principalState} />} />
    </ErrorBoundary>
  );
}
