# Ubuntu’da web ve API yayını

Bu kurulum tek bir Ubuntu sunucusu içindir. HTTPS isteği sunucudaki ters vekilden (örneğin Caddy veya Nginx) `127.0.0.1:3000` üzerindeki Next.js’e gider. Next.js, `/api/*` isteklerini `127.0.0.1:8000` üzerindeki FastAPI’ye iletir. İki konteyner Linux ana makinesinin ağını kullanır; API mevcut PostgreSQL’e `127.0.0.1:5432` üzerinden bağlanır. Canlı Compose dosyası veritabanı kurmaz. Mobil istemci aynı servise `EXPO_PUBLIC_API_URL=https://ALAN_ADI/api` ile erişebilir.

## 1. Sunucuyu hazırlayın

Sunucuda Docker Engine, `--wait` destekli Docker Compose v2, Git ve curl bulunmalı. Jenkins denetleyicisi başka bir makinede olabilir; **`smarthome-prod` etiketli Jenkins ajanı bu Ubuntu sunucusunda**, doğrudan ana makinede çalışmalı ve yerel Docker motoruna erişebilmelidir. Ajanın kullanıcı hesabıyla `docker info` ve `docker compose version` komutlarını doğrulayın. Docker erişimi sunucu üzerinde yönetici düzeyinde yetki verir; bu ajanı yalnızca güvenilen yayın işi için kullanın. Yayın için `3000` ve `8000` yerel portları boş olmalı (`ss -ltn`).

## 2. Mevcut PostgreSQL’i bağlayın

`pg_isready -h 127.0.0.1 -p 5432` ile sunucunun bağlantı kabul ettiğini kontrol edin. Uygulama için ayrı rol ve veritabanı henüz yoksa bir kez oluşturun:

```sh
sudo -u postgres createuser --pwprompt smarthome
sudo -u postgres createdb --owner=smarthome smarthome
psql -h 127.0.0.1 -U smarthome -d smarthome -W -c 'select current_database();'
```

Rol için bir parola belirleyin (örneğin `openssl rand -hex 32` ile üretin). Mevcut bir veritabanı kullanıyorsanız adı ve sahibi farklı olabilir; aşağıdaki bağlantı bilgisini ona göre yazın. API ilk açılışta eksik tabloları oluşturur; rolün uygulama şemasında tablo oluşturma yetkisi gerekir. PostgreSQL portunu internete açmak gerekmez.

## 3. Üretim ayarlarını girin

Depodaki `deploy/api.env.example` şablonunu sunucuda **ilk kurulumda** `/etc/smarthome/api.env` olarak kaydedin. Aşağıdaki örnekte `jenkins`, ajanın kullanıcı grubudur; sizin ajanınız farklıysa değiştirin. Komutları depo kökünde çalıştırın:

```sh
sudo install -d -m 0750 -o root -g jenkins /etc/smarthome
sudo install -m 0640 -o root -g jenkins deploy/api.env.example /etc/smarthome/api.env
sudoedit /etc/smarthome/api.env
```

- `DATABASE_URL`: kurduğunuz rol, parola ve veritabanı adını kullanın. Parolada URL için özel karakterler varsa yüzde kodlaması kullanın; onaltılık parola kodlama gerektirmez.
- `JWT_SECRET`: `openssl rand -hex 32` ile **ayrı** bir değer üretin. Yeniden yayında bu anahtarı koruyun; değiştirmek açık oturumları geçersiz kılar.
- `WEB_ORIGIN`: tarayıcıdaki tam HTTPS adresi; örneğin `https://ev.example.org`. Sonunda `/` olmamalı. Compose canlıda `COOKIE_SECURE=true` ayarlar.

Gerçek ayarlar sunucuda kalır; şablonu her yayında tekrar kopyalamayın. Jenkins ajanının bu dosyayı okuyabilmesi gerekir.

## 4. Alan adı ve HTTPS

Alan adınızın DNS kaydını sunucuya yönlendirin. İnternetten web için yalnızca `80` ve `443` portlarının ters vekile ulaşması gerekir. Sunucuda zaten HTTPS sağlayan bir Nginx, Apache veya Caddy varsa **mevcut servise** yeni alan adını ekleyip tüm yolları `http://127.0.0.1:3000` adresine iletin. Ayrı bir `/api` kuralı gerekmez.

Sunucuda Caddy kullanıyorsanız `deploy/Caddyfile` içindeki alan adını değiştirerek site bloğunu `/etc/caddy/Caddyfile` dosyasına ekleyin. Mevcut sitelerin tanımlarını koruyun. Ardından `sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy` çalıştırın. Caddy bu alan adı için HTTPS sertifikasını yönetir.

## 5. Jenkins işini çalıştırın

1. `Jenkinsfile`, `compose.prod.yaml`, `deploy/`, Dockerfile’lar, Next yapılandırması ve **kök `package-lock.json` dahil** değişiklikleri yayın dalına gönderin. Jenkins yalnızca Git’e gönderilmiş içeriği görür.
2. Jenkins’te **Pipeline → Pipeline script from SCM → Git** seçin. Depo adresini, gerekiyorsa okuma kimliğini, yayın dalını (ör. `*/main`) ve script yolu olarak `Jenkinsfile` girin. Bu işi pull request dalları için çalıştırmayın.
3. **Build Now** seçin. Hat API testlerini izole bir konteynerde çalıştırır, web istemci testini ve üretim derlemesini yapar, ardından iki imajı Git commit’i ve Jenkins iş numarasıyla etiketler. Build veya test başarısız olursa yayın adımına geçmez.
4. Compose servislerin sağlıklı olmasını bekler. Jenkins web ana sayfasını açar ve web üzerinden `/api/me` isteğinin oturum açılmadığı için `401` döndürdüğünü kontrol eder. Son olarak alan adınızdan ana sayfayı açıp giriş yaparak DNS, HTTPS ve oturum çerezini uçtan uca doğrulayın.

## Günlükler ve geri dönüş

Başarılı Jenkins çıktısının sonundaki `Yayın doğrulandı:` satırından sürüm etiketini alın. Sunucuda depo kökünden çalıştırın:

```sh
export RELEASE='<sürüm-etiketi>'
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs --tail=100 api web
```

Yayın adımı hata verirse bazı konteynerler güncellenmiş olabilir; otomatik geri dönüş yoktur. Geri dönmek için önceki başarılı sürümün imajları sunucuda duruyorsa, o sürümün `compose.prod.yaml` dosyasıyla aşağıdaki komutu çalıştırın:

```sh
RELEASE='<önceki-başarılı-etiket>' docker compose -f compose.prod.yaml up -d --no-build --wait --wait-timeout 120
```

Bu işlem yalnızca uygulamayı geri alır. Şema değişikliği içeren bir sürümden önce PostgreSQL yedeği alın ve eski uygulamanın yeni şemayla uyumunu kontrol edin.
