import { z } from 'zod';

export function privacyContact(env: Partial<NodeJS.ProcessEnv> = process.env) {
  const candidate = env.PRIVACY_CONTACT_EMAIL?.trim();
  const email = z.email().max(254).safeParse(candidate);
  if (email.success) return email.data;
}
