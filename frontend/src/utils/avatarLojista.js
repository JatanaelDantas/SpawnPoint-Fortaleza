
import { useEffect, useState } from 'react';

export function chaveAvatarLojista(user) {
  const identificador = user?.id != null
    ? String(user.id)
    : user?.email?.trim().toLowerCase();

  return identificador
    ? `spawnpoint_lojista_${identificador}_avatar`
    : '';
}

export function useAvatarLojista(user) {
  const chave = chaveAvatarLojista(user);
  const [foto, setFoto] = useState('');

  useEffect(() => {
    const atualizar = () => {
      try {
        setFoto(chave ? localStorage.getItem(chave) || '' : '');
      } catch {
        setFoto('');
      }
    };

    const aoStorage = (evento) => {
      if (!evento.key || evento.key === chave) {
        atualizar();
      }
    };

    atualizar();

    window.addEventListener('storage', aoStorage);
    window.addEventListener(
      'spawnpoint:lojista-avatar-atualizado',
      atualizar
    );

    return () => {
      window.removeEventListener('storage', aoStorage);
      window.removeEventListener(
        'spawnpoint:lojista-avatar-atualizado',
        atualizar
      );
    };
  }, [chave]);

  return { foto, chave };
}
