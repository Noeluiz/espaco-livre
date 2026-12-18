import { privacy } from '@/features/legal/policies';
import { LegalPage, legalMetadata } from '@/features/legal/ui/legal-page';

export const generateMetadata = () => legalMetadata(privacy);

export default function PrivacyPage() {
  return <LegalPage policy={privacy} />;
}
