# Quick Extension Toggle (Firefox)

Extensão minimalista em tema escuro para o **Firefox** que lista **todas as extensões instaladas** (ativas e desativadas) em um único menu na barra superior, permitindo ligar e desligar qualquer uma com 1 clique.

---

## Funcionalidades

- **Lista completa (ativas e desativadas):** mostra todas as extensões do navegador em um só popup, com filtro rápido por nome.
- **Ligar / desligar em 1 clique:** clique no switch ou na própria linha da extensão para alternar o estado imediatamente.
- **Grupos personalizáveis (`+ Grupo`):** crie perfis/grupos (ex.: *Roll20*, *UTI*, *Estudo*) selecionando quais extensões pertencem a cada grupo e ative ou desative o conjunto inteiro com um único clique.
- **Fixar favoritas (alfinete) + `Desligar todas`:** extensões fixadas ficam sempre no topo da lista e são **protegidas** quando você clica em **Desligar todas**.
- **Fallback automático de ícones:** quando o Firefox bloqueia o acesso ao ícone (`moz-extension://`) de outra extensão, gera automaticamente um ícone limpo com a inicial do nome.
- **Aviso amigável de política:** se a política corporativa do Firefox (`policies.json`) não estiver ativa (por exemplo, após uma atualização do Flatpak), exibe uma orientação clara com botão para copiar o comando de reparo e abrir `about:policies`.

---

## Por que o Firefox exige `policies.json`?

No Firefox atual, a API `browser.management.setEnabled()` é bloqueada por segurança para extensões comuns (mesmo as da loja oficial) — ela só funciona para **temas** ou para **extensões instaladas via política (`enterprise policy`)**.

Por isso, para que o botão de ligar/desligar funcione, a extensão precisa ser:
1. **Assinada** no portal de desenvolvedores da Mozilla como **não listada** (*Self-distributed / On your own*).
2. Registrada no arquivo **`policies.json`** do Firefox apontando para o `.xpi` assinado.

---

## Passo a passo para empacotar, assinar e instalar

### 1. Empacotar a extensão (`.zip`)

Na raiz deste repositório, gere o `.zip` contendo os arquivos da extensão (com `manifest.json` na raiz do zip):

```bash
zip -r quick-ext-toggle.zip manifest.json icon.svg popup.html popup.css popup.js
```

### 2. Assinar no portal da Mozilla (grátis, não listado)

1. Acesse [addons.mozilla.org/developers/addon/submit/distribution](https://addons.mozilla.org/developers/addon/submit/distribution) e faça login com sua Conta Mozilla.
2. Escolha **On your own** (distribuição própria / não listada) e clique em **Continue**.
3. Envie o arquivo `quick-ext-toggle.zip`.
4. Quando perguntar se há código-fonte compilado/minificado, selecione **No**.
5. Aguarde a aprovação automática e baixe o arquivo `.xpi` assinado na página da versão (seção **Files**).

### 3. Configurar o `policies.json`

Salve o `.xpi` assinado em um local fixo acessível pelo Firefox (no exemplo abaixo, `~/Downloads/firefox-ext-toggle/quick-ext-toggle@gustavogr.local.xpi`) e crie o `policies.json`:

```json
{
  "policies": {
    "ExtensionSettings": {
      "quick-ext-toggle@gustavogr.local": {
        "installation_mode": "force_installed",
        "install_url": "file:///home/SEU_USUARIO/Downloads/firefox-ext-toggle/quick-ext-toggle@gustavogr.local.xpi"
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
Como o Flatpak reserva `/etc` e não compartilha `/etc/firefox/policies` com o sandbox, o arquivo deve ser copiado para o diretório `distribution/` do Flatpak:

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
2. Clique em **Carregar extensão temporária...** e selecione `manifest.json` (no Firefox Flatpak, mantenha a pasta em um diretório acessível pelo sandbox, como `~/Downloads`).
3. Após editar os arquivos, clique em **Recarregar** na mesma tela.

> *Obs.: no modo temporário, a interface (grupos, fixar, filtros e ícones) pode ser testada livremente, mas o `setEnabled()` exigirá o `.xpi` assinado instalado via `policies.json`.*

---

## Estrutura do projeto

- `manifest.json` — Manifesto WebExtension (Manifest V2, permissões `management` e `storage`, `data_collection_permissions: none`).
- `popup.html` / `popup.css` / `popup.js` — Interface e lógica do menu popup.
- `icon.svg` — Ícone vetorial da extensão.
- `policies.json` — Exemplo de configuração da política corporativa do Firefox.

---

## Guia rápido para agentes e automação

- **Addon ID:** `quick-ext-toggle@gustavogr.local`
- **Versão atual no código:** `1.1.0`
- **Repositório:** `https://github.com/XDestek/firefox-ext-toggle` (branch `main`)
- **Pasta acessível pelo sandbox (Flatpak):** `~/Downloads/firefox-ext-toggle/`
- **Política no Firefox Flatpak:** `/var/lib/flatpak/app/org.mozilla.firefox/current/active/files/lib/firefox/distribution/policies.json`
- **Regra de fluxo:** sempre copiar e testar localmente em `~/Downloads/firefox-ext-toggle/` (`about:debugging`) **antes** de empacotar e enviar nova versão ao portal da Mozilla, e manter o repositório GitHub sincronizado.
- **Segurança e Addon ID:** **não alterar** o Addon ID `quick-ext-toggle@gustavogr.local` no `manifest.json` ou `policies.json` (ele identifica a extensão assinada na Mozilla e mudá-lo exigiria um novo add-on); ao mesmo tempo, nunca commitar caminhos pessoais (`/home/<usuario>/...`), URLs privadas de revisão/submissão da Mozilla, tokens ou chaves no repositório público.

### Fluxograma de desenvolvimento, teste e deploy

```mermaid
flowchart TD
    A["Editar arquivos no workspace"] --> B["Copiar para ~/Downloads/firefox-ext-toggle/"]
    B --> C["Testar no Firefox Flatpak (about:debugging)"]
    C -->|"Ajustes necessários"| A
    C -->|"Aprovado nos testes locais"| D["Atualizar versão no manifest.json e README.md"]
    D --> E["Gerar quick-ext-toggle.zip na raiz"]
    E --> F["Submeter no portal da Mozilla (On your own)"]
    F --> G["Baixar .xpi assinado da versão"]
    G --> H["Salvar como ~/Downloads/firefox-ext-toggle/quick-ext-toggle@gustavogr.local.xpi"]
    H --> I["Reiniciar Firefox (flatpak kill org.mozilla.firefox)"]
    I --> J["Commit e push para GitHub (main)"]
```

### Fluxograma da arquitetura (`popup.js`)

```mermaid
flowchart TD
    Init["init(): carrega storage.local (pinnedIds, groups) + management.getAll()"] --> Sort["sortExtensions(): fixadas > ativas > ordem alfabética"]
    Sort --> Render["renderGroups() + renderList()"]
    Render -->|"Busca digitada"| Filter["Filtra por nome"]
    Filter --> Render
    Render -->|"Clique no alfinete"| Pin["Atualiza pinnedIds no storage"]
    Pin --> Sort
    Render -->|"Clique em + Grupo"| Editor["Abre #group-editor e salva em groups"]
    Editor --> Render
    Render -->|"Switch, linha, Grupo ou Desligar todas"| Toggle["browser.management.setEnabled(id, nextState)"]
    Toggle -->|"Sucesso"| Init
    Toggle -->|"Erro de enterprise policy"| PolicyErr["Exibe aviso + copiar POLICY_REPAIR_CMD + abrir about:policies"]
```
