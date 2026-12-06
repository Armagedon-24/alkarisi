'use client'

import { useCallback, useEffect, useState } from 'react'
import OverlayShell from './OverlayShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import {
  Lock,
  Copy,
  Check,
  Search,
  Plus,
  LogOut,
  KeyRound,
  Shield,
  Gamepad2,
  Coffee,
  RefreshCw,
  CheckCheck,
  Undo2,
  Trash2,
  SlidersHorizontal,
  CalendarCheck,
  Phone,
  Star,
  MessageSquareQuote,
  Eye,
  EyeOff,
  DownloadCloud,
  Info,
  ScrollText,
  Ear,
} from 'lucide-react'
import { toast } from 'sonner'
import SettingsEditor from './SettingsEditor'
import CertificateStudio from './CertificateStudio'

interface Props {
  open: boolean
  onClose: () => void
}

interface HintCode {
  id: string
  code: string
  groupName: string
  source: string
  note: string | null
  used: boolean
  usedAt: string | null
  createdAt: string
}
interface Talisman {
  id: string
  code: string
  groupName: string
  omen: string
  bonusMin: number
  used: boolean
  usedAt: string | null
  createdAt: string
}
interface GameSession {
  id: string
  groupName: string
  durationSec: number
  stageReached: number
  solved: boolean
  createdAt: string
}
interface Appointment {
  id: string
  groupName: string
  phone: string
  partySize: number
  preferredAt: string
  note: string | null
  status: string
  createdAt: string
  talismans: { id: string; code: string; bonusMin: number; used: boolean }[]
  hints: { id: string; code: string; source: string; used: boolean }[]
}
interface GoogleReview {
  id: string
  author: string
  rating: number
  text: string
  dateLabel: string
  visible: boolean
  createdAt: string
}
interface AdminData {
  hints: HintCode[]
  talismans: Talisman[]
  sessions: GameSession[]
  fortunes: { id: string; groupName: string; omen: string; createdAt: string }[]
  appointments: Appointment[]
  reviews: GoogleReview[]
  whispers: { id: string; text: string; visible: boolean; createdAt: string }[]
  stats: {
    totalHints: number
    usedHints: number
    totalTalismans: number
    usedTalismans: number
    solvedGames: number
    totalGames: number
    bestTimeSec: number
    newAppointments: number
    totalReviews: number
    visibleReviews: number
  }
}

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—'

const fmtDur = (s: number) => `${Math.floor(s / 60)}dk ${s % 60}sn`

/* ------------------------------- GİRİŞ EKRANI ------------------------------- */

function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!password) return
    setLoading(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Giriş başarısız')
      sessionStorage.setItem('alkarisi_admin_token', data.token)
      onLogin(data.token)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Giriş başarısız')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#c1121f]/40 bg-[#c1121f]/10">
          <Lock className="h-8 w-8 text-[#c1121f]" />
        </div>
        <h3 className="font-serif text-xl font-bold tracking-widest text-white">YÖNETİM KATI</h3>
        <p className="mt-1 mb-6 text-xs text-white/50">Sadece oyun masterı bilir buranın yolunu...</p>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Admin şifresi"
          className="border-white/15 bg-white/5 text-center text-white placeholder:text-white/30"
        />
        <Button onClick={submit} disabled={loading} className="mt-4 w-full bg-[#c1121f] hover:bg-[#a00e19]">
          {loading ? 'Kontrol ediliyor...' : 'Kapıyı Aç'}
        </Button>
      </div>
    </div>
  )
}

/* --------------------------------- PANEL --------------------------------- */

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 text-white/50">
        {icon}
        <span className="text-xs uppercase tracking-wider">{label}</span>
      </div>
      <div className="mt-1 font-mono text-2xl font-bold text-white">{value}</div>
    </div>
  )
}

function CodeCell({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code)
          setCopied(true)
          toast.success(`${code} kopyalandı`)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          toast.error('Kopyalanamadı')
        }
      }}
      className="flex items-center gap-1.5 font-mono text-sm font-bold tracking-wider text-[#e0a458] hover:text-[#ffd28f]"
      title="Kopyala"
    >
      {code}
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 opacity-50" />}
    </button>
  )
}

