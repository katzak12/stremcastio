import { requireOptionalNativeModule } from 'expo'

type PasteboardState = { changeCount(): Promise<number> }

// iOS only; null elsewhere (and in tests).
const native = requireOptionalNativeModule<PasteboardState>('PasteboardState')

/** UIPasteboard.changeCount, or null when not available. Never shows the paste prompt. */
export async function pasteboardChangeCount(): Promise<number | null> {
  try {
    return native ? await native.changeCount() : null
  } catch {
    return null
  }
}
