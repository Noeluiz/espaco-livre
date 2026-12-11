import { config } from 'zod/v4/core';

// O navegador usa o validador interpretado sob a CSP de produção.
if (typeof window !== 'undefined') config({ jitless: true });
