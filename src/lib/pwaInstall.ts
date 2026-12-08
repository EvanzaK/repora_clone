import { useEffect, useState } from 'react'
import { isStandalonePWA } from './push'

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt(): Promise<void>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((fn) => fn())
}

export function initPwaInstallCapture() {
  if (typeof window === 'undefined') return

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    notify()
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    notify()
  })
}

export function usePwaInstall() {
  const [, setTick] = useState(0)

  useEffect(() => {
    const onChange = () => setTick((n) => n + 1)
    listeners.add(onChange)
    return () => {
      listeners.delete(onChange)
    }
  }, [])

  const isInstalled = isStandalonePWA()
  const canInstall = !isInstalled && deferredPrompt !== null

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable'
    const evt = deferredPrompt
    deferredPrompt = null
    notify()
    try {
      await evt.prompt()
      const choice = await evt.userChoice
      return choice.outcome
    } catch {
      return 'dismissed'
    }
  }

  return { canInstall, isInstalled, promptInstall }
}
