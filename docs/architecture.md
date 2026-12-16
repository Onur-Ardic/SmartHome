# Mimari

`apps/web` (Next App Router) → aynı origin üzerinde `/api` proxy → `apps/api` (FastAPI) → PostgreSQL.
`apps/mobile` (Expo Router, yerel bileşenler) → aynı `/api` → aynı kullanıcı ve ev kayıtları.
`packages/shared-types` iki istemcinin veri sözleşmesini ve HTTP istemcisini içerir. Birimler, ay karşılaştırması, fatura ve anomali hesapları API ve `ml` içinde kalır.

Veri ilişkileri: kullanıcı → evler → aylık kaynak kayıtları; kullanıcı → oturumlar → mobil cihaz bildirim adresleri. Ev sahipliği her ev sorgusunda kontrol edilir. Aynı ev, kaynak ve dönem için tek kayıt tutulur. Fatura tutarı isteğe bağlıdır; bilinmeyen değer sıfır değildir. Para birimi TRY, elektrik kWh, su ve doğalgaz m³. Veritabanı başlangıçta boştur.
