# Zihin Haritası

Günlük ve haftalık işleri takip etmek için iOS uygulaması. Görevler ve kişiler, zihin haritasındaki dallara (alan / hedef) bağlanır; her dal bu haftaki ilerlemesini gösterir. Haritanın kuralları Tony Buzan'ın zihin haritası yönteminden gelir: merkezde bir görsel, kalından inceye kıvrımlı dallar, her dalda tek anahtar kelime, her ana dala ayrı renk.

## Ekranlar

- **Bugün**: bugünün görevleri, ilerleme çubuğu ve görüşme zamanı gelen kişiler
- **Hafta**: haftanın 7 günü ve dal dal haftalık değerlendirme (tamamlanan / planlanan, önceki haftayla karşılaştırma, geride kalan dallar)
- **Harita**: dalları ekle, sürükle, adlandır, renk ve simge ver, dallar arasına ok çiz; görevler ve kişiler en ince uç dallar olarak görünür. İlk açılışta hazır ana dallar önerilir
- **Kişiler**: kiminle ne kadar arayla görüşmek istediğin; zamanı gelince "X aranacak" bildirimi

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
- `src/lib/`: tarih, tekrar, ilerleme, haftalık değerlendirme, kişi ve bildirim hesapları; harita geometrisi (`mindmap.ts`)
- `src/components/`, `src/hooks/`: satırlar, ekleme/düzenleme ekranları, seçiciler; veri yükleme ve haritada kaydırma/yakınlaştırma

## Sonraki adımlar

- Hesap ve cihazlar arası senkron (sonraya bırakıldı)
