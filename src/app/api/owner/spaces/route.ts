import { writeSpace } from '@/features/spaces/http';

export function POST(request: Request) {
  return writeSpace(request, null);
}
