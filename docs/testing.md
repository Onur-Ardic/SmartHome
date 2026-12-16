# Doğrulama

Kök dizinde, Python 3.12 sanal ortamında:

```sh
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r apps/api/requirements-test.txt
JWT_SECRET=test-only-secret-with-at-least-32-characters DATABASE_URL=sqlite:// python -m pytest -q apps/api/tests ml apps/api/test_storage.py apps/api/test_reports.py apps/api/test_security.py
```

FastAPI testleri varsayılan olarak geçici SQLite dosyası açar. **Sadece silinebilir, ayrı bir PostgreSQL test veritabanı** için `TEST_DATABASE_URL` verin: testler şemayı silip yeniden oluşturur. CI bunu geçici PostgreSQL 16 servisiyle yapar. Testlerde hesap izolasyonu, web çerezi, mobil Bearer oturumu, çıkışta iptal, aynı kaydın diğer istemcide güncellenmesi, eksik fatura, tahmin ve kritik uyarı gönderme kararı doğrulanır. Expo ağ geçidi testte değiştirilir; gerçek teslimat cihaz kabul testidir.

```sh
npm install
npm run test:client
npm run typecheck
npm run build:web
(cd apps/mobile && npx expo export --platform android --platform ios)
```

Gerçek Next sunucusu ve FastAPI'yi **ayrı bir test veritabanı** ile başlatıp `npm run test:platforms` çalıştırın. Bu senaryo web proxy'den hesap açar; ortak mobil istemciyle giriş yapıp tüketim ekler; web üzerinde fatura düzenler ve mobilde yeni tutarı kontrol eder. Sonunda evi siler ve çıkış yapar; test hesabı silinmez. `TEST_WEB_URL` ve `TEST_API_URL` ile adresleri değiştirebilirsiniz. Bu HTTP entegrasyon testi cihaz UI/OS testi yerine geçmez.

`.github/workflows/check.yml` aynı adımları boş servislerle çalıştırır. Cihaz ve push kabul testi için `docs/push.md` dosyasını izleyin.

## Bu çalışma alanındaki sonuç (16 Aralık 2026)

| Kontrol | Sonuç |
|---|---|
| Ortak HTTP istemcisi; JWT ve parola; ORM kayıt benzersizliği; fatura/karşılaştırma; az veri ve sabit tüketim geçmişi | 9 test geçti. ORM kontrolü geçici SQLite üzerinde çalıştı. |
| Web TypeScript ve SCSS | Yerelde bulunan TypeScript, React/Recharts/Lucide tipleri ve Sass ile geçti. Next üretim derlemesi çalıştırılamadı. |
| Mobil ekranlar | TSX sözdizimi geçti. Tam tip kontrolünde `expo-secure-store` ve `expo-notifications` bulunamadı. |
| FastAPI, PostgreSQL, eğitilmiş scikit-learn modelleri, iki platformun HTTP entegrasyonu | Çalıştırılamadı. Python bağımlılıkları ve Docker yok; ağ kapalı. Yerel PostgreSQL kurulumu da bu ortamda paylaşımlı bellek açamadı. |
| Expo paketleri ve gerçek bildirim teslimatı | Çalıştırılamadı. Platform derlemesi ve kimlik bilgileriyle fiziksel cihaz testi gerekiyor. |

CI tanımı repoya eklendi; bu oturumda uzak CI çalışması başlatılmadı.
