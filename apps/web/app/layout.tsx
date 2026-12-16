import "./style.scss";
export const metadata = {
  title: "SmartHome Energy AI | Enerji merkezi",
  description: "Evinizin tüketimi, faturaları ve tasarruf fırsatları.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
