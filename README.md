# Quick Extension Toggle (Firefox)

Extensão minimalista em tema escuro para o **Firefox** que lista **todas as extensões instaladas** (ativas e desativadas) em um único menu na barra superior, permitindo ligar e desligar qualquer uma com 1 clique.

---

## Funcionalidades

- **Lista completa (ativas e desativadas):** mostra todas as extensões do navegador com contador `ativas/total` (`tabular-nums`), seções `Fixadas` / `Extensões` e filtro rápido por nome com foco automático ao abrir o popup.
- **Ligar / desligar em 1 clique:** clique no switch ou na própria linha da extensão para alternar o estado imediatamente.
- **Grupos personalizáveis (`+ Grupo`):** crie, **edite** (ícone de lápis) e remova perfis/grupos (ex.: *Roll20*, *UTI*, *Estudo*) para ativar ou desativar o conjunto inteiro com um único clique. No editor, `Enter` salva e `Esc` fecha.
- **Fixar favoritas (alfinete) + `Desligar todas` + `Restaurar (N)`:** extensões fixadas ficam sempre no topo e são **protegidas** ao clicar em **Desligar todas**. O botão fica desabilitado quando não há nada para desligar, e após desligar aparece **Restaurar (N)** para religar exatamente as que estavam ativas antes.
- **Respeito a extensões gerenciadas (`mayDisable`):** extensões bloqueadas pelo navegador aparecem como `Ativa · gerenciada` / `Inativa · gerenciada`, com switch desabilitado e ignoradas por `Desligar todas` e toggles de grupo.
- **Limpeza automática de IDs órfãos:** remove automaticamente IDs de extensões desinstaladas de `pinnedIds`, `groups` e `lastDisabledIds` (e remove grupos que ficarem vazios).
- **Fallback automático de ícones:** quando o Firefox bloqueia o acesso ao ícone (`moz-extension://`) de outra extensão, gera automaticamente um ícone limpo com a inicial do nome.
- **Aviso amigável de política:** se a política corporativa do Firefox (`policies.json`) não estiver ativa (por exemplo, após uma atualização do Flatpak), exibe uma orientação clara com botões para **copiar o comando de reparo** e **copiar `about:policies`**.
- **Atalho nativo no rodapé:** lembrete `Gerenciador nativo: Ctrl+Shift+A` (já que o Firefox bloqueia `browser.tabs.create()` para páginas `about:*`).

---

## Por que o Firefox exige `policies.json`?

No Firefox atual, a API `browser.management.setEnabled()` é bloqueada por segurança para extensões comuns (mesmo as da loja oficial) — ela só funciona para **temas** ou para **extensões instaladas via política (`enterprise policy`)**.

Por isso, para que o botão de ligar/desligar funcione, a extensão precisa ser:
1. **Assinada** no portal de desenvolvedores da Mozilla como **não listada** (*Self-distributed / On your own*).
2. Registrada no arquivo **`policies.json`** do Firefox apontando para o `.xpi` assinado.

---

## Passo a passo para empacotar, assinar e instalar

### 1. Empacotar a extensão (`.zip`)

Na raiz deste repositório, gere o `.zip` contendo apenas os 5 arquivos da extensão (com `manifest.json` na raiz do zip):

```bash
mkdir -p dist
zip -r dist/quick-ext-toggle.zip manifest.json icon.svg popup.html popup.css popup.js
```

### 2. Assinar no portal da Mozilla (grátis, não listado)

