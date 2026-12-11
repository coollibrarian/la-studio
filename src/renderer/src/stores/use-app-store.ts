import { create } from 'zustand'
import {
  DEFAULT_APP_SETTINGS,
  type AppLanguage,
  type AppSettings,
  type DatabaseInfo,
  type ModuleId,
  type PendingOcrArchiveDraft,
  type RenamerFileEntry,
  type RouteId,
  type ThemeMode,
  type UserProfile,
  type WorkspacesState
} from '../../../shared/types'

interface AppState {
  initialized: boolean
  loading: boolean
  syncing: boolean
  syncMode: 'boot' | 'resume'
  syncStepText: string
  settings: AppSettings
  dbInfo: DatabaseInfo | null
  workspacesState: WorkspacesState
  activeRoute: RouteId
  guideOpen: boolean
  pendingRenamerFiles: RenamerFileEntry[]
  pendingOcrArchiveDraft: PendingOcrArchiveDraft | null
  hydrate: () => Promise<void>
  syncWorkspace: (mode?: 'boot' | 'resume') => Promise<void>
  refreshDbInfo: () => Promise<void>
  switchActiveWorkspace: (workspaceId: string) => Promise<{ success: boolean; message: string }>
  createNewWorkspace: (
    name: string,
    description?: string
  ) => Promise<{ success: boolean; message: string }>
  deleteWorkspace: (workspaceId: string) => Promise<{ success: boolean; message: string }>
  setRoute: (route: RouteId) => void
  setGuideOpen: (open: boolean) => void
  sendFilesToRenamer: (files: RenamerFileEntry[]) => void
  consumePendingRenamerFiles: () => RenamerFileEntry[]
  sendOcrDraftToArchives: (draft: PendingOcrArchiveDraft) => void
  consumePendingOcrArchiveDraft: () => PendingOcrArchiveDraft | null
  completeOnboarding: (modules: ModuleId[], profile: UserProfile) => Promise<void>
  updateProfile: (profile: UserProfile) => Promise<void>
  downloadModule: (moduleId: ModuleId) => Promise<{ success: boolean; message: string }>
  uninstallModule: (moduleId: ModuleId) => Promise<{ success: boolean; message: string }>
  toggleModule: (moduleId: ModuleId) => Promise<void>
  toggleCirculation: () => Promise<void>
  setTheme: (theme: ThemeMode) => Promise<void>
  setLanguage: (language: AppLanguage) => Promise<void>
  toggleSidebar: () => Promise<void>
  setInstitutionName: (name: string) => Promise<void>
  resetOnboarding: () => Promise<void>
}

