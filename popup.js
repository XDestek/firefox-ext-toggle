const listEl = document.getElementById("list");
const searchEl = document.getElementById("search");
const groupsBarEl = document.getElementById("groups-bar");
const newGroupBtn = document.getElementById("new-group-btn");
const disableAllBtn = document.getElementById("disable-all-btn");
const groupEditorEl = document.getElementById("group-editor");
const groupNameInput = document.getElementById("group-name-input");
const groupExtPickerEl = document.getElementById("group-ext-picker");
const cancelGroupBtn = document.getElementById("cancel-group-btn");
const saveGroupBtn = document.getElementById("save-group-btn");
const openAddonsBtn = document.getElementById("open-addons");

let allExtensions = [];
let pinnedIds = new Set();
let groups = []; // [{ id, name, extIds: [] }]

function makeFallbackIcon(name) {
  const letter = (name || "?").trim().charAt(0).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#42414d"/><text x="12" y="16" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="600" fill="#fbfbfe">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getBestIcon(icons, name) {
  if (!icons || icons.length === 0) return makeFallbackIcon(name);
  const sorted = [...icons].sort((a, b) => b.size - a.size);
  return sorted[0].url;
}

function makePinSvg(filled) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", filled ? "currentColor" : "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a1 1 0 0 1 1-1h1V3H7v2h1a1 1 0 0 1 1 1z");
  svg.appendChild(path);
  return svg;
}

const POLICY_REPAIR_CMD =
  "sudo cp -f /etc/firefox/policies/policies.json /var/lib/flatpak/app/org.mozilla.firefox/current/active/files/lib/firefox/distribution/policies.json && flatpak kill org.mozilla.firefox";

function showError(msg) {
  let errEl = document.getElementById("error-msg");
  if (!errEl) {
    errEl = document.createElement("div");
    errEl.id = "error-msg";
    errEl.className = "error-msg";
    document.body.insertBefore(errEl, document.querySelector(".footer"));
  }
  errEl.replaceChildren();

  if (typeof msg === "string" && msg.toLowerCase().includes("enterprise policy")) {
    const text = document.createElement("div");
    text.textContent =
      "Política do Firefox desativada. Para ligar/desligar extensões, o Firefox exige a instalação via policies.json (no Flatpak, uma atualização pode ter removido o arquivo).";

    const actions = document.createElement("div");
    actions.className = "error-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "error-btn";
    copyBtn.textContent = "Copiar comando de reparo";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(POLICY_REPAIR_CMD);
        copyBtn.textContent = "Copiado!";
        setTimeout(() => {
          copyBtn.textContent = "Copiar comando de reparo";
        }, 1800);
      } catch {
        copyBtn.textContent = "Erro ao copiar";
      }
    });

    const policiesBtn = document.createElement("button");
    policiesBtn.type = "button";
    policiesBtn.className = "error-btn";
    policiesBtn.textContent = "Abrir about:policies";
    policiesBtn.addEventListener("click", async () => {
      await browser.tabs.create({ url: "about:policies" });
      window.close();
    });

    actions.append(copyBtn, policiesBtn);
    errEl.append(text, actions);
    return;
  }

  errEl.textContent = msg;
}

function clearError() {
  const errEl = document.getElementById("error-msg");
  if (errEl) errEl.remove();
}

async function saveState() {
  await browser.storage.local.set({
    pinnedIds: Array.from(pinnedIds),
    groups,
  });
}

async function loadState() {
  const data = await browser.storage.local.get({ pinnedIds: [], groups: [] });
  pinnedIds = new Set(Array.isArray(data.pinnedIds) ? data.pinnedIds : []);
  groups = Array.isArray(data.groups) ? data.groups : [];
}

function sortExtensions() {
  allExtensions.sort((a, b) => {
    const aPin = pinnedIds.has(a.id);
    const bPin = pinnedIds.has(b.id);
    if (aPin !== bPin) return aPin ? -1 : 1;
    if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
    return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
  });
}

function isGroupFullyEnabled(group) {
  const members = allExtensions.filter((e) => group.extIds.includes(e.id));
  return members.length > 0 && members.every((e) => e.enabled);
}

async function toggleGroup(group) {
  clearError();
  const members = allExtensions.filter((e) => group.extIds.includes(e.id));
  if (members.length === 0) return;

  const targetState = !isGroupFullyEnabled(group);
  for (const ext of members) {
    if (ext.enabled === targetState) continue;
    try {
      await browser.management.setEnabled(ext.id, targetState);
      ext.enabled = targetState;
    } catch (err) {
      showError(`Erro (${ext.name}): ${err?.message || err}`);
    }
  }
  sortExtensions();
  renderGroups();
  renderList(searchEl.value);
}

function renderGroups() {
  groupsBarEl.replaceChildren();

  for (const group of groups) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `chip chip-group${isGroupFullyEnabled(group) ? " active" : ""}`;
    chip.title = "Clique para ativar/desativar este grupo";

    const label = document.createElement("span");
    label.textContent = group.name;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "chip-del";
    del.textContent = "×";
    del.title = "Remover grupo";
    del.addEventListener("click", async (e) => {
      e.stopPropagation();
      groups = groups.filter((g) => g.id !== group.id);
      await saveState();
      renderGroups();
    });

    chip.addEventListener("click", () => toggleGroup(group));
    chip.append(label, del);
    groupsBarEl.appendChild(chip);
  }
}

