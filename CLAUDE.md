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
- **React Native + Expo** (SDK 57, Expo Router), veriler cihazda **SQLite** (`expo-sqlite`).
- **Backend, hesap ve senkron yok** (sonraya bırakıldı). Efe istemedikçe ekleme.
- Kod bu GitHub reposunda.

## Şu ana kadar yapılanlar

- **Bugün** ekranı: bugünün görevleri, tamamlama, ilerleme çubuğu
- **Hafta** ekranı: 7 gün, haftalar arası geçiş, güne görev ekleme
- **Harita** ekranı: dal ekle, sürükle, adlandır, sil; seçili dalın görevleri ve ilerlemesi
- Tekrarlayan görevler (tek sefer / her gün / haftanın seçili günleri), görev ile dal bağlantısı
- Görev düzenleme ve silme
- Hatırlatıcı bildirimleri (`src/lib/notifications.ts`), telefonda henüz tam test edilmedi

## Bilinen sorunlar

- Günlük hatırlatıcı, görev o gün erkenden tamamlanmış olsa bile yine de çalıyor.

## Bekleyen işler

- **Harita yeniden tasarımı beklemede.** Efe Tony Buzan'ın kitabını okuyor ve not getirecek (merkezde görsel, kalından inceye dallar, dal başına tek anahtar kelime, renkler/ikonlar). Notlar gelmeden haritayı baştan tasarlama.
- **Unutulmaması gereken fikir:** programların içinde arkadaşlıklar/ilişkiler. Kişileri bir iletişim aralığıyla takip et; örneğin 2 hafta görüşülmezse "X kişi aranacak" hatırlatması.
- Park edilmiş fikirler (Efe "sonra" dedi, kendisi istemeden başlama):
  1. Tekrarlayan görevlerde alışkanlık serisi (streak)
  2. Dal bazında haftalık değerlendirme ekranı
  3. Öncelik ve tahmini süre
  4. Günlük not / ruh hali
  5. Dallara hedef ve bitiş tarihi
  6. iOS ana ekran widget'ı
  7. Dışa/içe aktarma (yedek)
- Haritada yakınlaştırma / kaydırma

## Proje yapısı

- `src/app/`: ekranlar (Expo Router, sekmeler `_layout.tsx` içinde)
- `src/db/db.ts`: SQLite şeması ve sorgular
- `src/lib/`: tarih, tekrar, ilerleme, bildirim yardımcıları
- `src/components/`, `src/hooks/`: arayüz parçaları ve hook'lar

İşi bitirmeden önce `npx tsc --noEmit` ile tip kontrolü yap.
