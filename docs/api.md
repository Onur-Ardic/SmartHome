# REST API ve tahmin yöntemi

Tüm yollar `/api` ile başlar. Başarı: `{"data":...}`; istemci hatası: `{"error":{"message":"..."}}`. Alan şemaları çalışır durumdaki `/openapi.json` ve `/docs` içinde; istemci tipleri `packages/shared-types/index.ts` içinde bulunur.

| Yöntem | Yol | İşlem |
|---|---|---|
| POST | `/auth/{web,mobile}/register`, `/auth/{web,mobile}/login` | E-posta ve parola, kayıtta ek olarak ad. Web HttpOnly/SameSite=Strict çerez; mobil `data.token` |
| POST | `/auth/logout` | Sunucudaki oturumu ve varsa cihaz kaydını iptal et |
| GET, PUT | `/me` | Profil, ad ve kritik bildirim tercihi |
| GET, POST | `/homes` | Sahip olunan evler; ad, şehir, kişi sayısı |
| PUT, DELETE | `/homes/{id}` | Evi düzenle veya tüm kayıtlarıyla sil |
| GET, POST | `/homes/{id}/readings` | Aylık kayıtlar; yeni kayıt ekle |
| PUT | `/homes/{id}/readings/{rid}` | Mevcut tüketimi veya fatura tutarını düzelt |
| GET | `/homes/{id}/bills` | Kaynaklara göre aylık tutarlar, bilinen toplam ve eksiksizlik |
| GET | `/homes/{id}/comparison?kind=water&before=2025-01-01&after=2025-05-01` | İki kayıtlı ayın tüketim, yüzde ve fatura farkları |
| GET | `/homes/{id}/analysis` | Tahminler, model hataları, karşılaştırma, uyarılar, öneriler |
| PUT | `/devices` | Geçerli oturuma Expo push token bağla |

Tüketim örneği (yalnızca şema örneği, başlangıç verisi değildir): `{"kind":"water","period":"2025-09-01","quantity":12.5,"bill":null}`. Para TRY. Dönem ayın ilk günüdür; gelecek ay ve negatif değer kabul edilmez. Aynı evde aynı ay için kaynağın ikinci kaydı 409; başka kullanıcının evi 404; geçersiz veya süresi dolmuş oturum 401 döndürür. Mobil istekler `Authorization: Bearer <JWT>` taşır. Parolalar rastgele salt ile scrypt kullanılarak saklanır. Oturumlar yedi gün geçerlidir; çıkış sonrasında eski JWT tekrar kullanılamaz.

## Modeller neyi ölçüyor?

- Her ev ve kaynak bağımsızdır. Kayıt olmayan aylar sıfır ile doldurulmaz. Önceki aya göre yüzde değişim yalnızca ardışık aylarda ve sıfır olmayan tabanda hesaplanır.
- En az 2 farklı ayda tüketim varsa zaman eğilimi ve yıllık sinüs/kosinüs ile Linear Regression ve Random Forest eğitilir. Son 1–3 gözlem kronolojik doğrulamaya ayrılır. En düşük ortalama mutlak hataya (MAE, kaynağın biriminde) sahip model tüm geçmişle yeniden eğitilir. Gösterilen MAE, model seçimindeki doğrulama hatasıdır; bağımsız bir başarı garantisi değildir.
- Hedef sunucunun takvimine göre **gelecek ay**dır. Fatura tahmini = tahmini tüketim × en son geçerli faturanın efektif birim fiyatı. Kademeler, vergi veya yeni tarife değişiklikleri ayrıca modellenmez. Eski/seyrek kayıtlar ve kısa geçmiş belirsizliği artırır. Üç kaynak için de fatura tahmini yoksa toplam `null` kalır.
- En az 8 geçmiş ay ve yeni bir gözlem varsa Isolation Forest geçmişe eğitilir, son gözlem değerlendirilir. Geçmiş medyanının %25 üstünde olan ve olağan dışı bulunan tüketim kritik uyarıdır. Sabit geçmişte aynı büyüme eşiği doğrudan uygulanır. Tasarruf ipuçları bu uyarıya veya %5 üzeri aylık artışa göre seçilir.
