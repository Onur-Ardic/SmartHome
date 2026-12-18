# SmartHome Energy AI

## Ödevin amacı ve proje tanıtımı

Bu ödevin amacı, bir hanenin elektrik, doğalgaz ve su tüketimini aylık kayıtlarla takip etmek ve bu kayıtlardan gelecek aya ilişkin tahmin üretmektir. Kullanıcı, örneğin kış aylarında doğalgaz faturasının arttığını gördüğünde, iki ayın hem tüketim miktarını hem de fatura tutarını karşılaştırabilir.

SmartHome Energy AI, Türkçe bir web ve mobil uygulamadır. Kullanıcı evini tanımlar ve tüketim değerlerini elle girer: elektrik için kWh, doğalgaz ve su için m³ kullanılır. Fatura henüz gelmediyse tutar boş bırakılabilir ve sonradan TL olarak eklenebilir. Web uygulaması (Next.js) ve mobil uygulama (React Native / Expo), aynı FastAPI servisi üzerinden PostgreSQL’e bağlanır. Böylece web’de girilen bir kayıt, mobilde aynı hesapla oturum açıldığında da görülebilir.

Analiz her ev ve kaynak için ayrı yapılır. Örneğin bir ev için en az altı farklı aya ait elektrik kaydı girildiğinde uygulama, geçmiş verilerle iki tahmin modelini karşılaştırır ve doğrulama hatası daha düşük olan modelle gelecek ayın elektrik tüketimini tahmin eder. Yeterli geçmiş olduğunda olağan dışı tüketim artışları için de uyarı verir.

## Yerel kurulum ve çalıştırma

Tüm komutları projenin ana dizininde (`compose.yaml` dosyasının bulunduğu klasörde) çalıştırın. Backend için iki kurulum seçeneğinden birini kullanın. Web ve mobil uygulamalar için ayrıca Node.js 22 (22.13 veya üzeri) ve npm gerekir.

### Docker olmadan: Python ve SQLite ile yerel demo

macOS’ta Python 3.12 kurulu değilse `brew install python@3.12` komutuyla kurun. İlk kurulumda sanal ortam oluşturun, API bağımlılıklarını yükleyin ve oturum anahtarını kaydedin:

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r apps/api/requirements.txt
printf 'JWT_SECRET=%s\n' "$(openssl rand -hex 32)" > .venv/backend.env
```

Backend’i her başlatışınızda proje dizininde şu komutu çalıştırın:

```sh
DATABASE_URL=sqlite:///./smarthome.sqlite COOKIE_SECURE=false .venv/bin/python -m uvicorn apps.api.main:app --env-file .venv/backend.env --port 8000
```

`http://localhost:8000/docs` adresinde Swagger sayfası açılır. Tablolar ilk açılışta oluşturulur; kayıtlar `smarthome.sqlite` dosyasında kalır. `Ctrl+C` sunucuyu durdurur. Web arayüzü için backend terminalini açık bırakıp ikinci bir terminalde 3. adıma geçin.

### Docker ile: FastAPI ve PostgreSQL

Aşağıdaki 1. ve 2. adımlar Compose eklentisiyle çalışan Docker gerektirir. Bu yöntemde ayrıca Python veya PostgreSQL kurmanız gerekmez.

### 1. Ortam ayarlarını hazırlayın

İlk kurulumda örnek yapılandırmayı kopyalayın:

```sh
cp .env.example .env
```

Aşağıdaki komutu **iki kez** çalıştırın. `.env` dosyasında `POSTGRES_PASSWORD` değerine ilk çıktıyı, `JWT_SECRET` değerine ikinci çıktıyı yazın. Yerel web kurulumu için `WEB_ORIGIN=http://localhost:3000` ve `COOKIE_SECURE=false` ayarlarını koruyun.

```sh
openssl rand -hex 32
```

### 2. Veritabanını ve API’yi başlatın

```sh
docker compose up -d --build
```

Tarayıcıda `http://localhost:8000/docs` adresini açın. API uç noktalarının listelendiği Swagger sayfasını görüyorsanız servis hazırdır. Sayfa açılmazsa `docker compose ps` ile servislerin durumuna, `docker compose logs api db` ile başlangıç günlüklerine bakabilirsiniz.

### 3. Web uygulamasını açın

```sh
npm install
npm run web
```

Terminali açık bırakın ve tarayıcıda `http://localhost:3000` adresine gidin. İlk kurulumda örnek hesap, ev veya tüketim kaydı yoktur. Uygulamayı ödev sunumunda denemek için:

1. Kayıt olun ve **Evlerim** ekranından bir ev ekleyin.
2. Aynı ev için iki farklı ayın su tüketimini ve varsa fatura tutarlarını girin. İki ayı karşılaştırın; **Faturalar** ekranında aylık toplamları inceleyin. Faturası eksik bir ayda yalnızca bilinen tutarların toplamı gösterilir.
3. Tahmini görmek için aynı evde su kayıtlarını en az altı farklı aya tamamlayın ve **AI analizleri** ekranını açın.

### 4. Mobil uygulamayı açın (isteğe bağlı)

API çalışırken projenin ana dizininde ikinci bir terminal açın:

```sh
cp apps/mobile/.env.example apps/mobile/.env.local
```

`apps/mobile/.env.local` içindeki `EXPO_PUBLIC_API_URL` değerini uygulamayı açacağınız cihaza göre ayarlayın:

| Cihaz | API adresi |
| --- | --- |
| Android emülatörü | `http://10.0.2.2:8000/api` |
| iOS simülatörü | `http://127.0.0.1:8000/api` |
| Fiziksel telefon | `http://<bilgisayarın-yerel-IP-adresi>:8000/api` (telefon ve bilgisayar aynı ağda olmalı) |

Ardından `npm run mobile` komutunu çalıştırın. Expo terminalinde Android emülatörü için `a`, iOS simülatörü için `i` tuşuna basın. Uyumlu Expo Go sürümü bulunan bir telefonda terminaldeki QR kodunu okutabilirsiniz. Web’de oluşturduğunuz hesapla giriş yaparak aynı kayıtları görebilirsiniz. Uzaktan bildirimleri fiziksel cihazda denemek için [mobil bildirim kurulumunu](docs/push.md) izleyin.

### Docker kurulumunu durdurma ve yeniden başlatma

Web ve mobil geliştirme sunucularını açık oldukları terminallerde `Ctrl+C` ile, API ve veritabanını ise `docker compose down` ile durdurun. Veriler `energy-db` biriminde saklanır. Sonraki kullanımda `docker compose up -d` ve `npm run web` yeterlidir.

## Ubuntu sunucuda canlı yayın

Web ve API’yi Jenkins ve Docker ile sunucudaki PostgreSQL’e bağlamak için [canlı kurulum rehberini](docs/deployment.md) izleyin. Canlı ortam `compose.prod.yaml`, yerel geliştirme ise `compose.yaml` kullanır.

## Ek belgeler

- [Mimari ve veri yapısı](docs/architecture.md)
- [API uç noktaları ve tahmin yöntemi](docs/api.md)
- [Testlerin çalıştırılması](docs/testing.md)

Web ve API farklı makinelerde çalışacaksa `API_INTERNAL_URL` değişkenini Next.js derlemesinden önce API sunucusunun adresine ayarlayın. HTTPS dağıtımında mobil istemci için HTTPS API adresini kullanın; API için `COOKIE_SECURE=true` ve `WEB_ORIGIN` için web uygulamasının tarayıcıdaki tam kökenini (ör. `https://ev.example.org`) tanımlayıp API konteynerini yeniden oluşturun.
