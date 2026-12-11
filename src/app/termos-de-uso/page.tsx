import { terms } from '@/features/legal/policies';
import { LegalPage, legalMetadata } from '@/features/legal/ui/legal-page';

export const generateMetadata = () => legalMetadata(terms);

export default function TermsPage() {
  return <LegalPage policy={terms} />;
}
