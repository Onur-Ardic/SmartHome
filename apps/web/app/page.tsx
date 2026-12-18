"use client";
import { useState, useEffect, FormEvent } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bolt,
  BrainCircuit,
  Droplets,
  Flame,
  House as HouseIcon,
  LayoutDashboard,
  LogOut,
  Plus,
  ReceiptText,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  client,
  ApiError,
  names,
  kinds,
  units,
  money,
  type User,
  type Home,
  type Reading,
  type Analysis,
  type Kind,
} from "@home/shared";
import { Compare } from "./compare";
import { BillReport } from "./bills";
import { Brand, Blueprint } from "./brand";
const api = client("/api", "web");
const tabs = [
  "Genel bakış",
  "Tüketimler",
  "Faturalar",
  "AI analizleri",
  "Evlerim",
  "Ayarlar",
] as const;
const icons = [
  LayoutDashboard,
  Activity,
  ReceiptText,
  BrainCircuit,
  HouseIcon,
  Settings,
];
const marks = { electricity: Bolt, gas: Flame, water: Droplets };
const message = (e: unknown) =>
  e instanceof Error ? e.message : "İşlem tamamlanamadı.";
const month = (s: string) =>
  new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric" }).format(
    new Date(s.slice(0, 7) + "-15T12:00:00"),
  );
