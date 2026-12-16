import { EpisodeId } from './timeline';

export interface EpisodePublishCopy {
  youtubeTitle: string;
  youtubeDescription: string;
  instagramDescription: string;
}

export const EPISODE_PUBLISH_COPY: Record<EpisodeId, EpisodePublishCopy> = {
  beetle: {
    youtubeTitle: '100°C Kaynar Sıvı Püskürten Böcek Kendini Neden Yakmıyor? #shorts',
    youtubeDescription: `Küçücük bombardıman böceği, kendisine saldıran bir kurbağaya tam 100 derece kaynar sıvı püskürtüyor! Sırrı ise karnındaki iki ayrı odada tuttuğu kimyasalları sadece tehlike anında birleştirmesi.

Küçük olmak doğada savunmasız olmak değil. Sence doğadaki en ilginç savunma mekanizması hangi hayvanda? Yorumlara yaz!

#oriwoodkid #bombardımanböceği #doğa #bilim #shorts #ilginçbilgiler #animasyon`,
    instagramDescription: `Kendisine saldıran kurbağaya 100°C kaynar sıvı püskürten böceği duymuş muydun? 🔥🪲

Bombardıman böceği iki kimyasalı karnında ayrı odalarda saklıyor, sadece tehlike anında birleştirip ateşliyor — bu yüzden kendini hiç yakmıyor!

Sence doğadaki en çılgın savunma mekanizması hangi hayvanda? Yorumlara yaz 👇

#oriwoodkid #bombardımanböceği #doğa #bilim #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  woodpecker: {
    youtubeTitle: 'Ağaçkakanın Beyni Neden Sarsılmıyor? (Sünger Efsanesi Çürüdü!) #shorts',
    youtubeDescription: `Yıllardır ağaçkakanların kafasında şok emici sünger olduğu söylenir ama gerçek bambaşkaymış! Saniyede 20 kez ağaca vuran bu kuşun sırrı sünger değil, ölçek fiziği.

Sence doğadaki en şaşırtıcı tasarım hangi hayvanda? Yorumlara yaz!

#oriwoodkid #ağaçkakan #bilim #doğa #shorts #ilginçbilgiler #animasyon`,
    instagramDescription: `Ağaçkakanın kafasında şok emici sünger var sanıyorsan yanılıyorsun! 🤯🪵

Saniyede 20 kez ağaca vurup beyin sarsıntısı geçirmemesinin gerçek sırrı sünger değil, minik kütlesinin ölçek fiziği!

Bunu bilen arkadaşına gönder, doğadaki favori canlıyı yoruma yaz 👇

#oriwoodkid #ağaçkakan #bilim #doğa #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  jellyfish: {
    youtubeTitle: "Yaşlanınca Tekrar Bebek Olan Gerçek Hayvan! (Akdeniz'de Yaşıyor) #shorts",
    youtubeDescription: `Yaşlanınca ölmek yerine biyolojik saatini sıfırlayıp tekrar bebek hâline dönen gerçek bir canlı var: Ölümsüz Denizanası (Turritopsis dohrnii)!

Serçe parmağının tırnağından bile küçük olan bu canlı, hücrelerini dönüştürüp hayata en baştan başlıyor. Üstelik Akdeniz'de bile yaşıyor!

Sen hayatı en baştan sıfırlama şansın olsa kullanır mıydın? Yorumlarda buluşalım!

#oriwoodkid #ölümsüzdenizanası #doğa #bilim #shorts #ilginçbilgiler #animasyon #akdeniz`,
    instagramDescription: `Yaşlanınca ölmek yerine tekrar bebek olan gerçek bir hayvan var — üstelik Akdeniz'de yaşıyor! 🌊🪼

Ölümsüz Denizanası (Turritopsis dohrnii), stres ya da yaşlanma anında hücrelerini sıfırlayıp yaşam döngüsüne en baştan başlıyor.

Hayatı en baştan sıfırlama şansın olsa basar mıydın o tuşa? Yorumlara yaz 👇

#oriwoodkid #ölümsüzdenizanası #doğa #bilim #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  biology: {
    youtubeTitle: 'Kadın ve Erkek Vücudu Neden Bu Kadar Farklı Çalışır? (5 Bilimsel Gerçek)',
    youtubeDescription: `Aynı odada biri tişörtle terlerken diğeri neden battaniyeye sarılır? Stres anında neden biri susup kapanırken diğeri konuşup dertleşmek ister? Cevap karakter değil; biyoloji, hormonlar ve metabolizma!

00:00 Aynı oda, iki farklı biyoloji
00:15 1. İç motor: Testosteron ve östrojen ısı dengesi
00:34 2. Stres anında beyin: Adrenalin vs Oksitosin
00:54 3. Renk algısı ve çift X kromozomu
01:10 4. Ağlama biyolojisi: Prolaktin ve gözyaşı kanalları
01:27 5. Enerji stratejisi: Kısa mesafe hızı vs dayanıklılık
01:45 Doğanın tamamlayıcı tasarımı

Bu 5 maddeden sende en çok hangisi birebir tutuyor? Yorumlara yaz!

#oriwoodkid #bilim #psikoloji #hormonlar #biyoloji #metabolizma #animasyon #ilginçbilgiler`,
    instagramDescription: `Aynı odada biri üşürken diğeri neden terliyor? Stres anında neden tamamen farklı tepki veriyoruz? 🧠⚖️

Cevap sandığımız gibi sadece karakter değil — hormonlar, renk algısı ve metabolizmadan gelen 5 şaşırtıcı biyolojik fark!

Bu 5 maddeden sende en çok hangisi tutuyor? Yorumlara yaz & yanındaki kişiye gönder 👇

#oriwoodkid #bilim #psikoloji #biyoloji #hormonlar #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  mirror: {
    youtubeTitle: 'Fotoğraflarda Neden Hep Çirkin Çıkıyorsun? (Beyin Hilesi!) #shorts',
    youtubeDescription: `Aynada gayet iyi görünürken arka kamera açıldığı an yüzün garip mi duruyor? Sorun sende değil — psikolojide buna "Aşinalık Etkisi" (Mere-Exposure Effect) deniyor!

Ayna seni her gün ters gösterdiği için beynin o ters yüzüne alışıyor; arka kamera ise seni insanların gerçekte gördüğü gibi çekiyor.

Sende de aynada iyi çıkıp fotoğrafta şoka girme durumu oluyor mu? Yorumlara yaz!

#oriwoodkid #psikoloji #bilim #aşinalıketkisi #ilginçbilgiler #beyin #shorts #animasyon`,
    instagramDescription: `Aynada gayet iyi görünürken arka kamera açılınca neden şoka giriyoruz? 📸🪞

Sorun sende değil! Beynin her gün aynadaki ters yansımana alıştığı için kameradaki gerçek görüntün sana yabancı geliyor — psikolojide buna "Aşinalık Etkisi" deniyor.

"Fotoğraflarda hiç iyi çıkmıyorum" diyen arkadaşına hemen gönder 👇

#oriwoodkid #psikoloji #bilim #beyin #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  oilfire: {
    youtubeTitle: 'Yanan Yağa Neden ASLA Su Dökmemelisin? (1.700 Kat Patlama!) #shorts',
    youtubeDescription: `Tavada yağ alev aldığında refleksle su dökmek mutfaktaki en tehlikeli hatadır! Su yağdan ağır olduğu için tavanın dibine çöker, yüksek sıcaklıkta aniden buhara dönüşüp hacmini yüzlerce kat büyütür ve yanan yağı havaya püskürtür.

Doğru hamle: Su dökme! Ocağı kapat, tavayı hareket ettirmeden metal kapakla oksijeni kes. Yangın büyürse uzaklaş ve 112'yi ara.

#oriwoodkid #bilim #fizik #güvenlik #mutfak #ilginçbilgiler #shorts #animasyon`,
    instagramDescription: `Mutfağında yağ yangını çıkarsa SAKIN su dökme! 🔥🍳

Su yağdan ağır olduğu için dibe çöker, çok yüksek sıcaklıkta aniden buharlaşarak hacmini katlarca büyütür ve küçük bir alevi dev bir ateş topuna çevirir!

Doğru hamle:
• Ocağı güvenliyse kapat
• Tavayı hareket ettirme
• Metal kapakla üstünü yavaşça kapat
• Büyürse uzaklaş ve 112'yi ara

Herkesin bilmesi gereken bu bilgiyi kaydet ve sevdiklerinle paylaş 👇

#oriwoodkid #bilim #fizik #güvenlik #mutfak #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  badger: {
    youtubeTitle: 'Aslana Kafa Tutan Küçücük Hayvan: Bal Porsuğu! (Doğanın Hile Kodu) #shorts',
    youtubeDescription: `Orta boy bir köpek kadar olan bal porsuğu nasıl oluyor da aslanlara ve zehirli kobralara bile geri adım atmıyor? Cevap doğanın "hile kodu" gibi çalışan iki biyolojik sırrında:

1) 6 mm lastik gibi gevşek deri: Ensesinden yakalansa bile derisinin içinde dönüp karşı saldırı yapabiliyor!
2) Mutasyonlu sinir hücreleri: Kobra zehrine karşı olağanüstü dirençli.

