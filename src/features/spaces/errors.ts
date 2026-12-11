import type { SpaceErrors } from './schema';

export class SpaceIssue extends Error {
  constructor(
    readonly status: 400 | 404 | 409 | 413,
    message: string,
    readonly fields?: SpaceErrors,
  ) {
    super(message);
  }
}
