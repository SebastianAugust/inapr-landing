// Pemetaan jawaban server → hasil formulir. Sukses HANYA 2xx + {ok:true}.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { interpretResponse, postJsonTo } from '../src/lib/submit-core.ts'

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('interpretResponse', () => {
  test('sukses hanya 2xx + {ok:true}', () => {
    assert.deepEqual(interpretResponse(200, { ok: true }), { status: 'ok' })
    assert.deepEqual(interpretResponse(201, { ok: true }), { status: 'ok' })
    assert.deepEqual(interpretResponse(200, { ok: false }), { status: 'unavailable' })
    assert.deepEqual(interpretResponse(200, { ok: 'true' }), { status: 'unavailable' })
    assert.deepEqual(interpretResponse(200, null), { status: 'unavailable' })
    assert.deepEqual(interpretResponse(204, null), { status: 'unavailable' })
    assert.deepEqual(interpretResponse(200, [{ ok: true }]), { status: 'unavailable' })
  })
  test('400/422 → pesan server (dirapikan, maks. 200)', () => {
    assert.deepEqual(interpretResponse(400, { ok: false, error: '  nama  harus 2-200 karakter ' }), {
      status: 'rejected',
      message: 'nama harus 2-200 karakter',
    })
    assert.equal((interpretResponse(422, { ok: false, error: 'x'.repeat(500) }) as { message: string }).message.length, 200)
    assert.deepEqual(interpretResponse(400, null), { status: 'unavailable' })
  })
  test('409/429', () => {
    assert.deepEqual(interpretResponse(409, { ok: false, error: 'dup' }), { status: 'conflict' })
    assert.deepEqual(interpretResponse(429, { ok: false }), { status: 'rate' })
    assert.deepEqual(interpretResponse(429, null), { status: 'rate' })
  })
  test('403/413/415/500/503 JSON → galat server (bukan "belum aktif"); tanpa JSON → belum aktif', () => {
    for (const s of [403, 413, 415, 500, 503]) {
      assert.deepEqual(interpretResponse(s, { ok: false, error: 'x' }), { status: 'error' }, String(s))
      assert.deepEqual(interpretResponse(s, null), { status: 'unavailable' }, String(s))
    }
    for (const s of [404, 405, 502, 504]) assert.deepEqual(interpretResponse(s, { ok: false }), { status: 'unavailable' }, String(s))
  })
})

describe('postJsonTo', () => {
  test('mengirim POST JSON same-origin dan memetakan jawaban', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init })
      return jsonResponse(200, { ok: true })
    }) as unknown as typeof fetch
    const r = await postJsonTo('/api/public/registrations', { a: 1 }, { fetchImpl })
    assert.deepEqual(r, { status: 'ok' })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].init.method, 'POST')
    assert.equal(calls[0].init.credentials, 'same-origin')
    assert.equal(calls[0].init.body, '{"a":1}')
  })
  test('HTML 200, jaringan putus, timeout → unavailable (tidak melempar)', async () => {
    const html = (async () => new Response('<!doctype html>', { status: 200 })) as unknown as typeof fetch
    assert.deepEqual(await postJsonTo('/x', {}, { fetchImpl: html }), { status: 'unavailable' })
    const down = (async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch
    assert.deepEqual(await postJsonTo('/x', {}, { fetchImpl: down }), { status: 'unavailable' })
    const hang = ((_: string, init: RequestInit) =>
      new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(new Error('abort'))))) as unknown as typeof fetch
    assert.deepEqual(await postJsonTo('/x', {}, { fetchImpl: hang, timeoutMs: 20 }), { status: 'unavailable' })
  })
})