function openGroupEditor() {
  groupNameInput.value = "";
  groupExtPickerEl.replaceChildren();

  const sortedByName = [...allExtensions].sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
  );

  for (const ext of sortedByName) {
    const label = document.createElement("label");
    label.className = "picker-item";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.value = ext.id;
    cb.checked = ext.enabled;

    const text = document.createElement("span");
    text.textContent = ext.name;

    label.append(cb, text);
    groupExtPickerEl.appendChild(label);
  }

  groupEditorEl.classList.remove("hidden");
  groupNameInput.focus();
}

function closeGroupEditor() {
  groupEditorEl.classList.add("hidden");
}

function renderList(filter = "") {
  const query = filter.trim().toLowerCase();
  const filtered = allExtensions.filter((ext) =>
    ext.name.toLowerCase().includes(query)
  );

  listEl.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Nenhuma extensão encontrada.";
    listEl.appendChild(empty);
    return;
  }

  for (const ext of filtered) {
    const isPinned = pinnedIds.has(ext.id);
    const row = document.createElement("div");
    row.className = `item${ext.enabled ? "" : " disabled"}`;

    const img = document.createElement("img");
    img.className = "icon";
    img.alt = "";
    img.addEventListener("error", () => {
      img.src = makeFallbackIcon(ext.name);
    }, { once: true });
    img.src = getBestIcon(ext.icons, ext.name);

    const info = document.createElement("div");
    info.className = "info";

    const name = document.createElement("div");
    name.className = "name";
    name.textContent = ext.name;

    const status = document.createElement("div");
    status.className = "status";
    status.textContent = ext.enabled
      ? (isPinned ? "Ativada · Fixada" : "Ativada")
      : (isPinned ? "Desativada · Fixada" : "Desativada");

    info.append(name, status);

    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = `pin-btn${isPinned ? " pinned" : ""}`;
    pinBtn.title = isPinned
      ? "Desafixar (permite desligar em 'Desligar todas')"
      : "Fixar (protege de 'Desligar todas')";
    pinBtn.appendChild(makePinSvg(isPinned));
    pinBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (pinnedIds.has(ext.id)) pinnedIds.delete(ext.id);
      else pinnedIds.add(ext.id);
      await saveState();
      sortExtensions();
      renderList(searchEl.value);
    });

    const switchWrap = document.createElement("span");
    switchWrap.className = "switch";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = ext.enabled;
    checkbox.setAttribute("aria-label", ext.name);

    const slider = document.createElement("span");
    slider.className = "slider";

    const toggleExtension = async (nextState) => {
      clearError();
      checkbox.disabled = true;
      try {
        await browser.management.setEnabled(ext.id, nextState);
        ext.enabled = nextState;
        checkbox.checked = nextState;
        row.classList.toggle("disabled", !nextState);
        const nowPinned = pinnedIds.has(ext.id);
        status.textContent = nextState
          ? (nowPinned ? "Ativada · Fixada" : "Ativada")
          : (nowPinned ? "Desativada · Fixada" : "Desativada");
        renderGroups();
      } catch (err) {
        checkbox.checked = ext.enabled;
        showError(`Erro (${ext.name}): ${err?.message || err}`);
      } finally {
        checkbox.disabled = false;
      }
    };

    checkbox.addEventListener("change", () => {
      toggleExtension(checkbox.checked);
    });

    row.addEventListener("click", (e) => {
      if (e.target === checkbox || pinBtn.contains(e.target)) return;
      if (checkbox.disabled) return;
      toggleExtension(!ext.enabled);
    });

    switchWrap.append(checkbox, slider);
    row.append(img, info, pinBtn, switchWrap);
    listEl.appendChild(row);
  }
}

newGroupBtn.addEventListener("click", () => {
  if (groupEditorEl.classList.contains("hidden")) openGroupEditor();
  else closeGroupEditor();
});

cancelGroupBtn.addEventListener("click", closeGroupEditor);

saveGroupBtn.addEventListener("click", async () => {
  const name = groupNameInput.value.trim();
  const checked = Array.from(
    groupExtPickerEl.querySelectorAll("input[type='checkbox']:checked")
  ).map((el) => el.value);

  if (!name) {
    showError("Digite um nome para o grupo.");
    groupNameInput.focus();
    return;
  }
  if (checked.length === 0) {
    showError("Selecione pelo menos uma extensão para o grupo.");
    return;
  }

  clearError();
  groups.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    extIds: checked,
  });
  await saveState();
  closeGroupEditor();
  renderGroups();
});

disableAllBtn.addEventListener("click", async () => {
  clearError();
  const toDisable = allExtensions.filter(
    (ext) => ext.enabled && !pinnedIds.has(ext.id)
  );
  for (const ext of toDisable) {
    try {
      await browser.management.setEnabled(ext.id, false);
      ext.enabled = false;
    } catch (err) {
      showError(`Erro (${ext.name}): ${err?.message || err}`);
    }
  }
  sortExtensions();
  renderGroups();
  renderList(searchEl.value);
});

searchEl.addEventListener("input", () => renderList(searchEl.value));

openAddonsBtn.addEventListener("click", async () => {
  await browser.tabs.create({ url: "about:addons" });
  window.close();
});

async function init() {
  try {
    await loadState();
    const self = await browser.management.getSelf();
    const items = await browser.management.getAll();

    allExtensions = items.filter(
      (item) => item.type === "extension" && item.id !== self.id
    );

    sortExtensions();
    renderGroups();
    renderList();
  } catch (err) {
    showError(`Erro ao carregar: ${err?.message || err}`);
  }
}

init();
