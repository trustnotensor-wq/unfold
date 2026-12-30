export type Capture = {
  requestedUrl: string
  finalUrl: string
  contentType: string
  html: string
  durationMs: number
  bytes: number
  method: 'direct'
}

export const httpStatus = {
  invalid: 400, denied: 403, unsupported: 415, incomplete: 422,
  capacity: 429, upstream: 502, timeout: 504
} as const

export class Failure extends Error {
  constructor(readonly reason: keyof typeof httpStatus) {
    super(reason)
  }
}
