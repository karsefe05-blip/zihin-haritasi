# CLAUDE.md

Bu dosya, Claude Code'un bu projede bağlamı bilmesi için yazıldı. Expo ile ilgili teknik kurallar `AGENTS.md` içinde:

@AGENTS.md

## Kiminle çalışıyorsun

- Proje sahibi **Efe**. Türkçe yazar: **her zaman Türkçe cevap ver.**
- Windows'ta **cmd** kullanıyor ve terminal/git konusunda yeni. Komutları kısa, adım adım ve Windows cmd'ye uygun ver (bash'e özgü sözdizimi kullanma). Bir aracı bildiğini varsayma.
- Uygulamayı **iPhone'da Expo Go** ile test ediyor. Bir değişiklikten sonra ona şunu hatırlat:
  ```
  git pull
  npm install
  npx expo start
  ```
  Sonra iPhone'da Expo Go ile QR kodu okutması yeterli.
- Expo Go'da olmayan native bir kütüphane ekleme (development build gerektirir). Gerekirse önce Efe'ye sor.

## Uygulamanın amacı

Hayatı düzenlemek için bir mobil uygulama: günlük/haftalık görevleri takip etmek ve bu görevlere/programlara **bağlı bir zihin haritası**. Harita dalları alan veya hedeftir; görevler ve tekrarlayan programlar bir dala bağlanır, dal bu haftaki ilerlemesini gösterir.

Bu uygulama Efe'nin **okul projesi**. Resmi başlık: **"Zihin Haritası Tabanlı Kişisel Planlama Mobil Uygulaması"**. Haftalık raporlar yazılıyor; ana kaynak Tony Buzan'ın zihin haritası kitabı.

## Verilmiş kararlar

- **Sadece iOS** (şimdilik). Android'e özel iş yapma.
- **React Native + Expo** (SDK 58, Expo Router; iPhone'daki Expo Go yalnızca en son SDK'yı açar), veriler cihazda **SQLite** (`expo-sqlite`).
- **Backend, hesap ve senkron yok** (sonraya bırakıldı). Efe istemedikçe ekleme.
- Kod bu GitHub reposunda.

## Şu ana kadar yapılanlar

- **Bugün** ekranı: bugünün görevleri, tamamlama, ilerleme çubuğu
- **Hafta** ekranı: 7 gün, haftalar arası geçiş, güne görev ekleme
- **Harita** ekranı: dal ekle, sürükle, adlandır, sil; seçili dalın görevleri ve ilerlemesi
- Tekrarlayan görevler (tek sefer / her gün / haftanın seçili günleri), görev ile dal bağlantısı
- Görev düzenleme ve silme
- Hatırlatıcı bildirimleri (`src/lib/notifications.ts`): önümüzdeki 7 gün için her gün ayrı bildirim kurulur; görev tamamlanınca o günün bildirimi silinir. Telefonda henüz tam test edilmedi
- **Buzan'a göre harita** (`src/app/map.tsx`, geometri `src/lib/mindmap.ts`): merkezde simge + çok renkli halka (halka her ana dalın çıktığı yerde o dalın renginde, `ringSegments`), kalından inceye kıvrımlı dallar, kelime çizginin üstünde ve çizgi kelime kadar uzun, her ana dal kendi rengi, derinliğe göre küçülen yazı, dal simgeleri, dallar arası çağrışım okları, tek anahtar kelime uyarısı. Çizgi dalın haftalık ilerlemesi kadar dolar; haritada yüzde yazısı bilerek yok (Efe kaldırttı), sayı dala dokununca panelde yazar
- Haritada kaydırma, iki parmakla yakınlaştırma, "Sığdır" düğmesi
- Görevler haritada en ince uç dallar olarak görünür (`taskLeaves`): ○ bugün yapılacak, ✓ yapıldı, · bugün günü değil. Dokununca bugünkü görev tamamlanır, basılı tutunca düzenlenir; "Görevler" düğmesi gizler. Geçmiş haftalardaki tek seferlik görevler haritada gösterilmez

## Bilinen sorunlar

- Uygulama 7 günden uzun açılmazsa hatırlatıcılar durur (iOS en fazla 64 bekleyen bildirim tutuyor, o yüzden pencere 7 gün).

## Bekleyen işler

- Harita, Efe'nin kararıyla Buzan'ın *The Mind Map Book* kitabındaki zihin haritası kurallarına göre yeniden tasarlandı (Efe kitabı okumaya yetişemedi; referans kitabın kendisi). Yeni harita özellikleri bu kurallara dayanmalı.
- **Unutulmaması gereken fikir:** programların içinde arkadaşlıklar/ilişkiler. Kişileri bir iletişim aralığıyla takip et; örneğin 2 hafta görüşülmezse "X kişi aranacak" hatırlatması.
- Park edilmiş fikirler (Efe "sonra" dedi, kendisi istemeden başlama):
  1. Tekrarlayan görevlerde alışkanlık serisi (streak)
  2. Dal bazında haftalık değerlendirme ekranı
  3. Öncelik ve tahmini süre
  4. Günlük not / ruh hali
  5. Dallara hedef ve bitiş tarihi
  6. iOS ana ekran widget'ı
  7. Dışa/içe aktarma (yedek)

## Proje yapısı

- `src/app/`: ekranlar (Expo Router, sekmeler `_layout.tsx` içinde)
- `src/db/db.ts`: SQLite şeması ve sorgular
- `src/lib/`: tarih, tekrar, ilerleme, bildirim yardımcıları
- `src/components/`, `src/hooks/`: arayüz parçaları ve hook'lar

İşi bitirmeden önce `npx tsc --noEmit` ile tip kontrolü yap.
