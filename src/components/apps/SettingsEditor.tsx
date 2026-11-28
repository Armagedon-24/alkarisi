'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Save, RotateCcw, RefreshCw, SlidersHorizontal, Send } from 'lucide-react'
import { toast } from 'sonner'
import { DEFAULT_SETTINGS, type SiteSettings, type TierSettings } from '@/lib/site-settings'

const inp = 'border-white/15 bg-white/5 text-white placeholder:text-white/30'

/* ---------------------------- küçük yardımcılar ---------------------------- */

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs text-white/50">{label}</label>
      {children}
      {hint && <p className="text-[10px] leading-snug text-white/30">{hint}</p>}
    </div>
  )
}

const linesOf = (arr: string[]) => arr.join('\n')
const toLines = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)

/** başlık blokları: her blok = ilk satır başlık, devamı açıklama; bloklar boş satırla ayrılır */
const blocksOf = (arr: { title: string; desc: string }[]) =>
  arr.map((i) => `${i.title}\n${i.desc}`).join('\n\n')
const toBlocks = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((b) => {
      const [first, ...rest] = b.trim().split('\n')
      return { title: (first ?? '').trim(), desc: rest.join(' ').trim() }
    })
    .filter((x) => x.title)

/** fısıltılar: "metin | ad | yıldız(1-5, opsiyonel)" satırları — yıldız 5 ise yazılmaz */
const quotesOf = (arr: { quote: string; name: string; stars?: number }[]) =>
  arr
    .map((i) =>
      i.stars && i.stars !== 5 ? `${i.quote} | ${i.name} | ${i.stars}` : `${i.quote} | ${i.name}`
    )
    .join('\n')
const toQuotes = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const parts = l.split('|').map((x) => x.trim())
      let stars = 5
      if (parts.length >= 3 && /^\d{1}$/.test(parts[parts.length - 1])) {
        stars = Math.max(1, Math.min(5, parseInt(parts[parts.length - 1], 10) || 5))
        parts.pop()
      }
      if (parts.length >= 2) {
        const name = (parts.pop() ?? '').trim() || 'Bilinmiyor'
        return { quote: parts.join(' | ').trim() || name, name, stars }
      }
      return { quote: parts.join(' | ').trim(), name: 'Bilinmiyor', stars }
    })

/** SSS: bloklar boş satırla ayrılır; ilk satır soru, devamı cevap */
const faqOf = (arr: { q: string; a: string }[]) => arr.map((i) => `${i.q}\n${i.a}`).join('\n\n')
const toFaq = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((b) => {
      const [first, ...rest] = b.trim().split('\n')
      return { q: (first ?? '').trim(), a: rest.join(' ').trim() }
    })
    .filter((x) => x.q)

/* ------------------------------- alan bileşenleri ------------------------------ */

function TInput({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <Input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={inp}
    />
  )
}

function TArea({
  value,
  onChange,
  rows = 4,
  mono = false,
}: {
  value: string
  onChange: (v: string) => void
  rows?: number
  mono?: boolean
}) {
  return (
    <Textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      className={`${inp} ${mono ? 'font-mono text-xs' : ''} resize-y`}
    />
  )
}

function TSwitch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3">
      <div>
        <p className="text-xs text-white/70">{label}</p>
        {hint && <p className="text-[10px] text-white/35">{hint}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

/* --------------------------------- paket editörü -------------------------------- */

function TierEditor({
  tier,
  onChange,
}: {
  tier: TierSettings
  onChange: (t: TierSettings) => void
}) {
  const setMeta = (v: string) => onChange({ ...tier, meta: v.split('|').map((x) => x.trim()) })
  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex items-center justify-between gap-3">
        <TInput value={tier.name} onChange={(v) => onChange({ ...tier, name: v })} placeholder="Paket adı" />
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[10px] text-white/40">öne çıkan</span>
          <Switch checked={tier.popular} onCheckedChange={(v) => onChange({ ...tier, popular: v })} />
        </div>
      </div>
      <Field label="Üst etiket">
        <TInput value={tier.tag} onChange={(v) => onChange({ ...tier, tag: v })} />
      </Field>
      <Field label="Bilgi satırı (öğeleri | ile ayır)" hint="örn: 2 – 4 kişi | 30 dk | GRUP DENEYİMİ">
        <TInput value={tier.meta.join(' | ')} onChange={setMeta} />
      </Field>
      <Field label="Özellikler (her satıra bir madde)">
        <TArea value={linesOf(tier.feats)} onChange={(v) => onChange({ ...tier, feats: toLines(v) })} rows={5} />
      </Field>
    </div>
  )
}

