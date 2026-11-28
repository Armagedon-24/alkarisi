import { PrismaClient } from '@prisma/client'
import { copyFileSync, existsSync } from 'fs'
import path from 'path'
import { restoreLatestFromBlob, syncDbToBlob, blobEnabled } from './db-sync'

/**
 * Veritabanı URL'i çözücü.
 *
 * - Sandbox/geliştirme: .env içindeki DATABASE_URL kullanılır (dokunulmaz).
 * - Vercel serverless: dosya sistemi salt-okunurdur, yalnızca /tmp yazılabilir.
 *   Pakete dahil edilen db/custom.db açılışta /tmp'ye kopyalanır.
 * - KALICILIK (db-sync): /tmp kaybolmasın diye her yazmadan sonra Vercel Blob'a
 *   yüklenir, soğuk başlangıçta blob'daki en güncel sürüm geri yüklenir. Böylece
 *   yeniden deploy veya instance geri dönüşümü admin verilerini SİLMEZ.
 */

// aktif /tmp yolu — blob senkronizasyonu buraya yazar
let activeTmpDb: string | null = null

function prepareDatabaseUrl(): string {
  const existing = process.env.DATABASE_URL
  if (existing) {
    // file: URL'i gerçekten var olan bir dosyayı gösteriyor mu? (sandbox'taki
    // mutlak yol lambda'a sızarsa burada düşer → /tmp stratejisine geçilir)
    if (!existing.startsWith('file:')) return existing
    const p = existing.slice(5)
    const exists = path.isAbsolute(p) ? existsSync(p) : existsSync(path.resolve(p))
    if (exists) {
      activeTmpDb = p
      return existing
    }
  }

  // outputFileTracingIncludes sayesinde lambda paketinde bulunur
  const candidates = [
    path.join(process.cwd(), 'db', 'custom.db'),
    path.join(process.cwd(), '..', 'db', 'custom.db'),
    path.join(process.cwd(), '..', '..', 'db', 'custom.db'),
  ]
  const src = candidates.find((p) => existsSync(p))
  if (!src) return 'file:./db/custom.db'

  try {
    // Şema değiştiğinde (yeni tablo/kolon) VERSİYONU ARTTIR — yoksa sıcak
    // lambda'daki eski /tmp kopyası kullanılmaya devam eder ve yeni tablo
    // "does not exist" hatası verir. Eski dosyalar /tmp'de kalır, zararı yok.
    const SCHEMA_V = 'v3' // v3: blob kalıcılık katmanı
    const tmpDb = `/tmp/alkarisi-custom-${SCHEMA_V}.db`
    if (!existsSync(tmpDb)) {
      copyFileSync(src, tmpDb)
    }
    activeTmpDb = tmpDb
    return `file:${tmpDb}`
  } catch {
    return `file:${src}`
  }
}

// İstemci oluşturulmadan ÖNCE url çözümlensin (Prisma env'i init anında okur)
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = prepareDatabaseUrl()
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  alkarisiDbReady: Promise<void> | undefined
  alkarisiDbBase: number
}

/* ----------------------- BLOB KALICILIK KATMANI ----------------------- */

// yazma işlemleri — bu işlemlerden sonra /tmp → blob yüklenir
const WRITE_OPS = new Set([
  'create',
  'createMany',
  'createManyAndReturn',
  'update',
  'updateMany',
  'updateManyAndReturn',
  'upsert',
  'delete',
  'deleteMany',
])

/** Soğuk başlıkta bir kez: blob'daki en güncel db'yi /tmp'ye geri yükle. */
function bootRestore(): Promise<void> {
  if (!globalForPrisma.alkarisiDbReady) {
    globalForPrisma.alkarisiDbBase = 0
    if (blobEnabled() && activeTmpDb) {
      globalForPrisma.alkarisiDbReady = restoreLatestFromBlob(activeTmpDb).then((base) => {
        globalForPrisma.alkarisiDbBase = base
      })
    } else {
      globalForPrisma.alkarisiDbReady = Promise.resolve()
    }
  }
  return globalForPrisma.alkarisiDbReady
}

/**
 * İstemciyi kurar: Prisma 6'nın yeni istemcisinde $use (middleware) kaldırıldı;
 * yerine $extends sorgu uzantısı kullanılır.
 *  - her sorgu öncesi: açılış geri yüklemesi bitti mi beklenir
 *  - her yazma sonrası: /tmp dosyası blob'a yüklenir
 */
function createExtendedClient(): PrismaClient {
  const base = new PrismaClient({ log: ['query'] })
  const ext = base.$extends({
    query: {
      $allModels: {
        async $allOperations({ operation, args, query }) {
          await bootRestore()
          const result = await query(args)
          try {
            if (activeTmpDb && blobEnabled() && WRITE_OPS.has(operation)) {
              const uploadedAt = await syncDbToBlob(activeTmpDb, globalForPrisma.alkarisiDbBase)
              // taban sayacı güncelle — aksi halde kendi yüklediğimiz sürüm
              // bir sonraki yazıda "daha yeni yabancı sürüm" sanılıp atlama oluşur
              if (uploadedAt > 0) {
                globalForPrisma.alkarisiDbBase = uploadedAt
              }
            }
          } catch (e) {
            console.error('[db-sync] uzantı hatası:', e instanceof Error ? e.message : e)
          }
          return result
        },
      },
    },
  })
  // uzantılı istemci aynı model API'sini sunar — tip açısından PrismaClient ile birebir
  return ext as unknown as PrismaClient
}

export const db = globalForPrisma.prisma ?? createExtendedClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
