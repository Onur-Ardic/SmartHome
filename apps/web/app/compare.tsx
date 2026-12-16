import { useEffect, useState } from "react";
import {
  client,
  names,
  units,
  money,
  type Kind,
  type Comparison,
  type Reading,
} from "@home/shared";
const api = client("/api", "web");
export function Compare({
  id,
  kind,
  rows,
}: {
  id: number;
  kind: Kind;
  rows: Reading[];
}) {
  const [before, B] = useState(rows.at(-2)?.period || ""),
    [after, A] = useState(rows.at(-1)?.period || ""),
    [result, R] = useState<Comparison | null>(null),
    [error, E] = useState("");
  useEffect(() => {
    let live = true;
    R(null);
    E("");
    if (before && after && before < after)
      api
        .compare(id, kind, before, after)
        .then((r) => {
          if (live) R(r);
        })
        .catch((e) => {
          if (live) E(e.message);
        });
    return () => {
      live = false;
    };
  }, [id, kind, before, after]);
  return (
    <section className="panel">
      <h2>Dönem karşılaştırması</h2>
      <p>{names[kind]} tüketimi için iki kayıtlı ayı karşılaştırın.</p>
      {rows.length < 2 ? (
        <p>En az iki aylık kayıt gerekir.</p>
      ) : (
        <>
          <div className="title">
            {[
              { label: "İlk dönem", value: before, set: B },
              { label: "Son dönem", value: after, set: A },
            ].map((f) => (
              <label key={f.label}>
                {f.label}
                <select value={f.value} onChange={(e) => f.set(e.target.value)}>
                  {rows.map((r) => (
                    <option key={r.id} value={r.period}>
                      {r.period.slice(0, 7)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {before >= after ? (
            <p>Son dönem ilk dönemden sonra olmalıdır.</p>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : result ? (
            <p>
              Tüketim farkı:{" "}
              <b>
                {result.quantity_delta ?? "—"} {units[kind]}
              </b>{" "}
              · Değişim: {result.percent === null ? "—" : `%${result.percent}`}{" "}
              · Fatura farkı: {money(result.bill_delta)}
            </p>
          ) : (
            <p>Karşılaştırma yükleniyor…</p>
          )}
        </>
      )}
    </section>
  );
}