1. Acesse [addons.mozilla.org/developers/addon/submit/distribution](https://addons.mozilla.org/developers/addon/submit/distribution) e faça login com sua Conta Mozilla.
2. Escolha **On your own** (distribuição própria / não listada) e clique em **Continue**.
3. Envie o arquivo `dist/quick-ext-toggle.zip`.
4. Quando perguntar se há código-fonte compilado/minificado, selecione **No**.
5. Aguarde a aprovação e baixe o arquivo **`.xpi` assinado** na página da versão (seção **Files**) — certifique-se de que é o `.xpi` (com `META-INF/`), não o `.zip`.

### 3. Configurar o `policies.json`

Salve o `.xpi` assinado em `dist/quick-ext-toggle@gustavogr.local.xpi` (já ignorado pelo `.gitignore`) e aponte o `policies.json` para esse caminho acessível pelo Firefox (espaços na URL `file://` devem ser codificados como `%20`):

```json
{
  "policies": {
    "ExtensionSettings": {
      "quick-ext-toggle@gustavogr.local": {
        "installation_mode": "force_installed",
        "install_url": "file:///home/SEU_USUARIO/CAMINHO_DO_PROJETO/dist/quick-ext-toggle@gustavogr.local.xpi"
      }
    }
  }
}
```

#### No Firefox tradicional (RPM / DEB / pacote do sistema)
Copie o arquivo para `/etc/firefox/policies/policies.json`:

```bash
sudo mkdir -p /etc/firefox/policies
sudo cp policies.json /etc/firefox/policies/policies.json
```

#### No Firefox Flatpak (`org.mozilla.firefox`)
Como o Flatpak reserva `/etc` e não compartilha `/etc/firefox/policies` com o sandbox, o arquivo deve ser copiado para o diretório `distribution/` do Flatpak (e o Flatpak precisa ter permissão de leitura na pasta do projeto):

```bash
sudo cp policies.json /var/lib/flatpak/app/org.mozilla.firefox/current/active/files/lib/firefox/distribution/policies.json
```

> **Dica (manter após atualizações do Flatpak):** crie um watcher `systemd` (`firefox-policy-sync.service` + `firefox-policy-sync.path`) monitorando `/var/lib/flatpak/app/org.mozilla.firefox/current` para copiar automaticamente `/etc/firefox/policies/policies.json` para a pasta `distribution/` sempre que o Firefox Flatpak atualizar.

### 4. Reiniciar o Firefox e fixar o ícone

1. Reinicie o Firefox (no Flatpak: `flatpak kill org.mozilla.firefox` e abra novamente).
2. Abra `about:policies` para confirmar que `ExtensionSettings` está ativo.
3. Clique com o botão direito no ícone da **Quick Extension Toggle** no menu de extensões e selecione **Fixar na barra de ferramentas**.

---

## Desenvolvimento e testes locais

Para testar alterações visuais rapidamente sem precisar assinar a cada mudança:
1. Abra `about:debugging#/runtime/this-firefox`.
2. Clique em **Carregar extensão temporária...** e selecione `manifest.json` direto da pasta do projeto (no Firefox Flatpak, garanta que o sandbox tem permissão de leitura para a pasta).
3. Após editar os arquivos, clique em **Recarregar** na mesma tela.

> *Obs.: no modo temporário, a interface (grupos, fixar, filtros e ícones) pode ser testada livremente, mas o `setEnabled()` exigirá o `.xpi` assinado instalado via `policies.json`.*

---

## Estrutura do projeto

- `manifest.json` — Manifesto WebExtension (Manifest V2, permissões `management` e `storage`, `data_collection_permissions: none`).
- `popup.html` / `popup.css` / `popup.js` — Interface em tema grafite/laranja e lógica completa do menu popup.
- `icon.svg` — Ícone vetorial da extensão.
- `policies.json` — Exemplo genérico de configuração da política corporativa do Firefox.
- `.gitignore` — Ignora `*.zip`, `*.xpi` e `.DS_Store`.
- `dist/` *(local, ignorado pelo Git)* — Armazena apenas o `quick-ext-toggle@gustavogr.local.xpi` assinado usado pelo `policies.json`.

---

## Guia rápido para agentes e automação

- **Addon ID:** `quick-ext-toggle@gustavogr.local`
- **Versão atual:** `1.2.0`
- **Repositório:** `https://github.com/XDestek/firefox-ext-toggle` (branch `main`)
- **XPI assinado local (não versionado):** `dist/quick-ext-toggle@gustavogr.local.xpi`
- **Política no Firefox Flatpak:** `/var/lib/flatpak/app/org.mozilla.firefox/current/active/files/lib/firefox/distribution/policies.json`
- **Limitações conhecidas da API do Firefox:**
  - Não é possível abrir o popup de outra extensão nem carregar ícones `moz-extension://` de terceiros (a menos que expostos em `web_accessible_resources`).
  - Não é possível abrir páginas `about:*` (`about:addons`, `about:policies`) via `browser.tabs.create()`.
- **Regra de fluxo:** validar `node --check popup.js`, testar localmente via `about:debugging` direto da pasta do projeto antes de empacotar, manter o GitHub sincronizado e apagar `.zip` temporários após instalar o `.xpi` assinado.
- **Segurança e Addon ID:** **não alterar** o Addon ID `quick-ext-toggle@gustavogr.local` no `manifest.json` ou `policies.json` (ele identifica a extensão assinada na Mozilla e mudá-lo exigiria um novo add-on); ao mesmo tempo, nunca commitar caminhos pessoais (`/home/<usuario>/...`), URLs privadas de revisão/submissão da Mozilla, tokens ou chaves no repositório público.

### Fluxograma de desenvolvimento, teste e deploy

```mermaid
flowchart TD
    A["Editar arquivos no projeto"] --> B["Validar sintaxe (node --check popup.js)"]
    B --> C["Testar no Firefox (about:debugging direto do projeto)"]
    C -->|"Ajustes necessários"| A
    C -->|"Aprovado"| D["Atualizar versão no manifest.json e README.md"]
    D --> E["Commit e git push (main)"]
    E --> F["Gerar dist/quick-ext-toggle-<versao>.zip (5 arquivos)"]
    F --> G["Enviar no portal da Mozilla (On your own)"]
    G --> H["Aguardar aprovação e baixar .xpi assinado (não .zip)"]
    H --> I["Conferir META-INF/ e manifest.json no .xpi"]
    I --> J["Substituir dist/quick-ext-toggle@gustavogr.local.xpi"]
    J --> K["Apagar .zip/.xpi temporários em Downloads e dist/"]
    K --> L["Reiniciar Firefox para carregar a nova versão"]
```

### Fluxograma da arquitetura (`popup.js`)

```mermaid
flowchart TD
    Init["init(): loadState() + management.getAll()"] --> Prune["pruneOrphanedIds(): limpa IDs removidos"]
    Prune --> Sort["sortExtensions(): fixadas > ativas > A-Z"]
    Sort --> Render["renderGroups() + renderList() + searchEl.focus()"]
    Render -->|"Contagem e botões"| UIState["updateExtCount() + updateToolbarActions()"]
    Render -->|"Busca digitada"| Filter["Filtra por nome"]
    Filter --> Render
    Render -->|"Clique no alfinete"| Pin["Atualiza pinnedIds no storage"]
    Pin --> Sort
    Render -->|"+ Grupo / ícone editar"| Editor["openGroupEditor(group?): Enter salva, Esc fecha"]
    Editor --> SaveGroup["Salva ou atualiza em groups"]
    SaveGroup --> Render
    Render -->|"Switch, linha ou Grupo"| Toggle["setEnabled() se mayDisable !== false"]
    Render -->|"Desligar todas"| DisableAll["Desliga não fixadas e salva lastDisabledIds"]
    DisableAll -->|"Exibe Restaurar (N)"| Restore["Religa lastDisabledIds"]
    Toggle -->|"Erro de enterprise policy"| PolicyErr["Exibe aviso + copiar POLICY_REPAIR_CMD + copiar about:policies"]
    DisableAll -->|"Erro de enterprise policy"| PolicyErr
    Restore -->|"Erro de enterprise policy"| PolicyErr
```