function applyThemeToDocument(theme: ThemeMode): void {
  const root = document.documentElement
  const prefersDark =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : theme === 'dark'

  if (prefersDark) {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  loading: true,
  syncing: true,
  syncMode: 'boot',
  syncStepText: 'Menghubungkan database SQLite lokal...',
  settings: DEFAULT_APP_SETTINGS,
  dbInfo: null,
  workspacesState: {
    activeWorkspaceId: 'default',
    workspaces: [
      {
        id: 'default',
        name: 'Workspace Utama',
        description: 'Database utama LA Studio',
        dbFileName: 'la-studio.sqlite',
        createdAt: ''
      }
    ]
  },
  activeRoute: 'hub',
  guideOpen: false,
  pendingRenamerFiles: [],
  pendingOcrArchiveDraft: null,

  hydrate: async () => {
    await get().syncWorkspace('boot')
  },

  syncWorkspace: async (mode = 'resume') => {
    const isEn = get().settings.language === 'en'
    const startTime = Date.now()
    set({
      loading: mode === 'boot',
      syncing: true,
      syncMode: mode,
      syncStepText:
        mode === 'boot'
          ? isEn
            ? 'Connecting to local SQLite...'
            : 'Menghubungkan database SQLite lokal...'
          : isEn
            ? 'Syncing local catalog & archives...'
            : 'Menyinkronkan katalog & arsip lokal...'
    })

    try {
      const [settingsRes, dbInfoRes, workspacesRes] = await Promise.all([
        window.laStudio.settings.get(),
        window.laStudio.system.getDbInfo(),
        window.laStudio.workspaces.list()
      ])

      const settings =
        settingsRes.success && settingsRes.data ? settingsRes.data : DEFAULT_APP_SETTINGS
      const dbInfo = dbInfoRes.success && dbInfoRes.data ? dbInfoRes.data : null
      const workspacesState =
        workspacesRes.success && workspacesRes.data ? workspacesRes.data : get().workspacesState

      applyThemeToDocument(settings.theme)
      document.documentElement.lang = settings.language

      const nextIsEn = settings.language === 'en'
      set({
        settings,
        dbInfo,
        workspacesState,
        initialized: true,
        syncStepText: nextIsEn ? 'Local data synchronized' : 'Data lokal tersinkronisasi'
      })
    } catch {
      applyThemeToDocument(DEFAULT_APP_SETTINGS.theme)
      set({ initialized: true })
    }

    const minDuration = mode === 'boot' ? 420 : 220
    const elapsed = Date.now() - startTime
    if (elapsed < minDuration) {
      await new Promise((resolve) => window.setTimeout(resolve, minDuration - elapsed))
    }

    set({ loading: false, syncing: false })
  },

  setRoute: (route) => set({ activeRoute: route }),

  setGuideOpen: (open) => set({ guideOpen: open }),

  sendFilesToRenamer: (files) =>
    set({ pendingRenamerFiles: files, activeRoute: 'renamer' }),

  consumePendingRenamerFiles: () => {
    const current = get().pendingRenamerFiles
    if (current.length > 0) {
      set({ pendingRenamerFiles: [] })
    }
    return current
  },

  sendOcrDraftToArchives: (draft) =>
    set({ pendingOcrArchiveDraft: draft, activeRoute: 'archives-list' }),

  consumePendingOcrArchiveDraft: () => {
    const current = get().pendingOcrArchiveDraft
    if (current !== null) {
      set({ pendingOcrArchiveDraft: null })
    }
    return current
  },

  refreshDbInfo: async () => {
    const dbInfoRes = await window.laStudio.system.getDbInfo()
    if (dbInfoRes.success && dbInfoRes.data) {
      set({ dbInfo: dbInfoRes.data })
    }
  },

  switchActiveWorkspace: async (workspaceId) => {
    const res = await window.laStudio.workspaces.switchTo(workspaceId)
    if (res.success && res.data) {
      set({ workspacesState: res.data, activeRoute: 'hub' })
      await get().syncWorkspace('resume')
      return { success: true, message: res.message }
    }
    return { success: false, message: res.message }
  },

  createNewWorkspace: async (name, description) => {
    const res = await window.laStudio.workspaces.create(name, description)
    if (res.success && res.data) {
      set({ workspacesState: res.data, activeRoute: 'hub' })
      await get().syncWorkspace('resume')
      return { success: true, message: res.message }
    }
    return { success: false, message: res.message }
  },

  deleteWorkspace: async (workspaceId) => {
    const res = await window.laStudio.workspaces.delete(workspaceId)
    if (res.success && res.data) {
      set({ workspacesState: res.data, activeRoute: 'settings' })
      await get().syncWorkspace('resume')
      return { success: true, message: res.message }
    }
    return { success: false, message: res.message }
  },

  completeOnboarding: async (modules, profile) => {
    const installed = get().settings.installedModules
    const safeModules: ModuleId[] = modules.filter((m) => installed.includes(m))
    const cleanSocialLinks = {
      linkedin: (profile.socialLinks?.linkedin ?? '').trim(),
      facebook: (profile.socialLinks?.facebook ?? '').trim(),
      instagram: (profile.socialLinks?.instagram ?? '').trim(),
      tiktok: (profile.socialLinks?.tiktok ?? '').trim(),
      x: (profile.socialLinks?.x ?? '').trim(),
      whatsapp: (profile.socialLinks?.whatsapp ?? '').trim()
    }
    const cleanProfile: UserProfile = {
      fullName: profile.fullName.trim(),
      roleTitle: profile.roleTitle.trim(),
      employeeId: profile.employeeId.trim(),
      email: profile.email.trim(),
      institutionName: profile.institutionName.trim(),
      institutionType: profile.institutionType,
      unitName: profile.unitName.trim(),
      city: profile.city.trim(),
      avatarDataUrl: profile.avatarDataUrl ?? '',
      institutionLogoDataUrl: profile.institutionLogoDataUrl ?? '',
      socialLinks: cleanSocialLinks
    }
    const res = await window.laStudio.settings.update({
      onboardingCompleted: true,
      enabledModules: safeModules,
      institutionName: cleanProfile.institutionName,
      profile: cleanProfile
    })
    if (res.success && res.data) {
      set({ settings: res.data, activeRoute: 'hub' })
    }
  },

  updateProfile: async (profile) => {
    const cleanSocialLinks = {
      linkedin: (profile.socialLinks?.linkedin ?? '').trim(),
      facebook: (profile.socialLinks?.facebook ?? '').trim(),
      instagram: (profile.socialLinks?.instagram ?? '').trim(),
      tiktok: (profile.socialLinks?.tiktok ?? '').trim(),
      x: (profile.socialLinks?.x ?? '').trim(),
      whatsapp: (profile.socialLinks?.whatsapp ?? '').trim()
    }
    const cleanProfile: UserProfile = {
      fullName: profile.fullName.trim(),
      roleTitle: profile.roleTitle.trim(),
      employeeId: profile.employeeId.trim(),
      email: profile.email.trim(),
      institutionName: profile.institutionName.trim(),
      institutionType: profile.institutionType,
      unitName: profile.unitName.trim(),
      city: profile.city.trim(),
      avatarDataUrl: profile.avatarDataUrl ?? '',
      institutionLogoDataUrl: profile.institutionLogoDataUrl ?? '',
      socialLinks: cleanSocialLinks
    }
    const res = await window.laStudio.settings.update({
      institutionName: cleanProfile.institutionName,
      profile: cleanProfile
    })
    if (res.success && res.data) {
      set({ settings: res.data })
    }
  },

  downloadModule: async (moduleId) => {
    const res = await window.laStudio.modules.download(moduleId)
    if (res.success && res.data) {
      set({ settings: res.data.settings })
      return { success: true, message: res.message }
    }
    return { success: false, message: res.message }
  },

  uninstallModule: async (moduleId) => {
    const res = await window.laStudio.modules.uninstall(moduleId)
    if (res.success && res.data) {
      const currentRoute = get().activeRoute
      const routeRemoved =
        (moduleId === 'library' &&
          (currentRoute === 'library-catalog' ||
            currentRoute === 'library-labels' ||
            currentRoute === 'library-stock-opname' ||
            currentRoute === 'library-circulation' ||
            currentRoute === 'library-stats')) ||
        (moduleId === 'archives' &&
          (currentRoute === 'archives-list' ||
            currentRoute === 'archives-labels' ||
            currentRoute === 'archives-loans' ||
            currentRoute === 'archives-depot'))

      set({
        settings: res.data,
        activeRoute: routeRemoved ? 'hub' : currentRoute
      })
      return { success: true, message: res.message }
    }
    return { success: false, message: res.message }
  },

  toggleModule: async (moduleId) => {
    const { installedModules, enabledModules } = get().settings
    if (!installedModules.includes(moduleId)) return
    const exists = enabledModules.includes(moduleId)
    const nextModules = exists
      ? enabledModules.filter((m) => m !== moduleId)
      : [...enabledModules, moduleId]

    const res = await window.laStudio.settings.update({ enabledModules: nextModules })
    if (res.success && res.data) {
      const currentRoute = get().activeRoute
      const routeDisabled =
        (moduleId === 'library' &&
          exists &&
          (currentRoute === 'library-catalog' ||
            currentRoute === 'library-labels' ||
            currentRoute === 'library-stock-opname' ||
            currentRoute === 'library-circulation' ||
            currentRoute === 'library-stats')) ||
        (moduleId === 'archives' &&
          exists &&
          (currentRoute === 'archives-list' ||
            currentRoute === 'archives-labels' ||
            currentRoute === 'archives-loans' ||
            currentRoute === 'archives-depot'))

      set({
        settings: res.data,
        activeRoute: routeDisabled ? 'hub' : currentRoute
      })
    }
  },

  toggleCirculation: async () => {
    const nextVal = !get().settings.circulationEnabled
    const res = await window.laStudio.settings.update({ circulationEnabled: nextVal })
    if (res.success && res.data) {
      const currentRoute = get().activeRoute
      set({
        settings: res.data,
        activeRoute: !nextVal && currentRoute === 'library-circulation' ? 'hub' : currentRoute
      })
    }
  },

  setTheme: async (theme) => {
    applyThemeToDocument(theme)
    const res = await window.laStudio.settings.update({ theme })
    if (res.success && res.data) {
      set({ settings: res.data })
    }
  },

  setLanguage: async (language) => {
    document.documentElement.lang = language
    const res = await window.laStudio.settings.update({ language })
    if (res.success && res.data) {
      set({ settings: res.data })
    }
  },

  toggleSidebar: async () => {
    const nextCollapsed = !get().settings.sidebarCollapsed
    set((state) => ({
      settings: { ...state.settings, sidebarCollapsed: nextCollapsed }
    }))
    await window.laStudio.settings.update({ sidebarCollapsed: nextCollapsed })
  },

  setInstitutionName: async (name) => {
    const res = await window.laStudio.settings.update({ institutionName: name.trim() })
    if (res.success && res.data) {
      set({ settings: res.data })
    }
  },

  resetOnboarding: async () => {
    const res = await window.laStudio.settings.update({ onboardingCompleted: false })
    if (res.success && res.data) {
      set({ settings: res.data, activeRoute: 'hub' })
    }
  }
}))
