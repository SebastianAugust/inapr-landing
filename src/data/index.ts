/**
 * Bentuk data di src/data/*.json. File JSON dihasilkan oleh
 * scripts/build-data.mjs dari arsip situs lama; jangan diedit tangan.
 */

export interface Member {
  name: string
  /** Hanya dari sumber jauh (api.ts); data lokal tidak memuatnya. Belum ditampilkan di UI. */
  institution?: string
}

export interface MembersData {
  source: string
  /** Tanggal data (ISO), mis. "2020-04-19". */
  asOf: string
  /** Angka resmi di situs lama. Bisa berbeda dari members.length (lihat README). */
  officialTotal: number
  /** Urut abjad (gelar di depan diabaikan). */
  members: Member[]
}

export interface Webinar {
  /** ISO, mis. "2022-09-02". */
  date: string
  time: string
  speaker: string
  institution: string
  title: string
  /** URL YouTube baku, atau "" bila tidak ada. */
  youtube: string
  /** Nama file PDF (tanpa folder). Kosong bila tidak ada. */
  slides: string[]
  /** Tautan paper terkait (belum ditampilkan di UI). */
  papers: string[]
}

export interface WebinarsData {
  source: string
  /** Terbaru dulu. */
  items: Webinar[]
}

export type ActivityKind = 'conference' | 'webinar' | 'kegiatan'

/**
 * Satu kegiatan (daftar /kegiatan dan detail /kegiatan/{id}). Sumber: GET /api/public/activities (USULAN,
 * docs/KONTRAK-DATA.md) atau data lokal (kegiatan di kamus + webinars.json). String kosong = tidak ada.
 */
export interface Activity {
  /** Aman untuk URL: huruf, angka, "-", "_" (maks. 100). Lokal: slug stabil dari tanggal + judul. */
  id: string
  kind: ActivityKind
  /** ISO "2022-09-02", atau "" bila tanggal belum tercatat. */
  date: string
  /** ISO akhir untuk kegiatan beberapa hari, atau "". */
  dateEnd: string
  time: string
  title: string
  speaker: string
  institution: string
  location: string
  description: string
  youtube: string
  materials: string
  /** Hanya true bila server menyatakan pendaftaran peserta dibuka. Data lokal/arsip selalu false. */
  registrationOpen: boolean
  /** Hanya data lokal: acuan ke teks kamus supaya judul/keterangan mengikuti bahasa aktif. */
  localRef?: 'featured' | number
}

export interface ActivitiesData {
  source: string
  /** Terbaru dulu; yang tanpa tanggal di akhir. */
  items: Activity[]
}

/**
 * Satu berita. Sumber: GET /api/public/news (USULAN, docs/KONTRAK-DATA.md). Tidak ada data lokal: tanpa API daftarnya kosong.
 * String kosong = tidak ada.
 */
export interface NewsItem {
  /** `[a-z0-9-]{1,120}`, dipakai di URL /berita/{slug}. */
  slug: string
  title: string
  summary: string
  /** ISO "2026-12-01". */
  date: string
  author: string
  /** URL http(s) atau "". */
  image: string
  /** Teks biasa (baris kosong = paragraf); hanya ada pada detail. */
  body: string
}

export interface NewsData {
  source: string
  /** Terbaru dulu. */
  items: NewsItem[]
}

export type PublicationKind = 'Prosiding' | 'Jurnal' | 'Lainnya'

/** Satu publikasi. Sumber: GET /api/public/publications (USULAN). */
export interface Publication {
  id: string
  title: string
  authors: string
  /** null bila tahun tidak tercatat. */
  year: number | null
  kind: PublicationKind
  /** Nama jurnal/prosiding, atau "". */
  venue: string
  /** URL http(s) atau "". */
  url: string
}

export interface PublicationsData {
  source: string
  /** Tahun terbaru dulu; tanpa tahun di akhir. */
  items: Publication[]
}

/**
 * Data LOKAL, di-import dinamis (chunk terpisah) supaya tidak masuk bundel awal.
 * Komponen memakai getMembers()/getArchives() dari ./api, yang jatuh ke sini bila sumber jauh tidak tersedia.
 */
export const loadMembers = (): Promise<MembersData> =>
  import('./members.json').then((module) => module.default as MembersData)

export const loadWebinars = (): Promise<WebinarsData> =>
  import('./webinars.json').then((module) => module.default as WebinarsData)
