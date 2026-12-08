export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iPhone|iPad|iPod/i.test(navigator.userAgent)
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false
  const nav = navigator as Navigator & { standalone?: boolean }
  return (
    Boolean(nav.standalone) ||
    window.matchMedia('(display-mode: standalone)').matches
  )
}

export function isSecureOriginForPush(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.isSecureContext ||
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  )
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Perangkat Web'
  const ua = navigator.userAgent
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iPhone / iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS/i.test(ua)
          ? 'macOS'
          : 'Web'
  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
      ? 'Chrome'
      : /Safari/i.test(ua)
        ? 'Safari'
        : /Firefox/i.test(ua)
          ? 'Firefox'
          : 'Browser'
  return `${os} (${browser})`
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    if (!reg) return null
    return await reg.pushManager.getSubscription()
  } catch {
    return null
  }
}

export interface SerializedPushSub {
  endpoint: string
  p256dh: string
  auth: string
  deviceLabel: string
}

function arrayBufferToBase64Url(buf: ArrayBuffer | null): string {
  if (!buf) return ''
  const bytes = new Uint8Array(buf)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function serializePushSubscription(sub: PushSubscription): SerializedPushSub | null {
  const json = typeof sub.toJSON === 'function' ? sub.toJSON() : {}
  const p256dh = json.keys?.p256dh || arrayBufferToBase64Url(sub.getKey('p256dh'))
  const auth = json.keys?.auth || arrayBufferToBase64Url(sub.getKey('auth'))
  if (!sub.endpoint || !p256dh || !auth) return null
  return {
    endpoint: sub.endpoint,
    p256dh,
    auth,
    deviceLabel: getDeviceLabel(),
  }
}

export async function subscribeDeviceToPush(vapidPublicKey: string): Promise<SerializedPushSub> {
  if (!isSecureOriginForPush()) {
    throw new Error(
      'Notifikasi Push hanya bisa diaktifkan di alamat HTTPS (seperti https://rupera-digital.vercel.app) atau localhost.'
    )
  }

  if (isIOSDevice() && !isStandalonePWA()) {
    throw new Error(
      'Khusus iPhone: buka https://rupera-digital.vercel.app di Safari, pilih Share -> Add to Home Screen, lalu buka dari ikon Home Screen untuk mengaktifkan notifikasi.'
    )
  }

  if (!isWebPushSupported()) {
    throw new Error('Browser di perangkat ini belum mendukung Web Push Notification.')
  }

  if (!vapidPublicKey.trim()) {
    throw new Error('VITE_VAPID_PUBLIC_KEY belum dikonfigurasi pada environment aplikasi.')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan perangkatmu.')
  }

  let reg = await navigator.serviceWorker.getRegistration()
  if (!reg) {
    reg = await navigator.serviceWorker.register('/sw.js')
  }
  await navigator.serviceWorker.ready

  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey.trim()),
    })
  }

  const serialized = serializePushSubscription(sub)
  if (!serialized) {
    throw new Error('Gagal membaca kunci enkripsi push dari browser.')
  }

  return serialized
}

export async function unsubscribeDeviceFromPush(): Promise<string | null> {
  const sub = await getActivePushSubscription()
  if (!sub) return null
  const endpoint = sub.endpoint
  await sub.unsubscribe()
  return endpoint
}