/* ------------------------------- ana editör ------------------------------- */

export default function SettingsEditor({ token }: { token: string }) {
  const [draft, setDraft] = useState<SiteSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const loadedRef = useRef<string>('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      // admin token ile iste → notify dahil TAM ayarlar döner (public GET notify'ı sızdırmaz)
      const res = await fetch('/api/settings', {
        cache: 'no-store',
        headers: { 'x-admin-token': token },
      })
      const d = await res.json()
      const s: SiteSettings = d.settings ?? DEFAULT_SETTINGS
      loadedRef.current = JSON.stringify(s)
      setDraft(structuredClone(s))
      setDirty(false)
    } catch {
      toast.error('Ayarlar yüklenemedi, varsayılanlar açıldı')
      setDraft(structuredClone(DEFAULT_SETTINGS))
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const patch = (fn: (d: SiteSettings) => void) => {
    setDraft((prev) => {
      if (!prev) return prev
      const next = structuredClone(prev)
      fn(next)
      return next
    })
    setDirty(true)
  }

  const save = async () => {
    if (!draft || saving) return
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ settings: draft }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Kaydedilemedi')
      loadedRef.current = JSON.stringify(d.settings)
      setDraft(structuredClone(d.settings as SiteSettings))
      setDirty(false)
      // site anında güncellensin
      window.dispatchEvent(new CustomEvent('alkarisi:settings-updated'))
      toast.success('Ayarlar kaydedildi — site canlı güncellendi')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Kaydedilemedi')
    } finally {
      setSaving(false)
    }
  }

  const resetDefaults = async () => {
    if (!window.confirm('Tüm site ayarları varsayılanlara dönecek. Emin misin?')) return
    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ settings: DEFAULT_SETTINGS }),
      })
      if (!res.ok) throw new Error()
      setDraft(structuredClone(DEFAULT_SETTINGS))
      setDirty(false)
      window.dispatchEvent(new CustomEvent('alkarisi:settings-updated'))
      toast.success('Varsayılanlara dönüldü')
    } catch {
      toast.error('Sıfırlanamadı')
    } finally {
      setSaving(false)
    }
  }

  const [testing, setTesting] = useState(false)
  const testNotify = async () => {
    setTesting(true)
    try {
      const res = await fetch('/api/admin/notify-test', {
        method: 'POST',
        headers: { 'x-admin-token': token },
      })
      const d = await res.json()
      if (d.ok) toast.success(`Test mesajı gönderildi ✓ (${d.channel})`)
      else toast.error(`Gönderilemedi — ${d.detail}`)
    } catch {
      toast.error('Test başarısız')
    } finally {
      setTesting(false)
    }
  }

  if (loading && !draft) {
    return (
      <div className="flex items-center justify-center py-16 text-white/50">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" /> Ayarlar açılıyor...
      </div>
    )
  }
  if (!draft) return null

  const s = draft

  return (
    <div className="space-y-4">
      {/* kaydetme çubuğu */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0a0505]/95 px-4 py-3 backdrop-blur-md">
        <p className="flex items-center gap-2 text-xs text-white/60">
          <SlidersHorizontal className="h-4 w-4 text-[#e0a458]" />
          {dirty ? (
            <span className="text-[#ff6b75]">Kaydedilmemiş değişiklikler var</span>
          ) : (
            <span>Değişiklik yok — her şey kayıtlı</span>
          )}
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={resetDefaults} className="h-8 border-white/20 text-xs text-white hover:bg-white/10">
            <RotateCcw className="mr-1 h-3.5 w-3.5" /> Varsayılanlar
          </Button>
          <Button size="sm" onClick={save} disabled={saving || !dirty} className="h-8 bg-[#c1121f] px-4 text-xs hover:bg-[#a00e19]">
            <Save className="mr-1 h-3.5 w-3.5" /> {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="genel">
        {/* h-auto + flex-none: mobilde sarmalanınca üst üste binmesin */}
        <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto bg-white/5 p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabsTrigger value="genel" className="flex-none px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">Genel</TabsTrigger>
          <TabsTrigger value="iletisim" className="flex-none px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">İletişim</TabsTrigger>
          <TabsTrigger value="bolumler" className="flex-none px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">Bölümler</TabsTrigger>
          <TabsTrigger value="listeler" className="flex-none px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">Listeler</TabsTrigger>
          <TabsTrigger value="efektler" className="flex-none px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">Efektler</TabsTrigger>
        </TabsList>

        {/* ------------------------------ GENEL ------------------------------ */}
        <TabsContent value="genel" className="space-y-4">
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#e0a458]">HERO (ANA SAYFA)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Rozet">
                <TInput value={s.hero.badge} onChange={(v) => patch((d) => (d.hero.badge = v))} />
              </Field>
              <Field label="Marka (büyük başlık)">
                <TInput value={s.hero.title} onChange={(v) => patch((d) => (d.hero.title = v))} />
              </Field>
              <Field label="Altbaşlık">
                <TInput value={s.hero.subtitle} onChange={(v) => patch((d) => (d.hero.subtitle = v))} />
              </Field>
              <Field label="Slogan (daktilo yazısı)">
                <TInput value={s.hero.slogan} onChange={(v) => patch((d) => (d.hero.slogan = v))} />
              </Field>
            </div>
            <Field label="Hero alıntısı">
              <TInput value={s.hero.quote} onChange={(v) => patch((d) => (d.hero.quote = v))} />
            </Field>
            <Field label="Cadılar Bayramı şerit metni">
              <TInput value={s.hero.halloween} onChange={(v) => patch((d) => (d.hero.halloween = v))} />
            </Field>
          </div>

          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#e0a458]">FOOTER</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Marka">
                <TInput value={s.footer.brand} onChange={(v) => patch((d) => (d.footer.brand = v))} />
              </Field>
              <Field label="Uyarı cümlesi">
                <TInput value={s.footer.warning} onChange={(v) => patch((d) => (d.footer.warning = v))} />
              </Field>
            </div>
            <Field label="Slogan / tagline">
              <TInput value={s.footer.tagline} onChange={(v) => patch((d) => (d.footer.tagline = v))} />
            </Field>
          </div>
        </TabsContent>

        {/* ----------------------------- İLETİŞİM ----------------------------- */}
        <TabsContent value="iletisim" className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Telefon" hint="Bağlantılar otomatik kurulur (tel:)">
              <TInput value={s.contact.phone} onChange={(v) => patch((d) => (d.contact.phone = v))} />
            </Field>
            <Field label="WhatsApp bağlantısı">
              <TInput value={s.contact.whatsapp} onChange={(v) => patch((d) => (d.contact.whatsapp = v))} />
            </Field>
            <Field label="E-posta">
              <TInput value={s.contact.email} onChange={(v) => patch((d) => (d.contact.email = v))} />
            </Field>
            <Field label="Çalışma saatleri" hint="SIĞINAK bölümü ve footer">
              <TInput value={s.contact.hours} onChange={(v) => patch((d) => (d.contact.hours = v))} />
            </Field>
          </div>
          <Field label="Adres (görünen metin)">
            <TInput value={s.contact.address} onChange={(v) => patch((d) => (d.contact.address = v))} />
          </Field>
          <Field label="Harita konum sorgusu" hint="Google Maps'te aranacak adres — harita ve yol tarifi bunu kullanır">
            <TInput value={s.contact.mapsQuery} onChange={(v) => patch((d) => (d.contact.mapsQuery = v))} />
          </Field>
          <Field label="Çalışma saatleri (büyük yazı)" hint="Kapı Açık bloğunun altındaki şerit">
            <TInput value={s.contact.hoursUpper} onChange={(v) => patch((d) => (d.contact.hoursUpper = v))} />
          </Field>

          {/* ---------------- SOSYAL MEDYA — footer ikonları ---------------- */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#e01e2f]/80">SOSYAL MEDYA</p>
            <p className="text-[10px] text-white/35">
              Profil adresini tam yaz (https:// ile). Boş bıraktığın platformun ikonu sitede görünmez.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Instagram" hint="örn. https://www.instagram.com/alkarisikorkuevi">
                <TInput
                  value={s.social.instagram}
                  onChange={(v) => patch((d) => (d.social.instagram = v))}
                  placeholder="https://www.instagram.com/..."
                />
              </Field>
              <Field label="TikTok" hint="örn. https://www.tiktok.com/@alkarisikorkuevi">
                <TInput
                  value={s.social.tiktok}
                  onChange={(v) => patch((d) => (d.social.tiktok = v))}
                  placeholder="https://www.tiktok.com/@..."
                />
              </Field>
              <Field label="Facebook" hint="örn. https://www.facebook.com/alkarisikorkuevi">
                <TInput
                  value={s.social.facebook}
                  onChange={(v) => patch((d) => (d.social.facebook = v))}
                  placeholder="https://www.facebook.com/..."
                />
              </Field>
            </div>
          </div>

          {/* ---------------- BİLDİRİM — yeni randevu haberi ---------------- */}
          <div className="space-y-3 rounded-xl border border-[#c1121f]/25 bg-[#c1121f]/[0.04] p-4">
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#ff6b75]">BİLDİRİM — YENİ RANDEVU HABERİ</p>
            <TSwitch
              label="Yeni randevu geldiğinde bana mesaj gelsin"
              hint="YÜZLEŞME formu doldurulduğu an seçtiğin kanala randevu detayı gönderilir"
              checked={s.notify.enabled}
              onChange={(v) => patch((d) => (d.notify.enabled = v))}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Kanal" hint="WhatsApp önerilir — CallMeBot ücretsizdir">
                <select
                  value={s.notify.provider}
                  onChange={(e) => patch((d) => (d.notify.provider = e.target.value as SiteSettings['notify']['provider']))}
                  className="h-9 w-full rounded-lg border border-white/15 bg-white/5 px-3 text-sm text-white [&>option]:bg-[#141010]"
                >
                  <option value="callmebot">WhatsApp (CallMeBot)</option>
                  <option value="ntfy">Telefon push (ntfy)</option>
                  <option value="webhook">Webhook (Discord / Slack vs.)</option>
                </select>
              </Field>
              <Field label="Hedef numara" hint="Randevu haberi bu numaraya gider">
                <TInput value={s.notify.toPhone} onChange={(v) => patch((d) => (d.notify.toPhone = v))} />
              </Field>
            </div>

            {s.notify.provider === 'callmebot' && (
              <div className="space-y-2">
                <Field
                  label="CallMeBot API anahtarı"
                  hint="Aktivasyon: hedef numaranın WhatsApp'ından +34 644 51 95 23 numarasına 'I enable callmebot' yaz → sana API key döner → buraya yapıştır ve Kaydet."
                >
                  <TInput value={s.notify.callmebotKey} onChange={(v) => patch((d) => (d.notify.callmebotKey = v))} placeholder="örn. A1234567" />
                </Field>
                <details className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] text-white/45">
                  <summary className="cursor-pointer text-white/60">Anahtar gelmediyse — kontrol listesi</summary>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    <li>Mesajı <b className="text-white/70">bildirimin geleceği numaranın</b> WhatsApp'ından gönder (başka numaradan olmaz).</li>
                    <li>Numarayı doğru yazdığından emin ol: <b className="text-white/70">+34 644 51 95 23</b> (İspanya — ülke kodu +34 şart).</li>
                    <li>Mesaj metni birebir şöyle olmalı: <b className="text-white/70">I enable callmebot</b> (İngilizce, tırnaksız).</li>
                    <li>Yanıt 1-2 dakika sürebilir; gelmezse aynı mesajı bir kez daha gönder.</li>
                    <li>Hâlâ gelmiyorsa CallMeBot yoğun demektir — yukarıdan <b className="text-white/70">ntfy</b> kanalına geç; anahtarsız 2 dakikada kurulur.</li>
                  </ul>
                </details>
              </div>
            )}
            {s.notify.provider === 'ntfy' && (
              <div className="space-y-2">
                <Field
                  label="ntfy konu adı (topic)"
                  hint="Telefonuna ntfy uygulamasını kur → aşağıdaki 3 adımı uygula. API anahtarı gerekmez."
                >
                  <TInput value={s.notify.ntfyTopic} onChange={(v) => patch((d) => (d.notify.ntfyTopic = v))} placeholder="alkarisi-r7x2k" />
                </Field>
                <details className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] text-white/45" open>
                  <summary className="cursor-pointer text-white/60">Kurulum — 3 adım (2 dakika, anahtarsız)</summary>
                  <ol className="mt-2 list-decimal space-y-1 pl-4">
                    <li>Telefonuna <b className="text-white/70">ntfy</b> uygulamasını kur (Google Play / App Store — ücretsiz).</li>
                    <li>Uygulamada <b className="text-white/70">+ Subscribe</b>'a bas, konu adını yaz: yandaki alanda ne yazıyorsa onu.</li>
                    <li>Aşağıdaki <b className="text-white/70">Test mesajı gönder</b>'e bas — bildirim telefonuna düştüyse hazır!</li>
                  </ol>
                  <p className="mt-2">Konu adını kimse bilemezse bildirimleri yalnızca sen alırsın; o yüzden değiştirme.</p>
                </details>
              </div>
            )}
            {s.notify.provider === 'webhook' && (
              <Field label="Webhook URL" hint="Discord / Slack / n8n webhook adresi — randevu JSON olarak POST edilir">
                <TInput value={s.notify.webhookUrl} onChange={(v) => patch((d) => (d.notify.webhookUrl = v))} />
              </Field>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="sm"
                variant="outline"
                onClick={testNotify}
                disabled={testing}
                className="h-8 border-white/20 text-xs text-white hover:bg-white/10"
              >
                <Send className="mr-1 h-3.5 w-3.5" /> {testing ? 'Gönderiliyor...' : 'Test mesajı gönder'}
              </Button>
              <p className="text-[10px] text-white/30">Kaydedilmiş ayarlarla gerçek test mesajı atar — önce Kaydet'e bas.</p>
            </div>
          </div>
        </TabsContent>

        {/* ----------------------------- BÖLÜMLER ----------------------------- */}
        <TabsContent value="bolumler">
          <Accordion type="multiple" className="space-y-3" defaultValue={['b-efsane']}>
            <AccordionItem value="b-efsane" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">EFSANE</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.legend.kicker} onChange={(v) => patch((d) => (d.legend.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.legend.title} onChange={(v) => patch((d) => (d.legend.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.legend.sub} onChange={(v) => patch((d) => (d.legend.sub = v))} />
                  </Field>
                </div>
                {[0, 1, 2].map((i) => (
                  <Field key={i} label={`Paragraf ${i + 1}`}>
                    <TArea value={s.legend.paragraphs[i] ?? ''} onChange={(v) => patch((d) => (d.legend.paragraphs[i] = v))} rows={4} />
                  </Field>
                ))}
                <Field label="Alıntı">
                  <TArea value={s.legend.quote} onChange={(v) => patch((d) => (d.legend.quote = v))} rows={2} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Alıntı sahibi">
                    <TInput value={s.legend.quoteBy} onChange={(v) => patch((d) => (d.legend.quoteBy = v))} />
                  </Field>
                  <Field label="Uyarı notu">
                    <TInput value={s.legend.warning} onChange={(v) => patch((d) => (d.legend.warning = v))} />
                  </Field>
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-deneyim" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">DENEYİM</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.experience.kicker} onChange={(v) => patch((d) => (d.experience.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.experience.title} onChange={(v) => patch((d) => (d.experience.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.experience.sub} onChange={(v) => patch((d) => (d.experience.sub = v))} />
                  </Field>
                </div>
                <p className="text-[10px] text-white/30">Kart metinleri LİSTELER sekmesinde düzenlenir.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-galeri" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">GALERİ</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.gallery.kicker} onChange={(v) => patch((d) => (d.gallery.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.gallery.title} onChange={(v) => patch((d) => (d.gallery.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.gallery.sub} onChange={(v) => patch((d) => (d.gallery.sub = v))} />
                  </Field>
                </div>
                <Field label="Alt not">
                  <TInput value={s.gallery.note} onChange={(v) => patch((d) => (d.gallery.note = v))} />
                </Field>
                <p className="text-[10px] text-white/30">Fotoğraf başlık/açıklamaları LİSTELER sekmesinde.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-rituel" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">RİTÜELLER (FAL & OYUN)</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.rituals.kicker} onChange={(v) => patch((d) => (d.rituals.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.rituals.title} onChange={(v) => patch((d) => (d.rituals.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.rituals.sub} onChange={(v) => patch((d) => (d.rituals.sub = v))} />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Fal kartı başlığı">
                    <TInput value={s.rituals.fortuneTitle} onChange={(v) => patch((d) => (d.rituals.fortuneTitle = v))} />
                  </Field>
                  <Field label="Oyun kartı başlığı">
                    <TInput value={s.rituals.gameTitle} onChange={(v) => patch((d) => (d.rituals.gameTitle = v))} />
                  </Field>
                </div>
                <Field label="Fal kartı metni" hint="**kalın** yazarak vurgulayabilirsin">
                  <TArea value={s.rituals.fortuneDesc} onChange={(v) => patch((d) => (d.rituals.fortuneDesc = v))} rows={4} />
                </Field>
                <Field label="Oyun kartı metni" hint="**kalın** yazarak vurgulayabilirsin">
                  <TArea value={s.rituals.gameDesc} onChange={(v) => patch((d) => (d.rituals.gameDesc = v))} rows={4} />
                </Field>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-bedel" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">BEDEL</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.pricing.kicker} onChange={(v) => patch((d) => (d.pricing.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.pricing.title} onChange={(v) => patch((d) => (d.pricing.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.pricing.sub} onChange={(v) => patch((d) => (d.pricing.sub = v))} />
                  </Field>
                </div>
                <Field label="Alt not" hint="{phone} yazarsan tıklanabilir telefon numarasına dönüşür; paketler LİSTELER sekmesinde">
                  <TArea value={s.pricing.note} onChange={(v) => patch((d) => (d.pricing.note = v))} rows={2} />
                </Field>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-yuzlesme" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">YÜZLEŞME (RANDEVU)</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.form.kicker} onChange={(v) => patch((d) => (d.form.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.form.title} onChange={(v) => patch((d) => (d.form.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.form.sub} onChange={(v) => patch((d) => (d.form.sub = v))} />
                  </Field>
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-fisiltilar" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">FISILTILAR (GOOGLE YORUMLARI)</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.testimonials.kicker} onChange={(v) => patch((d) => (d.testimonials.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.testimonials.title} onChange={(v) => patch((d) => (d.testimonials.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.testimonials.sub} onChange={(v) => patch((d) => (d.testimonials.sub = v))} />
                  </Field>
                </div>

                {/* GOOGLE YORUMLARI — puan, sayı ve bağlantılar */}
                <div className="space-y-3 rounded-xl border border-[#fbbc05]/25 bg-[#fbbc05]/[0.04] p-4">
                  <p className="font-mono text-[10px] tracking-[0.3em] text-[#fbbc05]">GOOGLE YORUMLARI ROZETİ</p>
                  <p className="text-[10px] leading-snug text-white/40">
                    Google&apos;daki işletme sayfandaki puan ve yorumları buraya aktar — sitede Google rozetiyle
                    görünür. Puanı/yorum sayısını Google arama sayfandan kopyala; yeni yorum geldiğinde
                    aşağıdaki LİSTELER bölümüne ekle.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Google puanı" hint="örn. 4.9 — boşsa rozette puan görünmez">
                      <TInput value={s.testimonials.googleRating} onChange={(v) => patch((d) => (d.testimonials.googleRating = v))} placeholder="4.9" />
                    </Field>
                    <Field label="Toplam yorum sayısı" hint="örn. 27">
                      <TInput value={s.testimonials.googleCount} onChange={(v) => patch((d) => (d.testimonials.googleCount = v))} placeholder="27" />
                    </Field>
                  </div>
                  <Field label="Google sayfası linki" hint="Yorumların göründüğü Google arama/harita bağlantısı — 'GOOGLE'DA OKU' butonu bura gider">
                    <TInput value={s.testimonials.googleUrl} onChange={(v) => patch((d) => (d.testimonials.googleUrl = v))} />
                  </Field>
                  <Field
                    label="Doğrudan puan ver linki (opsiyonel)"
                    hint="Google İşletme Profili → 'Yorum isteme bağlantısı'nı yapıştır. Boşsa yukarıdaki link kullanılır — 'BİZİ PUANLA' butonu bunu açar."
                  >
                    <TInput value={s.testimonials.googleReviewUrl} onChange={(v) => patch((d) => (d.testimonials.googleReviewUrl = v))} placeholder="https://g.page/r/..." />
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Paylaş kartı başlığı">
                    <TInput value={s.testimonials.shareTitle} onChange={(v) => patch((d) => (d.testimonials.shareTitle = v))} />
                  </Field>
                  <Field label="Paylaş kartı metni">
                    <TInput value={s.testimonials.shareSub} onChange={(v) => patch((d) => (d.testimonials.shareSub = v))} />
                  </Field>
                </div>
                <p className="text-[10px] text-white/30">Yorum metinleri LİSTELER sekmesinde düzenlenir.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-sss" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">SORULAR</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.faq.kicker} onChange={(v) => patch((d) => (d.faq.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.faq.title} onChange={(v) => patch((d) => (d.faq.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.faq.sub} onChange={(v) => patch((d) => (d.faq.sub = v))} />
                  </Field>
                </div>
                <p className="text-[10px] text-white/30">Sorular LİSTELER sekmesinde düzenlenir.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="b-siginak" className="rounded-xl border border-white/10 bg-white/[0.02] px-4">
              <AccordionTrigger className="text-sm text-white/80 hover:no-underline">SIĞINAK</AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Üst etiket">
                    <TInput value={s.shelter.kicker} onChange={(v) => patch((d) => (d.shelter.kicker = v))} />
                  </Field>
                  <Field label="Başlık">
                    <TInput value={s.shelter.title} onChange={(v) => patch((d) => (d.shelter.title = v))} />
                  </Field>
                  <Field label="Alt metin">
                    <TInput value={s.shelter.sub} onChange={(v) => patch((d) => (d.shelter.sub = v))} />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Kapanış başlığı">
                    <TInput value={s.shelter.closingTitle} onChange={(v) => patch((d) => (d.shelter.closingTitle = v))} />
                  </Field>
                  <Field label="Kapanış metni">
                    <TArea value={s.shelter.closingText} onChange={(v) => patch((d) => (d.shelter.closingText = v))} rows={3} />
                  </Field>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </TabsContent>

        {/* ----------------------------- LİSTELER ----------------------------- */}
        <TabsContent value="listeler" className="space-y-4">
          <Field label="Günün Fısıltısı havuzu (her satıra bir fısıltı)" hint="Her saat başı sıradaki fısıltı gösterilir">
            <TArea value={linesOf(s.whisper.items)} onChange={(v) => patch((d) => (d.whisper.items = toLines(v)))} rows={8} mono />
          </Field>

          <Field
            label="Ruh Aynası kehanet havuzu (KADİM SIRLAR)"
            hint="Her satıra bir kehanet. Aynı soru aynı gün hep aynı cevabı alır; havuzu değiştirirsen cevaplar yeniden dağılır. Boş bırakırsan varsayılan kehanetler kullanılır."
          >
            <TArea value={linesOf(s.secrets.mirrorAnswers)} onChange={(v) => patch((d) => (d.secrets.mirrorAnswers = toLines(v)))} rows={8} mono />
          </Field>

          <Field
            label="Karanlık Atmosfer fısıltı havuzu (KADİM SIRLAR)"
            hint="Her satıra bir fısıltı — 'Kulak Ver'e basan misafirin kulaklığından rastgele biri okunur. Boş bırakırsan varsayılan fısıltılar kullanılır."
          >
            <TArea value={linesOf(s.secrets.whispers)} onChange={(v) => patch((d) => (d.secrets.whispers = toLines(v)))} rows={8} mono />
          </Field>

          <Field
            label="Ouija Seansı cevap havuzu (FAL SALONU)"
            hint="Planşetin harf harf dizdiği cevaplar — kısa ve keskin yaz (EVET, ARKANDA DURUYOR gibi). Boş bırakırsan varsayılan cevaplar kullanılır."
          >
            <TArea value={linesOf(s.secrets.ouijaAnswers)} onChange={(v) => patch((d) => (d.secrets.ouijaAnswers = toLines(v)))} rows={8} mono />
          </Field>

          <Field
            label="03:33 fısıltı havuzu (Saat 03:33 Olayı)"
            hint="Saat tam 03:33'te siteyi bulan tek seferlik fısıltılar — tarihe göre her gece başka biri seçilir. Boş bırakırsan varsayılan fısıltılar kullanılır."
          >
            <TArea value={linesOf(s.secrets.witchHourWhispers)} onChange={(v) => patch((d) => (d.secrets.witchHourWhispers = toLines(v)))} rows={8} mono />
          </Field>

          <Field label="Deneyim kartları" hint="Her kartı boş satırla ayır; ilk satır başlık, devamı açıklama">
            <TArea value={blocksOf(s.experience.items)} onChange={(v) => patch((d) => (d.experience.items = toBlocks(v)))} rows={10} mono />
          </Field>

          <Field label="Galeri kareleri" hint="Her kareyi boş satırla ayır; ilk satır başlık, devamı açıklama (fotoğraflar sabittir)">
            <TArea value={blocksOf(s.gallery.items)} onChange={(v) => patch((d) => (d.gallery.items = toBlocks(v)))} rows={10} mono />
          </Field>

          <Field
            label="Google yorumları (fısıltılar)"
            hint="Her satır: yorum metni | kişi adı | yıldız (1-5, opsiyonel — varsayılan 5). Google Haritalar'daki yorumları birebir buraya kopyala."
          >
            <TArea value={quotesOf(s.testimonials.items)} onChange={(v) => patch((d) => (d.testimonials.items = toQuotes(v)))} rows={8} mono />
          </Field>

          <Field label="Sık sorulan sorular" hint="Her soruyu boş satırla ayır; ilk satır soru, devamı cevap">
            <TArea value={faqOf(s.faq.items)} onChange={(v) => patch((d) => (d.faq.items = toFaq(v)))} rows={12} mono />
          </Field>

          <div className="space-y-3">
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#e0a458]">PAKETLER</p>
            {s.pricing.tiers.map((t, i) => (
              <TierEditor key={i} tier={t} onChange={(nt) => patch((d) => (d.pricing.tiers[i] = nt))} />
            ))}
          </div>
        </TabsContent>

        {/* ----------------------------- EFEKTLER ----------------------------- */}
        <TabsContent value="efektler" className="space-y-3">
          <TSwitch
            label="Kırmızılı kadın korkutma (jumpscare)"
            hint="Üzerine gelince yaklaşan yüz + şimşek — kapatırsan yalnızca portre kalır"
            checked={s.fx.jumpscare}
            onChange={(v) => patch((d) => (d.fx.jumpscare = v))}
          />
          <TSwitch
            label="Saat 03:33 olayı"
            hint="Gece tam 03:33'te ışığın kırpılması, gölge geçişi ve o saate özel tek seferlik fısıltı — her ziyaretçi gecede bir kez görür"
            checked={s.fx.witchHour}
            onChange={(v) => patch((d) => (d.fx.witchHour = v))}
          />
          <TSwitch
            label="Rastgele şimşek çakması"
            hint="Sayfada gezinirken belirip kaybolan aydınlık + yıldırım"
            checked={s.fx.ambientLightning}
            onChange={(v) => patch((d) => (d.fx.ambientLightning = v))}
          />
          <TSwitch
            label="Sis + kor parçacıkları"
            hint="Sayfa geneli sürüklenen sis ve yükselen korlar"
            checked={s.fx.fogEmbers}
            onChange={(v) => patch((d) => (d.fx.fogEmbers = v))}
          />
          <TSwitch
            label="Cadılar Bayramı şeridi"
            hint="Sezonluk duyuru bandı ve karanlık örtü"
            checked={s.fx.halloweenVeil}
            onChange={(v) => patch((d) => (d.fx.halloweenVeil = v))}
          />
          <TSwitch
            label="Uçuşan cadı"
            hint="Zaman zaman süpürgesiyle ekranı boydan boya geçen cadı silüeti + kor izi"
            checked={s.fx.witch}
            onChange={(v) => patch((d) => (d.fx.witch = v))}
          />
          <TSwitch
            label="Cam çatlağı"
            hint="Hero alanına tıklayınca ekran çatlaması + cam sesi"
            checked={s.fx.crack}
            onChange={(v) => patch((d) => (d.fx.crack = v))}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Şimşek aralığı (saniye)" hint="İki rastgele çakma arasındaki ortalama süre">
              <TInput
                type="number"
                value={String(s.fx.lightningSec)}
                onChange={(v) => patch((d) => (d.fx.lightningSec = Math.max(4, parseInt(v, 10) || 14)))}
              />
            </Field>
            <Field label={`Şimşek parlaklığı (×${s.fx.lightningPower.toFixed(2)})`} hint="0.5 = loş, 1 = normal, 1.5 = çok parlak">
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={s.fx.lightningPower}
                onChange={(e) => patch((d) => (d.fx.lightningPower = parseFloat(e.target.value)))}
                className="mt-2 w-full accent-[#c1121f]"
              />
            </Field>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
