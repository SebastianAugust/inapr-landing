// Kolom jebakan bot: klien TIDAK memutuskan. Selalu kirim; hasil = jawaban server.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildRegistrationBody, HONEYPOT_FIELD, submitRegistration, type Sender } from '../src/lib/registration.ts'
import type { SubmitResult } from '../src/lib/submit-core.ts'

const values = { nama: '  Contoh   Satu ', email: ' contoh@contoh.test ', institusi: 'Univ  Contoh', tahun: '2026', bukti: '', honeypot: '' }

function recorder(result: SubmitResult) {
  const calls: { endpoint: string; body: Record<string, unknown> }[] = []
  const send: Sender = async (endpoint, body) => {
    calls.push({ endpoint, body: body as Record<string, unknown> })
    return result
  }
  return { calls, send }
}

describe('payload pendaftaran', () => {
  test('anggota: dirapikan, tahun number, bukti kosong dihilangkan, persetujuan true, alamat_web selalu ada', () => {
    assert.deepEqual(buildRegistrationBody('member', values), {
      nama: 'Contoh Satu',
      email: 'contoh@contoh.test',
      institusi: 'Univ Contoh',
      tahun_daftar: 2026,
      persetujuan_privasi: true,
      alamat_web: '',
    })
  })
  test('peserta: institusi kosong dihilangkan', () => {
    const body = buildRegistrationBody('participant', { ...values, institusi: '  ' })
    assert.deepEqual(Object.keys(body).sort(), ['alamat_web', 'email', 'nama', 'persetujuan_privasi'])
  })
  test('key payload jebakan tetap alamat_web (kontrak server)', () => assert.equal(HONEYPOT_FIELD, 'alamat_web'))
})

describe('kolom jebakan terisi', () => {
  test('tetap mengirim request (nilai apa adanya) dan hasil = jawaban server', async () => {
    for (const server of [{ status: 'ok' }, { status: 'unavailable' }, { status: 'rejected', message: 'x' }] as SubmitResult[]) {
      const { calls, send } = recorder(server)
      const result = await submitRegistration(send, 'registrations', 'member', { ...values, honeypot: 'Jl. Contoh 1' })
      assert.equal(calls.length, 1, 'harus mengirim tepat satu request')
      assert.equal(calls[0].endpoint, 'registrations')
      assert.equal(calls[0].body.alamat_web, 'Jl. Contoh 1')
      assert.deepEqual(result, server)
    }
  })
  test('peserta kegiatan juga mengirim', async () => {
    const { calls, send } = recorder({ status: 'ok' })
    await submitRegistration(send, 'activities/7/register', 'participant', { ...values, honeypot: 'x' })
    assert.equal(calls.length, 1)
    assert.equal(calls[0].body.alamat_web, 'x')
  })
})

describe('komponen (sumber)', () => {
  const form = readFileSync(new URL('../src/components/form/RegistrationForm.tsx', import.meta.url), 'utf8')
  const field = readFileSync(new URL('../src/components/form/Field.tsx', import.meta.url), 'utf8')
  const honeypot = field.slice(field.indexOf('export function Honeypot'))

  test('formulir tidak lagi memutuskan sukses sendiri dari kolom jebakan', () => {
    assert.doesNotMatch(form, /honey\.trim\(\)/)
    assert.match(form, /submitRegistration\(postJson,/)
    assert.match(form, /honeypot: honey/)
    // Sukses hanya dari hasil 'ok'.
    assert.equal((form.match(/setDone\(true\)/g) ?? []).length, 1)
    assert.match(form, /if \(result\.status === 'ok'\) \{[\s\S]{0,300}setDone\(true\)/)
  })
  test('input jebakan netral: tanpa label "Alamat web", tanpa nama alamat/kode/sandi, tidak terfokus, tersembunyi di luar layar', () => {
    assert.doesNotMatch(honeypot, /Alamat web|alamat|<label/i)
    const name = /name="([^"]+)"/.exec(honeypot)?.[1] ?? ''
    assert.ok(name && !/addr|alamat|web|url|name|nama|mail|tel|phone|code|kode|pass|sandi|otp/i.test(name), name)
    for (const attr of ['tabIndex={-1}', 'autoComplete="off"', 'aria-hidden="true"', 'data-1p-ignore', 'data-lpignore', 'data-bwignore'])
      assert.ok(honeypot.includes(attr), attr)
    assert.match(honeypot, /-left-\[9999px\]/)
    assert.doesNotMatch(honeypot, /display:\s*none|className="(?:[^"]*\s)?hidden[\s"]/)
  })
})
