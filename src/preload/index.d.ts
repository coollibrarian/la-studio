import type { LaStudioApi } from './index'

declare global {
  interface Window {
    laStudio: LaStudioApi
  }
}

export {}