function Panel({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [data, setData] = useState<AdminData | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [newGroup, setNewGroup] = useState('')
  const [newNote, setNewNote] = useState('')
  const [creating, setCreating] = useState(false)
  // Google yorumları formu
  const [rvAuthor, setRvAuthor] = useState('')
  const [rvRating, setRvRating] = useState(5)
  const [rvDate, setRvDate] = useState('')
  const [rvText, setRvText] = useState('')
  const [rvSaving, setRvSaving] = useState(false)
  const [gImporting, setGImporting] = useState(false)
  const [gImportResult, setGImportResult] = useState<{ ok: boolean; msg: string } | null>(null)
  const [gShowGuide, setShowGuide] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/data', {
        headers: { 'x-admin-token': token },
      })
      if (res.status === 401) {
        toast.error('Oturum süresi doldu, tekrar giriş yap.')
        onLogout()
        return
      }
      const d = await res.json().catch(() => null)
      if (!res.ok || !d || typeof d !== 'object') {
        throw new Error(d?.error || 'Veriler alınamadı')
      }
      // şema doğrulama — API'den beklenen alan eksikse panik yok, boş liste
      setData({
        whispers: Array.isArray(d.whispers) ? d.whispers : [],
        hints: Array.isArray(d.hints) ? d.hints : [],
        talismans: Array.isArray(d.talismans) ? d.talismans : [],
        sessions: Array.isArray(d.sessions) ? d.sessions : [],
        fortunes: Array.isArray(d.fortunes) ? d.fortunes : [],
        appointments: Array.isArray(d.appointments) ? d.appointments : [],
        reviews: Array.isArray(d.reviews) ? d.reviews : [],
        stats: {
          totalHints: Number(d.stats?.totalHints) || 0,
          usedHints: Number(d.stats?.usedHints) || 0,
          totalTalismans: Number(d.stats?.totalTalismans) || 0,
          usedTalismans: Number(d.stats?.usedTalismans) || 0,
          solvedGames: Number(d.stats?.solvedGames) || 0,
          totalGames: Number(d.stats?.totalGames) || 0,
          bestTimeSec: Number(d.stats?.bestTimeSec) || 0,
          newAppointments: Number(d.stats?.newAppointments) || 0,
          totalReviews: Number(d.stats?.totalReviews) || 0,
          visibleReviews: Number(d.stats?.visibleReviews) || 0,
        },
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Veriler yüklenemedi')
    } finally {
      setLoading(false)
    }
  }, [token, onLogout])

  useEffect(() => {
    void load()
  }, [load])

  const toggleUsed = async (h: HintCode) => {
    try {
      const res = await fetch('/api/admin/hint', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ id: h.id, used: !h.used }),
      })
      if (!res.ok) throw new Error()
      toast.success(!h.used ? `${h.code} kullanıldı olarak işaretlendi` : `${h.code} geri alındı`)
      void load()
    } catch {
      toast.error('İşlem başarısız')
    }
  }

  const remove = async (h: HintCode) => {
    try {
      const res = await fetch(`/api/admin/hint?id=${h.id}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      })
      if (!res.ok) throw new Error()
      toast.success(`${h.code} silindi`)
      void load()
    } catch {
      toast.error('Silinemedi')
    }
  }

  const toggleTalisman = async (t: Talisman) => {
    try {
      const res = await fetch('/api/admin/talisman', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ id: t.id, used: !t.used }),
      })
      if (!res.ok) throw new Error()
      toast.success(!t.used ? 'Tılsım kullanıldı olarak işaretlendi' : 'Tılsım geri alındı')
      void load()
    } catch {
      toast.error('İşlem başarısız')
    }
  }

  const createCode = async () => {
    if (newGroup.trim().length < 2) {
      toast.error('Grup adı gerekli')
      return
    }
    setCreating(true)
    try {
      const res = await fetch('/api/admin/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ groupName: newGroup.trim(), note: newNote.trim() }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success(`Kod oluşturuldu: ${d.hint.code}`)
      setNewGroup('')
      setNewNote('')
      void load()
    } catch {
      toast.error('Oluşturulamadı')
    } finally {
      setCreating(false)
    }
  }

  const toggleAppointment = async (a: Appointment) => {
    const next = a.status === 'yeni' ? 'donuldu' : 'yeni'
    try {
      const res = await fetch('/api/admin/appointments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ id: a.id, status: next }),
      })
      if (!res.ok) throw new Error()
      toast.success(next === 'donuldu' ? `${a.groupName} — dönüş yapıldı işaretlendi` : `${a.groupName} — tekrar yeni olarak işaretlendi`)
      void load()
    } catch {
      toast.error('Durum değiştirilemedi')
    }
  }

  const deleteAppointment = async (a: Appointment) => {
    if (!window.confirm(`"${a.groupName}" randevusu kalıcı silinecek. Emin misin?`)) return
    try {
      const res = await fetch(`/api/admin/appointments?id=${a.id}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      })
      if (!res.ok) throw new Error()
      toast.success(`${a.groupName} randevusu silindi`)
      void load()
    } catch {
      toast.error('Silinemedi')
    }
  }

  /* ---------------- Google yorumları (site: FISILTILAR bölümü) ---------------- */
  const addReview = async () => {
    if (rvAuthor.trim().length < 2 || rvText.trim().length < 2) {
      toast.error('İsim ve yorum metni gerekli')
      return
    }
    setRvSaving(true)
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({
          author: rvAuthor.trim(),
          rating: rvRating,
          text: rvText.trim(),
          dateLabel: rvDate.trim(),
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      toast.success('Yorum eklendi — sitede artık görünüyor')
      setRvAuthor('')
      setRvDate('')
      setRvText('')
      setRvRating(5)
      void load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Eklenemedi')
    } finally {
      setRvSaving(false)
    }
  }

  const toggleReview = async (r: GoogleReview) => {
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ id: r.id, visible: !r.visible }),
      })
      if (!res.ok) throw new Error()
      toast.success(!r.visible ? 'Yorum sitede görünür' : 'Yorum siteden gizlendi')
      void load()
    } catch {
      toast.error('İşlem başarısız')
    }
  }

  const deleteReview = async (r: GoogleReview) => {
    if (!window.confirm(`"${r.author}" yorumu kalıcı silinecek. Emin misin?`)) return
    try {
      const res = await fetch(`/api/admin/reviews?id=${r.id}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      })
      if (!res.ok) throw new Error()
      toast.success(`${r.author} yorumu silindi`)
      void load()
    } catch {
      toast.error('Silinemedi')
    }
  }

  /* Google Places API ile otomatik içe aktarma: puan rozeti + yorum metinleri */
  const importFromGoogle = async () => {
    setGImporting(true)
    setGImportResult(null)
    try {
      const res = await fetch('/api/admin/reviews/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({}),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'İçe aktarılamadı')
      const puan = String(d.rating ?? '').replace('.', ',')
      let msg = `${d.placeName || 'İşletme'} — puan ${puan} (${d.userRatingCount} yorum) rozete yazıldı.`
      if (d.reviewsUnavailable || d.skuBlocked) {
        msg +=
          ' Yorum metinleri Google tarafındaki "Place Details (Yeni) Kurumsal + Atmosfer" SKU\'su kapalı olduğu için gelmedi; puan ve yorum sayısı güncellendi. Aşağıdaki kurulum rehberini uygula.'
        setShowGuide(true)
      } else {
        msg += ` ${d.added} yeni yorum eklendi${d.skipped ? `, ${d.skipped} tanesi zaten vardı` : ''}.`
      }
      setGImportResult({ ok: true, msg })
      if (d.reviewsUnavailable || d.skuBlocked) {
        toast.warning('Puan güncellendi — yorum metinleri için kurulum rehberini uygula')
      } else {
        toast.success(`${d.added} yorum eklendi`)
      }
      void load()
    } catch (e) {
      const m = e instanceof Error ? e.message : 'İçe aktarılamadı'
      setGImportResult({ ok: false, msg: m })
      toast.error(m)
    } finally {
      setGImporting(false)
    }
  }

  /* ---------------- FISILTI DUVARI moderasyonu ---------------- */
  const toggleWhisper = async (w: { id: string; visible: boolean; text: string }) => {
    try {
      const res = await fetch('/api/admin/whisper', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
        body: JSON.stringify({ id: w.id, visible: !w.visible }),
      })
      if (!res.ok) throw new Error()
      toast.success(w.visible ? 'Fısıltı duvardan söküldü' : 'Fısıltı duvara asıldı')
      void load()
    } catch {
      toast.error('İşlem yarıda kesildi')
    }
  }

  const deleteWhisper = async (w: { id: string; text: string }) => {
    try {
      const res = await fetch(`/api/admin/whisper?id=${encodeURIComponent(w.id)}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      })
      if (!res.ok) throw new Error()
      toast.success('Fısıltı çöpe gitti')
      void load()
    } catch {
      toast.error('Silinemedi')
    }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-24 text-white/50">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin" /> Kayıtlar açılıyor...
      </div>
    )
  }
  if (!data) return null

  const filteredHints = data.hints.filter(
    (h) =>
      !search ||
      h.code.toLowerCase().includes(search.toLowerCase()) ||
      h.groupName.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      {/* istatistikler */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="İpucu Kodu" value={data.stats.totalHints} icon={<KeyRound className="h-4 w-4" />} />
        <StatCard label="Kullanılan" value={data.stats.usedHints} icon={<CheckCheck className="h-4 w-4" />} />
        <StatCard label="Tılsım" value={data.stats.totalTalismans} icon={<Shield className="h-4 w-4" />} />
        <StatCard
          label="En İyi Süre"
          value={data.stats.bestTimeSec ? fmtDur(data.stats.bestTimeSec) : '—'}
          icon={<Gamepad2 className="h-4 w-4" />}
        />
      </div>

      <Tabs defaultValue="hints">
        {/* Mobilde tek satır yatay kaydırılır. justify-start ŞART: justify-center + overflow
            sol uçtaki sekmeleri erişilmez kılar (scrollLeft negatif olamaz). */}
        <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto bg-white/5 p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabsTrigger value="hints" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <KeyRound className="h-4 w-4" /> İpucu Kodları
          </TabsTrigger>
          <TabsTrigger value="talismans" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <Shield className="h-4 w-4" /> Tılsımlar
          </TabsTrigger>
          <TabsTrigger value="games" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <Gamepad2 className="h-4 w-4" /> Mini Oyun
          </TabsTrigger>
          <TabsTrigger value="fortunes" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <Coffee className="h-4 w-4" /> Fal Kayıtları
          </TabsTrigger>
          <TabsTrigger value="randevular" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <CalendarCheck className="h-4 w-4" /> Randevular
            {data.stats.newAppointments > 0 && (
              <Badge className="ml-1 h-5 min-w-5 rounded-full bg-[#c1121f] px-1 text-[10px] text-white">
                {data.stats.newAppointments}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="yorumlar" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <MessageSquareQuote className="h-4 w-4" /> Google Yorumları
            {data.stats.visibleReviews > 0 && (
              <Badge className="ml-1 h-5 min-w-5 rounded-full bg-[#fbbc05]/20 px-1 text-[10px] text-[#fbbc05]">
                {data.stats.visibleReviews}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="fisiltilar" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <Ear className="h-4 w-4" /> Fısıltı Duvarı
            {(data.whispers?.length ?? 0) > 0 && (
              <Badge className="ml-1 h-5 min-w-5 rounded-full bg-[#e01e2f]/20 px-1 text-[10px] text-[#e01e2f]">
                {data.whispers.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="sertifika" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <ScrollText className="h-4 w-4" /> Sertifika
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex-none gap-1.5 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm">
            <SlidersHorizontal className="h-4 w-4" /> Site Ayarları
          </TabsTrigger>
        </TabsList>

        {/* İPUCU KODLARI */}
        <TabsContent value="hints" className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1">
              <label className="text-xs text-white/50">Grup adı (oyun sırasında ipucu verdiğin grup)</label>
              <Input
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value)}
                placeholder="örn. Karanlık Beşli"
                className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
              />
            </div>
            <div className="flex-1 space-y-1">
              <label className="text-xs text-white/50">Not (opsiyonel)</label>
              <Input
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="örn. telefonla geldi, kodu sözlü vereceksin"
                className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
              />
            </div>
            <Button onClick={createCode} disabled={creating} className="shrink-0 bg-[#c1121f] hover:bg-[#a00e19]">
              <Plus className="mr-1 h-4 w-4" /> Kod Oluştur
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-white/40" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kod veya grup adı ara... (oyun esnasında hangi kod olduğunu bulmak için)"
              className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
            />
          </div>

          {/* mobil: kart görünümü — tablo 768px ve üstünde */}
          <div className="space-y-3 md:hidden">
            {filteredHints.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-white/40">Kayıt yok.</div>
            )}
            {filteredHints.map((h) => (
              <div key={h.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <CodeCell code={h.code} />
                  {h.used ? (
                    <Badge className="bg-white/10 text-white/50">kullanıldı</Badge>
                  ) : (
                    <Badge className="bg-[#c1121f]/20 text-[#ff6b75] hover:bg-[#c1121f]/30">geçerli</Badge>
                  )}
                </div>
                <p className="mt-2 text-sm font-medium text-white/85">{h.groupName}</p>
                {h.note && <p className="mt-0.5 text-[11px] text-white/35">{h.note}</p>}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                  <span className="text-[10px] text-white/35">{h.source === 'minigame' ? 'mini oyun' : h.source === 'yorum' ? 'google yorumu' : 'admin'} · {fmtDate(h.createdAt)}</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant={h.used ? 'outline' : 'default'} onClick={() => toggleUsed(h)} className={h.used ? 'h-8 border-white/20 px-2 text-xs text-white hover:bg-white/10' : 'h-8 bg-[#c1121f] px-2 text-xs hover:bg-[#a00e19]'}>
                      {h.used ? <Undo2 className="mr-1 h-3 w-3" /> : <CheckCheck className="mr-1 h-3 w-3" />}
                      {h.used ? 'Geri Al' : 'Kullanıldı'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => remove(h)} className="h-8 px-2 text-white/40 hover:bg-white/10 hover:text-[#ff6b75]">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* masaüstü: tablo */}
          <div className="hidden max-h-[420px] overflow-y-auto rounded-xl border border-white/10 md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white/60">Kod</TableHead>
                  <TableHead className="text-white/60">Grup</TableHead>
                  <TableHead className="hidden text-white/60 sm:table-cell">Kaynak</TableHead>
                  <TableHead className="text-white/60">Durum</TableHead>
                  <TableHead className="hidden text-white/60 md:table-cell">Oluşturma</TableHead>
                  <TableHead className="text-right text-white/60">İşlem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHints.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-white/40">
                      Kayıt yok.
                    </TableCell>
                  </TableRow>
                )}
                {filteredHints.map((h) => (
                  <TableRow key={h.id} className="border-white/5">
                    <TableCell>
                      <CodeCell code={h.code} />
                      {h.note && <div className="mt-0.5 text-[11px] text-white/35">{h.note}</div>}
                    </TableCell>
                    <TableCell className="font-medium text-white/85">{h.groupName}</TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant="outline" className="border-white/20 text-[10px] text-white/60">
                        {h.source === 'minigame' ? 'mini oyun' : h.source === 'yorum' ? 'google yorumu' : 'admin'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {h.used ? (
                        <Badge className="bg-white/10 text-white/50">kullanıldı</Badge>
                      ) : (
                        <Badge className="bg-[#c1121f]/20 text-[#ff6b75] hover:bg-[#c1121f]/30">geçerli</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-white/45 md:table-cell">{fmtDate(h.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant={h.used ? 'outline' : 'default'} onClick={() => toggleUsed(h)} className={h.used ? 'h-8 border-white/20 px-2 text-xs text-white hover:bg-white/10' : 'h-8 bg-[#c1121f] px-2 text-xs hover:bg-[#a00e19]'}>
                          {h.used ? <Undo2 className="mr-1 h-3 w-3" /> : <CheckCheck className="mr-1 h-3 w-3" />}
                          {h.used ? 'Geri Al' : 'Kullanıldı'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => remove(h)} className="h-8 px-2 text-white/40 hover:bg-white/10 hover:text-[#ff6b75]">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-white/35">
            Oyun esnasında: grup adını yukarıdaki aramaya yaz → kodu gör → ipucu verince &quot;Kullanıldı&quot;ya bas.
          </p>
        </TabsContent>

        {/* TILSIMLAR */}
        <TabsContent value="talismans">
          {/* mobil: kart görünümü */}
          <div className="space-y-3 md:hidden">
            {data.talismans.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-white/40">Henüz tılsım yok.</div>
            )}
            {data.talismans.map((t) => (
              <div key={t.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <CodeCell code={t.code} />
                  {t.used ? (
                    <Badge className="bg-white/10 text-white/50">kullanıldı</Badge>
                  ) : (
                    <Badge className="bg-[#e0a458]/20 text-[#ffd28f] hover:bg-[#e0a458]/30">geçerli</Badge>
                  )}
                </div>
                <p className="mt-2 text-sm font-medium text-white/85">{t.groupName}</p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                  <span className="text-[10px] text-white/35">+{t.bonusMin} dk bonus · {fmtDate(t.createdAt)}</span>
                  <Button size="sm" variant={t.used ? 'outline' : 'default'} onClick={() => toggleTalisman(t)} className={t.used ? 'h-8 border-white/20 px-2 text-xs text-white hover:bg-white/10' : 'h-8 bg-[#e0a458] px-2 text-xs text-black hover:bg-[#d09548]'}>
                    {t.used ? <Undo2 className="mr-1 h-3 w-3" /> : <CheckCheck className="mr-1 h-3 w-3" />}
                    {t.used ? 'Geri Al' : 'Kullanıldı'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {/* masaüstü: tablo */}
          <div className="hidden max-h-[460px] overflow-y-auto rounded-xl border border-white/10 md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white/60">Tılsım Kodu</TableHead>
                  <TableHead className="text-white/60">Grup</TableHead>
                  <TableHead className="text-white/60">Bonus</TableHead>
                  <TableHead className="text-white/60">Durum</TableHead>
                  <TableHead className="hidden text-white/60 md:table-cell">Tarih</TableHead>
                  <TableHead className="text-right text-white/60">İşlem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.talismans.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-white/40">
                      Henüz tılsım yok.
                    </TableCell>
                  </TableRow>
                )}
                {data.talismans.map((t) => (
                  <TableRow key={t.id} className="border-white/5">
                    <TableCell><CodeCell code={t.code} /></TableCell>
                    <TableCell className="font-medium text-white/85">{t.groupName}</TableCell>
                    <TableCell className="text-white/60">+{t.bonusMin} dk</TableCell>
                    <TableCell>
                      {t.used ? (
                        <Badge className="bg-white/10 text-white/50">kullanıldı</Badge>
                      ) : (
                        <Badge className="bg-[#e0a458]/20 text-[#ffd28f] hover:bg-[#e0a458]/30">geçerli</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-white/45 md:table-cell">{fmtDate(t.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant={t.used ? 'outline' : 'default'} onClick={() => toggleTalisman(t)} className={t.used ? 'h-8 border-white/20 px-2 text-xs text-white hover:bg-white/10' : 'h-8 bg-[#e0a458] px-2 text-xs text-black hover:bg-[#d09548]'}>
                        {t.used ? <Undo2 className="mr-1 h-3 w-3" /> : <CheckCheck className="mr-1 h-3 w-3" />}
                        {t.used ? 'Geri Al' : 'Kullanıldı'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* MİNİ OYUN */}
        <TabsContent value="games">
          {/* mobil: kart görünümü */}
          <div className="space-y-3 md:hidden">
            {data.sessions.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-white/40">Henüz oyun oynanmadı.</div>
            )}
            {data.sessions.map((s) => (
              <div key={s.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white/85">{s.groupName}</p>
                  {s.solved ? (
                    <Badge className="bg-[#e0a458]/20 text-[#ffd28f]">çözdü 🏆</Badge>
                  ) : (
                    <Badge className="bg-white/10 text-white/50">yarım</Badge>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#e0a458]">{fmtDur(s.durationSec)}</span>
                  <span className="text-white/60">Bölüm: {s.stageReached}/3</span>
                  <span className="text-[10px] text-white/35">{fmtDate(s.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
          {/* masaüstü: tablo */}
          <div className="hidden max-h-[460px] overflow-y-auto rounded-xl border border-white/10 md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white/60">Grup</TableHead>
                  <TableHead className="text-white/60">Süre</TableHead>
                  <TableHead className="text-white/60">Bölüm</TableHead>
                  <TableHead className="text-white/60">Sonuç</TableHead>
                  <TableHead className="hidden text-white/60 md:table-cell">Tarih</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.sessions.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-white/40">
                      Henüz oyun oynanmadı.
                    </TableCell>
                  </TableRow>
                )}
                {data.sessions.map((s) => (
                  <TableRow key={s.id} className="border-white/5">
                    <TableCell className="font-medium text-white/85">{s.groupName}</TableCell>
                    <TableCell className="font-mono text-[#e0a458]">{fmtDur(s.durationSec)}</TableCell>
                    <TableCell className="text-white/60">{s.stageReached}/3</TableCell>
                    <TableCell>
                      {s.solved ? (
                        <Badge className="bg-[#e0a458]/20 text-[#ffd28f]">çözdü 🏆</Badge>
                      ) : (
                        <Badge className="bg-white/10 text-white/50">yarım</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-white/45 md:table-cell">{fmtDate(s.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* FAL KAYITLARI */}
        <TabsContent value="fortunes">
          {/* mobil: kart görünümü */}
          <div className="space-y-3 md:hidden">
            {data.fortunes.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-white/40">Henüz fal bakılmadı.</div>
            )}
            {data.fortunes.map((f) => (
              <div key={f.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <p className="text-sm font-medium text-white/85">{f.groupName}</p>
                <p className="mt-1 text-[#e0a458]">{f.omen}</p>
                <p className="mt-2 border-t border-white/5 pt-2 text-[10px] text-white/35">{fmtDate(f.createdAt)}</p>
              </div>
            ))}
          </div>
          {/* masaüstü: tablo */}
          <div className="hidden max-h-[460px] overflow-y-auto rounded-xl border border-white/10 md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white/60">Grup</TableHead>
                  <TableHead className="text-white/60">Sembol</TableHead>
                  <TableHead className="hidden text-white/60 md:table-cell">Tarih</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.fortunes.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="py-8 text-center text-white/40">
                      Henüz fal bakılmadı.
                    </TableCell>
                  </TableRow>
                )}
                {data.fortunes.map((f) => (
                  <TableRow key={f.id} className="border-white/5">
                    <TableCell className="font-medium text-white/85">{f.groupName}</TableCell>
                    <TableCell className="text-[#e0a458]">{f.omen}</TableCell>
                    <TableCell className="hidden text-xs text-white/45 md:table-cell">{fmtDate(f.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* RANDEVULAR — YÜZLEŞME formundan gelen talepler */}
        <TabsContent value="randevular" className="space-y-3">
          <p className="text-xs text-white/40">
            YÜZLEŞME formundan gelen randevular. Grup adı, fal/mini oyunda kod kazanan grupla aynıysa kodlar
            otomatik görünür. Yeni randevu bildirimi: Site Ayarları → Bildirim.
          </p>
          {/* mobil: kart görünümü */}
          <div className="space-y-3 md:hidden">
            {data.appointments.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-white/40">Henüz randevu yok.</div>
            )}
            {data.appointments.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border p-3.5 ${
                  a.status === 'yeni' ? 'border-[#c1121f]/35 bg-[#c1121f]/[0.07]' : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white/85">{a.groupName}</p>
                    {a.note && <p className="mt-0.5 text-[11px] leading-snug text-white/35">{a.note}</p>}
                  </div>
                  {a.status === 'yeni' ? (
                    <Badge className="bg-[#c1121f]/20 text-[#ff6b75] hover:bg-[#c1121f]/30">yeni</Badge>
                  ) : (
                    <Badge className="bg-white/10 text-white/50">dönüldü</Badge>
                  )}
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <a
                    href={`tel:${a.phone.replace(/\s/g, '')}`}
                    className="flex items-center gap-1.5 font-mono text-[13px] text-[#e0a458]"
                  >
                    <Phone className="h-3.5 w-3.5" /> {a.phone}
                  </a>
                  <p className="text-white/60">Gece: {a.preferredAt} · Kişi: {a.partySize}</p>
                  <p className="text-[10px] text-white/35">Talep: {fmtDate(a.createdAt)}</p>
                </div>
                {(a.talismans.length > 0 || a.hints.length > 0) && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {a.talismans.map((t) => (
                      <Badge
                        key={t.id}
                        variant="outline"
                        className={`border-[#e0a458]/40 font-mono text-[10px] ${
                          t.used ? 'text-white/40' : 'text-[#ffd28f]'
                        }`}
                        title={`Fal tılsımı (+${t.bonusMin} dk ek süre)${t.used ? ' — kullanıldı' : ''}`}
                      >
                        TI {t.code}
                      </Badge>
                    ))}
                    {a.hints.map((h) => (
                      <Badge
                        key={h.id}
                        variant="outline"
                        className={`border-[#c1121f]/40 font-mono text-[10px] ${
                          h.used ? 'text-white/40' : 'text-[#ff6b75]'
                        }`}
                        title={`İpucu hakkı kodu (${h.source === 'minigame' ? 'mini oyun' : h.source === 'yorum' ? 'google yorumu' : 'admin'})${
                          h.used ? ' — kullanıldı' : ''
                        }`}
                      >
                        İP {h.code}
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex gap-2 border-t border-white/5 pt-3">
                  <Button
                    size="sm"
                    variant={a.status === 'yeni' ? 'default' : 'outline'}
                    onClick={() => toggleAppointment(a)}
                    className={`h-8 flex-1 px-2 text-xs ${
                      a.status === 'yeni'
                        ? 'bg-[#c1121f] hover:bg-[#a00e19]'
                        : 'border-white/20 text-white hover:bg-white/10'
                    }`}
                  >
                    {a.status === 'yeni' ? <CheckCheck className="mr-1 h-3 w-3" /> : <Undo2 className="mr-1 h-3 w-3" />}
                    {a.status === 'yeni' ? 'Dönüldü' : 'Geri Al'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteAppointment(a)}
                    className="h-8 px-3 text-white/40 hover:bg-white/10 hover:text-[#ff6b75]"
                    title="Randevuyu sil"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {/* masaüstü: tablo */}
          <div className="hidden max-h-[460px] overflow-y-auto rounded-xl border border-white/10 md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white/60">Grup</TableHead>
                  <TableHead className="text-white/60">Telefon</TableHead>
                  <TableHead className="text-white/60">Gece</TableHead>
                  <TableHead className="hidden text-white/60 sm:table-cell">Kişi</TableHead>
                  <TableHead className="hidden text-white/60 md:table-cell">Kodlar (fal / oyun)</TableHead>
                  <TableHead className="text-white/60">Durum</TableHead>
                  <TableHead className="hidden text-white/60 lg:table-cell">Talep</TableHead>
                  <TableHead className="text-right text-white/60">İşlem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.appointments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="py-8 text-center text-white/40">
                      Henüz randevu yok.
                    </TableCell>
                  </TableRow>
                )}
                {data.appointments.map((a) => (
                  <TableRow
                    key={a.id}
                    className={`border-white/5 ${a.status === 'yeni' ? 'bg-[#c1121f]/[0.06]' : ''}`}
                  >
                    <TableCell>
                      <div className="font-medium text-white/85">{a.groupName}</div>
                      {a.note && <div className="mt-0.5 text-[11px] text-white/35">{a.note}</div>}
                    </TableCell>
                    <TableCell>
                      <a
                        href={`tel:${a.phone.replace(/\s/g, '')}`}
                        className="flex items-center gap-1 font-mono text-sm text-[#e0a458] hover:text-[#ffd28f]"
                      >
                        <Phone className="h-3 w-3" /> {a.phone}
                      </a>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-white/70">{a.preferredAt}</TableCell>
                    <TableCell className="hidden text-white/70 sm:table-cell">{a.partySize}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {a.talismans.length === 0 && a.hints.length === 0 ? (
                        <span className="text-white/25">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {a.talismans.map((t) => (
                            <Badge
                              key={t.id}
                              variant="outline"
                              className={`border-[#e0a458]/40 font-mono text-[10px] ${
                                t.used ? 'text-white/40' : 'text-[#ffd28f]'
                              }`}
                              title={`Fal tılsımı (+${t.bonusMin} dk ek süre)${t.used ? ' — kullanıldı' : ''}`}
                            >
                              TI {t.code}
                            </Badge>
                          ))}
                          {a.hints.map((h) => (
                            <Badge
                              key={h.id}
                              variant="outline"
                              className={`border-[#c1121f]/40 font-mono text-[10px] ${
                                h.used ? 'text-white/40' : 'text-[#ff6b75]'
                              }`}
                              title={`İpucu hakkı kodu (${h.source === 'minigame' ? 'mini oyun' : h.source === 'yorum' ? 'google yorumu' : 'admin'})${
                                h.used ? ' — kullanıldı' : ''
                              }`}
                            >
                              İP {h.code}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {a.status === 'yeni' ? (
                        <Badge className="bg-[#c1121f]/20 text-[#ff6b75] hover:bg-[#c1121f]/30">yeni</Badge>
                      ) : (
                        <Badge className="bg-white/10 text-white/50">dönüldü</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-white/45 lg:table-cell">{fmtDate(a.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant={a.status === 'yeni' ? 'default' : 'outline'}
                          onClick={() => toggleAppointment(a)}
                          className={
                            a.status === 'yeni'
                              ? 'h-8 bg-[#c1121f] px-2 text-xs hover:bg-[#a00e19]'
                              : 'h-8 border-white/20 px-2 text-xs text-white hover:bg-white/10'
                          }
                        >
                          {a.status === 'yeni' ? <CheckCheck className="mr-1 h-3 w-3" /> : <Undo2 className="mr-1 h-3 w-3" />}
                          {a.status === 'yeni' ? 'Dönüldü' : 'Geri Al'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteAppointment(a)}
                          className="h-8 px-2 text-white/40 hover:bg-white/10 hover:text-[#ff6b75]"
                          title="Randevuyu sil"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-white/35">
            TI = fal ödülü tılsım (+3 dk ek süre) · İP = mini oyun ödülü ipucu hakkı. Soluk görünenler oyunda
            kullanılmış; grup adını fal/oyunda aynı yazanların kodları otomatik eşleşir.
          </p>
        </TabsContent>

        {/* GOOGLE YORUMLARI — sitedeki FISILTILAR bölümünde görünür */}
        <TabsContent value="yorumlar" className="space-y-4">
          <p className="text-xs text-white/40">
            Google İşletme sayfandaki yorumları buraya ekle — sitenin FISILTILAR bölümünde anında görünürler.
            Google&apos;dan kopyala: isim, yıldız, metin ve &quot;2 hafta önce&quot; gibi tarih etiketi.
          </p>

          {/* otomatik içe aktarma — Google Places API */}
          <div className="space-y-2.5 rounded-xl border border-[#fbbc05]/25 bg-[#fbbc05]/[0.04] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <DownloadCloud className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbc05]" />
                <div>
                  <p className="text-xs font-semibold text-[#fbbc05]">Google'dan otomatik çek</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-white/40">
                    İşletmen Google&apos;dan bulunur; puan, toplam yorum sayısı ve harita linki otomatik
                    güncellenir. Yorum metinleri de API izin verirse tek seferde eklenir.{' '}
                    <button
                      type="button"
                      onClick={() => setShowGuide((v) => !v)}
                      className="text-[#fbbc05]/80 underline underline-offset-2 transition-colors hover:text-[#fbbc05]"
                    >
                      Yorum metinleri gelmiyor mu? Kurulum rehberini {gShowGuide ? 'kapat' : 'aç'}
                    </button>
                  </p>
                </div>
              </div>
              <Button
                onClick={importFromGoogle}
                disabled={gImporting}
                variant="outline"
                className="h-9 shrink-0 border-[#fbbc05]/40 bg-transparent text-xs text-[#fbbc05] hover:bg-[#fbbc05]/10 hover:text-[#fbbc05]"
              >
                {gImporting ? <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <DownloadCloud className="mr-1.5 h-3.5 w-3.5" />}
                {gImporting ? 'Google\'a bağlanılıyor...' : "Google'dan Çek"}
              </Button>
            </div>
            {gImportResult && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-2.5 text-[11px] leading-relaxed ${
                  gImportResult.ok
                    ? 'border-emerald-400/25 bg-emerald-400/[0.06] text-emerald-200/90'
                    : 'border-[#ff6b75]/30 bg-[#ff6b75]/[0.06] text-[#ff9ba0]'
                }`}
              >
                {gImportResult.ok ? <CheckCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                <span>{gImportResult.msg}</span>
              </div>
            )}
          </div>

          {/* kurulum rehberi — yorum metinleri için Google tarafındaki tek adım */}
          {gShowGuide && (
            <div className="space-y-2.5 rounded-xl border border-[#fbbc05]/30 bg-[#fbbc05]/[0.06] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#fbbc05]">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  Yorum metinleri kurulum rehberi — Google tarafında yapılacaklar
                </p>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="shrink-0 text-[10px] text-white/40 transition-colors hover:text-white/80"
                >
                  gizle
                </button>
              </div>
              <ol className="list-decimal space-y-2 pl-4 text-[11px] leading-relaxed text-white/60">
                <li>
                  <span className="text-white/80">Faturalandırmayı kontrol et (en olası neden):</span>{' '}
                  <a
                    href="https://console.cloud.google.com/billing?project=996015303302"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#fbbc05] underline underline-offset-2 hover:text-[#fbbc05]/80"
                  >
                    Faturalandırma sayfasını aç
                  </a>{' '}
                  — hesabına giriş yap. Puan ve yorum sayısı ücretsiz kotadan gelirken; yorum metni ve
                  fotoğraflar (Atmosfer SKU&apos;su) <span className="text-white/80">tamamen ücretli</span> alandır.
                  Faturalandırma hesabı bağlı değilse veya ödeme yöntemi onaylanmamışsa Google bu alanları
                  hata vermeden sessizce boş döndürür. Faturalandırma hesabını bağla / ödeme yöntemini onayla.
                </li>
                <li>
                  <span className="text-white/80">API durumunu doğrula:</span>{' '}
                  <a
                    href="https://console.cloud.google.com/google/maps-apis/api-list?project=996015303302"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#fbbc05] underline underline-offset-2 hover:text-[#fbbc05]/80"
                  >
                    Maps API&apos;ler sayfasını aç
                  </a>{' '}
                  — &quot;Places API (New)&quot; etkin olmalı (şu an etkin, puan/sayı çekiliyor). Bu SKU&apos;nun
                  ayrı bir &quot;açma&quot; düğmesi yoktur; faturalandırma aktif olduğu anda kullanım
                  otomatik faturalanır ve yorumlar gelmeye başlar.
                </li>
                <li>
                  <span className="text-white/80">Hâlâ gelmezse:</span> Google Maps Platform desteğine{' '}
                  <a
                    href="https://developers.google.com/maps/support"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#fbbc05] underline underline-offset-2 hover:text-[#fbbc05]/80"
                  >
                    developers.google.com/maps/support
                  </a>{' '}
                  üzerinden &quot;Place Details (New) Enterprise + Atmosphere SKU&apos;su projemde
                  kullanılamıyor&quot; diye başvur.
                </li>
                <li>
                  <span className="text-white/80">Panele dön:</span> Yukarıdaki{' '}
                  <span className="text-[#fbbc05]">&quot;Google&apos;dan Çek&quot;</span> düğmesine tekrar bas —
                  SKU açıldığı an yorum metinleri tek seferde eklenir. O zamana kadar yorumları aşağıdaki
                  formdan elle ekleyebilirsin.
                </li>
              </ol>
            </div>
          )}

          {/* ekleme formu */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs text-white/50">Yorumcu adı (Google&apos;daki hali)</label>
                <Input
                  value={rvAuthor}
                  onChange={(e) => setRvAuthor(e.target.value)}
                  placeholder="örn. Zeynep Y."
                  className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-white/50">Tarih etiketi (opsiyonel)</label>
                <Input
                  value={rvDate}
                  onChange={(e) => setRvDate(e.target.value)}
                  placeholder="örn. 2 hafta önce"
                  className="border-white/15 bg-white/5 text-white placeholder:text-white/30"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-white/50">Yıldız</label>
                <div className="flex h-10 items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRvRating(n)}
                      title={`${n} yıldız`}
                      className="rounded p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          n <= rvRating ? 'fill-[#fbbc05] text-[#fbbc05]' : 'fill-transparent text-white/25'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-white/50">Yorum metni</label>
              <textarea
                value={rvText}
                onChange={(e) => setRvText(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Google'daki yorumu buraya yapıştır..."
                className="w-full rounded-md border border-white/15 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#c1121f]"
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={addReview} disabled={rvSaving} className="bg-[#c1121f] hover:bg-[#a00e19]">
                <Plus className="mr-1 h-4 w-4" /> {rvSaving ? 'Ekleniyor...' : 'Yorumu Ekle'}
              </Button>
            </div>
          </div>

          {/* liste — mobil: kart görünümü */}
          <div className="space-y-3 md:hidden">
            {data.reviews.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-white/40">
                Henüz yorum eklenmedi. Google&apos;daki ilk yorumu yukarıdan ekle.
              </div>
            )}
            {data.reviews.map((r) => (
              <div key={r.id} className={`rounded-xl border border-white/10 bg-white/[0.03] p-3.5 ${r.visible ? '' : 'opacity-55'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          n <= r.rating ? 'fill-[#fbbc05] text-[#fbbc05]' : 'fill-white/10 text-white/10'
                        }`}
                      />
                    ))}
                  </span>
                  {r.visible ? (
                    <Badge className="bg-[#fbbc05]/15 text-[#fbbc05] hover:bg-[#fbbc05]/25">sitede</Badge>
                  ) : (
                    <Badge className="bg-white/10 text-white/50">gizli</Badge>
                  )}
                </div>
                <p className="mt-1.5 font-display text-sm font-bold text-white/85">{r.author}</p>
                <p className="mt-1 font-story text-xs leading-relaxed text-white/60">{r.text}</p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                  <span className="text-[10px] text-white/35">{[r.dateLabel, fmtDate(r.createdAt)].filter(Boolean).join(' · ') || '—'}</span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleReview(r)}
                      className="h-8 border-white/20 px-2 text-xs text-white hover:bg-white/10"
                    >
                      {r.visible ? <EyeOff className="mr-1 h-3 w-3" /> : <Eye className="mr-1 h-3 w-3" />}
                      {r.visible ? 'Gizle' : 'Göster'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteReview(r)}
                      className="h-8 px-2 text-white/40 hover:bg-white/10 hover:text-[#ff6b75]"
                      title="Yorumu sil"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* liste — masaüstü: tablo */}
          <div className="hidden max-h-[420px] overflow-y-auto rounded-xl border border-white/10 md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-white/60">Yorum</TableHead>
                  <TableHead className="hidden text-white/60 md:table-cell">Tarih</TableHead>
                  <TableHead className="text-white/60">Durum</TableHead>
                  <TableHead className="hidden text-white/60 lg:table-cell">Ekleme</TableHead>
                  <TableHead className="text-right text-white/60">İşlem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.reviews.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-white/40">
                      Henüz yorum eklenmedi. Google&apos;daki ilk yorumu yukarıdan ekle.
                    </TableCell>
                  </TableRow>
                )}
                {data.reviews.map((r) => (
                  <TableRow key={r.id} className={`border-white/5 ${r.visible ? '' : 'opacity-55'}`}>
                    <TableCell>
                      <div className="mb-1 flex items-center gap-2">
                        <span className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`h-3 w-3 ${
                                n <= r.rating ? 'fill-[#fbbc05] text-[#fbbc05]' : 'fill-white/10 text-white/10'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="font-display text-sm font-bold text-white/85">{r.author}</span>
                      </div>
                      <p className="max-w-md font-story text-xs leading-relaxed text-white/60">{r.text}</p>
                    </TableCell>
                    <TableCell className="hidden text-xs text-white/45 md:table-cell">{r.dateLabel || '—'}</TableCell>
                    <TableCell>
                      {r.visible ? (
                        <Badge className="bg-[#fbbc05]/15 text-[#fbbc05] hover:bg-[#fbbc05]/25">sitede</Badge>
                      ) : (
                        <Badge className="bg-white/10 text-white/50">gizli</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-white/45 lg:table-cell">{fmtDate(r.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleReview(r)}
                          className="h-8 border-white/20 px-2 text-xs text-white hover:bg-white/10"
                        >
                          {r.visible ? <EyeOff className="mr-1 h-3 w-3" /> : <Eye className="mr-1 h-3 w-3" />}
                          {r.visible ? 'Gizle' : 'Göster'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteReview(r)}
                          className="h-8 px-2 text-white/40 hover:bg-white/10 hover:text-[#ff6b75]"
                          title="Yorumu sil"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-white/35">
            &quot;Gizle&quot; dediğin yorumlar siteden kaybolur ama listede kalır; silmek için çöp ikonuna bas. Genel
            Google puanı ve rozeti: Site Ayarları → Fısıltılar (Google puan / yorum sayısı).
          </p>
        </TabsContent>

        {/* SERTİFİKA STÜDYOSU — grup fotoğrafına köşeden mühür */}
        <TabsContent value="fisiltilar" className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-sm font-medium text-white/80">Fısıltı Duvarı moderasyonu</p>
            <p className="mt-1 text-xs leading-relaxed text-white/45">
              Ziyaretçilerin anonim bıraktığı fısıltılar. &quot;Duvara as&quot; kapalıysa fısıltı sitede görünmez
              (sökülmüş sayılır); silinirse kalıcı olarak çöpe gider.
            </p>
          </div>
          {data.whispers.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-white/[0.03] p-8 text-center text-sm text-white/40">
              Duvara henüz fısıltı bırakılmamış.
            </p>
          ) : (
            data.whispers.map((w) => (
              <div
                key={w.id}
                className={`rounded-xl border p-4 ${
                  w.visible ? 'border-[#e01e2f]/30 bg-[#e01e2f]/[0.06]' : 'border-white/10 bg-white/[0.03] opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-story text-[15px] italic leading-relaxed text-white/85">
                      &quot;{w.text}&quot;
                    </p>
                    <p className="mt-1 font-mono text-[10px] tracking-wider text-white/35">
                      {fmtDate(w.createdAt)} · {w.visible ? 'DUVARDA' : 'SÖKÜLMÜŞ'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleWhisper(w)}
                      className={w.visible ? 'border-white/20 text-white hover:bg-white/10' : 'border-[#e01e2f]/50 text-[#e01e2f] hover:bg-[#e01e2f]/15'}
                    >
                      {w.visible ? 'Sök' : 'Duvara As'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteWhisper(w)}
                      className="border-white/15 text-white/60 hover:border-[#c1121f]/60 hover:bg-[#c1121f]/15 hover:text-[#e01e2f]"
                    >
                      Sil
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="sertifika" className="pt-2">
          <CertificateStudio />
        </TabsContent>

        {/* SİTE AYARLARI — her şey buradan düzenlenir */}
        <TabsContent value="settings" className="pt-2">
          <SettingsEditor token={token} />
        </TabsContent>
      </Tabs>

      <div className="flex items-center justify-between pb-4">
        <Button variant="outline" size="sm" onClick={() => void load()} className="border-white/20 text-white hover:bg-white/10">
          <RefreshCw className="mr-1 h-4 w-4" /> Yenile
        </Button>
        <Button variant="ghost" size="sm" onClick={onLogout} className="text-white/50 hover:text-white">
          <LogOut className="mr-1 h-4 w-4" /> Çıkış
        </Button>
      </div>
    </div>
  )
}

export default function AdminApp({ open, onClose }: Props) {
  // sessionStorage yalnızca istemcide vardır — korumalı lazy init
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? sessionStorage.getItem('alkarisi_admin_token') : null
  )

  return (
    <OverlayShell open={open} onClose={onClose} title="GİZLİ GEÇİT" subtitle="Alkarısı Admin — İpucu kodları, tılsımlar ve oyun kayıtları">
      {!token ? (
        <Login
          onLogin={(t) => {
            setToken(t)
            toast.success('Hoş geldin, Master.')
          }}
        />
      ) : (
        <Panel token={token} onLogout={() => {
          sessionStorage.removeItem('alkarisi_admin_token')
          setToken(null)
        }} />
      )}
    </OverlayShell>
  )
}
