/** Public surface of the profile feature. */
export {
  sendFeedback,
  startVerifyEmail,
  verifyEmail,
  changePassword,
  getOwnedConsoles,
  setOwnedConsoles,
} from './services/profile'

// UI (Phase 5, Slice G).
export { SettingsView } from './components/settings-view'
export { MyConsolesSheet } from './components/my-consoles-sheet'
export { useNeedsEmailVerification } from './hooks/use-needs-email-verification'
