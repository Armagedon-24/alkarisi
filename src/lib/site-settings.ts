/**
 * Site ayarları — admin panelinden düzenlenebilir tek kaynak.
 * DEFAULT_SETTINGS yayındaki sitenin birebir içeriğidir; DB'de yalnızca
 * değiştirilmiş alanlar saklanır ve varsayılanların üstüne derin birleştirilir.
 */

export interface TierSettings {
  name: string
  tag: string
  meta: string[] // [kişi, süre, etiket]
  feats: string[]
  popular: boolean
}

export interface SiteSettings {
  contact: {
    phone: string
    whatsapp: string
    email: string
    address: string
    mapsQuery: string
    hours: string
    hoursUpper: string
  }
  hero: {
    badge: string
    title: string
    subtitle: string
    slogan: string
    quote: string
    halloween: string
  }
  legend: {
    kicker: string
    title: string
    sub: string
    paragraphs: string[]
    quote: string
    quoteBy: string
    warning: string
  }
  whisper: {
    items: string[]
  }
  experience: {
    kicker: string
    title: string
    sub: string
    items: { title: string; desc: string }[]
  }
  gallery: {
    kicker: string
    title: string
    sub: string
    note: string
    items: { title: string; desc: string }[]
  }
  rituals: {
    kicker: string
    title: string
    sub: string
    fortuneTitle: string
    fortuneDesc: string
    gameTitle: string
    gameDesc: string
  }
  pricing: {
    kicker: string
    title: string
    sub: string
    note: string
    tiers: TierSettings[]
  }
  form: {
    kicker: string
    title: string
    sub: string
  }
  testimonials: {
    kicker: string
    title: string
    sub: string
    shareTitle: string
    shareSub: string
    googleRating: string // Google genel puanı (örn. "4.9") — boşsa rozet gizlenir
    googleCount: string // toplam Google yorum sayısı (örn. "27")
    googleUrl: string // yorumların göründüğü Google sayfası (arama/harita linki)
    googleReviewUrl: string // doğrudan puan ver linki (Google İşletme "yorum isteme bağlantısı") — boşsa googleUrl kullanılır
    googlePlaceId: string // Google Places yer kimliği — "Google'dan Çek" ile otomatik tespit edilir, admin düzenlemez
    items: { quote: string; name: string; stars: number }[]
  }
  faq: {
    kicker: string
    title: string
    sub: string
    items: { q: string; a: string }[]
  }
  shelter: {
    kicker: string
    title: string
    sub: string
    closingTitle: string
    closingText: string
  }
  secrets: {
    mirrorAnswers: string[] // Ruh Aynası kehanet havuzu — aynı soruya gün boyu aynı cevap
    whispers: string[] // Karanlık Atmosfer rastgele fısıltı havuzu
    ouijaAnswers: string[] // Ouija Seansı — planşetin harf harf dizdiği cevap havuzu
    witchHourWhispers: string[] // 03:33 olayının tek seferlik fısıltı havuzu
  }
  footer: {
    brand: string
    tagline: string
    warning: string
  }
  social: {
    instagram: string // tam profil URL'i — boşsa ikon gizlenir
    tiktok: string
    facebook: string
  }
  fx: {
    jumpscare: boolean // kırmızılı kadın korkutma efekti
    ambientLightning: boolean // rastgele şimşek çakması
    lightningSec: number // ortalama çakma aralığı (saniye)
    lightningPower: number // parlaklık çarpanı (0.5 – 1.5)
    fogEmbers: boolean // sayfa geneli sis + korlar
    halloweenVeil: boolean // cadılar bayramı şeridi
    witch: boolean // zaman zaman ekranı geçen uçuşan cadı
    crack: boolean // ekrana tıklayınca cam çatlağı
    witchHour: boolean // 03:33 olayı — kırpılma + gölge geçişi + tek seferlik fısıltı
  }
  notify: {
    enabled: boolean // yeni randevu geldiğinde haber ver
    provider: 'callmebot' | 'ntfy' | 'webhook' // bildirim kanalı
    toPhone: string // haberin gideceği WhatsApp numarası
    callmebotKey: string // CallMeBot API anahtarı
    ntfyTopic: string // ntfy.sh konu adı (push bildirimi)
    webhookUrl: string // genel webhook (Discord/Slack/n8n vs.)
  }
}