Sence doğadaki en korkusuz hayvan hangisi? Yorumlara yaz!

#oriwoodkid #balporsuğu #doğa #bilim #hayvanlar #ilginçbilgiler #shorts #animasyon`,
    instagramDescription: `Aslanlara ve zehirli kobralara bile geri adım atmayan küçücük hayvan: Bal Porsuğu! 🦡🔥

6 mm'lik lastik gibi gevşek derisi sayesinde yakalansa bile kendi derisinin içinde 180° dönüp saldırabiliyor — üstelik kobra zehrine karşı da doğal direnci var!

Sence doğadaki en korkusuz hayvan hangisi? Yorumlara yaz 👇

#oriwoodkid #balporsuğu #doğa #bilim #hayvanlar #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  hypnic: {
    youtubeTitle: 'Tam Uykuya Dalarken Neden Boşluğa Düşüp Zıplıyoruz?! (Hipnik Sıçrama) #shorts',
    youtubeDescription: `Tam uykuya dalmak üzereyken bir anda boşluktan düşüyormuş gibi hissedip yataktan zıpladığın oldu mu? Buna "Hipnik Sıçrama" (Hypnic Jerk) deniyor!

Sen uykuya geçerken nabzın yavaşlayıp kasların gevşeyince, beynin bunu yanlışlıkla düşüş sanıyor ve kaslarına anlık elektrik sinyali yolluyor. Özellikle kafein, stres ve uykusuzlukta daha sık yaşanıyor.

