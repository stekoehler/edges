import type { Finding } from '../../types'

export function overlayOk(message: string): Finding {
  return { status: 'PASS', message, source: 'overlay' }
}

export function overlayFail(message: string): Finding {
  return { status: 'FAIL', message, source: 'overlay' }
}

export function overlayUnknownScope(scope: string): Finding[] {
  return [overlayFail(`Unknown custom profile rule scope: ${scope}.`)]
}
