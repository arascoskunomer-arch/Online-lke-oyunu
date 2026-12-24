# UDB — Ülke Simülasyonu (Online)

UDB, oyuncuların ülkeleri yönettiği Türkçe bir dünya simülasyonu prototipidir.

## Çalıştırma
GitHub Pages etkinleştirildiğinde `index.html` doğrudan tarayıcıda açılabilir. Yerel deneme için dosyayı bir tarayıcıda açın.

## İlk prototipte bulunanlar
- PDF'lerdeki ülke/oyuncu listesine göre 17 ülke.
- Başlangıç nüfus ve nominal GSYH göstergeleri.
- Ülke seçimi yapılabilen stilize 2D dünya görünümü.
- Örnek hızlı işlemler ve hızlandırılmış yerel oyun saati.
- Telefon ve masaüstü ekranları için duyarlı arayüz.

## Geliştirme aşaması
Bu depo şu an tek tarayıcı prototipidir; gerçek zamanlı çok oyunculu altyapı henüz eklenmemiştir. Realtime multiplayer için sunucu tarafında kimlik doğrulama, kalıcı veritabanı, oyuncu/ülke yetkilendirmesi ve WebSocket tabanlı durum senkronizasyonu gerekir. Ülkelerin sınır geometrileri ve ekonomi/ordu/diplomasi mekanikleri daha sonraki aşamalarda geliştirilecektir.