Sen en son rüyanda neyden düşüp zıpladın? Yorumlara yaz!

#oriwoodkid #uyku #bilim #beyin #hipniksıçrama #ilginçbilgiler #shorts #animasyon`,
    instagramDescription: `Tam uykuya dalarken boşluğa düşüyormuş gibi hissedip yataktan zıpladığın oldu mu? 😴⚡

Buna "Hipnik Sıçrama" deniyor! Kasların hızla gevşeyince beynin bunu gerçek bir düşüş sanıp seni test etmek için anlık elektrik sinyali gönderiyor.

Sen en son uykuya dalarken neyden düşüp zıpladın? Yorumlara yaz 👇

#oriwoodkid #uyku #bilim #beyin #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  voice: {
    youtubeTitle: 'Kendi Ses Kaydını Dinleyince Neden "Bu Ben Değilim!" Diyorsun?! #shorts',
    youtubeDescription: `Attığın bir sesli mesajı açıp kendi sesini duyduğunda yüzünü buruşturduğun oldu mu? Merak etme, sesin kötü değil — sadece kafatasın sana küçük bir oyun oynuyor!

Konuşurken sesin kulaklarına hem havadan hem de kafatası kemiklerinin titreşimiyle (kemik iletimi) gider. Mikrofon ise o ekstra bası alamadığı için sadece havadaki sesi kaydeder.

Sen kendi attığın ses kaydını utanmadan baştan sona dinleyebiliyor musun? Yorumlara yaz!

