import { cookies } from '@/features/legal/policies';
import { LegalPage, legalMetadata } from '@/features/legal/ui/legal-page';

export const generateMetadata = () => legalMetadata(cookies);

export default function CookiesPage() {
  return <LegalPage policy={cookies} />;
}
