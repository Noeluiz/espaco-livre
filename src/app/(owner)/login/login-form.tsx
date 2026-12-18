'use client';

import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Input, Label } from '@/components/ui/form';

const messages: Record<number, string> = {
  400: 'Confira o formato do e-mail e da senha.',
  401: 'E-mail ou senha inválidos.',
  403: 'Esta origem não está autorizada. Abra o login pelo endereço oficial do EspaçoLivre.',
  429: 'Muitas tentativas de acesso. Aguarde um minuto e tente novamente.',
};

// Os controles só podem enviar dados depois que o React assumir o formulário.
const subscribe = () => () => {};

export function LoginForm() {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const disabled = !hydrated || pending;

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;

    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError('');

    try {
      const response = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fields.get('email'),
          password: fields.get('password'),
        }),
      });
      if (response.ok) {
        window.location.replace('/admin');
        return;
      }
      setError(
        messages[response.status] ??
          'Não foi possível entrar agora. Tente novamente.',
      );
    } catch {
      setError('Não foi possível entrar agora. Tente novamente.');
    }
    setPending(false);
  }

  return (
    <form method="post" onSubmit={signIn} className="grid gap-4">
      <noscript>
        <p className="text-sm text-ui-muted">
          Ative o JavaScript para entrar na área do proprietário.
        </p>
      </noscript>
      {error && (
        <Alert tone="danger" title="Acesso não concluído" announce>
          {error}
        </Alert>
      )}
      <div className="grid gap-2">
        <Label htmlFor="owner-email">E-mail</Label>
        <Input
          id="owner-email"
          name="email"
          type="email"
          autoComplete="username"
          maxLength={254}
          required
          disabled={disabled}
          placeholder="voce@exemplo.com"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="owner-password">Senha</Label>
        <div className="relative">
          <Input
            id="owner-password"
            name="password"
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            maxLength={128}
            required
            disabled={disabled}
            className="pe-14"
          />
          <IconButton
            label={visible ? 'Ocultar senha' : 'Mostrar senha'}
            icon={visible ? <EyeOff /> : <Eye />}
            size="sm"
            className="absolute end-0.5 top-0.5"
            disabled={disabled}
            onClick={() => setVisible(!visible)}
          />
        </div>
      </div>
      <Button
        type="submit"
        disabled={disabled}
        loading={pending}
        leadingIcon={<ArrowRight />}
        className="mt-1 w-full"
      >
        {pending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  );
}
