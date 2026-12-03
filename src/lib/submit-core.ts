/**
 * Inti POST formulir (murni: tanpa React, tanpa import.meta.env; diuji di tests/submit.test.ts).
 * src/lib/submit.ts menambahkan basis API (apiPostBase) dan dipakai komponen.
 */

/** Batas waktu kirim formulir (ms). */
export const SUBMIT_TIMEOUT_MS = 8000

/**
 * Hasil POST formulir. SATU-SATUNYA hasil sukses adalah `ok` = server menjawab 2xx dengan badan { ok: true }.
 * Route belum ada / jaringan putus / timeout / HTML / JSON tak dikenal = `unavailable`: tidak ada sukses palsu, dan
 * pengguna diberi tahu data TIDAK terkirim.
 */
export type SubmitResult =
  | { status: 'ok' }
  | { status: 'unavailable' }
  | { status: 'rejected'; message: string }
  | { status: 'conflict' }
  | { status: 'rate' }
  | { status: 'error' }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Status HTTP + badan JSON (null bila bukan JSON) → hasil untuk UI. Pemetaan (docs/KONTRAK-DATA.md, "Respons POST"):
 * - 2xx + { ok: true } → ok; 2xx lain → unavailable;
 * - 400/422 + { ok:false, error } → rejected (pesan server, maks. 200 karakter, sebagai teks);
 * - 409 JSON → conflict; 429 → rate;
 * - 403/413/415/500/503 + JSON → error ("Pengiriman gagal, data belum tersimpan, coba lagi"): server aktif tetapi
 *   menolak/gagal memproses, jadi BUKAN "belum aktif";
 * - selain itu (404/405/502/504, 503 tanpa JSON dari gateway, badan HTML) → unavailable.
 */
export function interpretResponse(status: number, json: unknown): SubmitResult {
  const reply = isRecord(json) ? json : null
  if (status >= 200 && status < 300) return reply?.ok === true ? { status: 'ok' } : { status: 'unavailable' }
  if (status === 409) return reply ? { status: 'conflict' } : { status: 'unavailable' }
  if (status === 429) return { status: 'rate' }
  if (status === 400 || status === 422) {
    if (!reply || reply.ok !== false) return { status: 'unavailable' }
    const message = typeof reply.error === 'string' ? reply.error.replace(/\s+/g, ' ').trim().slice(0, 200) : ''
    return { status: 'rejected', message }
  }
  if (reply && [403, 413, 415, 500, 503].includes(status)) return { status: 'error' }
  return { status: 'unavailable' }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown
  } catch {
    return null
  }
}

export interface PostOptions {
  /** Default: fetch global. Diganti di tes. */
  fetchImpl?: typeof fetch
  timeoutMs?: number
}

/** POST JSON ke `url`. Tidak pernah melempar. Tanpa cookie lintas-situs, tanpa log isi formulir. */
export async function postJsonTo(url: string, body: unknown, options: PostOptions = {}): Promise<SubmitResult> {
  const doFetch = options.fetchImpl ?? fetch
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? SUBMIT_TIMEOUT_MS)
  try {
    const response = await doFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
      signal: controller.signal,
    })
    return interpretResponse(response.status, await readJson(response))
  } catch {
    return { status: 'unavailable' }
  } finally {
    clearTimeout(timer)
  }
}
