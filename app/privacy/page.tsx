import Link from "next/link";
import TopNav from "@/app/_components/TopNav";
import Container from "@/app/_components/Container";
import Card from "@/app/_components/ui/Card";
import SiteFooter from "@/app/_components/SiteFooter";

export default function PrivacyPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <section className="flex-1 py-10">
        <Container className="max-w-2xl">
          <h1 className="text-2xl font-bold text-slate-900">سياسة الخصوصية</h1>
          <Card className="mt-6 p-6">
            <p className="text-sm text-slate-600 leading-relaxed">
              يتم تحديث هذه الصفحة. للاستفسارات يُرجى{" "}
              <Link href="/contact" className="text-[#1677ff] hover:underline">
                التواصل معنا
              </Link>
              .
            </p>
          </Card>
        </Container>
      </section>
      <SiteFooter />
    </main>
  );
}
