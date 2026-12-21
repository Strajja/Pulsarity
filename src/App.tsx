import React from 'react';
import { ConfirmDialog, DemoUpgradeModal, ToastContainer } from './components/GlobalOverlays';
import { AuthEntryView } from './features/auth/AuthEntryView';
import { CommandPalette } from './features/dashboard/CommandPalette';
import { DashboardShell } from './features/dashboard/DashboardShell';
import { ManageApiModelsModal } from './features/dashboard/ManageApiModelsModal';
import { NewProjectWizard } from './features/dashboard/NewProjectWizard';
import { ExportPreFlightModal } from './features/export/ExportPreFlightModal';
import { SplitBuilderMode } from './features/split/SplitBuilderMode';
import { ElementStudioMode } from './features/studio/ElementStudioMode';
import { FullPreviewModal } from './features/workspace/FullPreviewModal';
import { SnapshotsModal } from './features/workspace/SnapshotsModal';
import { WorkspaceHeader } from './features/workspace/WorkspaceHeader';
import { AppProvider, useApp } from './store/AppContext';

const PulsarityAppShell: React.FC = () => {
  const { user, activeProject, workspaceMode } = useApp();

  if (!user) {
    return (
      <>
        <AuthEntryView />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      {activeProject ? (
        <div className="h-screen flex flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
          <WorkspaceHeader />
          <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {workspaceMode === 'studio' ? <ElementStudioMode /> : <SplitBuilderMode />}
          </main>
        </div>
      ) : (
        <DashboardShell />
      )}

      {/* Global Modals & Overlays */}
      <CommandPalette />
      <NewProjectWizard />
      <ManageApiModelsModal />
      <ExportPreFlightModal />
      <FullPreviewModal />
      <SnapshotsModal />
      <DemoUpgradeModal />
      <ConfirmDialog />
      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <PulsarityAppShell />
    </AppProvider>
  );
}
