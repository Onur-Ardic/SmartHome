import {
  Pressable,
  Text,
  TextInput,
  View,
  StyleSheet,
  type TextInputProps,
} from "react-native";
import Svg, { Line, Polyline, Circle } from "react-native-svg";
import type { Reading } from "@home/shared";
export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f4f7ef" },
  pad: { padding: 20, gap: 14, paddingBottom: 60 },
  brand: {
    color: "#426952",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
  },
  title: { fontSize: 32, color: "#183d33", fontWeight: "800" },
  sub: { color: "#586c61", fontSize: 15, lineHeight: 22 },
  card: {
    backgroundColor: "white",
    padding: 18,
    borderRadius: 16,
    borderColor: "#d8e1d7",
    borderWidth: 1,
    gap: 10,
  },
  hero: { backgroundColor: "#153e34", padding: 20, borderRadius: 16, gap: 8 },
  light: { color: "#dcf3bb", fontWeight: "700", fontSize: 17 },
  h: { fontWeight: "700", fontSize: 19, color: "#173c33" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  button: {
    backgroundColor: "#235e49",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  alt: { backgroundColor: "#e2ecdd" },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#abbfb0",
    borderRadius: 9,
    padding: 11,
    fontSize: 16,
    color: "#173c33",
  },
  label: { color: "#284d3d", fontWeight: "600" },
  error: {
    color: "#833b25",
    backgroundColor: "#fff0e6",
    padding: 10,
    borderRadius: 8,
  },
});
export function Btn({
  text,
  press,
  alt = false,
  disabled = false,
}: {
  text: string;
  press: () => void;
  alt?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={press}
      style={[s.button, alt && s.alt, disabled && { opacity: 0.5 }]}
    >
      <Text style={{ color: alt ? "#235e49" : "white", fontWeight: "700" }}>
        {text}
      </Text>
    </Pressable>
  );
}
export function Input({ label, ...p }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#738478"
        {...p}
        style={s.input}
      />
    </View>
  );
}
export function Trend({ rows }: { rows: Reading[] }) {
  if (!rows.length) return <Text style={s.sub}>Henüz kayıt yok.</Text>;
  const points = rows.slice(-12),
    max = Math.max(1, ...points.map((v) => v.quantity));
  const pos = points.map((r, i) => [
    12 + (i * 236) / Math.max(1, points.length - 1),
    85 - (r.quantity * 70) / max,
  ]);
  return (
    <View>
      <Svg
        width="100%"
        height={95}
        viewBox="0 0 260 95"
        accessibilityLabel="Son 12 tüketim kaydı"
      >
        <Line x1={10} x2={250} y1={85} y2={85} stroke="#c7d5ca" />
        <Polyline
          points={pos.map((p) => p.join(",")).join(" ")}
          stroke="#367758"
          strokeWidth={3}
          fill="none"
        />
        {pos.map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={3} fill="#367758" />
        ))}
      </Svg>
      <Text style={s.sub}>
        {points[0].period.slice(0, 7)} →{" "}
        {points[points.length - 1].period.slice(0, 7)}
      </Text>
    </View>
  );
}
