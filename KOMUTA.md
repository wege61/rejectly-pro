# Rejectly komuta planı

Kayyum: Claude. Ekip: Ege, Alptekin. Başlangıç: 6 Aralık 2026. Her gün "rapor" yazın.

**Soru: Yabancı biri reklamdan gelip Rejectly'ye para veriyor mu?**
Riskimiz en fazla 600 $ ve dört hafta. Cevap hayırsa Rejectly dondurulur, Baron'a geçilir.

## Adım 1: Sistem çalışıyor mu? (7–10 Aralık)
Üç kontrolün üçü de geçmeden reklama tek kuruş harcanmaz.

- [ ] **Ege: para akışı.** Canlı sitede gerçek kartla 2 $'lık Single paketi al. Kredi hesaba geçti mi,
      rapor geldi mi, GA4'te `purchase` göründü mü? Sonra Stripe'tan iade et.
      Öncesinde: sızan anahtarları yenile, `GA4_API_SECRET`'ı Vercel'e ekle.
- [ ] **Alptekin: ürün kalitesi.** 5 arkadaşın gerçek CV'sini ücretsiz taramadan ve bir iş ilanıyla
      eşleştirmeden geçir. Dürüst cevap: sonuç 7 $'ı hak ediyor mu?
- [ ] **Claude: altyapı.** GA4 dönüşüm takibi ✅. CV bucket'ını herkese kapat.
      Yeni tasarımı yayına hazırla (test geçerse 10 Aralık'ta yayında).

## Adım 1b: Uygulamaya yeni yüz (reklamdan önce sadece para yolu)
- [x] Ödeme penceresi doğrudan Stripe'a gidiyor (eskiden billing sayfasına atıp paketi yeniden seçtiriyordu).
- [x] Ödemeden dönen kullanıcı, CV'sinin skorlu sonucuna geri dönüyor (eskiden CV kayboluyordu).
- [x] Faz 1, para yolu ("kâğıt", onaylandı 6 Aralık): skorlanan CV sayfanın kendisi olarak açılır,
      notlar kenarda kırmızı kalemle; ödeme, boşluklar, yeniden yazım ve PDF tek haptan. Fotoğraf/renk
      adımı kaldırıldı, sorular ödemeden sonra sayfada. Kod yazıldı, gerçek API ile test Ege'nin 2 $ testinde.
      Billing sayfası para yolunda artık yok (ödeme sayfanın içinde), Faz 2'ye kaydı.
- [ ] Faz 2, reklam yayındayken: dashboard, Job Match raporları, cover letters, CV'ler, ilanlar, ayarlar, billing.

## Adım 2: Reklam (Faz 1 bitince, hedef 16–29 Aralık)
- Sadece **Google Search**. Metin reklamı: video yok, görsel yok. Para veren kişiler zaten arıyor.
- Sadece ABD. İnen sayfa: `/ats-check` (ücretsiz tarama).
- Tavan: 2 hafta, 300 $ (günde ~21 $).
- Reklam metinlerini, anahtar kelimeleri ve kurulum adımlarını Claude yazar. Hesabı Ege açar, tıklar.

## Adım 3: Karar (25 Aralık). Kurallar şimdiden yazıldı.
Hedef: reklam kendini ödesin. Harcanan her 1 $ için 1 $ geri gelsin.

| 300 $ harcamadan toplanan | Karar |
|---|---|
| 300 $ ve üstü | Ocak'ta bütçeyi büyüt |
| 100–300 $ | Bir tur düzelt (sayfa veya fiyat), ikinci 300 $ (5–18 Ocak), sonra son karar |
| 100 $'ın altı | Rejectly dondurulur. Baron'a geçilir. |

Fiyat önerisi (onay bekliyor): Single 2 → 5 $, Starter 7 → 15 $, Pro 12 → 19 $/ay.
Bugünkü fiyatlarla 300 $ toplamak ~43 Starter satışı demek. Yeni fiyatlarla ~20.

## Durdurulanlar
Blog, SEO, video, sosyal medya, uygulama içi redesign, yeni özellik, çerez banner'ı, Baron cilası.
