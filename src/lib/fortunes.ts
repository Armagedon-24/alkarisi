/**
 * Fal içerik havuzu — sunucu tarafı.
 * Her sembol için zengin, tematik fal metinleri.
 */

export interface FortuneSymbol {
  id: string
  name: string
  emoji: string
  reading: string
}

export const FORTUNE_SYMBOLS: FortuneSymbol[] = [
  {
    id: 'yilan',
    name: 'Yılan',
    emoji: '🐍',
    reading:
      'Fincanın dibinde kıvrılan bir yılan var. Bu, hayatında seni yavaş yavaş soğan gibi soyup enerjini alan bir kişi ya da durum anlamına gelir; adını kimseye söylemiyorum, sen zaten kalbinin dibinde hissediyorsun. Yılanın kuyruğu fincanın kenarına doğru uzanıyor, yani bu durum yakın zamanda bir sonuca bağlanacak. Dili çekilmiş görünüyor: tehlike gösterişten ibaret, asıl zararı suskunluk verecek. İyi haber şu: yılanın geçtiği yerde deri değişir. Sen bu dönemi eski kabuğunu bırakarak kapatacaksın.',
  },
  {
    id: 'balik',
    name: 'Balık',
    emoji: '🐟',
    reading:
      'Fincanda yüzüyor bir balık; kısa vadede beklenmedik bir kazanç, bir kapıdan içeri giren bolluk demek. Ama bu balık derinlere doğru yüzüyor, yani kazancın bir kısmı görünmeyen bir yere akacak: borç, sessiz harcama ya da birinin senden "küçük bir istihkakı"... Dikkatli ol. Balığın pulları fincanın ağzına yakın, bu da haberin çabuk geleceğini gösteriyor. Üç gün içinde içinde bir telin öteleyeceğin bir karar var; onu erteleyemezsin, ertelersen balık ağdan kaçar.',
  },
  {
    id: 'kus',
    name: 'Kuş',
    emoji: '🐦',
    reading:
      'Fincanın ağzına konmuş bir kuş: haber demek. Kanatları açık, yani haber hızlı gelir; kimi zaman bir davet, kimi zaman bir "acil arama". Kuşun baktığı yön sol, yani geçmişle ilgili bir kapı hafifçe aralanacak — eski bir arkadaş, eski bir iş, eski bir hesap. Ama şu kısıt da fincanda yazılı: bu kuşun bacağı zincirli. Demek ki özgürlüğünü isteyen bir şey var senin hayatında, hâlâ teline bağlı. Kafesin kapısı içeriden açılır, unutma.',
  },
  {
    id: 'yol',
    name: 'Yol',
    emoji: '🛤️',
    reading:
      'Fincanın ortasından geçen uzun bir yol var ve bu yol ikiye ayrılıyor. Sağdaki patika kısa ama kayalı, soldaki uzun ama düz. Çevrendeki insanların çoğu sana sağdığını söylüyor; fincan solda ısrar ediyor. Yolun başında duran küçük bir taş, başlangıçta canını sıkacak küçük bir engel: bir red, bir gecikme, bir "şimdilik değil". Ama yolun sonunda bir ışık var, fincanın en aydınlık bölgesi tam orada. Karar günü geldiğinde aynanın karşısına geç ve kendi gözlerine sor; o sana doğru cevabı verecek.',
  },
  {
    id: 'dag',
    name: 'Dağ',
    emoji: '⛰️',
    reading:
      'Fincanın kalın dibinde yükselen bir dağ seni bekliyor. Bu, önünde büyük görünen ama adım adım tırmanıldığında devrilip giden bir engel demek. Dağın zirvesi fincanın kolu tarafında, yani kendi elinle, kendi emeğinle aşılacak bir iş bu; kimsenin seni sırtlanmayacağını bil. Dağın eteğinde küçük çiçekler açmış: yol boyunca kaybedeceğin değil, kazanacağın şeyler var. Birileri sana "bu dağ aşılmaz" diye fısıldayacak; fincan diyor ki, aşılır. Hatta zirvesinde seni bekleyen bir sandalye bile var.',
  },
  {
    id: 'anahtar',
    name: 'Anahtar',
    emoji: '🔑',
    reading:
      'Ah, fincanın en net sembolü: bir anahtar, dişleri parlak, sapı nemli. Bu, kapalı duran bir konunun çözüleceği demek — bir belge, bir mesaj, bir "neden böyle davrandın" sorusunun cevabı. Anahtarın dişleri sağa dönük, yani çözüm dışarıdan değil, içeriden gelecek: senin bir soru sorman, bir kapıyı çalman gerekiyor. Bekleme; bekleyen kapılar paslanır. Anahtarın altında gölge bir leke de var: bu kapı açıldığında göreceğin şey her hoş olmayabilir. Ama biliyorsun, kapalı kapı zihni kurcalar; açık kapı zihni dinlendirir.',
  },
  {
    id: 'ayna',
    name: 'Ayna',
    emoji: '🪞',
    reading:
      'Fincanın bir yüzünde oval bir ayna çıkmış. Ayna, benliğe bakış demek: yakında kendinle ilgili bir gerçekle yüzleşeceksin, kusur ya da güç olsa da. Aynanın kenarı çatlak görünüyor; bu, eski bir imajını — herkesin senden beklediği o rolü — kırmak üzere olduğunu gösteriyor. Kimileri bu kırığı üzecek. Ama ayna ancak kırıldığında arkasındaki duvar görünür, der fincan. Bu dönemde aynada gördüğün kişinin sözünü, başkalarının aynasındaki yansımalara göre değil; yakında kendine göre belirle.',
  },
  {
    id: 'karga',
    name: 'Karga',
    emoji: '🐦‍⬛',
    reading:
      'Karanlık bir karga fincanın kenarında seni izliyor. Korkma; karga haber getiren kuştur, uğursuz değil. Uzak bir yerden bir ileti, bir yüz görmeden tanıdığın birinin dönüşü geliyor. Karganın ayaklarında bir tel: geçmişte yarım bıraktığın bir iş, seni bulmaya geri geliyor. Bu kez tamamlamayı seç. Karga üç kez kanat çırpıyor — üç gün, üç hafta, üç ay içinde bir fırsat kapını çalacak; o çaldığında evde ol. Sadece bir uyarı: karga kıskanç seslerden hoşlanmaz, bu dönemde kıskançları konuşturma.',
  },
  {
    id: 'saat',
    name: 'Saat',
    emoji: '⏳',
    reading:
      'Fincanda akrep ile yelkovanı ayrılmış bir saat var: zamanında verilen bir karar artık ertelenemez. Kurma kolu fincanın koluna dönük, yani zamanı yeniden kurma yetkisi sende. Bir süredir "birazdan hallederim" dediğin şeyin son tarihi fincanda gölgeyle yazılmış: görünmez ama var. Saatin camında yansıyan silüet kalabalık; kararını etrafının fikrine göre değil, kendi iç saatine göre ver. Saat işliyor, akıyor — ve iyi haber şu: bekleyen acı da geçici, güzeli geciktiren gün de.',
  },
  {
    id: 'kalp',
    name: 'Kalp',
    emoji: '❤️‍🔥',
    reading:
      'Fincanın en sıcak köşesinde, telvesinin en koyu noktasında bir kalp duruyor. Etrafı ince bir duman sarıyor: bir aşk ya da dostluk, şimdiki halinde sessiz kalmış, konuşulmamış bir cümleyi bekliyor. Kalbin üstü yarım çizili — bu, yarım bırakılmış bir konuşmanın işareti. Tamamlanacak. Kalbin solunda küçük bir umut yaprağı var; karşındakinin de seni düşündüğünü gösteriyor, yalnız değilsin bu beklemede. Ama fincan uyarıyor: kalp isterse tam çizgi olsun; yarım kalpler ertelenmiş acılara dönüşür. Cesaretini topla, kahveni iç ve o cümleyi kur.',
  },
]

