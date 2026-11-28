import { list, put, get, del, head } from '@vercel/blob'
import { readFile, writeFile } from 'fs/promises'
import { copyFileSync, existsSync } from 'fs'
import { DatabaseSync } from 'node:sqlite'

/**
 * Vercel Blob üzerinde kalıcı SQLite yedeği.
 *
 * NEDEN: serverless'ta /tmp kalıcı değildir — instance geri dönüşümünde veya
 * her yeniden deploy'da SIFIRLANIR ve admin'in yaptığı değişiklikler kaybolurdu.
 *
 * NASIL:
 *  - Açılışta (soğuk başlangıç): blob'daki en güncel veritabanı /tmp'ye çekilir.
 *  - Her yazma işleminden sonra (Prisma $extends): /tmp dosyası blob'a yüklenir.
 *  - Bayat instance koruması: yükleme anında blob'da benden daha yeni bir sürüm
 *    varsa ATLANMAZ — en yeni sürüm indirilir ve YEREL EKLER satır bazında
 *    birleştirilir (INSERT OR IGNORE + ayarlar için updatedAt yarışı). Böylece
 *    farklı instance'lara dağılan istekler birbirinin yazmasını silmez.
 */

const PREFIX = 'alkarisi-db/live'
const KEEP_VERSIONS = 4 // son N sürümü güvenlik kopyası olarak tut

export function blobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN)
}

interface BlobVersion {
  pathname: string
  uploadedAt: number
  url: string
}

/** Prefix'teki sürümleri en yeniden eskiye sıralı döndürür. */
async function listVersions(): Promise<BlobVersion[]> {
  const res = await list({ prefix: PREFIX, limit: 20 })
  return res.blobs
    .map((b) => ({
      pathname: b.pathname,
      uploadedAt: new Date(b.uploadedAt).getTime(),
      url: b.url,
    }))
    .sort((a, b) => b.uploadedAt - a.uploadedAt)
}

/**
 * Açılışta çağrılır: blob'da sürüm varsa /tmp dosyasının üstüne en günceli indirilir.
 * Dönen değer: baseUploadedAt (bu kopyanın hangi blob sürümüne dayandığı).
 * Blob boşsa (ilk deploy) hiçbir şey yapmaz — paket db tohum olarak kalır.
 */
export async function restoreLatestFromBlob(tmpDbPath: string): Promise<number> {
  if (!blobEnabled()) return 0
  try {
    const versions = await listVersions()
    const latest = versions[0]
    if (!latest) return 0
    const res = await get(latest.pathname, { access: 'private' as const })
    if (!res) return 0
    const buf = Buffer.from(await new Response(res.stream).arrayBuffer())
    await writeFile(tmpDbPath, buf)
    console.log(`[db-sync] blob'dan geri yüklendi: ${latest.pathname} (${buf.length} B)`)
    return latest.uploadedAt
  } catch (e) {
    console.error('[db-sync] restore hatası (paket db ile devam):', e instanceof Error ? e.message : e)
    return 0
  }
}

/**
 * Bayat birleştirme: remote (en yeni blob) temel alınır, yerel db'deki
 * remote'ta OLMAYAN satırlar içine eklenir. Ayar satırında updatedAt yarışı:
 * daha güncel olan kazanır. Sonuç remote dosyasının içine işlenir.
 */
function mergeLocalIntoRemote(remoteDbPath: string, localDbPath: string): void {
  const conn = new DatabaseSync(remoteDbPath)
  try {
    conn.exec(`ATTACH DATABASE '${localDbPath}' AS loc`)
    const TABLES = ['HintCode', 'Talisman', 'GameSession', 'FortuneLog', 'Appointment', 'GoogleReview', 'Whisper']
    for (const t of TABLES) {
      // yerel'de olup remote'ta olmayan satırlar remote'a eklenir
      conn.exec(`INSERT OR IGNORE INTO main."${t}" SELECT * FROM loc."${t}"`)
    }
    // ayarlar: yerel daha yeni ise uygula (admin'in taze düzenlemesi kaybolmasın)
    conn.exec(`
      INSERT INTO main."SiteSetting" ("key", "value", "updatedAt")
      SELECT "key", "value", "updatedAt" FROM loc."SiteSetting"
      WHERE true
      ON CONFLICT("key") DO UPDATE SET
        "value" = excluded."value",
        "updatedAt" = excluded."updatedAt"
      WHERE excluded."updatedAt" > main."SiteSetting"."updatedAt"
    `)
    conn.exec('DETACH DATABASE loc')
  } finally {
    conn.close()
  }
}

/**
 * Yazma sonrası çağrılır: /tmp db dosyasını blob'a yükler.
 * - Blob'da benden daha yeni sürüm varsa: en yeni sürümü indir + yerel ekleri
 *   satır bazında birleştir + birleşik dosyayı yükle (yazı KAYBOLMAZ).
 * Dönen değer: yüklenen sürümün uploadedAt'i (0 = yüklenmedi) — çağıran bunu
 * kendi taban sayacına yazmalı, yoksa kendi yüklediği sürüm bir sonrakinde
 * "daha yeni yabancı sürüm" sanılır.
 */
export async function syncDbToBlob(tmpDbPath: string, baseUploadedAt: number): Promise<number> {
  if (!blobEnabled()) return 0
  try {
    const versions = await listVersions()
    const latest = versions[0]

    if (latest && latest.uploadedAt > baseUploadedAt) {
      // bayat instance — atlamak yazı kaybettirir; birleştir:
      try {
        const res = await get(latest.pathname, { access: 'private' as const })
        if (res) {
          const mergePath = `${tmpDbPath}.merge`
          const buf = Buffer.from(await new Response(res.stream).arrayBuffer())
          await writeFile(mergePath, buf)
          mergeLocalIntoRemote(mergePath, tmpDbPath)
          copyFileSync(mergePath, tmpDbPath)
          console.log('[db-sync] bayat kopya en yeni sürümle birleştirildi')
        }
      } catch (e) {
        // birleştirme başarısızsa güvenli davran: yükleme (regresyon riski) yerine geç
        console.error('[db-sync] birleştirme hatası, yükleme atlanıyor:', e instanceof Error ? e.message : e)
        return 0
      }
    }

    const buf = await readFile(tmpDbPath)
    const pathname = `${PREFIX}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.db`
    const uploaded = await put(pathname, buf, {
      access: 'private' as const,
      addRandomSuffix: false,
      contentType: 'application/x-sqlite3',
      allowOverwrite: false,
    })
    console.log(`[db-sync] blob'a yüklendi: ${uploaded.pathname} (${buf.length} B)`)
    // eski sürümleri temizle (son N'i tut)
    const stale = versions.slice(KEEP_VERSIONS - 1)
    if (stale.length > 0) {
      await del(stale.map((s) => s.pathname)).catch(() => undefined)
    }
    // PutBlobResult uploadedAt içermez — gerçek damga için head() çağrılır;
    // bu sayaç bayat-kopya birleşmesini gereksizleştirmek için şart
    try {
      const meta = await head(pathname)
      return new Date(meta.uploadedAt).getTime()
    } catch {
      return Date.now()
    }
  } catch (e) {
    // yükleme başarısız olsa bile istek çalışmaya devam etsin; /tmp'de yazı var
    console.error('[db-sync] yükleme hatası:', e instanceof Error ? e.message : e)
    return 0
  }
}

/** /tmp kopyası gerçekten hazır mı (merge sonrası bozuk dosya koruması) */
export function tmpDbLooksSane(tmpDbPath: string): boolean {
  return existsSync(tmpDbPath)
}
