# Zihin Haritası

Günlük ve haftalık işleri takip etmek için iOS uygulaması. Görevler, zihin haritasındaki dallara (alan / hedef) bağlanır; her dal bu haftaki ilerlemesini gösterir.

## Ekranlar

- **Bugün**: bugünün görevleri, tamamlama ve ilerleme çubuğu
- **Hafta**: haftanın 7 günü, haftalar arası geçiş, güne görev ekleme
- **Harita**: dalları ekle, sürükle, adlandır, sil; seçili dalın görevleri ve ilerlemesi

Görevler tek seferlik, her gün ya da haftanın seçili günlerinde tekrar edebilir ve istenirse belirli bir saatte bildirim gönderir. Daireye dokununca görev tamamlanır, satıra dokununca düzenleme ekranı açılır (silme de orada).

## Çalıştırma

```bash
npm install
npx expo start
```

iPhone'da **Expo Go** uygulamasıyla terminaldeki QR kodu okut.

## Yapı

- `src/app/`: ekranlar (Expo Router, sekmeler `_layout.tsx` içinde)
- `src/db/db.ts`: SQLite şeması ve sorgular (veriler sadece cihazda)
- `src/lib/`: tarih, tekrar ve ilerleme hesapları
- `src/components/`: görev satırı, görev ekleme ekranı, sürüklenebilir düğüm

## Sonraki adımlar

- Haritada yakınlaştırma / kaydırma (yapıldı)
- Hesap ve cihazlar arası senkron (sonraya bırakıldı)
