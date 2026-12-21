import { Container } from "@/components/ui/container";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Container className="py-12 md:py-16">
      <p className="mb-8 inline-block rounded-full bg-coffee px-3 py-1 text-[0.7rem] tracking-[0.16em] text-ivory">管理画面</p>
      {children}
    </Container>
  );
}