#oriwoodkid #bilim #ses #kemikiletimi #psikoloji #ilginçbilgiler #shorts #animasyon`,
    instagramDescription: `Attığın sesli mesajı dinleyince neden "Bu benim sesim olamaz!" diyorsun? 🎙️😳

Konuşurken sesini hem havadan hem de kafatası kemiklerinin titreşimiyle (kemik iletimi) daha tok ve baslı duyuyorsun. Telefon mikrofonu ise o bedava bası kaydetmiyor!

Kendi ses kaydını baştan sona dinleyebiliyor musun? Yorumlara yaz 👇

#oriwoodkid #bilim #psikoloji #ses #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  sinan: {
    youtubeTitle: "Süleymaniye'ye Neden Devekuşu Yumurtası Astılar? #shorts",
    youtubeDescription: `1557 yılında Süleymaniye Camii'nin dev avizelerine yüzlerce gerçek devekuşu yumurtası asıldı! İlk bakışta süs sanabilirsin ama Mimar Sinan'ın aklındaki plan bambaşkaydı.

53 metrelik dev kubbeyi her hafta temizlemek imkânsızdı. Kuruyan devekuşu yumurtası, insan burnunun almadığı ama örümcek ve akreplerin uzak durduğu doğal bir koku yayarak kubbeyi korudu!

Sence Mimar Sinan'ın başka hangi gizli mühendislik sırrı var? Yorumlara yaz!

#oriwoodkid #mimarsinan #süleymaniye #tarih #bilim #ilginçbilgiler #animasyon #shorts`,
    instagramDescription: `Süleymaniye Camii'nin dev avizelerine yüzlerce devekuşu yumurtası neden asıldı? 🥚🕌

Süs için değil! 53 metrelik kubbeyi örümcek ağlarından korumak için — kuruyan devekuşu yumurtası insanın duymadığı ama örümceklerin nefret ettiği doğal bir koku yayıyor!

Mimar Sinan'ın bu dehasını bilen arkadaşına gönder, favori tarih bilgin varsa yoruma yaz 👇

#oriwoodkid #mimarsinan #süleymaniye #tarih #bilim #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  tea: {
    youtubeTitle: 'Çay Bardağı Neden İnce Bellidir? (Gizli Mühendislik!) #shorts',
    youtubeDescription: `Her gün elimize aldığımız ince belli çay bardağının şekli sence sadece güzel dursun diye mi böyle? Meğer arkasında zekice bir ısı mühendisliği varmış!

1) Geniş üst ağız: Üstteki yudumları ılıtıp dilinin yanmasını önler.
2) Dar bel: Isı dolaşımını (konveksiyonu) yavaşlatarak alt kısmı son yuduma kadar sıcak tutar.
3) Şeffaf cam ve tutuş: Çayın rengini görmeni sağlar, parmakların tam bele oturur.

Sen çayını ince bellide mi seversin, büyük kupada mı? Yorumlara yaz!

#oriwoodkid #çay #incebelli #bilim #fizik #ilginçbilgiler #animasyon #shorts`,
    instagramDescription: `İnce belli çay bardağının şekli sadece estetik sanıyorsan yanılıyorsun! ☕🔥

Geniş üst ağız ilk yudumu ılıtırken, dar bel ısı dolaşımını yavaşlatıp bardağın altını son yuduma kadar sımsıcak tutuyor — tam bir günlük ısı mühendisliği!

Sen çayını ince bellide mi içersin, büyük kupada mı? Yorumlara yaz 👇

#oriwoodkid #çay #incebelli #bilim #fizik #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  earworm: {
    youtubeTitle: 'Aynı Şarkı Kafanda Neden Takılı Kalır? (2 Kolay Çözüm!) #shorts',
    youtubeDescription: `Sabahtan beri aynı şarkının tek bir nakaratı kafanda dönüp duruyor mu? Buna psikolojide "Kulak Kurdu" (Earworm) deniyor!

Bir şarkının sadece küçük bir kısmını duyduğunda beynin onu yarım kalmış bir görev sayar ve tamamlamak için sürekli başa sarar.

Susturmanın 2 kolay yolu:
1) Şarkıyı baştan sona dinleyip döngüyü kapatmak.
2) Birkaç dakika sakız çiğnemek!

