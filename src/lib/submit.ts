import { apiPostBase } from '@/data/api'
import { postJsonTo, type SubmitResult } from './submit-core.ts'

export { SUBMIT_TIMEOUT_MS, type SubmitResult } from './submit-core.ts'

/**
 * POST JSON same-origin ke /api/public/{path} (docs/KONTRAK-DATA.md). Tidak pernah melempar.
 * Pemetaan status → hasil: src/lib/submit-core.ts (interpretResponse).
 */
export function postJson(path: string, body: unknown): Promise<SubmitResult> {
  return postJsonTo(`${apiPostBase()}/api/public/${path}`, body)
}
