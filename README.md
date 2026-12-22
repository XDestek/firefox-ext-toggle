# Quick Extension Toggle (Firefox)

Extensão minimalista (Manifest V2, tema grafite/laranja) para listar todas as extensões do Firefox e alternar estado em 1 clique, com grupos, fixadas, `Desligar todas` / `Restaurar (N)`, filtro rápido e respeito a extensões gerenciadas (`mayDisable`).

- **Repositório:** `XDestek/firefox-ext-toggle` (`main`)
- **Addon ID:** `quick-ext-toggle@gustavogr.local` (v`1.2.0`)

## Fluxograma de Desenvolvimento e Release

```mermaid
flowchart TD
    A["Editar arquivos da extensão"] --> B["Validar: node --check popup.js"]
    B --> C["Testar via about:debugging (manifest.json)"]
    C -- "Ajustes" --> A
    C -- "OK" --> D["Atualizar versão em manifest.json e README.md"]
    D --> E["git commit + git push origin main"]
    E --> F["Empacotar dist/quick-ext-toggle.zip (5 arquivos)"]
    F --> G["Assinar na Mozilla (On your own) → baixar .xpi"]
    G --> H["Substituir dist/quick-ext-toggle@gustavogr.local.xpi<br/>e remover .zip temporário"]
    H --> I["Reiniciar Firefox para carregar nova versão"]
```

## Estrutura

- `manifest.json` — Manifesto V2 (permissões `management`, `storage`; não alterar o Addon ID).
- `popup.html`, `popup.css`, `popup.js` — Interface do popup, grupos, fixados, filtro, fallback de ícones e aviso de `policies.json`.
- `icon.svg` — Ícone vetorial.
- `policies.json` — Modelo da política corporativa do Firefox.
- `dist/` *(ignorado pelo Git)* — Armazena o `.xpi` assinado usado pelo `policies.json`.

## Por que exige `policies.json`?

No Firefox, `browser.management.setEnabled()` só é permitida para extensões instaladas via **enterprise policy** (`policies.json`) com **`.xpi` assinado** (não listado / *On your own* no portal da Mozilla). No modo temporário (`about:debugging`), a UI funciona normalmente, mas o toggle de estado exige o `.xpi` assinado via política.

## Empacotar, Assinar e Instalar

### 1. Gerar o `.zip` e assinar na Mozilla

```bash
mkdir -p dist
zip -r dist/quick-ext-toggle.zip manifest.json icon.svg popup.html popup.css popup.js
```

1. Envie `dist/quick-ext-toggle.zip` em [addons.mozilla.org/developers/addon/submit/distribution](https://addons.mozilla.org/developers/addon/submit/distribution) escolhendo **On your own** (código compilado: **No**).
2. Baixe o **`.xpi` assinado** (com `META-INF/`) e salve como `dist/quick-ext-toggle@gustavogr.local.xpi`.

### 2. Aplicar `policies.json`

Aponte `install_url` em `policies.json` para o caminho absoluto do `.xpi` (codificando espaços como `%20`):

- **Firefox tradicional (RPM/DEB):**
  ```bash
  sudo mkdir -p /etc/firefox/policies
  sudo cp policies.json /etc/firefox/policies/policies.json
  ```
- **Firefox Flatpak (`org.mozilla.firefox`):**
  ```bash
  sudo cp policies.json /var/lib/flatpak/app/org.mozilla.firefox/current/active/files/lib/firefox/distribution/policies.json
  ```
  *(Dica: um path unit `systemd` monitorando `/var/lib/flatpak/app/org.mozilla.firefox/current` reaplica automaticamente após atualizações do Flatpak.)*

### 3. Recarregar

Reinicie o Firefox (`flatpak kill org.mozilla.firefox` no Flatpak), valide `ExtensionSettings` em `about:policies` e fixe o ícone na barra de ferramentas.
