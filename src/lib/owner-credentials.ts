import './zod';
import { z } from 'zod';

export const ownerCredentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(128),
});

export const provisioningPassword = z.string().min(12).max(128);
