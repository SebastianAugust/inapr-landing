/**
 * Payload + kirim formulir pendaftaran (murni; diuji di tests/registration.test.ts).
 *
 * Kolom jebakan bot (honeypot) TIDAK diputuskan di klien: nilainya selalu ikut dikirim apa adanya sebagai
 * `alamat_web` dan SERVER yang memutuskan (terisi → server menjawab 200 {ok:true} tanpa menyimpan dan mencatat
 * alasannya di log). Dulu klien "pura-pura sukses" tanpa mengirim apa pun bila kolom itu terisi; autofill
 * peramban bisa mengisinya, sehingga pendaftaran asli hilang diam-diam (analisis: web/docs/log/R11.md; perbaikan: web/docs/log/R12.md).
 */
import { clean } from './forms.ts'
import type { SubmitResult } from './submit-core.ts'

/** Nama field jebakan di PAYLOAD (kontrak server). Atribut input di DOM sengaja berbeda (lihat Field.tsx, Honeypot). */
export const HONEYPOT_FIELD = 'alamat_web'

export interface RegistrationValues {
  nama: string
  email: string
  institusi: string
  /** Hanya anggota. */
  tahun?: string
  /** Hanya anggota; opsional. */
  bukti?: string
  /** Isi kolom jebakan apa adanya (manusia: ""). */
  honeypot: string
}

export type RegistrationKind = 'member' | 'participant'

/** Badan JSON sesuai docs/KONTRAK-DATA.md. Field opsional kosong dihilangkan; persetujuan sudah divalidasi. */
export function buildRegistrationBody(kind: RegistrationKind, v: RegistrationValues): Record<string, unknown> {
  const institusi = clean(v.institusi)
  const base =
    kind === 'member'
      ? {
          nama: clean(v.nama),
          email: v.email.trim(),
          institusi,
          tahun_daftar: Number(v.tahun),
          ...(v.bukti?.trim() ? { bukti_bayar: v.bukti.trim() } : {}),
          persetujuan_privasi: true,
        }
      : {
          nama: clean(v.nama),
          email: v.email.trim(),
          ...(institusi ? { institusi } : {}),
          persetujuan_privasi: true,
        }
  return { ...base, [HONEYPOT_FIELD]: v.honeypot }
}

export type Sender = (endpoint: string, body: unknown) => Promise<SubmitResult>

/**
 * Selalu mengirim (juga bila kolom jebakan terisi) dan mengembalikan jawaban server apa adanya.
 * Sukses di UI hanya bila hasilnya `ok` (2xx + {ok:true}).
 */
export function submitRegistration(
  send: Sender,
  endpoint: string,
  kind: RegistrationKind,
  values: RegistrationValues,
): Promise<SubmitResult> {
  return send(endpoint, buildRegistrationBody(kind, values))
}
