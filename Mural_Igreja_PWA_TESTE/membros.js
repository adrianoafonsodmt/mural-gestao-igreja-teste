const CHAVE_MEMBROS_PADRAO =
  (typeof K !== "undefined" && K && K.membros) ? K.membros : "ig_membros_cadastro";

const CHAVE_CARGOS_PADRAO =
  (typeof K !== "undefined" && K && K.membrosCargos) ? K.membrosCargos : "ig_membros_cargos";

const CHAVE_SETORES_PADRAO =
  (typeof K !== "undefined" && K && K.membrosSetores) ? K.membrosSetores : "ig_membros_setores";

const CARGOS_INICIAIS_PADRAO = ["Pastor", "Cooperador", "Diácono", "Membro"];
const SETORES_INICIAIS_PADRAO = ["Louvor", "Recepção", "Jovens", "Infantil"];

let ESTADO_MEMBROS = {
  editandoId: null,
  filtroBusca: ""
};

function escMembro(t) {
  if (typeof esc === "function") {
    try {
      return esc(t);
    } catch (e) {}
  }
  return String(t ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function mascararTelefoneMembro(valor) {
  let d = String(valor || "").replace(/\D/g, "").slice(0, 11);
  if (!d) return "";

  if (d.length <= 2) {
    return `(${d}`;
  }
  if (d.length <= 6) {
    return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  }
  if (d.length <= 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}`;
}

function mascararDataMembro(valor) {
  let d = String(valor || "").replace(/\D/g, "").slice(0, 8);
  if (!d) return "";

  let dia = d.slice(0, 2);
  if (dia.length === 2) {
    const nDia = parseInt(dia, 10);
    if (nDia < 1) dia = "01";
    else if (nDia > 31) dia = "31";
  }

  let mes = d.slice(2, 4);
  if (mes.length === 2) {
    const nMes = parseInt(mes, 10);
    if (nMes < 1) mes = "01";
    else if (nMes > 12) mes = "12";
  }

  const ano = d.slice(4, 8);

  if (d.length <= 2) return dia;
  if (d.length <= 4) return `${dia}/${mes}`;
  return `${dia}/${mes}/${ano}`;
}

function aplicarMascaraTelefoneInputMembro(el) {
  if (!el) return;
  const formatado = mascararTelefoneMembro(el.value);
  if (el.value !== formatado) {
    el.value = formatado;
  }
}

function aplicarMascaraDataInputMembro(el) {
  if (!el) return;
  const formatado = mascararDataMembro(el.value);
  if (el.value !== formatado) {
    el.value = formatado;
  }
}

function lerMembroSafe(chave, padrao) {
  if (!chave) return padrao;
  if (typeof ler === "function") {
    try {
      const v = ler(chave, padrao);
      return v !== undefined ? v : padrao;
    } catch (e) {}
  }
  try {
    const raw = localStorage.getItem(String(chave));
    return raw !== null ? JSON.parse(raw) : padrao;
  } catch (e) {
    return padrao;
  }
}

function salvarMembroSafe(chave, valor) {
  if (!chave) return;
  if (typeof salvar === "function") {
    try {
      salvar(chave, valor);
      return;
    } catch (e) {}
  }
  try {
    localStorage.setItem(String(chave), JSON.stringify(valor));
  } catch (e) {}
}

function uidMembro() {
  if (typeof uid === "function") {
    try {
      return String(uid());
    } catch (e) {}
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function obterUsuarioLogadoMembro() {
  if (typeof sessaoEstaDeslogada === "function" && sessaoEstaDeslogada()) {
    return null;
  }
  let u = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
  if (!u) return null;

  const chaveUsuarios = (typeof K !== "undefined" && K && K.usuarios) ? K.usuarios : "ig_usuarios";
  const listaUsuarios = lerMembroSafe(chaveUsuarios, []);
  if (Array.isArray(listaUsuarios) && listaUsuarios.length) {
    const atualizado = listaUsuarios.find(item =>
      (u.id && String(item.id) === String(u.id)) ||
      (u.usuario && String(item.usuario || "").toLowerCase() === String(u.usuario || "").toLowerCase())
    );
    if (atualizado) u = atualizado;
  }
  return u;
}

function podeVerMembrosLocal() {
  if (typeof usuarioPodeVerMembros === "function") {
    return Boolean(usuarioPodeVerMembros());
  }
  return Boolean(obterUsuarioLogadoMembro());
}

function podeAlterarMembrosLocal() {
  if (typeof usuarioPodeAlterarMembros === "function") {
    return Boolean(usuarioPodeAlterarMembros());
  }
  return false;
}

function normalizarListaOpcoes(lista, padrao) {
  const base = Array.isArray(lista) ? lista : padrao;
  const unicos = [];
  const vistos = new Set();

  for (const item of base) {
    const limpo = String(item || "").trim();
    if (!limpo) continue;
    const chave = limpo.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      unicos.push(limpo);
    }
  }
  return unicos;
}

function obterCargosDisponiveis() {
  const raw = lerMembroSafe(CHAVE_CARGOS_PADRAO, null);
  if (raw === null) {
    salvarMembroSafe(CHAVE_CARGOS_PADRAO, CARGOS_INICIAIS_PADRAO);
    return [...CARGOS_INICIAIS_PADRAO];
  }
  return normalizarListaOpcoes(raw, []);
}

function salvarCargosDisponiveis(lista) {
  salvarMembroSafe(CHAVE_CARGOS_PADRAO, normalizarListaOpcoes(lista, []));
}

function obterSetoresDisponiveis() {
  const raw = lerMembroSafe(CHAVE_SETORES_PADRAO, null);
  if (raw === null) {
    salvarMembroSafe(CHAVE_SETORES_PADRAO, SETORES_INICIAIS_PADRAO);
    return [...SETORES_INICIAIS_PADRAO];
  }
  return normalizarListaOpcoes(raw, []);
}

function salvarSetoresDisponiveis(lista) {
  salvarMembroSafe(CHAVE_SETORES_PADRAO, normalizarListaOpcoes(lista, []));
}

function obterListaMembros() {
  const lista = lerMembroSafe(CHAVE_MEMBROS_PADRAO, []);
  return Array.isArray(lista) ? lista : [];
}

function salvarListaMembros(lista) {
  salvarMembroSafe(CHAVE_MEMBROS_PADRAO, Array.isArray(lista) ? lista : []);
}

function obterSetoresDoMembro(membro) {
  if (!membro) return [];
  if (Array.isArray(membro.setores) && membro.setores.length) {
    return normalizarListaOpcoes(membro.setores, []);
  }
  const setorLegado = String(membro.setor || "").trim();
  return setorLegado ? normalizarListaOpcoes(setorLegado.split(","), []) : [];
}

function obterMembrosPorSetor(setor) {
  const membros = obterListaMembros();
  const alvo = String(setor || "").trim().toLowerCase();
  if (!alvo) return membros;

  return membros.filter(m =>
    obterSetoresDoMembro(m).some(s => s.toLowerCase() === alvo)
  );
}

function obterTodosSetoresMembros() {
  const setoresBase = obterSetoresDisponiveis();
  const dosMembros = obterListaMembros().flatMap(m => obterSetoresDoMembro(m));
  return normalizarListaOpcoes([...setoresBase, ...dosMembros], []);
}

function obterSalasDisponiveisMembro() {
  if (typeof obterSalasEBD === "function") {
    try {
      const s = obterSalasEBD();
      if (Array.isArray(s) && s.length) return s;
    } catch (e) {}
  }
  const chaveSalas = (typeof K !== "undefined" && K && K.ebdSalas) ? K.ebdSalas : "ig_ebd_salas";
  const lidas = lerMembroSafe(chaveSalas, null);
  if (Array.isArray(lidas) && lidas.length) return lidas;
  return ["Sala de Adultos", "Sala de Jovens", "Sala Infantil"];
}

function obterMembrosEBD(sala) {
  const membros = obterListaMembros();
  const salaAlvo = String(sala || "").trim().toLowerCase();

  return membros.filter(m => {
    if (!m || !m.ebd) return false;
    if (!salaAlvo) return true;
    return String(m.salaEbd || "").trim().toLowerCase() === salaAlvo;
  });
}

Object.assign(window, {
  obterMembrosEBD,
  obterSetoresDoMembro,
  obterMembrosPorSetor,
  obterTodosSetoresMembros,
  mascararTelefoneMembro,
  mascararDataMembro,
  aplicarMascaraTelefoneInputMembro,
  aplicarMascaraDataInputMembro,
  alternarPreferenciasEscalaMembro
});

function obterFuncoesPreferenciaEscalaMembro() {
  try {
    if (typeof obterFuncoesDisponiveisEscala === "function") {
      const lista = obterFuncoesDisponiveisEscala();
      if (Array.isArray(lista) && lista.length) return normalizarListaOpcoes(lista, []);
    }
  } catch (e) {}
  const chave = (typeof K !== "undefined" && K && K.funcoesEscala)
    ? K.funcoesEscala : "ig_funcoes_escala";
  const lista = lerMembroSafe(chave, []);
  return normalizarListaOpcoes(Array.isArray(lista) ? lista : [], []);
}

function capturarRascunhoFormularioMembro() {
  const preferenciasEscalaMarcadas = Array.from(
    document.querySelectorAll('input[name="membroPreferenciaEscalaChk"]:checked')
  ).map(el => String(el.value || "").trim()).filter(Boolean);

  const cargosMarcados = Array.from(
    document.querySelectorAll('input[name="membroCargoChk"]:checked')
  ).map(el => String(el.value || "").trim()).filter(Boolean);

  const setoresMarcados = Array.from(
    document.querySelectorAll('input[name="membroSetorChk"]:checked')
  ).map(el => String(el.value || "").trim()).filter(Boolean);

  return {
    nome: document.getElementById("membroNome")?.value ?? "",
    telefone: mascararTelefoneMembro(document.getElementById("membroTelefone")?.value ?? ""),
    nascimento: mascararDataMembro(document.getElementById("membroNascimento")?.value ?? ""),
    sexo: document.getElementById("membroSexo")?.value ?? "",
    participaSantaCeia: Boolean(document.getElementById("membroSantaCeia")?.checked),
    informarSetor: Boolean(document.getElementById("membroInformarSetor")?.checked),
    cargos: cargosMarcados,
    setores: setoresMarcados,
    preferenciasEscala: preferenciasEscalaMarcadas,
    ebd: Boolean(document.getElementById("membroEbd")?.checked),
    salaEbd: document.getElementById("membroSalaEbd")?.value ?? ""
  };
}

function adicionarCargoOpcao() {
  if (!podeAlterarMembrosLocal()) return;
  const input = document.getElementById("novoCargoInput");
  const novoCargo = (input?.value || "").trim();
  if (!novoCargo) {
    alert("Digite o nome do cargo para incluir.");
    return;
  }

  const rascunho = capturarRascunhoFormularioMembro();
  const cargos = obterCargosDisponiveis();
  const jaExiste = cargos.some(c => c.toLowerCase() === novoCargo.toLowerCase());

  if (!jaExiste) {
    cargos.push(novoCargo);
    salvarCargosDisponiveis(cargos);
  }

  const cargoFinal = cargos.find(c => c.toLowerCase() === novoCargo.toLowerCase()) || novoCargo;
  if (!rascunho.cargos.some(c => c.toLowerCase() === cargoFinal.toLowerCase())) {
    rascunho.cargos.push(cargoFinal);
  }
  rascunho.informarSetor = true;

  telaMembros(rascunho);
}

function excluirCargoOpcao(nomeCargo) {
  if (!podeAlterarMembrosLocal()) return;
  const alvo = String(nomeCargo || "").trim().toLowerCase();
  if (!alvo) return;

  const rascunho = capturarRascunhoFormularioMembro();
  const cargosAtualizados = obterCargosDisponiveis().filter(c => c.toLowerCase() !== alvo);
  salvarCargosDisponiveis(cargosAtualizados);

  rascunho.cargos = rascunho.cargos.filter(c => c.toLowerCase() !== alvo);
  telaMembros(rascunho);
}

function adicionarSetorOpcao() {
  if (!podeAlterarMembrosLocal()) return;
  const input = document.getElementById("novoSetorInput");
  const novoSetor = (input?.value || "").trim();
  if (!novoSetor) {
    alert("Digite o nome do setor para incluir.");
    return;
  }

  const rascunho = capturarRascunhoFormularioMembro();
  const setores = obterSetoresDisponiveis();
  const jaExiste = setores.some(s => s.toLowerCase() === novoSetor.toLowerCase());

  if (!jaExiste) {
    setores.push(novoSetor);
    salvarSetoresDisponiveis(setores);
  }

  const setorFinal = setores.find(s => s.toLowerCase() === novoSetor.toLowerCase()) || novoSetor;
  if (!rascunho.setores.some(s => s.toLowerCase() === setorFinal.toLowerCase())) {
    rascunho.setores.push(setorFinal);
  }
  rascunho.informarSetor = true;

  telaMembros(rascunho);
}

function excluirSetorOpcao(nomeSetor) {
  if (!podeAlterarMembrosLocal()) return;
  const alvo = String(nomeSetor || "").trim().toLowerCase();
  if (!alvo) return;

  const rascunho = capturarRascunhoFormularioMembro();
  const setoresAtualizados = obterSetoresDisponiveis().filter(s => s.toLowerCase() !== alvo);
  salvarSetoresDisponiveis(setoresAtualizados);

  rascunho.setores = rascunho.setores.filter(s => s.toLowerCase() !== alvo);
  telaMembros(rascunho);
}

function alternarCamposSetorMembro() {
  if (!podeAlterarMembrosLocal()) return;
  const chkSetor = document.getElementById("membroInformarSetor");
  const boxSetor = document.getElementById("boxSetorMembro");
  if (boxSetor) {
    boxSetor.style.display = chkSetor && chkSetor.checked ? "block" : "none";
  }
  alternarSalaEBDMembro();
}

function alternarSalaEBDMembro() {
  const checkbox = document.getElementById("membroEbd");
  const box = document.getElementById("boxSalaEBDMembro");
  if (box) box.style.display = checkbox && checkbox.checked ? "block" : "none";
}

function limparFormularioMembro() {
  ESTADO_MEMBROS.editandoId = null;
  telaMembros();
}

function editarMembro(id) {
  if (!podeAlterarMembrosLocal()) {
    alert("Sua conta possui apenas permissão de leitura na aba Membros.");
    return;
  }
  ESTADO_MEMBROS.editandoId = String(id || "");
  telaMembros();
}

function excluirMembro(id) {
  if (!podeAlterarMembrosLocal()) {
    alert("Sua conta possui apenas permissão de leitura na aba Membros.");
    return;
  }
  const lista = obterListaMembros().filter(m => String(m.id) !== String(id));
  salvarListaMembros(lista);
  if (String(ESTADO_MEMBROS.editandoId) === String(id)) {
    ESTADO_MEMBROS.editandoId = null;
  }
  telaMembros();
}

function extrairArrayCampos(membro, chaveArray, chaveLegada) {
  if (Array.isArray(membro?.[chaveArray])) {
    return normalizarListaOpcoes(membro[chaveArray], []);
  }
  const legado = String(membro?.[chaveLegada] || "").trim();
  if (!legado) return [];
  return normalizarListaOpcoes(legado.split(","), []);
}

function salvarMembro() {
  if (!podeAlterarMembrosLocal()) {
    alert("Sua conta possui apenas permissão de leitura na aba Membros.");
    return;
  }

  const rascunho = capturarRascunhoFormularioMembro();
  const nome = rascunho.nome.trim();
  const telefone = mascararTelefoneMembro(rascunho.telefone);
  const nascimento = mascararDataMembro(rascunho.nascimento);
  const sexo = String(rascunho.sexo || "").trim();
  const participaSantaCeia = Boolean(rascunho.participaSantaCeia);
  const informarSetor = rascunho.informarSetor;

  const cargos = informarSetor ? normalizarListaOpcoes(rascunho.cargos, []) : [];
  const setores = informarSetor ? normalizarListaOpcoes(rascunho.setores, []) : [];
  const preferenciasEscala = normalizarListaOpcoes(rascunho.preferenciasEscala || [], []);

  if (cargos.length) {
    salvarCargosDisponiveis([...obterCargosDisponiveis(), ...cargos]);
  }
  if (setores.length) {
    salvarSetoresDisponiveis([...obterSetoresDisponiveis(), ...setores]);
  }

  const cargo = cargos.join(", ");
  const setor = setores.join(", ");
  const lista = obterListaMembros();
  const membroAnterior = ESTADO_MEMBROS.editandoId
    ? lista.find(m => String(m.id) === String(ESTADO_MEMBROS.editandoId))
    : null;
  // Preserva dados antigos da EBD para não afetar o módulo EBD.
  const ebd = Boolean(rascunho.ebd);
  const salaEbd = ebd ? String(rascunho.salaEbd || "") : "";

  if (!nome) {
    alert("Digite o nome do membro.");
    return;
  }

  if (participaSantaCeia && !["Masculino", "Feminino"].includes(sexo)) {
    alert("Selecione o sexo do membro para participar da escala de Santa Ceia.");
    return;
  }


  if (ESTADO_MEMBROS.editandoId) {
    const idx = lista.findIndex(m => String(m.id) === String(ESTADO_MEMBROS.editandoId));
    if (idx >= 0) {
      lista[idx] = {
        ...lista[idx],
        nome,
        telefone,
        nascimento,
        sexo,
        participaSantaCeia,
        informarSetor,
        cargos,
        setores,
        preferenciasEscala,
        cargo,
        setor,
        ebd,
        salaEbd
      };
    }
    ESTADO_MEMBROS.editandoId = null;
  } else {
    lista.unshift({
      id: uidMembro(),
      nome,
      telefone,
      nascimento,
      sexo,
      participaSantaCeia,
      informarSetor,
      cargos,
      setores,
      preferenciasEscala,
      cargo,
      setor,
      ebd,
      salaEbd
    });
  }

  salvarListaMembros(lista);
  telaMembros();
}

function atualizarFiltroMembros(valor) {
  ESTADO_MEMBROS.filtroBusca = String(valor || "");
  telaMembros();
}

function renderizarGrupoCheckboxesGerenciavel({
  titulo,
  opcoes,
  selecionados,
  nomeInputCheck,
  idNovoInput,
  placeholderNovo,
  fnAdicionar,
  fnExcluir
}) {
  const setSelecionados = new Set(
    (Array.isArray(selecionados) ? selecionados : []).map(x => String(x || "").trim().toLowerCase())
  );

  const listaChecksHTML = opcoes.length
    ? opcoes.map(op => {
        const marcado = setSelecionados.has(op.toLowerCase());
        return `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:4px 0;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin:0; flex:1;">
              <input type="checkbox" name="${escMembro(nomeInputCheck)}" value="${escMembro(op)}" ${marcado ? "checked" : ""} style="width:auto;">
              <span>${escMembro(op)}</span>
            </label>
            <button type="button" class="btn-del" style="padding:2px 8px; font-size:0.75rem;"
                    title="Excluir opção ${escMembro(op)}"
                    onclick="${fnExcluir}('${escMembro(op.replace(/'/g, "\\'"))}')">✕</button>
          </div>
        `;
      }).join("")
    : `<p style="font-size:0.8rem; color:#64748b; margin:4px 0;">Nenhuma opção cadastrada ainda.</p>`;

  return `
    <div style="margin-top:10px; padding:10px; border:1px solid #e2e8f0; border-radius:8px;">
      <strong style="display:block; margin-bottom:6px;">${escMembro(titulo)}</strong>

      <div style="display:flex; gap:6px; margin-bottom:8px;">
        <input id="${escMembro(idNovoInput)}" type="text" placeholder="${escMembro(placeholderNovo)}" style="margin:0; flex:1;">
        <button type="button" class="tab-btn" style="margin:0; white-space:nowrap;" onclick="${fnAdicionar}()">+ Incluir</button>
      </div>

      <div>${listaChecksHTML}</div>
    </div>
  `;
}

function renderizarFormularioEdicaoMembro(membroEditando, salasEBD, cargosDisponiveis, setoresDisponiveis, rascunho) {
  const m = membroEditando || {};
  const r = rascunho || {};

  const cargosBase = r.cargos !== undefined ? r.cargos : extrairArrayCampos(m, "cargos", "cargo");
  const setoresBase = r.setores !== undefined ? r.setores : extrairArrayCampos(m, "setores", "setor");
  const preferenciasBase = r.preferenciasEscala !== undefined ? r.preferenciasEscala : (Array.isArray(m.preferenciasEscala) ? m.preferenciasEscala : []);
  const funcoesEscalaDisponiveis = obterFuncoesPreferenciaEscalaMembro();
  const funcoesEscalaParaExibir = normalizarListaOpcoes([...funcoesEscalaDisponiveis, ...preferenciasBase], []);

  const cargosParaExibir = normalizarListaOpcoes([...cargosDisponiveis, ...cargosBase], []);
  const setoresParaExibir = normalizarListaOpcoes([...setoresDisponiveis, ...setoresBase], []);

  const informarSetor = r.informarSetor !== undefined
    ? Boolean(r.informarSetor)
    : Boolean(m.informarSetor || cargosBase.length || setoresBase.length || preferenciasBase.length);


  const nomeVal = r.nome !== undefined ? r.nome : (m.nome || "");
  const telefoneVal = mascararTelefoneMembro(r.telefone !== undefined ? r.telefone : (m.telefone || ""));
  const nascimentoVal = mascararDataMembro(r.nascimento !== undefined ? r.nascimento : (m.nascimento || ""));
  const sexoAtual = r.sexo !== undefined ? r.sexo : (m.sexo || "");
  const participaSantaCeiaAtual = r.participaSantaCeia !== undefined
    ? Boolean(r.participaSantaCeia)
    : Boolean(m.participaSantaCeia);
  const participaEBDAtual = r.ebd !== undefined ? Boolean(r.ebd) : Boolean(m.ebd);
  const salaEBDAtual = r.salaEbd !== undefined ? String(r.salaEbd || "") : String(m.salaEbd || "");

  return `
    <h3>${m.id ? "✏️ Alterar Membro" : "➕ Cadastrar Membro"}</h3>

    <label for="membroNome">Nome completo</label>
    <input id="membroNome" type="text" value="${escMembro(nomeVal)}" placeholder="Ex.: Maria Oliveira">

    <label for="membroTelefone">Telefone / WhatsApp</label>
    <input id="membroTelefone" type="tel" inputmode="numeric" maxlength="15"
           value="${escMembro(telefoneVal)}" placeholder="(18) 99999-9999"
           oninput="aplicarMascaraTelefoneInputMembro(this)"
           onchange="aplicarMascaraTelefoneInputMembro(this)">

    <label for="membroNascimento">Data de nascimento (DD/MM/AAAA)</label>
    <input id="membroNascimento" type="text" inputmode="numeric" maxlength="10"
           value="${escMembro(nascimentoVal)}" placeholder="15/04/1990"
           oninput="aplicarMascaraDataInputMembro(this)"
           onchange="aplicarMascaraDataInputMembro(this)">

    <label for="membroSexo">Sexo</label>
    <select id="membroSexo">
      <option value="">Selecione</option>
      <option value="Masculino" ${sexoAtual === "Masculino" ? "selected" : ""}>Masculino</option>
      <option value="Feminino" ${sexoAtual === "Feminino" ? "selected" : ""}>Feminino</option>
    </select>

    <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin-top:12px;">
      <input id="membroEbd" type="checkbox" ${participaEBDAtual ? "checked" : ""} onchange="alternarSalaEBDMembro()" style="width:auto;">
      <span>Participa da EBD</span>
    </label>
    <div id="boxSalaEBDMembro" style="display:${participaEBDAtual ? "block" : "none"}; margin-top:6px;">
      <label for="membroSalaEbd">Sala da EBD</label>
      <select id="membroSalaEbd">
        <option value="">Selecione a sala</option>
        ${salasEBD.map(sala => `<option value="${escMembro(sala)}" ${String(salaEBDAtual).toLowerCase() === String(sala).toLowerCase() ? "selected" : ""}>${escMembro(sala)}</option>`).join("")}
      </select>
    </div>

    <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin-top:12px;">
      <input id="membroInformarSetor" type="checkbox" ${informarSetor ? "checked" : ""} onchange="alternarCamposSetorMembro()" style="width:auto;">
      <span>Informar Cargo, Setor / Departamento e Preferência de Escala</span>
    </label>

    <div id="boxSetorMembro" style="display:${informarSetor ? "block" : "none"}; margin-top:6px;">
      ${renderizarGrupoCheckboxesGerenciavel({
        titulo: "Cargos (selecione um ou mais)",
        opcoes: cargosParaExibir,
        selecionados: cargosBase,
        nomeInputCheck: "membroCargoChk",
        idNovoInput: "novoCargoInput",
        placeholderNovo: "Ex.: Pastor, Cooperador, Membro...",
        fnAdicionar: "adicionarCargoOpcao",
        fnExcluir: "excluirCargoOpcao"
      })}

      ${renderizarGrupoCheckboxesGerenciavel({
        titulo: "Setor / Departamento (selecione um ou mais)",
        opcoes: setoresParaExibir,
        selecionados: setoresBase,
        nomeInputCheck: "membroSetorChk",
        idNovoInput: "novoSetorInput",
        placeholderNovo: "Ex.: Louvor, Recepção, Jovens...",
        fnAdicionar: "adicionarSetorOpcao",
        fnExcluir: "excluirSetorOpcao"
      })}

      <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin-top:12px;">
        <input id="membroSantaCeia" type="checkbox" ${participaSantaCeiaAtual ? "checked" : ""} style="width:auto;">
        <span>Serve a Ceia do Senhor</span>
      </label>

      <div style="margin-top:12px; padding:10px; border:1px solid #cbd5e1; border-radius:8px;">
        <label for="membroAtivarPreferenciaEscala" style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:600; margin-top:0;">
          <input id="membroAtivarPreferenciaEscala" type="checkbox" ${preferenciasBase.length ? "checked" : ""} onchange="alternarPreferenciasEscalaMembro()" style="width:auto;">
          <span>Preferência de Escala</span>
        </label>
        <div id="boxPreferenciasEscalaMembro" style="display:${preferenciasBase.length ? "block" : "none"}; margin-top:8px; padding-left:4px;">
          <small style="display:block; color:#64748b; margin-bottom:8px;">Marque uma ou mais funções em que este membro prefere servir. Se a função estiver ocupada, ele poderá ser escalado em outra função disponível.</small>
          ${funcoesEscalaParaExibir.length ? funcoesEscalaParaExibir.map(fn => `
            <label style="display:flex; align-items:center; gap:8px; padding:4px 0; cursor:pointer;">
              <input type="checkbox" name="membroPreferenciaEscalaChk" value="${escMembro(fn)}" ${preferenciasBase.some(x => String(x).toLowerCase() === String(fn).toLowerCase()) ? "checked" : ""} style="width:auto;">
              <span>${escMembro(fn)}</span>
            </label>
          `).join("") : `<p style="font-size:0.85rem; color:#64748b;">Nenhuma função cadastrada na aba Escalas.</p>`}
        </div>
      </div>
    </div>

    <div style="display:flex; gap:8px; margin-top:12px;">
      <button type="button" class="btn" style="margin-top:0;" onclick="salvarMembro()">
        ${m.id ? "💾 Salvar Alterações" : "➕ Salvar Membro"}
      </button>
      ${m.id
        ? `<button type="button" class="tab-btn" onclick="limparFormularioMembro()">Cancelar</button>`
        : ""}
    </div>
  `;
}

function alternarPreferenciasEscalaMembro() {
  const checkbox = document.getElementById("membroAtivarPreferenciaEscala");
  const box = document.getElementById("boxPreferenciasEscalaMembro");
  if (!checkbox || !box) return;
  box.style.display = checkbox.checked ? "block" : "none";
}

function telaMembros(rascunho) {
  const container =
    document.getElementById("conteudo") ||
    document.getElementById("app") ||
    document.querySelector("main") ||
    document.body;
  if (!container) return;

  if (!podeVerMembrosLocal()) {
    container.innerHTML = `
      <h2>⛔ Acesso Restrito • Membros</h2>
      <p style="font-size:0.85rem; color:#475569; margin-top:8px;">
        Sua conta não tem permissão para acessar a aba Membros.
      </p>
    `;
    return;
  }

  const podeAlterar = podeAlterarMembrosLocal();
  const uLogado = obterUsuarioLogadoMembro();
  const nomeLogado = uLogado ? (uLogado.nome || uLogado.usuario || "") : "";

  const todosMembros = obterListaMembros();
  const termo = ESTADO_MEMBROS.filtroBusca.trim().toLowerCase();
  const membrosFiltrados = termo
    ? todosMembros.filter(m =>
        String(m.nome || "").toLowerCase().includes(termo) ||
        String(m.setor || "").toLowerCase().includes(termo) ||
        String(m.cargo || "").toLowerCase().includes(termo) ||
        String(m.salaEbd || "").toLowerCase().includes(termo)
      )
    : todosMembros;

  const membroEditando = podeAlterar && ESTADO_MEMBROS.editandoId
    ? todosMembros.find(m => String(m.id) === String(ESTADO_MEMBROS.editandoId)) || null
    : null;

  const salasEBD = obterSalasDisponiveisMembro();
  const cargosDisponiveis = obterCargosDisponiveis();
  const setoresDisponiveis = obterSetoresDisponiveis();

  const cabecalhoHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <h2 style="margin:0;">👥 Membros</h2>
        ${nomeLogado ? `<span style="font-size:0.82rem; color:#0f766e; font-weight:700;">• ${escMembro(nomeLogado)}</span>` : ""}
      </div>
      <span class="badge badge-fixo">Total: ${todosMembros.length}</span>
    </div>
  `;

  const buscaHTML = `
    <label for="membroBuscaInput">Buscar membro</label>
    <input id="membroBuscaInput" type="text" value="${escMembro(ESTADO_MEMBROS.filtroBusca)}"
           placeholder="Buscar por nome, cargo, setor ou sala da EBD..."
           oninput="atualizarFiltroMembros(this.value)">
  `;

  const listaHTML = membrosFiltrados.length
    ? membrosFiltrados.map(m => {
        const cargosTexto = extrairArrayCampos(m, "cargos", "cargo").join(", ");
        const setoresTexto = extrairArrayCampos(m, "setores", "setor").join(", ");
        const infoLinha = [cargosTexto, setoresTexto].filter(Boolean).join(" • ");
        const ebdBadge = (m.ebd && m.salaEbd) ? `EBD: ${m.salaEbd}` : "";
        const santaCeiaBadge = m.participaSantaCeia ? "Serve a Ceia do Senhor" : "";
        const sexoBadge = m.sexo ? `Sexo: ${m.sexo}` : "";
        const telFormatado = m.telefone ? mascararTelefoneMembro(m.telefone) : "";
        const nascFormatado = m.nascimento ? mascararDataMembro(m.nascimento) : "";

        return `
          <div class="item">
            <div>
              <strong>${escMembro(m.nome || "Sem nome")}</strong>
              ${telFormatado ? `<p>📱 ${escMembro(telFormatado)}</p>` : ""}
              ${nascFormatado ? `<p>🎂 ${escMembro(nascFormatado)}</p>` : ""}
              ${infoLinha ? `<p>${escMembro(infoLinha)}</p>` : ""}
              ${sexoBadge ? `<span class="badge badge-fixo">${escMembro(sexoBadge)}</span>` : ""}
              ${ebdBadge ? `<span class="badge badge-fixo">${escMembro(ebdBadge)}</span>` : ""}
              ${santaCeiaBadge ? `<span class="badge badge-fixo">${escMembro(santaCeiaBadge)}</span>` : ""}
            </div>
            ${podeAlterar
              ? `<div style="display:flex; gap:6px; flex-shrink:0;">
                   <button type="button" class="tab-btn" onclick="editarMembro('${escMembro(m.id)}')">Alterar</button>
                   <button type="button" class="btn-del" onclick="excluirMembro('${escMembro(m.id)}')">Excluir</button>
                 </div>`
              : ""}
          </div>
        `;
      }).join("")
    : `<p style="font-size:0.84rem; color:#64748b; margin-top:8px;">Nenhum membro encontrado.</p>`;

  if (!podeAlterar) {
    container.innerHTML = `
      ${cabecalhoHTML}
      ${buscaHTML}
      <h3>Membros Cadastrados</h3>
      <div id="listaMembrosCadastrados">${listaHTML}</div>
    `;
    return;
  }

  container.innerHTML = `
    ${cabecalhoHTML}
    ${renderizarFormularioEdicaoMembro(membroEditando, salasEBD, cargosDisponiveis, setoresDisponiveis, rascunho)}
    ${buscaHTML}
    <h3>Membros Cadastrados</h3>
    <div id="listaMembrosCadastrados">${listaHTML}</div>
  `;
}
