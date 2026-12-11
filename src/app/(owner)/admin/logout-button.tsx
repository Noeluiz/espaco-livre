'use client';

import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function logout() {
    setPending(true);
    setError(false);
    try {
      const result = await fetch('/api/auth/sign-out', { method: 'POST' });
      if (result.ok) {
        window.location.replace('/login');
        return;
      }
    } catch {
      // A mensagem abaixo também cobre falhas de rede.
    }
    setError(true);
    setPending(false);
  }

  return (
    <div className="text-end">
      <Button
        variant="outline"
        size="sm"
        leadingIcon={<LogOut />}
        loading={pending}
        onClick={logout}
      >
        {pending ? 'Saindo…' : 'Sair'}
      </Button>
      {error && (
        <p role="alert" className="mt-1 max-w-40 text-xs text-ui-danger">
          Não foi possível sair. Tente novamente.
        </p>
      )}
    </div>
  );
}