export const OPENING_LINES = [
  'Fincan çevrildi, telvesi konuşmaya başladı...',
  'Telvesin sabırla bekledi, işte artık konuşuyor...',
  'Kupanın içi karanlık bir geceye dönüştü ve içinde şekiller belirdi...',
  'Telvenin anlattıkları bazen ürpertir, bazen ısıtır — bugün ikisini birden yapıyor...',
  'Kadim fincan okuma ritüelinin son aşaması: şekiller yerini kelimeye bırakıyor...',
]

export const TALISMAN_LINES = [
  'Kader bu falcıya özel bir tılsım bıraktı.',
  'Fincanın dibi bir tılsımın parıltısıyla kapandı.',
  'Bu fal için ödenen bedel bir tılsım: koruyucun var.',
  'Kehanet kapandı, tılsım açıklandı.',
  'Gölge ev seni izlediğini bilsin diye sana bir tılsım gönderdi.',
]

export interface FortuneResult {
  symbol: FortuneSymbol
  opening: string
  closing: string
}

export function pickFortune(): FortuneResult {
  const symbol = FORTUNE_SYMBOLS[Math.floor(Math.random() * FORTUNE_SYMBOLS.length)]
  return {
    symbol,
    opening: OPENING_LINES[Math.floor(Math.random() * OPENING_LINES.length)],
    closing: TALISMAN_LINES[Math.floor(Math.random() * TALISMAN_LINES.length)],
  }
}
