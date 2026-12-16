# Expo push bildirimi ve cihaz doğrulaması

1. Expo hesabınızda projeyi EAS ile bağlayın. `apps/mobile/app.config.js` içindeki paket/bundle kimliğini kendi uygulamanızla eşleştirin. EAS proje UUID'sini `EXPO_PUBLIC_EAS_PROJECT_ID` olarak hem yerelde hem derleme ortamında tanımlayın.
2. Android için proje kimliğiyle eşleşen Firebase Android uygulamasının `google-services.json` dosyasını ve EAS'te FCM v1 servis hesabını yapılandırın (`GOOGLE_SERVICES_JSON` dosya yolunu build ortamında verin). iOS için Apple push yetkisini ve APNs kimlik bilgilerini EAS'te yapılandırın. Gizli kimlik bilgilerini repoya eklemeyin.
3. `apps/mobile` altında kendi hesabınızla `eas build --profile preview --platform android` veya `--platform ios` çalıştırın. HTTPS API adresini build sırasında ayarlayın. Fiziksel cihaza paketi kurun. Uzaktan bildirim kabul testini Expo Go yerine bu paketle yapın.
4. Oturum açıp **Profil → Bu cihazda push bildirimlerini etkinleştir** seçeneğine dokunun; işletim sistemi iznini verin. **Kritik uyarıları al** tercihini açık kaydedin.
5. İzole bir test hesabında aynı kaynağa sekiz farklı ay için sabit tüketim ve dokuzuncu aya belirgin artış girin. İki istemcide de uyarıyı, uygulama arka plandayken cihazda bildirimi kontrol edin. Üretim veritabanına test kaydı eklemeyin.

Backend kayıt tamamlandıktan sonra Expo gateway'e bildirim gönderir. Gönderim aktif oturuma ve kullanıcının tercihine bağlıdır. Tutar düzeltmeleri uyarıyı yeniden tetiklemez. EAS push güvenliği etkinse sunucuda `EXPO_ACCESS_TOKEN` tanımlayın. Gateway hatası tüketim kaydını geri almaz. Teslimat garantisi, kalıcı tekrar deneme kuyruğu ve teslim makbuzu takibi bu sürümde yoktur.