Şu an senin aklında hangi şarkı dönüyor? Yorumlara yaz!

#oriwoodkid #psikoloji #bilim #kulakkurdu #şarkı #ilginçbilgiler #animasyon #shorts`,
    instagramDescription: `Aynı şarkının tek bir nakaratı saatlerdir kafanda dönüp duruyor mu? 🎵🧠

Psikolojide buna "Kulak Kurdu" deniyor! Beynin yarım kalan şarkıyı bitmemiş bir görev sanıp sürekli başa sarıyor.

Susturmanın 2 kolay yolu:
1) Şarkıyı baştan sona dinle
2) Birkaç dakika sakız çiğne!

Şu an aklında hangi şarkı dönüyor? Yorumlara yaz, hep birlikte takılalım 👇

#oriwoodkid #psikoloji #bilim #kulakkurdu #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  lightning: {
    youtubeTitle: "Yıldırım Çarparsa Vücuduna Ne Olur? (%90'ı Neden Hayatta Kalıyor!) #shorts",
    youtubeDescription: `Yıldırım havayı yaklaşık 30.000°C'ye kadar ısıtabiliyor — yani güneşin yüzeyinden bile sıcak! Peki buna rağmen yıldırım çarpan insanların yaklaşık %90'ı nasıl hayatta kalıyor?

Sırrı iki fizik olayında:
1) Temas saniyenin binde biri (~0.001 sn) kadar kısa sürer.
2) "Flashover" etkisiyle akımın büyük kısmı iç organlara girmeden nemli derinin yüzeyinden toprağa kayar!

Geriye bazen ağaç dalına benzeyen geçici "Lichtenberg izleri" kalır. Yine de fırtınada tek ağacın altına asla sığınma!

Sen fırtınada ilk nereye saklanırdın? Yorumlara yaz!

#oriwoodkid #bilim #fizik #yıldırım #ilginçbilgiler #animasyon #shorts`,
    instagramDescription: `Yıldırım çarpan insanların yaklaşık %90'ı aslında hayatta kalıyor! ⚡😳

Havayı 30.000°C'ye kadar ısıtmasına rağmen vücuttan saniyenin binde biri kadar sürede geçiyor ve akımın büyük kısmı nemli derinin yüzeyinden toprağa kayıyor ("Flashover" etkisi).

Geriye bazen deride ağaç dalı gibi geçici Lichtenberg desenleri kalıyor — ama yine de fırtınada tek ağacın altına asla girme! 🌳⚡

Sen fırtınada ilk nereye saklanırdın? Yorumlara yaz 👇

#oriwoodkid #bilim #fizik #yıldırım #ilginçbilgiler #animasyon #reels #keşfet`,
  },
  soz: {
    youtubeTitle: 'Zenginin Tutamadığı Söz... (İzledikten Sonra Hayata Farklı Bakacaksın) #shorts',
    youtubeDescription: `Soğuk bir kış gecesinde bir milyarder, üstünde montu olmayan yaşlı bir adama evinden sıcak bir mont getireceğine söz verir... Fakat evin telaşesine dalıp verdiği sözü unutur.

Sabah geriye döndüğünde bulduğu kısa not, verilen bir sözün insan hayatında ne kadar büyük bir ağırlık taşıdığını hatırlatıyor: Tutmayacağın sözü asla verme.

Bu hikâye sana ne hissettirdi? Yorumlarda buluşalım.

#oriwoodkid #hikaye #ibretlik #animasyon #shorts #hayatdersi`,
    instagramDescription: `İnanın bu videoyu izledikten sonra hayata eskisi gibi bakamayacaksınız... ❄️🧥

Soğuk bir gecede verilen ama unutulan tek bir söz, bir insanın soğukla savaşacak tüm direncini elinden aldı.

Sizin için küçük görünen bir söz, karşınızdaki insan için hayati bir umut olabilir. Tutmayacağınız sözü vermeyin. 🤍

Bu videoyu görmesini istediğin birine gönder ve düşünceni yoruma yaz 👇

#oriwoodkid #hikaye #hayatdersi #animasyon #reels #keşfet #duygusal`,
  },
};
