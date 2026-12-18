import Link from 'next/link';

export function PrivacyLink() {
  return (
    <Link
      href="/privacidade"
      className="ui-focus rounded-sm font-semibold text-ui-primary underline underline-offset-4"
    >
      Política de Privacidade
    </Link>
  );
}
