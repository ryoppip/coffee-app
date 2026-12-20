import { Container } from "@/components/ui/container";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Container width="narrow" className="py-16 md:py-24">
      <div className="mx-auto max-w-md">{children}</div>
    </Container>
  );
}