function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<
    string,
    string
  >;
}
function Field({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  );
}
export default function Page() {
  const [user, setUser] = useState<User | null>(null),
    [boot, setBooting] = useState(true),
    [register, setRegister] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [homes, setHomes] = useState<Home[]>([]),
    [hid, setHomeId] = useState(0),
    [tab, setTab] = useState<number>(0),
    [revision, setRevision] = useState(0),
    [snapshot, setSnapshot] = useState<{
      id: number;
      rows: Reading[];
      report: Analysis;
    } | null>(null),
    [kind, setKind] = useState<Kind>("electricity"),
    [editing, setEditing] = useState<Reading | "new" | null>(null),
    [houseForm, setHouseForm] = useState<number | null>(null);
  const home = homes.find((h) => h.id === hid);
  const snap = snapshot?.id === hid ? snapshot : null;
  const rows = snap?.rows || [],
    report = snap?.report;
  function problem(e: unknown) {
    setError(message(e));
    if (e instanceof ApiError && e.status === 401) {
      setUser(null);
      setHomes([]);
      setSnapshot(null);
      setHomeId(0);
    }
  }
  async function act(fn: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      problem(e);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    api
      .me()
      .then(setUser)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) setError(message(e));
      })
      .finally(() => setBooting(false));
  }, []);
  useEffect(() => {
    let alive = true;
    if (user)
      api
        .homes()
        .then((h) => {
          if (alive) {
            setHomes(h);
            setHomeId((i) => (h.some((x) => x.id === i) ? i : h[0]?.id || 0));
          }
        })
        .catch((e) => {
          if (alive) problem(e);
        });
    return () => {
      alive = false;
    };
  }, [user?.id, revision]);
  useEffect(() => {
    let alive = true;
    setSnapshot(null);
    if (user && hid)
      Promise.all([api.readings(hid), api.analysis(hid)])
        .then(([rows, report]) => {
          if (alive) setSnapshot({ id: hid, rows, report });
        })
        .catch((e) => {
          if (alive) problem(e);
        });
    return () => {
      alive = false;
    };
  }, [user?.id, hid, revision]);
  function navigate(i: number) {
    setTab(i);
    setEditing(null);
    setHouseForm(null);
    setError("");
  }
  const notice = error && (
    <div className="error" role="alert">
      {error}{" "}
      <button
        className="link"
        onClick={() => {
          if (user) {
            setError("");
            setRevision((v) => v + 1);
          } else void act(async () => setUser(await api.me()));
        }}
      >
        Yenile
      </button>
    </div>
  );
  if (boot)
    return (
      <main className="loading">
        <Brand />
        <p>Oturum kontrol ediliyor…</p>
      </main>
    );
  if (!user)
    return (
      <main className="auth">
        <section className="cover">
          <Brand />
          <div className="coverText">
            <div className="eyebrow">
              <span className="dot" /> AKILLI EV PLATFORMU
            </div>
            <h1>
              Evinizin enerjisi,
              <br />
              <em>tek ekranda.</em>
            </h1>
            <p>
              Elektrik, doğalgaz ve su tüketiminizi anlayın. Faturalarınızı
              takip edin, gelecek ayı planlayın.
            </p>
          </div>
          <Blueprint />
          <div className="legend">
            ELEKTRİK <b> / </b> DOĞALGAZ <b> / </b> SU
          </div>
        </section>
        <section className="access">
          <div className="eyebrow">ENERJİ MERKEZİ</div>
          <h2>{register ? "Hesap oluşturun" : "Tekrar hoş geldiniz"}</h2>
          <p>
            {register
              ? "İlk evinizi eklemek için bir hesap açın."
              : "Evinizin enerji paneline giriş yapın."}
          </p>
          {notice}
          <form
            onSubmit={(e) => {
              const v = values(e);
              void act(async () => {
                const a = await api.auth(register ? "register" : "login", {
                  email: v.email,
                  password: v.password,
                  name: v.name,
                });
                setUser(a.user);
                navigate(0);
              });
            }}
          >
            {register && (
              <Field label="Adınız" name="name" maxLength={80} required />
            )}
            <Field
              label="E-posta"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ornek@posta.com"
              required
            />
            <Field
              label="Parola"
              name="password"
              autoComplete={register ? "new-password" : "current-password"}
              type="password"
              minLength={10}
              required
              placeholder="En az 10 karakter"
            />
            <button disabled={busy}>
              {register ? "Hesap oluştur" : "Giriş yap"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
          <button
            className="link"
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register
              ? "Zaten hesabım var · Giriş yap"
              : "Hesabınız yok mu? Kayıt olun"}
          </button>
          <footer>
            <ShieldCheck size={16} /> Güvenli oturum
          </footer>
        </section>
      </main>
    );
  return (
    <div className="shell">
      <aside>
        <Brand />
        <div className="eyebrow">ÇALIŞMA ALANI</div>
        <nav>
          {tabs.map((t, i) => {
            const Icon = icons[i];
            return (
              <button
                className={tab === i ? "active" : ""}
                key={t}
                onClick={() => navigate(i)}
              >
                <Icon size={18} />
                {t}
              </button>
            );
          })}
        </nav>
        <button
          className="exit"
          disabled={busy}
          onClick={() =>
            act(async () => {
              await api.logout();
              setUser(null);
              setHomes([]);
              setHomeId(0);
              setSnapshot(null);
              navigate(0);
            })
          }
        >
          <LogOut size={16} /> Çıkış yap
        </button>
      </aside>
      <main className="workspace">
        <header>
          <span>
            Enerji merkezi　/　<strong>{tabs[tab]}</strong>
          </span>
          <div className="accountActions">
            <button
              className="link"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  setUser(await api.me());
                  setRevision((v) => v + 1);
                })
              }
            >
              Verileri yenile
            </button>
            <div className="avatar">{user.name.slice(0, 1)}</div>
          </div>
        </header>
        <div className="page">
          <div className="eyebrow">
            <span className="dot" /> SMARTHOME INTELLIGENCE
          </div>
          <div className="title">
            <h1>{tabs[tab]}</h1>
            {homes.length > 0 && (
              <select
                aria-label="Aktif ev"
                value={hid}
                onChange={(e) => {
                  setHomeId(+e.target.value);
                  setEditing(null);
                  setHouseForm(null);
                }}
              >
                {homes.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {notice}
          {tab < 4 && !home ? (
            <section className="panel">
              <HouseIcon />
              <h2>İlk evinizi ekleyin</h2>
              <p>
                Enerji kayıtlarınız ve tahminleriniz seçili eve özel tutulur.
              </p>
              <button
                onClick={() => {
                  navigate(4);
                  setHouseForm(0);
                }}
              >
                Ev ekle <Plus size={16} />
              </button>
            </section>
          ) : tab < 4 && !snap ? (
            <p>Ev verileri yükleniyor…</p>
          ) : null}
          {tab === 0 && report && (
            <>
              <div className="banner">
                <div>
                  <div className="eyebrow">
                    GELECEK AY · {month(report.period)}
                  </div>
                  <h2>{money(report.estimated_total)}</h2>
                  <p>
                    {report.estimated_total == null
                      ? "Toplam tahmin için üç kaynağın da yeterli geçmişi ve fatura tutarı gerekir."
                      : "Üç kaynağın tahmini fatura toplamı"}
                  </p>
                </div>
                <BrainCircuit size={50} />
              </div>
              <div className="cards">
                {report.resources.map((r) => {
                  const Icon = marks[r.kind];
                  return (
                    <section className={"panel " + r.kind} key={r.kind}>
                      <Icon />
                      <h3>{names[r.kind]}</h3>
                      <strong>
                        {r.latest?.quantity ?? "—"} <small>{r.unit}</small>
                      </strong>
                      <p>
                        {r.latest ? month(r.latest.period) : "Henüz kayıt yok"}
                      </p>
                    </section>
                  );
                })}
              </div>
            </>
          )}
          {(tab === 0 || tab === 1) && home && snap && (
            <section className="panel">
              <div className="title">
                <h2>Tüketim eğilimi</h2>
                <select
                  value={kind}
                  aria-label="Grafik kaynağı"
                  onChange={(e) => setKind(e.target.value as Kind)}
                >
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {names[k]}
                    </option>
                  ))}
                </select>
              </div>
              {rows.some((r) => r.kind === kind) ? (
                <ResponsiveContainer width="100%" height={225}>
                  <LineChart
                    data={rows
                      .filter((r) => r.kind === kind)
                      .map((r) => ({ ...r, ay: r.period.slice(0, 7) }))}
                  >
                    <CartesianGrid strokeDasharray="3 5" vertical={false} />
                    <XAxis dataKey="ay" />
                    <YAxis width={60} />
                    <Tooltip />
                    <Line
                      type="linear"
                      dataKey="quantity"
                      name={names[kind]}
                      unit={" " + units[kind]}
                      stroke="#27765c"
                      strokeWidth={3}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p>
                  Grafiği görmek için ilk {names[kind].toLocaleLowerCase("tr")}{" "}
                  kaydınızı ekleyin.
                </p>
              )}
              <button
                className="secondary"
                onClick={() => {
                  navigate(1);
                  setEditing("new");
                }}
              >
                <Plus size={16} /> Tüketim ekle
              </button>
            </section>
          )}
          {tab === 0 &&
            report?.resources
              .filter((r) => r.alert)
              .map((r) => (
                <p className="error" key={r.kind}>
                  {names[r.kind]} · {r.alert}
                </p>
              ))}
          {tab === 1 && home && snap && (
            <Compare
              key={hid + kind}
              id={hid}
              kind={kind}
              rows={rows.filter((r) => r.kind === kind)}
            />
          )}
          {(tab === 1 || tab === 2) && home && snap && (
            <section className="panel">
              <div className="title">
                <h2>{tab === 2 ? "Fatura raporu" : "Aylık kayıtlar"}</h2>
                <button onClick={() => setEditing("new")}>
                  <Plus size={16} /> Kayıt ekle
                </button>
              </div>
              {editing && (
                <form
                  key={editing === "new" ? "new" : editing.id}
                  onSubmit={(e) => {
                    const v = values(e);
                    void act(async () => {
                      await api.saveEntry(
                        hid,
                        {
                          kind: v.kind as Kind,
                          period: v.period + "-01",
                          quantity: Number(v.quantity),
                          bill: v.bill === "" ? null : Number(v.bill),
                        },
                        editing === "new" ? undefined : editing.id,
                      );
                      setRevision((v) => v + 1);
                      setEditing(null);
                    });
                  }}
                >
                  <label>
                    Kaynak
                    <select
                      name="kind"
                      defaultValue={editing === "new" ? kind : editing.kind}
                    >
                      {kinds.map((k) => (
                        <option key={k} value={k}>
                          {names[k]} ({units[k]})
                        </option>
                      ))}
                    </select>
                  </label>
                  <Field
                    label="Dönem"
                    name="period"
                    type="month"
                    defaultValue={
                      editing === "new" ? "" : editing.period.slice(0, 7)
                    }
                    required
                  />
                  <Field
                    label="Tüketim miktarı"
                    name="quantity"
                    type="number"
                    step="0.001"
                    min="0"
                    defaultValue={editing === "new" ? "" : editing.quantity}
                    required
                  />
                  <Field
                    label="Fatura (₺, isteğe bağlı)"
                    name="bill"
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={editing === "new" ? "" : (editing.bill ?? "")}
                  />
                  <div>
                    <button disabled={busy}>Kaydet</button>{" "}
                    <button
                      type="button"
                      className="link"
                      onClick={() => setEditing(null)}
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              )}
              {tab === 2 && (
                <p>
                  Faturası henüz girilmemiş bir döneme tutar eklemek için
                  Tüketimler ekranında kaydı düzenleyin.
                </p>
              )}
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      {["Dönem", "Kaynak", "Tüketim", "Fatura", ""].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows
                      .filter((r) => tab === 1 || r.bill !== null)
                      .slice()
                      .reverse()
                      .map((r) => (
                        <tr key={r.id}>
                          <td>{month(r.period)}</td>
                          <td>{names[r.kind]}</td>
                          <td>
                            {r.quantity} {units[r.kind]}
                          </td>
                          <td>{money(r.bill)}</td>
                          <td>
                            <button
                              className="link"
                              onClick={() => setEditing(r)}
                            >
                              Düzenle
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {!rows.some((r) => tab === 1 || r.bill !== null) && (
                <p>
                  Bu ev için henüz {tab === 1 ? "tüketim" : "fatura"} kaydı yok.
                </p>
              )}
            </section>
          )}
          {tab === 2 && home && (
            <BillReport key={hid} id={hid} revision={revision} />
          )}
          {tab === 3 && report && (
            <>
              <p>
                {month(report.period)} için tahminler ve önceki takvim ayıyla
                karşılaştırmalar.
              </p>
              {report.resources.map((r) => (
                <section className="panel" key={r.kind}>
                  <h2>
                    <BarChart3 size={18} /> {names[r.kind]}
                  </h2>
                  <p>
                    {r.count} dönem · Önceki aya göre değişim:{" "}
                    {r.change_pct == null
                      ? "hesaplanamadı"
                      : `%${r.change_pct}`}
                  </p>
                  {r.forecast ? (
                    <>
                      <strong>
                        {r.forecast.quantity} {r.unit} ·{" "}
                        {money(r.forecast.bill)}
                      </strong>
                      <p>
                        Seçilen model: {r.forecast.model} · Birim fiyat
                        referansı:{" "}
                        {r.forecast.rate_period
                          ? month(r.forecast.rate_period)
                          : "fatura yok"}
                      </p>
                      {r.metrics.map((m) => (
                        <p key={m.model}>
                          {m.model}: MAE {m.mae} {r.unit} ({m.test_months} test
                          ayı)
                        </p>
                      ))}
                    </>
                  ) : (
                    <p>Tahmin için en az 2 aylık kayıt gerekir.</p>
                  )}
                  {r.alert && <p className="error">{r.alert}</p>}
                  <p>
                    {r.tip ||
                      "Henüz bu kaynak için veriye dayalı tasarruf önerisi yok."}
                  </p>
                </section>
              ))}
            </>
          )}
          {tab === 4 && (
            <section className="panel">
              <div className="title">
                <h2>Ev bilgileri</h2>
                <button onClick={() => setHouseForm(0)}>
                  <Plus size={16} /> Ev ekle
                </button>
              </div>
              {homes.map((h) => (
                <div className="row" key={h.id}>
                  <div>
                    <b>{h.name}</b>
                    <p>
                      {h.city} · {h.occupants} kişi
                    </p>
                  </div>
                  <button className="link" onClick={() => setHouseForm(h.id)}>
                    Düzenle
                  </button>
                </div>
              ))}
              {houseForm !== null && (
                <form
                  key={houseForm}
                  onSubmit={(e) => {
                    const v = values(e);
                    void act(async () => {
                      const h = await api.saveHome(
                        { name: v.name, city: v.city, occupants: +v.occupants },
                        houseForm || undefined,
                      );
                      setHomeId(h.id);
                      setRevision((v) => v + 1);
                      setHouseForm(null);
                    });
                  }}
                >
                  <Field
                    label="Ev adı"
                    name="name"
                    defaultValue={homes.find((h) => h.id === houseForm)?.name}
                    required
                  />
                  <Field
                    label="Şehir"
                    name="city"
                    defaultValue={homes.find((h) => h.id === houseForm)?.city}
                    required
                  />
                  <Field
                    label="Kişi sayısı"
                    name="occupants"
                    type="number"
                    defaultValue={
                      homes.find((h) => h.id === houseForm)?.occupants ?? 1
                    }
                    min="1"
                    max="100"
                    required
                  />
                  <button disabled={busy}>Evi kaydet</button>
                  {houseForm > 0 && (
                    <button
                      type="button"
                      className="link danger"
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Bu ev ve tüm tüketim kayıtları kalıcı olarak silinsin mi?",
                          )
                        )
                          void act(async () => {
                            await api.removeHome(houseForm);
                            if (hid === houseForm) setHomeId(0);
                            setHouseForm(null);
                            setRevision((v) => v + 1);
                          });
                      }}
                    >
                      Evi sil
                    </button>
                  )}
                </form>
              )}
            </section>
          )}
          {tab === 5 && (
            <section className="panel">
              <h2>Profil ve bildirimler</h2>
              <p>{user.email}</p>
              <form
                onSubmit={(e) => {
                  const v = values(e);
                  void act(async () =>
                    setUser(await api.profile(v.name, v.alerts === "on")),
                  );
                }}
              >
                <Field
                  label="Adınız"
                  name="name"
                  defaultValue={user.name}
                  required
                />
                <label className="check">
                  <input
                    type="checkbox"
                    name="alerts"
                    defaultChecked={user.alerts}
                  />{" "}
                  Kritik tüketim bildirimlerini al
                </label>
                <button disabled={busy}>Ayarları kaydet</button>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
