import "./style.css";
export const metadata = {
  title: "CreoShop | Everyday essentials",
  description: "Explore technology, fashion and home essentials at CreoShop.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
