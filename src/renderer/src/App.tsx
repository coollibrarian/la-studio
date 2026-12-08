import { useEffect, useRef } from 'react'
import { AppShell } from './components/layout/app-shell'
import { WindowEdgeControls } from './components/layout/window-edge-controls'
import { ModePicker } from './components/onboarding/mode-picker'
import { SyncScreen } from './components/ui/sync-screen'
import { ArchiveLabelsPage } from './features/archives/archive-labels-page'
import { ArchiveLoansPage } from './features/archives/archive-loans-page'
import { ArchivesPage } from './features/archives/archives-page'
import { DepotMapPage } from './features/archives/depot-map-page'
import { StudioHub } from './features/hub/studio-hub'
import { AccreditationStatsPage } from './features/library/accreditation-stats-page'
import { CatalogPage } from './features/library/catalog-page'
import { CirculationPage } from './features/library/circulation-page'
import { LabelsPage } from './features/library/labels-page'
import { StockOpnamePage } from './features/library/stock-opname-page'
import { ModuleManager } from './features/modules/module-manager'
import { PdfToolkitPage } from './features/pdf-toolkit/pdf-toolkit-page'
import { ProfilePage } from './features/profile/profile-page'
import { RenamerPage } from './features/renamer/renamer-page'
import { SettingsPage } from './features/settings/settings-page'
import { TeamSyncPage } from './features/sync/team-sync-page'
import { useAppStore } from './stores/use-app-store'

const RESUME_SYNC_MIN_AWAY_MS = 2500

export function App(): React.JSX.Element {
  const { initialized, syncing, syncMode, syncStepText, settings, activeRoute, hydrate, syncWorkspace } =
    useAppStore()
  const blurredAtRef = useRef<number | null>(null)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  // Trigger lightweight sync screen when returning to the app after switching away
  useEffect(() => {
    const handleBlur = (): void => {
      blurredAtRef.current = Date.now()
    }

    const handleFocus = (): void => {
      const awaySince = blurredAtRef.current
      blurredAtRef.current = null
      if (!awaySince) return
      const awayMs = Date.now() - awaySince
      const state = useAppStore.getState()
      if (awayMs >= RESUME_SYNC_MIN_AWAY_MS && state.initialized && !state.syncing) {
        void syncWorkspace('resume')
      }
    }

    const handleVisibility = (): void => {
      if (document.visibilityState === 'hidden') {
        blurredAtRef.current = Date.now()
      } else if (document.visibilityState === 'visible') {
        handleFocus()
      }
    }

    window.addEventListener('blur', handleBlur)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [syncWorkspace])

  return (
    <>
      <WindowEdgeControls />
      <SyncScreen mode={syncMode} stepText={syncStepText} visible={!initialized || syncing} />

      {initialized && !settings.onboardingCompleted && <ModePicker />}

      {initialized && settings.onboardingCompleted && (
        <AppShell>
          {activeRoute === 'hub' && <StudioHub />}
          {activeRoute === 'profile' && <ProfilePage />}
          {activeRoute === 'modules' && <ModuleManager />}
          {activeRoute === 'settings' && <SettingsPage />}
          {activeRoute === 'library-catalog' && <CatalogPage />}
          {activeRoute === 'library-labels' && <LabelsPage />}
          {activeRoute === 'library-stock-opname' && <StockOpnamePage />}
          {activeRoute === 'library-circulation' && <CirculationPage />}
          {activeRoute === 'library-stats' && <AccreditationStatsPage />}
          {activeRoute === 'archives-list' && <ArchivesPage />}
          {activeRoute === 'archives-labels' && <ArchiveLabelsPage />}
          {activeRoute === 'archives-loans' && <ArchiveLoansPage />}
          {activeRoute === 'archives-depot' && <DepotMapPage />}
          {activeRoute === 'renamer' && <RenamerPage />}
          {activeRoute === 'pdf-toolkit' && <PdfToolkitPage />}
          {activeRoute === 'team-sync' && <TeamSyncPage />}
        </AppShell>
      )}
    </>
  )
}

export default App
