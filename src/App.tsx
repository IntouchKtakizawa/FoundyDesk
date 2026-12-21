import { WorkspaceProvider } from './state/WorkspaceContext';
import { AssetProvider } from './state/AssetContext';
import { RuntimeProvider } from './state/RuntimeContext';
import { Shell } from './components/shell/Shell';

/**
 * FoundyDesk application root.
 *
 * Provider order matters: Workspace holds the persisted document, Assets holds
 * uploaded images referenced by that document, and Runtime adds transient UI
 * state (selection, panels, toasts) on top of both.
 */
export default function App() {
  return (
    <WorkspaceProvider>
      <AssetProvider>
        <RuntimeProvider>
          <Shell />
        </RuntimeProvider>
      </AssetProvider>
    </WorkspaceProvider>
  );
}
