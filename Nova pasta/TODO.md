# TODO - Dropdown do Avatar

- [ ] Atualizar `index.html`:
  - [ ] Substituir `toggleHeaderMenu()` por `toggleProfileMenu()` no avatar.
  - [ ] Garantir dropdown com 3 opções: **Editar Perfil**, **Configurações**, **Sair**.
  - [ ] Remover itens extras/duplicados.
  - [ ] Manter “Sair” chamando `handleLogout()`.

- [ ] Atualizar `js/app.js`:
  - [ ] Criar `toggleProfileMenu()` para alternar visibilidade do `#profile-dropdown`.
  - [ ] Ajustar fechamento para não conflitar com `closeDropdowns()`.

- [ ] Validar manualmente:
  - [ ] Clique no avatar abre/fecha.
  - [ ] Clique fora fecha.
  - [ ] Botão Sair chama `handleLogout()`.

