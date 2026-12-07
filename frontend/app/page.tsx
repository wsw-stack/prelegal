import { AuthGate } from "@/components/AuthGate";
import { DocumentBuilder } from "@/components/DocumentBuilder";
import { UserBar } from "@/components/UserBar";
import { standardTerms } from "@/lib/nda/template";

export default function Home() {
  return (
    <AuthGate>
      <UserBar />
      <DocumentBuilder ndaClauses={standardTerms} />
    </AuthGate>
  );
}
