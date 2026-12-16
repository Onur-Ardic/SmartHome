export type Kind = "electricity" | "gas" | "water";
export type User = { id: number; email: string; name: string; alerts: boolean };
export type House = { name: string; city: string; occupants: number };
export type Home = House & { id: number };
export type Entry = {
  kind: Kind;
  period: string;
  quantity: number;
  bill: number | null;
};
export type Reading = Entry & { id: number };
export type Resource = {
  kind: Kind;
  unit: string;
  count: number;
  latest: Reading | null;
  previous: Reading | null;
  change_pct: number | null;
  forecast: {
    quantity: number;
    bill: number | null;
    rate_period: string | null;
    model: string;
  } | null;
  metrics: { model: string; mae: number; test_months: number }[];
  alert: string | null;
  tip: string | null;
};
export type Comparison = {
  first: Reading | null;
  second: Reading | null;
  quantity_delta: number | null;
  percent: number | null;
  bill_delta: number | null;
};
export type BillMonth = {
  period: string;
  amounts: Partial<Record<Kind, number>>;
  total: number | null;
  complete: boolean;
};
export type Analysis = {
  period: string;
  resources: Resource[];
  estimated_total: number | null;
};
export const names: Record<Kind, string> = {
  electricity: "Elektrik",
  gas: "Doğalgaz",
  water: "Su",
};
export const kinds = Object.keys(names) as Kind[];
export const units: Record<Kind, string> = {
  electricity: "kWh",
  gas: "m³",
  water: "m³",
};
export const money = (n: number | null | undefined) =>
  n == null
    ? "—"
    : new Intl.NumberFormat("tr-TR", {
        style: "currency",
        currency: "TRY",
      }).format(n);
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export function client(
  base: string,
  channel: "web" | "mobile",
  getToken?: () => Promise<string | null>,
) {
  async function call<T>(
    path: string,
    method = "GET",
    body?: unknown,
  ): Promise<T> {
    const token = await getToken?.();
    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(base.replace(/\/$/, "") + path, {
      method,
      credentials: channel === "web" ? "same-origin" : "omit",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || !("data" in json))
      throw new ApiError(
        res.status,
        json?.error?.message ?? "API yanıt vermedi. Bağlantıyı kontrol edin.",
      );
    return json.data as T;
  }
  return {
    auth: (
      mode: "login" | "register",
      form: { email: string; password: string; name?: string },
    ) =>
      call<{ user: User; token?: string }>(
        `/auth/${channel}/${mode}`,
        "POST",
        form,
      ),
    me: () => call<User>("/me"),
    profile: (name: string, alerts: boolean) =>
      call<User>("/me", "PUT", { name, alerts }),
    logout: () => call<null>("/auth/logout", "POST"),
    homes: () => call<Home[]>("/homes"),
    saveHome: (h: House, id?: number) =>
      call<Home>(id ? `/homes/${id}` : "/homes", id ? "PUT" : "POST", h),
    removeHome: (id: number) => call<null>(`/homes/${id}`, "DELETE"),
    readings: (id: number) => call<Reading[]>(`/homes/${id}/readings`),
    saveEntry: (id: number, r: Entry, rid?: number) =>
      call<Reading>(
        `/homes/${id}/readings${rid ? "/" + rid : ""}`,
        rid ? "PUT" : "POST",
        r,
      ),
    compare: (id: number, kind: Kind, before: string, after: string) =>
      call<Comparison>(
        `/homes/${id}/comparison?${new URLSearchParams({ kind, before, after })}`,
      ),
    bills: (id: number) => call<BillMonth[]>(`/homes/${id}/bills`),
    analysis: (id: number) => call<Analysis>(`/homes/${id}/analysis`),
    device: (token: string) => call<null>("/devices", "PUT", { token }),
  };
}
