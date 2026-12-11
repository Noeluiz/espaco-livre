import { hash, verify } from '@node-rs/argon2';

export function hashOwnerPassword(password: string) {
  return hash(password, {
    memoryCost: 19 * 1024,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyOwnerPassword(input: {
  hash: string;
  password: string;
}) {
  try {
    return await verify(input.hash, input.password);
  } catch {
    return false;
  }
}
