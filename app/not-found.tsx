import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Страница не найдена — Prime Shop",
  robots: { index: false, follow: true },
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <LegalLayout title="Страница не найдена">
      <p>Такой страницы нет. Возможно, адрес изменился или в ссылке опечатка.</p>
      <p>
        Перейдите <Link href="/">на главную</Link> или <Link href="/blog">в блог</Link>.
      </p>
    </LegalLayout>
  );
}
