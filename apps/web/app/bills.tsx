import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { client, kinds, money, names, type BillMonth } from "@home/shared";
const api = client("/api", "web");
export function BillReport({ id, revision }: { id: number; revision: number }) {
  const [months, M] = useState<BillMonth[] | null>(null),
    [err, E] = useState("");
  useEffect(() => {
    let live = true;
    M(null);
    E("");
    api
      .bills(id)
      .then((v) => {
        if (live) M(v);
      })
      .catch((e) => {
        if (live) E(String(e.message));
      });
    return () => {
      live = false;
    };
  }, [id, revision]);
  return (
    <section className="panel">
      <div className="title">
        <h2>Aylık fatura dökümü</h2>
        <button className="secondary" onClick={() => window.print()}>
          <Printer size={16} /> Yazdır / PDF
        </button>
      </div>
      {err ? (
        <p role="alert">{err}</p>
      ) : !months ? (
        <p>Rapor yükleniyor…</p>
      ) : !months.length ? (
        <p>Fatura raporu için henüz dönem kaydı yok.</p>
      ) : (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Dönem</th>
                {kinds.map((k) => (
                  <th key={k}>{names[k]}</th>
                ))}
                <th>Bilinen toplam</th>
                <th>Kapsam</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.period}>
                  <td>{m.period}</td>
                  {kinds.map((k) => (
                    <td key={k}>{money(m.amounts[k])}</td>
                  ))}
                  <td>{money(m.total)}</td>
                  <td>
                    {m.complete
                      ? "Tam"
                      : m.total === null
                        ? "Fatura yok"
                        : "Kısmi"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
