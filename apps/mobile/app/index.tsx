import { useState, useEffect } from "react";
import {
  ScrollView,
  RefreshControl,
  Alert,
  View,
  Text,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import {
  client,
  ApiError,
  money,
  names,
  units,
  kinds,
  type Kind,
  type Home,
  type User,
  type Reading,
  type Analysis,
} from "@home/shared";
import { Btn, Input, Trend, s } from "../ui";
import { enablePush } from "../push";
const key = "energy.session";
const api = client(
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000/api",
  "mobile",
  () => SecureStore.getItemAsync(key),
);
const sections = [
  "Özet",
  "Hızlı giriş",
  "Faturalar",
  "Analiz",
  "Evler",
  "Profil",
];
const msg = (e: unknown) =>
  e instanceof Error ? e.message : "Bağlantı kurulamadı.";
const parse = (v: string) => Number(v.replace(",", "."));
export default function Dashboard() {
  const [u, setAccount] = useState<User | null>(null),
    [reg, setRegister] = useState(false),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [pass, setPassword] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [info, setInfo] = useState(""),
    [alerts, setAlerts] = useState(true);
  const [homes, setHomes] = useState<Home[]>([]),
    [hid, setHomeId] = useState(0),
    [refresh, setRevision] = useState(0),
    [tab, setTab] = useState(0),
    [data, setData] = useState<{
      hid: number;
      rows: Reading[];
      report: Analysis;
    } | null>(null);
  const [houseId, setEditHomeId] = useState(0),
    [hn, setHouseName] = useState(""),
    [city, setCity] = useState(""),
    [people, setOccupants] = useState("1");
  const [kind, setKind] = useState<Kind>("electricity"),
    [period, setPeriod] = useState(""),
    [quantity, setQuantity] = useState(""),
    [bill, setBill] = useState(""),
    [rid, setReadingId] = useState(0);
  const snap = data?.hid === hid ? data : null;
  const home = homes.find((h) => h.id === hid);
  function setUser(v: User) {
    setAccount(v);
    setName(v.name);
    setAlerts(v.alerts);
  }
  function clear() {
    setAccount(null);
    setHomes([]);
    setHomeId(0);
    setData(null);
    setName("");
    setPassword("");
    setTab(0);
    clearEntry();
    newHome();
  }
  async function problem(e: unknown) {
    if (e instanceof ApiError && e.status === 401) {
      await SecureStore.deleteItemAsync(key);
      clear();
    }
    setError(msg(e));
  }
  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await fn();
    } catch (e) {
      await problem(e);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    (async () => {
      if (await SecureStore.getItemAsync(key)) setUser(await api.me());
    })()
      .catch(problem)
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    let live = true;
    if (u)
      api
        .homes()
        .then((h) => {
          if (live) {
            setHomes(h);
            setHomeId((i) => (h.some((v) => v.id === i) ? i : h[0]?.id || 0));
          }
        })
        .catch((e) => {
          if (live) void problem(e);
        });
    return () => {
      live = false;
    };
  }, [u?.id, refresh]);
  useEffect(() => {
    let live = true;
    setData(null);
    if (u && hid)
      Promise.all([api.readings(hid), api.analysis(hid)])
        .then(([rows, report]) => {
          if (live) setData({ hid, rows, report });
        })
        .catch((e) => {
          if (live) void problem(e);
        });
    return () => {
      live = false;
    };
  }, [u?.id, hid, refresh]);
  function newHome(h?: Home) {
    setEditHomeId(h?.id || 0);
    setHouseName(h?.name || "");
    setCity(h?.city || "");
    setOccupants(String(h?.occupants || 1));
  }
  function clearEntry(r?: Reading) {
    setReadingId(r?.id || 0);
    setKind(r?.kind || "electricity");
    setPeriod(r?.period.slice(0, 7) || "");
    setQuantity(r ? String(r.quantity) : "");
    setBill(r?.bill == null ? "" : String(r.bill));
  }
  function nav(t: number) {
    setTab(t);
    setError("");
    setInfo("");
    clearEntry();
  }
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          refreshControl={
            u ? (
              <RefreshControl
                refreshing={busy}
                onRefresh={() =>
                  act(async () => {
                    setUser(await api.me());
                    setRevision((v) => v + 1);
                  })
                }
              />
            ) : undefined
          }
          contentContainerStyle={s.pad}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={s.brand}>SMARTHOME / ENERGY AI</Text>
          {error !== "" && (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          )}
          {info !== "" && <Text style={s.label}>{info}</Text>}
          {loading ? (
            <Text>Oturum yükleniyor…</Text>
          ) : !u ? (
            <View style={s.card}>
              <Text style={s.title}>
                {reg ? "Hesap oluşturun" : "Enerji merkezine giriş"}
              </Text>
              <Text style={s.sub}>
                Evinizin tüketimi ve gelecek ayın fatura tahminleri.
              </Text>
              {reg && (
                <Input label="Adınız" value={name} onChangeText={setName} />
              )}
              <Input
                label="E-posta"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
              <Input
                label="Parola · en az 10 karakter"
                secureTextEntry
                value={pass}
                onChangeText={setPassword}
              />
              <Btn
                text={reg ? "Kayıt ol" : "Giriş yap"}
                disabled={busy}
                press={() =>
                  act(async () => {
                    const a = await api.auth(reg ? "register" : "login", {
                      name,
                      email: email.trim(),
                      password: pass,
                    });
                    if (!a.token) throw Error("Oturum anahtarı alınamadı.");
                    await SecureStore.setItemAsync(key, a.token);
                    setPassword("");
                    setUser(a.user);
                  })
                }
              />
              <Btn
                alt
                text={reg ? "Girişe dön" : "Yeni hesap oluştur"}
                press={() => setRegister(!reg)}
              />
            </View>
          ) : (
            <>
              <Text style={s.title}>{sections[tab]}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={s.row}>
                  {sections.map((t, i) => (
                    <Btn
                      key={t}
                      text={t}
                      alt={tab !== i}
                      press={() => nav(i)}
                    />
                  ))}
                </View>
              </ScrollView>
              {homes.length > 0 && (
                <View style={s.row}>
                  <Text style={s.label}>Ev:</Text>
                  {homes.map((h) => (
                    <Btn
                      key={h.id}
                      alt={h.id !== hid}
                      text={h.name}
                      press={() => {
                        setHomeId(h.id);
                        clearEntry();
                        newHome();
                        setInfo("");
                      }}
                    />
                  ))}
                </View>
              )}
              {tab < 4 && !home && (
                <View style={s.card}>
                  <Text style={s.h}>İlk evinizi ekleyin</Text>
                  <Btn text="Ev bilgileri" press={() => nav(4)} />
                </View>
              )}
              {tab === 0 &&
                home &&
                (snap ? (
                  <>
                    <View style={s.hero}>
                      <Text style={s.light}>
                        {snap.report.period} · Fatura tahmini
                      </Text>
                      <Text style={[s.title, { color: "white" }]}>
                        {money(snap.report.estimated_total)}
                      </Text>
                      <Text style={s.light}>
                        {snap.report.estimated_total == null
                          ? "Üç kaynağın da tahmini hazır olduğunda toplam gösterilir."
                          : home.name}
                      </Text>
                    </View>
                    <Btn
                      text="+ Hızlı tüketim ve fatura girişi"
                      press={() => nav(1)}
                    />
                    {snap.report.resources.map((r) => (
                      <View style={s.card} key={r.kind}>
                        <Text style={s.h}>
                          {names[r.kind]} · {r.latest?.quantity ?? "—"} {r.unit}
                        </Text>
                        <Trend
                          rows={snap.rows.filter((x) => x.kind === r.kind)}
                        />
                        {r.alert && <Text style={s.error}>{r.alert}</Text>}
                        {r.tip && <Text style={s.sub}>{r.tip}</Text>}
                      </View>
                    ))}
                  </>
                ) : (
                  <Text>Ev verileri yükleniyor…</Text>
                ))}
              {tab === 1 && home && (
                <View style={s.card}>
                  <Text style={s.h}>
                    {rid ? "Kaydı düzenle" : "Aylık tüketim ekle"}
                  </Text>
                  <View style={s.row}>
                    {kinds.map((k) => (
                      <Btn
                        text={names[k]}
                        key={k}
                        alt={k !== kind}
                        press={() => setKind(k)}
                      />
                    ))}
                  </View>
                  <Input
                    label="Dönem (YYYY-AA)"
                    placeholder="2026-01"
                    value={period}
                    onChangeText={setPeriod}
                  />
                  <Input
                    label={"Tüketim (" + units[kind] + ")"}
                    keyboardType="decimal-pad"
                    value={quantity}
                    onChangeText={setQuantity}
                  />
                  <Input
                    label="Fatura (₺, isteğe bağlı)"
                    keyboardType="decimal-pad"
                    value={bill}
                    onChangeText={setBill}
                  />
                  <Btn
                    text="Kaydet"
                    disabled={busy}
                    press={() =>
                      act(async () => {
                        if (
                          !/^\d{4}-\d{2}$/.test(period) ||
                          !quantity.trim() ||
                          !Number.isFinite(parse(quantity)) ||
                          (bill.trim() && !Number.isFinite(parse(bill)))
                        )
                          throw Error(
                            "Dönem ve miktar alanlarını kontrol edin.",
                          );
                        await api.saveEntry(
                          hid,
                          {
                            kind,
                            period: period + "-01",
                            quantity: parse(quantity),
                            bill: bill.trim() ? parse(bill) : null,
                          },
                          rid || undefined,
                        );
                        clearEntry();
                        setRevision((v) => v + 1);
                        setInfo("Kayıt kaydedildi.");
                      })
                    }
                  />
                  {rid > 0 && (
                    <Btn alt text="Yeni kayda geç" press={() => clearEntry()} />
                  )}
                </View>
              )}
              {(tab === 1 || tab === 2) && snap && (
                <View style={s.card}>
                  <Text style={s.h}>
                    {tab === 2 ? "Fatura geçmişi" : "Tüketim geçmişi"}
                  </Text>
                  {!snap.rows.some((r) => tab === 1 || r.bill !== null) && (
                    <Text style={s.sub}>Henüz kayıt yok.</Text>
                  )}
                  {snap.rows
                    .filter((r) => tab === 1 || r.bill !== null)
                    .slice()
                    .reverse()
                    .map((r) => (
                      <View key={r.id} style={s.card}>
                        <Text style={s.label}>
                          {r.period.slice(0, 7)} · {names[r.kind]}
                        </Text>
                        <Text>
                          {r.quantity} {units[r.kind]}　{money(r.bill)}
                        </Text>
                        <Btn
                          alt
                          text="Düzenle"
                          press={() => {
                            setTab(1);
                            clearEntry(r);
                          }}
                        />
                      </View>
                    ))}
                </View>
              )}
              {tab === 3 && snap && (
                <>
                  <Text style={s.sub}>
                    {snap.report.period} · Kaynak bazında tahminler
                  </Text>
                  {snap.report.resources.map((r) => (
                    <View key={r.kind} style={s.card}>
                      <Text style={s.h}>{names[r.kind]}</Text>
                      <Text>
                        {r.forecast
                          ? `${r.forecast.quantity} ${r.unit} · ${money(r.forecast.bill)} · ${r.forecast.model}`
                          : `${r.count} kayıt · Tahmin için en az 2 ay gerekir.`}
                      </Text>
                      {r.alert && <Text style={s.error}>{r.alert}</Text>}
                      <Text style={s.sub}>
                        {r.tip || "Henüz veriye dayalı bir öneri yok."}
                      </Text>
                    </View>
                  ))}
                </>
              )}
              {tab === 4 && (
                <View style={s.card}>
                  <Text style={s.h}>
                    {houseId ? "Ev bilgilerini düzenle" : "Yeni ev"}
                  </Text>
                  <View style={s.row}>
                    <Btn alt text="Yeni ev" press={() => newHome()} />
                    {homes.map((h) => (
                      <Btn
                        key={h.id}
                        alt
                        text={h.name + " · düzenle"}
                        press={() => newHome(h)}
                      />
                    ))}
                  </View>
                  <Input
                    label="Ev adı"
                    value={hn}
                    onChangeText={setHouseName}
                  />
                  <Input label="Şehir" value={city} onChangeText={setCity} />
                  <Input
                    label="Kişi sayısı"
                    keyboardType="number-pad"
                    value={people}
                    onChangeText={setOccupants}
                  />
                  <Btn
                    text="Evi kaydet"
                    disabled={busy}
                    press={() =>
                      act(async () => {
                        const h = await api.saveHome(
                          { name: hn, city, occupants: Number(people) },
                          houseId || undefined,
                        );
                        setHomeId(h.id);
                        setRevision((v) => v + 1);
                        newHome();
                        setInfo("Ev bilgileri kaydedildi.");
                      })
                    }
                  />
                  {houseId > 0 && (
                    <Btn
                      alt
                      text="Evi sil"
                      disabled={busy}
                      press={() =>
                        Alert.alert(
                          "Ev silinsin mi?",
                          "Bu ev ve tüm tüketim kayıtları kalıcı olarak silinir.",
                          [
                            { text: "Vazgeç", style: "cancel" },
                            {
                              text: "Sil",
                              style: "destructive",
                              onPress: () =>
                                act(async () => {
                                  await api.removeHome(houseId);
                                  if (hid === houseId) setHomeId(0);
                                  newHome();
                                  setRevision((v) => v + 1);
                                }),
                            },
                          ],
                        )
                      }
                    />
                  )}
                </View>
              )}
              {tab === 5 && (
                <View style={s.card}>
                  <Text style={s.h}>{u.email}</Text>
                  <Input label="Adınız" value={name} onChangeText={setName} />
                  <View style={s.row}>
                    <Switch value={alerts} onValueChange={setAlerts} />
                    <Text>Kritik uyarıları al</Text>
                  </View>
                  <Btn
                    disabled={busy}
                    text="Ayarları kaydet"
                    press={() =>
                      act(async () => {
                        setUser(await api.profile(name, alerts));
                        setInfo("Profil güncellendi.");
                      })
                    }
                  />
                  <Btn
                    disabled={busy}
                    alt
                    text="Bu cihazda push bildirimlerini etkinleştir"
                    press={() =>
                      act(async () => {
                        await enablePush(api);
                        setInfo(
                          "Cihaz kaydedildi. Kritik uyarı tercihinizi açık tutun.",
                        );
                      })
                    }
                  />
                  <Btn
                    alt
                    disabled={busy}
                    text="Oturumu kapat"
                    press={() =>
                      act(async () => {
                        await api.logout();
                        await SecureStore.deleteItemAsync(key);
                        clear();
                      })
                    }
                  />
                </View>
              )}
              {error !== "" && (
                <Btn
                  alt
                  text="Verileri yenile"
                  press={() => {
                    setRevision((v) => v + 1);
                    setError("");
                  }}
                />
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
