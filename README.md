# UDB Online — gerçek zamanlı ülke simülasyonu

## Teknoloji
- Node.js HTTP sunucusu
- WebSocket (`ws`) ile gerçek zamanlı durum ve sohbet yayını
- JSON dosyasına sunucu tarafında dünya kaydı
- Tek sayfalı, mobil uyumlu 2D dünya arayüzü

## Yerelde çalıştırma
```bash
npm install
npm start
```
Ardından `http://localhost:3000` adresini açın.

## İnternete dağıtım
GitHub Pages yalnızca statik dosya sunar; WebSocket sunucusu çalıştıramaz. Bu depo `render.yaml` ile Render Web Service dağıtımına hazırlandı:
1. Render hesabında New > Blueprint seçin.
2. Bu GitHub deposunu bağlayın.
3. `render.yaml` ayarlarını onaylayıp servisi oluşturun.
4. Render'ın verdiği `https://...onrender.com` adresini açın. `/health` uç noktası sunucu durumunu gösterir.

## Şu an çalışan çok oyunculu özellikler
- WebSocket bağlantısı ve çevrimiçi oyuncu sayısı
- 17 ülke için tek lider oturumu
- Aynı sunucu dünya durumunun tüm bağlı istemcilere yayınlanması
- Dünya sohbeti
- Sunucu tarafından işlenen yatırım, araştırma, ticaret ve diplomasi demo eylemleri
- Oyun saati ve basit hazine artışı

## Sınırlar / sonraki geliştirme
Bu ilk sunucu sürümü gerçek zamanlı ağ katmanını sağlar; henüz hesap/parola kimlik doğrulaması, yönetici paneli, güvenli oyuncu daveti, gelişmiş ekonomi formülleri, kalıcı veritabanı veya gerçek diplomasi anlaşması akışları yoktur. Şu an ülke seçimi oyuncu kimliğini temsil eder; üretim ortamında hesap doğrulaması eklenmelidir. Render ücretsiz servisleri boşta kaldığında uykuya geçebilir ve yerel JSON dosyası yeniden dağıtımda kalıcı olmayabilir; kalıcı dünya için PostgreSQL/managed database bağlanmalıdır.
