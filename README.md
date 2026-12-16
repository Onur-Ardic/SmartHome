# SmartHome Energy AI

Elektrik, doğalgaz ve su tüketimlerini ev bazında izleyen Türkçe web ve mobil uygulaması. Web ve mobil aynı PostgreSQL kayıtlarını FastAPI üzerinden görür. Başlangıçta kullanıcı, ev veya örnek tüketim üretilmez.

## Yerelde başlatma

Node.js 22.13+ (22 LTS), npm ve Docker Compose gerekir. Python ile doğrudan çalıştıracaksanız Python 3.12 ve PostgreSQL kullanın.

```sh
cp .env.example .env
openssl rand -hex 32   # JWT_SECRET için; PostgreSQL parolası için yeniden çalıştırın
```

`.env` içindeki **iki** örnek değeri ürettiğiniz farklı değerlerle değiştirin. PostgreSQL parolasında onaltılık karakter kullanmak bağlantı adresinde kaçış gerektirmez.

```sh
docker compose up -d --build
npm install
npm run web
```

Web: `http://localhost:3000` · OpenAPI/Swagger: `http://localhost:8000/docs`. Web proxy varsayılan olarak `http://127.0.0.1:8000` kullanır; web sunucusu farklı yerdeyse `API_INTERNAL_URL` değişkenini **Next derlenmeden önce** ayarlayın. Yerel HTTP için `.env.example` içindeki `COOKIE_SECURE=false` uygundur. HTTPS dağıtımında `COOKIE_SECURE=true` ve `WEB_ORIGIN` için tarayıcıdaki tam origin değerini kullanın. `WEB_ORIGIN` değişirse API konteynerini yeniden oluşturun.

```sh
cp apps/mobile/.env.example apps/mobile/.env.local
# EXPO_PUBLIC_API_URL değerini API çalışan makineye göre değiştirin.
npm run mobile
```

Android emülatörü için `http://10.0.2.2:8000/api`, iOS simülatörü için `http://127.0.0.1:8000/api`, fiziksel cihaz için aynı ağdaki bilgisayarın LAN adresi kullanılabilir. Dağıtım paketlerinde HTTPS API adresi kullanın. Expo Router Android/iOS'ta doğrudan React Native ekranlarını açar. Push kurulumu ve cihaz testi için [mobil bildirimler](docs/push.md).

## İlk kullanım

1. Kayıt olun, **Evlerim** ekranında evinizi ekleyin. Mobilde aynı hesapla giriş yapın.
2. Bir ay, kaynak ve tüketim miktarı girin; fatura henüz gelmediyse boş bırakın. Sonra aynı kaydı düzenleyerek tutarı ekleyebilirsiniz.
3. **AI analizleri** ekranında yeterli geçmişe sahip her kaynağın tahminini inceleyin. Web'deki **Faturalar** ekranı, aylık kısmi ve tam toplamları gösterir; rapor yazdırılabilir veya PDF olarak kaydedilebilir.

[Mimari](docs/architecture.md) · [API ve model sözleşmesi](docs/api.md) · [Testler](docs/testing.md)