export const DEFAULT_SETTINGS: SiteSettings = {
  contact: {
    phone: '0551 186 41 25',
    whatsapp: 'https://wa.me/905511864125',
    email: 'hakanvarlik24.hv@gmail.com',
    address: 'Kutlubey Mah. 1005 Sokak No:6 Merkez / Isparta',
    mapsQuery: 'Kutlubey Mahallesi 1005. Sokak No:6 Merkez/Isparta',
    hours: 'Her gün 10:00 – 05:00',
    hoursUpper: 'HER GÜN 10:00 — 05:00 ARASI AÇIĞIZ',
  },
  hero: {
    badge: 'ISPARTA · EST. KARANLIK',
    title: 'ALKARISI',
    subtitle: 'KORKU EVİ',
    slogan: 'Korkularınızla Yüzleşin',
    quote: 'Saklanacak yerin kalmadığında, kendi zihnin en büyük düşman olacak.',
    halloween: "CADILAR BAYRAMI: DUVARLAR DAHA AÇ. 31 EKİM'DE YERİNİ AYIRT.",
  },
  legend: {
    kicker: 'BÖLÜM I',
    title: 'EFSANE',
    sub: 'Yüzyıllardır anlatılan, ama kimse tam bilmediği hikâye...',
    paragraphs: [
      "Anadolu'nun en eski ve en karanlık efsanelerinden biri olan Alkarısı, kimilerinin 'Al Basan', kimilerinin 'Karakoncoloz' dediği, yüzyıllardır fısıltılarda yaşayan bir varlıktır. Rivayete göre o, hayatını kaybeden genç bir annenin dönmüş ruhudur; kırmızı elbisesi, salınan uzun saçları ve yüzünü örten tüllü ile gece yarısı yol keser.",
      "Alkarısı'nın hedefi, yalnız gezenler ve yeni annelerdir. Efsaneye göre karanlıkta bir yolcunun ardından üç kez seslenir; kişi dönmezse kurtulur, dönerse bir daha asla kendi gölgesine güvenemez. Kimileri onu gördüğünde günlerce uyuyamaz, kimileri ise gördüğünü kimseye söyleyemez — çünkü o, hakkında konuşulduğu her yerde biraz daha yaklaşır.",
      "Isparta'nın dar sokaklarında, Kutlubey'in taş duvarları arasında bu efsane hâlâ yaşıyor. Biz sadece bir korku evi değiliz; efsaneyi kapılarımızın ardına davet eden, onunla yüzleşmek isteyenlere bir kapı açıyoruz. Kapıyı çal, içerisi seni çağırıyor.",
    ],
    quote: 'Karanlıkta biri adını söylüyorsa dönme. Üç kez seslenirse... artık çok geç.',
    quoteBy: '— ANADOLU FISILTISI',
    warning: 'NOT: RESMİN ÜZERİNE GELME. BİZ SÖYLEMİŞTİK.',
  },
  whisper: {
    items: [
      'Kapı zili çaldı. Kimse yoktu — ama eşikte ıslak ayak izleri vardı.',
      "Gece 03:33'te aynadaki saçını toplamadı. Sabaha kadar taradı.",
      'Bir çocuk sordu: "Kırmızı elbiseli teyze yine geldi mi?" Kimse cevap vermedi.',
      "Kutlubey'de bir lamba üç kez söndü. Dördüncüsünde kimse bakmadı.",
      'Telefonda birinin nefesi vardı. Numara... senin numarandı.',
      'Eşiğe bırakılan gülsuyu hâlâ buharlaşıp gitmedi.',
      'Kapıyı üç kez çaldılar. İçerdekiler saydı: dört.',
      "Tüllü biri son geçen otobüsün camında yansıdı. Otobüs boştu.",
      'O gece dolabın kapısı açık bulundu. İçeriden bir ninni geliyordu.',
      'Sokak lambasının altında kırmızı bir silüet; bakmayanlar kurtuldu.',
      'Fısıltı şöyle dedi: "Beni anlatma." Anlattılar. O yaklaştı.',
      'Yeni anne beşiğine baktı. Beşik boştu; bebeğin gülüşü tüllü bir yüze sinmişti.',
    ],
  },
  experience: {
    kicker: 'BÖLÜM III',
    title: 'DENEYİM',
    sub: 'Kapıdan girdiğin an senaryo başlar — ve senaryoda senin adın geçiyor.',
    items: [
      {
        title: 'Gerçekçi Dekorlar',
        desc: 'Taş duvarlar, loş ışıklar ve her köşesinde bir hikâye saklayan mekanlar. Kostümler ve sahne tasarımıyla efsane, gözünün önünde canlanıyor.',
      },
      {
        title: 'Canlı Aktörler',
        desc: 'Gölgeden fısıldayan, arkandan geçen, kapıları çalan bir ekiple karşılaşıyorsun. Onlar senin korkunu bir sanata dönüştürüyor.',
      },
      {
        title: 'Zekâyı Zorlayan Bulmacalar',
        desc: 'Sadece koşmak yok; akıl yürüt, şifreleri çöz, kapıları aç. Çıkmak istiyorsan zihnini karanlığa teslim etmen gerekiyor.',
      },
      {
        title: 'Sinematik Ses Tasarımı',
        desc: 'Adımlar, fısıltılar, uzak bir çığlık... Ses sistemiyle kulağının arkasına kadar geçen bir gerilim hattı kuruluyor.',
      },
      {
        title: 'Efsaneye Dayalı Senaryo',
        desc: 'Yüzlerce yıllık Alkarısı efsanesi, sahne akışına sinematik bir kurguyla işlendi. Yaşadığın her an, hikâyenin bir parçası.',
      },
      {
        title: 'Güvenli Kaçış',
        desc: 'Korku gerçek, güvenlik de. Her an çıkabilirsin; ekibimiz seni izliyor ve istediğin an kapıyı açıyor. Cesaretin sınırını sen çiziyorsun.',
      },
    ],
  },
  gallery: {
    kicker: 'KARANLIK ARŞİV',
    title: 'GALERİ',
    sub: 'İçeride seni neyin beklediğine dair sızdırılmış kareler. Geri kalanı, kapının ardında.',
    note: '* Fotoğraflar atmosferi yansıtır; asıl kareler sadece içeride çekilir — o da izin verirse.',
    items: [
      { title: 'Sisli Koridor', desc: 'Ucunda kırmızı bir silüet... bakmayalım dedik, sen karar ver.' },
      { title: 'Ayna Odası', desc: 'Buğuya yazılan üç kelimeyi okuyan, bir daha unutamıyor.' },
      { title: 'Bulmaca Masası', desc: 'Her kilit bir hikâye, her anahtar bir adım karanlığa.' },
      { title: 'Bekçi', desc: 'Fenerini söndürse, koridorda yalnız kalırsın. O, bunu biliyor.' },
      { title: 'Anahtar Deliği', desc: 'Kapının ardındaki ışık, misafirini sabırsızlıkla bekliyor.' },
      { title: 'Gece Turu', desc: 'Fenerli grup, son kapıya doğru. Biri arkasına bakmış.' },
    ],
  },
  rituals: {
    kicker: 'KÜÇÜK BİR RİTÜEL',
    title: 'GECEMEDEN ÖNCE',
    sub: 'Kapıyı çalmadan hazırlan: falını baktır, mini oyunu çöz, adını onur listesine yazdır.',
    fortuneTitle: 'FAL SALONU',
    fortuneDesc:
      'Üç fincandan birini seç; telve Alkarısı\'nın dilinden konuşur. Fal sonunda indirim yok — onun yerine **Koruyucu Tılsım** kazanırsın: gerçek oyununda masterına göster, **+3 dakika ek süre** kap.',
    gameTitle: 'MİNİ KAÇIŞ OYUNU',
    gameDesc:
      'Evin üç denemesini evinden yaşa: Mum Sırası, Gizli Rakamlar ve Döner Kilit. **3 bölümü de çözen grup 1 ipucu hakkı kodu** kazanır — gerçek oyununuzda takıldığınız an masterınıza gösterin, tek seferlik ipucu hakkınız olsun.',
  },
  pricing: {
    kicker: 'BÖLÜM IV',
    title: 'BEDEL',
    sub: 'Cesaretin bir bedeli var. Kişi sayısına göre değişen bu bedeli öğrenmek için tek bir yol var: aramak.',
    note: '* Fiyatlarımız kişi sayısına göre farklılık göstermektedir. En doğru bilgi için {phone} numaralı telefondan bize ulaşın — çoğu gece hattanın başındayız.',
    tiers: [
      {
        name: 'Fısıltı',
        tag: 'İLK TEMAS',
        meta: ['2 – 4 kişi', '30 dk', 'GRUP DENEYİMİ'],
        feats: [
          'Alkarısı efsanesine giriş',
          'Orta zorlukta bulmacalar',
          'Canlı aktör deneyimi',
          'Sinematik ses & ışık',
        ],
        popular: false,
      },
      {
        name: 'Kâbus',
        tag: 'EN ÇOK TERCİH EDİLEN',
        meta: ['5 – 8 kişi', '45 dk', 'GRUP DENEYİMİ'],
        feats: [
          'Tam senaryo deneyimi',
          'Yüksek zorlukta şifreler',
          'Yoğun aktör etkileşimi',
          'Özel final sahnesi',
          'Grup fotoğrafı & anı defteri',
        ],
        popular: true,
      },
      {
        name: 'Lanet',
        tag: 'KARANLIĞIN TÜMÜ',
        meta: ['9+ kişi', '60 dk', 'GRUP DENEYİMİ'],
        feats: ['Özel organizasyon', 'Tüm mekan açılır', 'Doğum günü & etkinlik', 'Kişiye özel senaryo'],
        popular: false,
      },
    ],
  },
  form: {
    kicker: 'BÖLÜM V',
    title: 'YÜZLEŞME',
    sub: 'Randevunu bırak. Kapıyı çalmana gerek yok — o zaten seni bekliyor.',
  },
  testimonials: {
    kicker: 'BÖLÜM VI',
    title: 'FISILTILAR',
    sub: 'Kapıdan geri dönenlerin anlattıkları. Okurken dikkat et — bazı fısıltılar bulaşıcıdır.',
    shareTitle: 'DENEYİMİNİ PAYLAŞ',
    shareSub: 'Karanlıktan döndüysen, hikâyenizi buraya bırak. Seni duyan olacak.',
    googleRating: '',
    googleCount: '',
    googleUrl: 'https://www.google.com/search?q=alkar%C4%B1s%C4%B1+korku+evi',
    googleReviewUrl: 'https://g.page/r/CXUF3VwY0kICEBM/review',
    googlePlaceId: '',
    items: [
      {
        quote:
          'Ortam güzel, oyunlar güzel, personel ilgili. Herkese tavsiye ederim, özellikle final sahnesinde tüylerim diken diken oldu!',
        name: 'Gonca ŞAHİN',
        stars: 5,
      },
      {
        quote:
          'Akıl yakan oyunları gerçekten zor, burada zekanızı zorlamak zorunda kalacaksınız. Şifreleri çözmek için saatler gibi geçen 45 dakika.',
        name: 'Hakan AZAR',
        stars: 5,
      },
      {
        quote:
          "Isparta'ya geldiğimde mutlaka git dedi arkadaşımla gittik, en iyi karar. Aktörler o kadar iyi ki kapıdan girer girmez pişman oldum ama çıkmak istemedim.",
        name: 'Melis T.',
        stars: 5,
      },
      {
        quote:
          'Korku filmi çekiyorsun, sonra fark ediyorsun ki film sendesin. 03:33 sahnesini kimse bana anlatmadı, ben de kimseye anlatmayacağım.',
        name: 'Emre K.',
        stars: 5,
      },
      {
        quote:
          'Eşimle birlikte girdik, ikimiz de birbirimize sarıldık ama sonuna kadar dayandık. Gerçekten profesyonel bir ekip, mekan müthiş.',
        name: 'Zeynep & Ali',
        stars: 5,
      },
    ],
  },
  faq: {
    kicker: 'SON SÖZLER',
    title: 'SORULAR',
    sub: 'Kapıyı çalmadan önce herkesin sorduğu sorular. Cevaplar dürüst — tıpkı korkumuz gibi.',
    items: [
      {
        q: 'Çok korkarsam ortadan çıkabilir miyim?',
        a: "Evet, her an. 'Güvenli Kaçış' kuralımız yazılıdır: ekibimiz sizi her saniye izler ve istediğiniz an kapıyı açar. Korku bizim işimiz, travma değil.",
      },
      {
        q: 'Yaş sınırı var mı?',
        a: '16 yaş altı katılımcıları en az bir veli/refakatçi ile kabul ediyoruz. 12 yaş altına önermiyoruz; korku dozu küçük yaşlar için ayarlanmamıştır.',
      },
      {
        q: 'Hamileler veya kalp rahatsızlığı olanlar girebilir mi?',
        a: 'Girmemelerini öneriyoruz. Ani ses efektleri, karanlık ortam ve start anları risk oluşturur. Sağlığınız kırmızı elbiseli hanımdan daha önemli.',
      },
      {
        q: 'Randevu nasıl çalışıyor?',
        a: 'Yüzleşme bölümünden formu bırakın ya da telefonla arayın. Ekibimiz uygun saati onaylar; onay telefonundan sonra yeriniz kesinleşir.',
      },
      {
        q: 'Kaç saat sürüyor, geç kalırsam ne olur?',
        a: 'Deneyimler 30-60 dakika arası sürer. Grupların ardarda girdiğini unutmayın: 10 dakikadan fazla gecikme, deneyiminizi kısaltabilir veya randevunuz sonraki gruba devredilir.',
      },
      {
        q: 'Telefonumu içeri alabilir miyim?',
        a: 'Hayır. Telefonlar girişte ücretsiz kilitli dolaplara bırakılır. Hem atmosfer hem de bulmacalar için karanlıkta telefon ışığı yoktur. Fal kodunuzu ve ipucu kodunuzu ekrandan okuyup not alın — ya da kodunuzu ekibimize söyleyin, biz doğrularız.',
      },
      {
        q: 'Özel etkinlik / doğum günü düzenleyebilir miyiz?',
        a: 'Evet! Lanet paketi tam bunun için: tüm mekan açılır, senaryo grubunuza göre yazılır. Detaylar için arayın — kâğıt pastalar hariç her şey bizden.',
      },
    ],
  },
  shelter: {
    kicker: 'BÖLÜM VII',
    title: 'SIĞINAK',
    sub: 'Karanlığa girmeden önce son durak. Nerede olduğumuzu bil — kaçarken işine yarar.',
    closingTitle: 'Kapı Açık...',
    closingText:
      'Telefonun ucunda bir ekip var: gece karanlığında seni karşılayacak, güvenliğini sağlayacak ve çıkışta elini sıkacak kişiler. Ara, konuş, karar ver. Kapıdan içeri girmek ise sana kalmış.',
  },
  footer: {
    brand: 'ALKARISI',
    tagline: 'Saklanacak yerin kalmadığında, kendi zihnin en büyük düşman olacak.',
    warning: 'Bu site, yürekleri zayıf olanlara tavsiye edilmez.',
  },
  secrets: {
    mirrorAnswers: [
      'Evet, ama bedeli var.',
      'Hayır. Henüz değil.',
      'Sorduğun şey artık seni dinliyor.',
      'Karanlık sana evet diyor.',
      'Bu sorunun cevabı 03:33’te yazılacak.',
      'Bir işaret göreceksin. Korkma, kaçma.',
      'Cevap evet. Ama sen hazır değilsin.',
      'Gölgeler suskun. Bu iyi bir işaret.',
      'Kimse sana gerçeği söylemez. Ama ben söylüyorum: kaç.',
      'Ay bu gece senin yanında.',
      'Sorduğun an, cevap zaten aynında.',
      'Üç kez düşün, bir kez gir.',
      'Bugün değil. Ay dolmadan tekrar sor.',
      'Seni izleyen biri bu soruyu çok sevdi.',
      'Evet. Ve artık o da biliyor.',
      'Sessizlik cevap demek. Dinle.',
    ],
    whispers: [
      'Arkandan yürüyen ayak seslerini duydun mu? O, sen durduğunda durur.',
      'Bu gece aynaya uzun uzun bakma. O, bakışını bekliyor.',
      'Duvardaki çatlaklar... dün öyle değillerdi.',
      'Sana “gitme” diye fısıldayan sesi duymuyor gibisin.',
      'Kapının arkasındaki gölge, içeri girmeyi çok iyi biliyor.',
      'Yastığına sinen koku, yüz yıllık bir bedelin kokusu.',
      '03:33’te üç kere dokunulur. Dördüncüsü seni alır.',
      'Seni izleyen göz sayısı bu gece bir arttı.',
      'Koridorda yankılanan çocuk kahkahası... burada çocuk yok.',
      'Eşikten geçerken adını bir kez daha söyle. O duymasın.',
      'Lambanın titremesi tesadüf değil. O nefes alıyor.',
      'Kırmızı elbise bugün senin için ütülenmiş.',
    ],
    ouijaAnswers: [
      'EVET',
      'HAYIR',
      'BELKİ',
      'ASLA',
      'YAKINDA',
      'ÜÇ GECE İÇİNDE',
      'ARKANDA DURUYOR',
      'SAKIN DÖNME',
      'İSMİNİ SÖYLEME',
      'SENİ İZLİYOR',
      'AYNAYA SOR',
      '03:33',
      'KAPIYI AÇMA',
      'BİR İŞARET GÖRECEKSİN',
      'SESSİZ OL',
      'SANA GÜLÜYORUM',
    ],
    witchHourWhispers: [
      'O uyandı. Saat 03:33 — bir şey seni izliyor.',
      "Duvarlar inceldi. Tam şimdi, bir yerlerde kapı aralandı.",
      'Bu gece 03:33\'te biri senin adını söyledi. Dönme.',
      'Kapının önündeki gölge içeri sızdı. Işığı söndürme.',
      'Saat 03:33. Alkarısı yolunu kesti — sakın yol değiştirme.',
      'Üç kez seslendi. Bir daha seslenecek. Sakın dönme.',
      'Bu dakikada uyuyanlar aynı rüyayı görür. Sen de gördün, değil mi?',
      'Aynaya bakma. Saat 03:33 — o, camın arkasında bekliyor.',
    ],
  },
  social: {
    instagram: '',
    tiktok: '',
    facebook: '',
  },
  fx: {
    jumpscare: true,
    ambientLightning: true,
    lightningSec: 14,
    lightningPower: 1,
    fogEmbers: true,
    halloweenVeil: true,
    witch: true,
    crack: true,
    witchHour: true,
  },
  notify: {
    enabled: true,
    provider: 'callmebot',
    toPhone: '0551 186 41 25',
    callmebotKey: '',
    ntfyTopic: '',
    webhookUrl: '',
  },
}

/* --------------------------- derin birleştirme --------------------------- */

type Plain = Record<string, unknown>

const isPlainObject = (v: unknown): v is Plain =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Kayıtlı (kısmi) ayarları varsayılanların üstüne derin birleştirir. */
export function mergeSettings(stored: unknown, base: SiteSettings = DEFAULT_SETTINGS): SiteSettings {
  if (!isPlainObject(stored)) return structuredClone(base)
  const out: Plain = structuredClone(base as unknown as Plain)
  for (const [key, val] of Object.entries(stored)) {
    const b = out[key]
    if (isPlainObject(val) && isPlainObject(b)) {
      out[key] = mergeSettings(val, b as unknown as SiteSettings)
    } else if (val !== undefined && val !== null) {
      out[key] = structuredClone(val)
    }
  }
  return out as unknown as SiteSettings
}
