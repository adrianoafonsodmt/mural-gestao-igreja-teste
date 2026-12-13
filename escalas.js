let ID_ESCALA_EDITANDO = null;
let FILTRO_ESCALA_TEXTO = "";
let SETORES_SELECIONADOS_ESCALA = [];
let ULTIMO_SETOR_ESCALA = "";
let USAR_SETOR_ESCALA = false;
let QTD_POR_FUNCAO_ESCALA = {};
let PRIORIDADE_PULPITO_ESCALA = "";
let OBS_ESCALAS_INSTANCIA = null;
let SINCRONIZANDO_DOM_ESCALAS = false;

const SETORES_PADRAO_ESCALA = [
  "Geral",
  "Diaconato",
  "Louvor",
  "EBD",
  "Portão"
];

const FUNCOES_PADRAO_ESCALA = [
  "Porta do Púlpito",
  "Porta do Fundo",
  "Apoio / Recepção",
  "Portão",
  "Rodízio"
];

function escEscalaSafe(t) {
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

function normEscalaTexto(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function lerEscalaSafe(chave, padrao) {
  if (typeof ler === "function") {
    try {
      const v = ler(chave, padrao);
      if (v !== undefined && v !== null) return v;
    } catch (e) {}
  }
  try {
    const raw = localStorage.getItem(String(chave));
    if (raw !== null && raw !== undefined) return JSON.parse(raw);
  } catch (e) {}
  return padrao;
}

function salvarEscalaSafe(chave, valor) {
  let gravou = false;
  if (typeof salvar === "function") {
    try {
      salvar(chave, valor);
      gravou = true;
    } catch (e) {}
  }
  try {
    localStorage.setItem(String(chave), JSON.stringify(valor));
    gravou = true;
  } catch (e) {}
  return gravou;
}

function chaveMembrosEscalaSafe() {
  if (typeof K !== "undefined" && K && K.membros) return K.membros;
  for (const chave of ["ig_membros_cadastro", "ig_membros", "membros"]) {
    try {
      const bruto = localStorage.getItem(chave);
      if (bruto) {
        const parsed = JSON.parse(bruto);
        if (Array.isArray(parsed) && parsed.length) return chave;
      }
    } catch (e) {}
  }
  return "ig_membros_cadastro";
}

function chaveDeptosEscalaSafe() {
  return (typeof K !== "undefined" && K && K.deptos) ? K.deptos : "ig_deptos";
}

function chaveSetoresMembrosEscalaSafe() {
  if (typeof CHAVE_SETORES_PADRAO !== "undefined" && CHAVE_SETORES_PADRAO) {
    return CHAVE_SETORES_PADRAO;
  }
  return (typeof K !== "undefined" && K && K.membrosSetores) ? K.membrosSetores : "ig_membros_setores";
}

function chaveSetoresExcluidosEscalaSafe() {
  return "ig_setores_membros_excluidos";
}

function chaveEscalasSafe() {
  return (typeof K !== "undefined" && K && K.escalas) ? K.escalas : "ig_escalas_cadastro";
}

function chaveFuncoesEscalaSafe() {
  return (typeof K !== "undefined" && K && K.funcoesEscala) ? K.funcoesEscala : "ig_funcoes_escala";
}

function chaveQtdFuncoesEscalaSafe() {
  return "ig_qtd_por_funcao_escala";
}

function chaveUsarSetorEscalaSafe() {
  return "ig_usar_setor_escala";
}

function chaveSetoresSelecionadosEscalaSafe() {
  return "ig_setores_selecionados_escala";
}

function chaveUltimoSetorEscalaSafe() {
  return "ig_ultimo_setor_escala";
}

function chavePrioridadePulpitoEscalaSafe() {
  return "ig_prioridade_pulpito_escala";
}

function uidEscalaSafe() {
  if (typeof uid === "function") {
    try {
      return String(uid());
    } catch (e) {}
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatarTelefoneWhatsAppEscala(telefone) {
  let digitos = String(telefone || "").replace(/\D/g, "");
  if (!digitos) return "";
  if (digitos.length === 10 || digitos.length === 11) {
    digitos = `55${digitos}`;
  }
  return digitos.length >= 12 ? digitos : "";
}

function formatarTelefoneVisualEscala(telefone) {
  const digitos = String(telefone || "").replace(/\D/g, "");
  if (!digitos) return "";
  const semPais = digitos.startsWith("55") && digitos.length >= 12 ? digitos.slice(2) : digitos;
  if (semPais.length === 11) {
    return `(${semPais.slice(0, 2)}) ${semPais.slice(2, 7)}-${semPais.slice(7)}`;
  }
  if (semPais.length === 10) {
    return `(${semPais.slice(0, 2)}) ${semPais.slice(2, 6)}-${semPais.slice(6)}`;
  }
  return `+${digitos}`;
}

function obterTelefoneMembroPorNomeEscala(nome) {
  const alvo = normEscalaTexto(nome);
  if (!alvo) return "";
  const membros = obterMembrosDisponiveisEscala();
  const encontrado = membros.find(m => normEscalaTexto(m.nome) === alvo);
  if (encontrado && encontrado.telefone) {
    return formatarTelefoneWhatsAppEscala(encontrado.telefone);
  }
  return "";
}

function montarMensagemIntegranteWhatsApp(escalaObj, itemIntegrante) {
  const nome = String(itemIntegrante?.nome || "Voluntário").trim();
  const funcao = String(itemIntegrante?.funcao || "Escalado").trim();
  const titulo = String(escalaObj?.titulo || "Escala").trim();
  const data = String(escalaObj?.data || "").trim();
  const setores = normalizarListaEscala(escalaObj?.setores).length
    ? normalizarListaEscala(escalaObj?.setores).join(", ")
    : String(escalaObj?.area || "").trim();
  const obs = String(escalaObj?.observacao || "").trim();

  const linhas = [
    `Olá, ${nome}! Você foi escalado(a) para *${titulo}*.`,
    `• *Função / Setor:* ${funcao}`
  ];
  if (data) linhas.push(`• *Data/Horário:* ${data}`);
  if (setores) linhas.push(`• *Setor:* ${setores}`);
  if (obs) linhas.push(`• *Observação:* ${obs}`);
  linhas.push("", "Confirme por favor se está tudo certo.");

  return linhas.join("\n");
}

function abrirWhatsAppEscala(telefone, mensagem) {
  const numero = formatarTelefoneWhatsAppEscala(telefone);
  if (!numero) {
    alert("Este membro não tem um número de WhatsApp válido cadastrado. Confira o telefone no cadastro de membros.");
    return false;
  }
  const url = `https://wa.me/${numero}?text=${encodeURIComponent(String(mensagem || ""))}`;
  try {
    window.location.href = url;
    return true;
  } catch (e) {
    try { window.open(url, "_blank"); return true; } catch (e2) {}
  }
  alert("Não foi possível abrir o WhatsApp neste aparelho.");
  return false;
}

function montarMensagemEscalaCompleta(escalaObj) {
  const titulo = String(escalaObj?.titulo || "Escala").trim();
  const data = String(escalaObj?.data || "").trim();
  const setores = normalizarListaEscala(escalaObj?.setores).length
    ? normalizarListaEscala(escalaObj.setores).join(", ")
    : String(escalaObj?.area || "").trim();
  const itens = Array.isArray(escalaObj?.integrantes) ? escalaObj.integrantes : [];
  const obs = String(escalaObj?.observacao || "").trim();
  const linhas = [`*${titulo}*`];
  if (data) linhas.push(`📅 ${data}`);
  if (setores) linhas.push(`🏷️ Setor: ${setores}`);
  if (itens.length) {
    linhas.push("", "*Integrantes:* ");
    itens.forEach(it => linhas.push(`• ${it.nome}${it.funcao ? ` — ${it.funcao}` : ""}`));
  }
  if (obs) linhas.push("", `📝 ${obs}`);
  return linhas.join("\n");
}

function mostrarEnvioIndividualWhatsApp(titulo, data, itens, escalaObj) {
  const lista = (Array.isArray(itens) ? itens : []).map((it, idx) => ({...it, _idx:idx}));
  const comTelefone = lista.filter(it => obterTelefoneMembroPorNomeEscala(it.nome));
  if (!comTelefone.length) {
    alert("Nenhum dos membros desta escala tem telefone/WhatsApp válido cadastrado.");
    return;
  }
  const anterior = document.getElementById("modalEnvioWhatsAppEscala");
  if (anterior) anterior.remove();
  const modal = document.createElement("div");
  modal.id = "modalEnvioWhatsAppEscala";
  modal.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;";
  modal.innerHTML = `<div style="background:#fff;border-radius:14px;padding:16px;width:min(520px,100%);max-height:85vh;overflow:auto;box-shadow:0 12px 35px #0004;"><h3 style="margin:0 0 6px;color:#0f766e;">📲 Enviar escala pelo WhatsApp</h3><p style="margin:0 0 12px;color:#475569;font-size:.88rem;">${escEscalaSafe(titulo)}${data ? ` • ${escEscalaSafe(data)}` : ""}<br>Toque em cada membro para abrir a conversa individual. O envio precisa ser confirmado no WhatsApp.</p><div style="display:grid;gap:8px;">${comTelefone.map(it => `<button type="button" data-whatsapp-indice="${it._idx}" style="padding:10px;border:1px solid #bbf7d0;border-radius:9px;background:#f0fdf4;color:#166534;font-weight:700;text-align:left;">📱 ${escEscalaSafe(it.nome)}${it.funcao ? ` — ${escEscalaSafe(it.funcao)}` : ""}</button>`).join("")}</div><button type="button" id="fecharModalWhatsAppEscala" style="margin-top:12px;width:100%;padding:10px;border:0;border-radius:9px;background:#e2e8f0;font-weight:700;">Fechar</button></div>`;
  document.body.appendChild(modal);
  modal.querySelectorAll("[data-whatsapp-indice]").forEach(btn => btn.addEventListener("click", () => {
    const item = lista[Number(btn.getAttribute("data-whatsapp-indice"))];
    if (!item) return;
    const msg = montarMensagemIntegranteWhatsApp(escalaObj || {titulo, data}, item);
    abrirWhatsAppEscala(obterTelefoneMembroPorNomeEscala(item.nome), msg);
  }));
  modal.querySelector("#fecharModalWhatsAppEscala")?.addEventListener("click", () => modal.remove());
}

async function enviarEscalaWhatsAppMembro(escalaId, idxIntegrante) {
  const todas = lerEscalaSafe(chaveEscalasSafe(), []);
  const escalaObj = todas.find(x => String(x.id) === String(escalaId));
  if (!escalaObj) return;
  const itens = Array.isArray(escalaObj.integrantes) ? escalaObj.integrantes : [];
  const item = itens[Number(idxIntegrante)];
  if (!item) return;
  abrirWhatsAppEscala(obterTelefoneMembroPorNomeEscala(item.nome), montarMensagemIntegranteWhatsApp(escalaObj, item));
}

async function enviarEscalaCompletaWhatsApp(escalaId) {
  const todas = lerEscalaSafe(chaveEscalasSafe(), []);
  const escalaObj = todas.find(x => String(x.id) === String(escalaId));
  if (!escalaObj) return;
  mostrarEnvioIndividualWhatsApp(escalaObj.titulo || "Escala", escalaObj.data || "", escalaObj.integrantes || [], escalaObj);
}

async function enviarEscalaSantaCeiaWhatsApp(escalaId, idxIntegrante) {
  const todas = lerEscalaSafe(chaveEscalasSantaCeiaSafe(), []);
  const escalaObj = todas.find(x => String(x.id) === String(escalaId));
  if (!escalaObj) return;
  const item = (escalaObj.integrantes || [])[Number(idxIntegrante)];
  if (!item) return;
  abrirWhatsAppEscala(obterTelefoneMembroPorNomeEscala(item.nome), montarMensagemIntegranteWhatsApp(escalaObj, item));
}

async function enviarTodosSantaCeiaWhatsApp(escalaId) {
  const todas = lerEscalaSafe(chaveEscalasSantaCeiaSafe(), []);
  const escalaObj = todas.find(x => String(x.id) === String(escalaId));
  if (!escalaObj) return;
  mostrarEnvioIndividualWhatsApp(escalaObj.titulo || "Santa Ceia", escalaObj.data || "", escalaObj.integrantes || [], escalaObj);
}

function obterUsuarioLogadoEscalaSafe() {
  if (typeof sessaoEstaDeslogada === "function" && sessaoEstaDeslogada()) {
    return null;
  }
  if (window._sessaoEncerradaManualmente) {
    return null;
  }
  let u = null;
  if (typeof obterUsuarioLogado === "function") {
    try {
      u = obterUsuarioLogado();
    } catch (e) {}
  }
  if (!u && typeof K !== "undefined" && K && K.usuario) {
    u = lerEscalaSafe(K.usuario, null);
  }
  if (!u) {
    u = lerEscalaSafe("ig_usuario_logado", null);
  }
  if (!u) return null;

  const chaveLista = (typeof K !== "undefined" && K && K.usuarios) ? K.usuarios : "ig_usuarios";
  const todosUsuarios = lerEscalaSafe(chaveLista, []);
  if (Array.isArray(todosUsuarios) && todosUsuarios.length) {
    const atualizado = todosUsuarios.find(item =>
      (u.id && String(item.id) === String(u.id)) ||
      (u.usuario && String(item.usuario || "").toLowerCase() === String(u.usuario || "").toLowerCase())
    );
    if (atualizado) return atualizado;
  }
  return u;
}

function lerPermissaoEscalasAlterar(colecao) {
  if (!colecao) return null;
  if (Array.isArray(colecao)) {
    return colecao.some(item => normEscalaTexto(item) === "escalas_alterar") ? true : null;
  }
  if (typeof colecao === "object") {
    if (typeof colecao.escalas_alterar === "boolean") {
      return colecao.escalas_alterar;
    }
  }
  return null;
}

function usuarioPodeAlterarEscalas() {
  if (typeof sessaoEstaDeslogada === "function" && sessaoEstaDeslogada()) {
    return false;
  }
  if (window._sessaoEncerradaManualmente) {
    return false;
  }

  const u = obterUsuarioLogadoEscalaSafe();
  if (!u) return false;

  const login = normEscalaTexto(u.usuario || u.login || u.nome);
  const nivel = normEscalaTexto(u.nivelAcesso || u.perfil || u.cargo || u.role);
  const idNorm = normEscalaTexto(u.id);

  if (
    idNorm === "admin" ||
    idNorm === "user_sec_geral" ||
    login === "admin" ||
    nivel.includes("admin") ||
    nivel.includes("geral")
  ) {
    return true;
  }

  if (typeof u.podeGerenciarEscalas === "boolean") {
    return u.podeGerenciarEscalas;
  }

  const permCampos = lerPermissaoEscalasAlterar(u.camposPermitidos);
  if (typeof permCampos === "boolean") {
    return permCampos;
  }

  const permAbas = lerPermissaoEscalasAlterar(u.abasPermitidas);
  if (typeof permAbas === "boolean") {
    return permAbas;
  }

  if (
    (u.camposPermitidos && (u.camposPermitidos.escalas_ver === true || u.camposPermitidos.escalas === true)) ||
    (Array.isArray(u.abasPermitidas) && u.abasPermitidas.some(x => ["escalas_ver", "escalas"].includes(normEscalaTexto(x))))
  ) {
    return false;
  }

  return false;
}

function podeAlterarEscalaAtual() {
  return usuarioPodeAlterarEscalas();
}

function exigirAlteracaoEscala(acao = "alterar/excluir escalas") {
  if (!podeAlterarEscalaAtual()) {
    alert(`Acesso negado: exige permissão Escalas (Alterar/Excluir) para ${acao}.`);
    return false;
  }
  return true;
}

function obterContainerEscalas() {
  return (
    document.getElementById("conteudo") ||
    document.getElementById("app") ||
    document.querySelector("main") ||
    document.body
  );
}

function normalizarListaEscala(val) {
  if (Array.isArray(val)) {
    return val
      .flatMap(x => {
        if (x && typeof x === "object") {
          return normalizarListaEscala(
            x.nome || x.setor || x.depto || x.departamento || x.titulo || x.valor || ""
          );
        }
        return normalizarListaEscala(x);
      })
      .filter(Boolean);
  }
  if (val && typeof val === "object") {
    return Object.keys(val)
      .filter(k => Boolean(val[k]))
      .flatMap(k => normalizarListaEscala(k));
  }
  if (typeof val === "string" && val.trim()) {
    return val.split(/[,;/|]+/).map(x => x.trim()).filter(Boolean);
  }
  return [];
}

function ehFuncaoPortaDoPulpito(funcao) {
  const n = normEscalaTexto(funcao);
  return n === "porta do pulpito" || n.includes("pulpito");
}

function obterFuncoesDisponiveisEscala() {
  const salvas = lerEscalaSafe(chaveFuncoesEscalaSafe(), null);
  const base = Array.isArray(salvas) && salvas.length
    ? normalizarListaEscala(salvas)
    : [...FUNCOES_PADRAO_ESCALA];

  const vistos = new Set();
  const resultado = [];
  base.forEach(fn => {
    const chave = normEscalaTexto(fn);
    if (!chave || vistos.has(chave)) return;
    vistos.add(chave);
    resultado.push(fn);
  });

  if (!resultado.some(ehFuncaoPortaDoPulpito)) {
    resultado.unshift("Porta do Púlpito");
  }
  return resultado;
}

function salvarFuncoesDisponiveisEscala(lista) {
  const limpas = [];
  const vistos = new Set();
  normalizarListaEscala(lista).forEach(fn => {
    const chave = normEscalaTexto(fn);
    if (!chave || vistos.has(chave)) return;
    vistos.add(chave);
    limpas.push(fn);
  });
  if (!limpas.length) {
    limpas.push(...FUNCOES_PADRAO_ESCALA);
  }
  salvarEscalaSafe(chaveFuncoesEscalaSafe(), limpas);
  return limpas;
}

function obterQtdPadraoFuncao(fn) {
  if (ehFuncaoPortaDoPulpito(fn)) return 1;
  if (normEscalaTexto(fn) === "porta do fundo") return 2;
  return 1;
}

function persistirPrioridadePulpitoEscala(valor) {
  PRIORIDADE_PULPITO_ESCALA = String(valor || "").trim();
  salvarEscalaSafe(chavePrioridadePulpitoEscalaSafe(), PRIORIDADE_PULPITO_ESCALA);
}

function lerPrioridadePulpitoNaTela() {
  const inp = document.getElementById("prioridadePulpitoEscala");
  const valor = inp ? String(inp.value || "").trim() : PRIORIDADE_PULPITO_ESCALA;
  persistirPrioridadePulpitoEscala(valor);
  return PRIORIDADE_PULPITO_ESCALA;
}

function persistirSetoresSelecionadosEscala(setores, ultimoSetorExplicitamente = "") {
  const limpos = normalizarListaEscala(setores);
  SETORES_SELECIONADOS_ESCALA = limpos;
  salvarEscalaSafe(chaveSetoresSelecionadosEscalaSafe(), limpos);

  const ultimo = String(
    ultimoSetorExplicitamente ||
    (limpos.length ? limpos[limpos.length - 1] : ULTIMO_SETOR_ESCALA) ||
    ""
  ).trim();

  if (ultimo) {
    ULTIMO_SETOR_ESCALA = ultimo;
    salvarEscalaSafe(chaveUltimoSetorEscalaSafe(), ULTIMO_SETOR_ESCALA);
  }
}

function carregarPreferenciasFuncoesEscala() {
  const qtdSalva = lerEscalaSafe(chaveQtdFuncoesEscalaSafe(), {});
  QTD_POR_FUNCAO_ESCALA = (qtdSalva && typeof qtdSalva === "object") ? { ...qtdSalva } : {};

  PRIORIDADE_PULPITO_ESCALA = String(lerEscalaSafe(chavePrioridadePulpitoEscalaSafe(), "") || "").trim();

  const usarSetorSalvo = lerEscalaSafe(chaveUsarSetorEscalaSafe(), false);
  USAR_SETOR_ESCALA = Boolean(usarSetorSalvo);

  const ultimoSalvo = String(lerEscalaSafe(chaveUltimoSetorEscalaSafe(), "") || "").trim();
  ULTIMO_SETOR_ESCALA = ultimoSalvo;

  const setoresSalvos = normalizarListaEscala(lerEscalaSafe(chaveSetoresSelecionadosEscalaSafe(), []));
  if (setoresSalvos.length) {
    SETORES_SELECIONADOS_ESCALA = setoresSalvos;
    if (!ULTIMO_SETOR_ESCALA) {
      ULTIMO_SETOR_ESCALA = setoresSalvos[setoresSalvos.length - 1];
      salvarEscalaSafe(chaveUltimoSetorEscalaSafe(), ULTIMO_SETOR_ESCALA);
    }
  } else if (ULTIMO_SETOR_ESCALA) {
    SETORES_SELECIONADOS_ESCALA = [ULTIMO_SETOR_ESCALA];
  } else {
    SETORES_SELECIONADOS_ESCALA = [];
  }
}

function persistirQuantidadesPorFuncao(mapa) {
  QTD_POR_FUNCAO_ESCALA = { ...mapa };
  salvarEscalaSafe(chaveQtdFuncoesEscalaSafe(), QTD_POR_FUNCAO_ESCALA);
}

function persistirUsarSetorEscala(ativo) {
  USAR_SETOR_ESCALA = Boolean(ativo);
  salvarEscalaSafe(chaveUsarSetorEscalaSafe(), USAR_SETOR_ESCALA);
}

function aplicarVisibilidadeSetorEConfig(ativo) {
  const display = ativo ? "block" : "none";
  const painelSetores = document.getElementById("painelSetoresEscala");
  const painelConfig = document.getElementById("painelConfigEscala");
  if (painelSetores) painelSetores.style.display = display;
  if (painelConfig) painelConfig.style.display = display;
}

function aoAlterarCheckboxSetorEscala(inputEl) {
  if (!exigirAlteracaoEscala("alterar setores")) return;
  const valorSetor = inputEl ? String(inputEl.value || "").trim() : "";
  const marcados = Array.from(document.querySelectorAll(".chk-setor-escala:checked"))
    .map(el => String(el.value || "").trim())
    .filter(Boolean);

  if (inputEl && inputEl.checked && valorSetor) {
    persistirSetoresSelecionadosEscala(marcados, valorSetor);
  } else if (marcados.length) {
    persistirSetoresSelecionadosEscala(marcados, marcados[marcados.length - 1]);
  } else {
    SETORES_SELECIONADOS_ESCALA = [];
    salvarEscalaSafe(chaveSetoresSelecionadosEscalaSafe(), []);
  }

  atualizarSelectMembrosPorSetorEscala();
}

function alternarSeletorSetorEscala() {
  if (!exigirAlteracaoEscala("alterar setor")) return;
  const chk = document.getElementById("chkUsarSetorEscala");
  const ativo = Boolean(chk && chk.checked);
  persistirUsarSetorEscala(ativo);
  aplicarVisibilidadeSetorEConfig(ativo);

  if (ativo) {
    const setoresParaMarcar = SETORES_SELECIONADOS_ESCALA.length
      ? SETORES_SELECIONADOS_ESCALA
      : (ULTIMO_SETOR_ESCALA ? [ULTIMO_SETOR_ESCALA] : []);
    marcarSetoresCheckboxesEscala(setoresParaMarcar);
  }

  atualizarSelectMembrosPorSetorEscala();
}

function lerQuantidadesPorFuncaoNaTela(funcoesDisponiveis) {
  const mapa = { ...QTD_POR_FUNCAO_ESCALA };
  funcoesDisponiveis.forEach((fn, idx) => {
    const chave = normEscalaTexto(fn);
    const inp = document.getElementById(`qtdFuncaoEscala_${idx}`);
    let val = inp ? parseInt(inp.value, 10) : mapa[chave];
    if (Number.isNaN(val) || val < 0) {
      val = mapa[chave] !== undefined ? mapa[chave] : obterQtdPadraoFuncao(fn);
    }
    if (ehFuncaoPortaDoPulpito(fn) && val > 1) {
      val = 1;
      if (inp) inp.value = "1";
    }
    mapa[chave] = Math.min(20, Math.max(0, val));
  });
  persistirQuantidadesPorFuncao(mapa);
  return mapa;
}

function capturarRascunhoFormEscala() {
  const funcoesDisp = obterFuncoesDisponiveisEscala();
  lerQuantidadesPorFuncaoNaTela(funcoesDisp);
  lerPrioridadePulpitoNaTela();
  const chkUsarSetor = document.getElementById("chkUsarSetorEscala");
  const usarSetor = chkUsarSetor ? Boolean(chkUsarSetor.checked) : USAR_SETOR_ESCALA;
  persistirUsarSetorEscala(usarSetor);

  return {
    titulo: document.getElementById("tituloEscala")?.value || "",
    data: document.getElementById("dataEscala")?.value || "",
    area: document.getElementById("areaEscala")?.value || "",
    integrantes: document.getElementById("integrantesEscala")?.value || "",
    obs: document.getElementById("obsEscala")?.value || "",
    usarSetor,
    setores: lerSetoresCheckboxesEscala(),
    ultimoSetor: ULTIMO_SETOR_ESCALA,
    prioridadePulpito: PRIORIDADE_PULPITO_ESCALA,
    qtdPorFuncao: { ...QTD_POR_FUNCAO_ESCALA }
  };
}

function restaurarRascunhoFormEscala(rascunho) {
  if (!rascunho) return;
  if (document.getElementById("tituloEscala")) document.getElementById("tituloEscala").value = rascunho.titulo || "";
  if (document.getElementById("dataEscala")) document.getElementById("dataEscala").value = rascunho.data || "";
  if (document.getElementById("integrantesEscala")) document.getElementById("integrantesEscala").value = rascunho.integrantes || "";
  if (document.getElementById("obsEscala")) document.getElementById("obsEscala").value = rascunho.obs || "";

  if (rascunho.prioridadePulpito !== undefined) {
    persistirPrioridadePulpitoEscala(rascunho.prioridadePulpito);
    const inpPulpito = document.getElementById("prioridadePulpitoEscala");
    if (inpPulpito) inpPulpito.value = PRIORIDADE_PULPITO_ESCALA;
  }

  if (rascunho.qtdPorFuncao) {
    persistirQuantidadesPorFuncao(rascunho.qtdPorFuncao);
    const funcoesDisp = obterFuncoesDisponiveisEscala();
    funcoesDisp.forEach((fn, idx) => {
      const inp = document.getElementById(`qtdFuncaoEscala_${idx}`);
      const v = QTD_POR_FUNCAO_ESCALA[normEscalaTexto(fn)];
      if (inp && v !== undefined) inp.value = String(v);
    });
  }

  if (rascunho.ultimoSetor) {
    ULTIMO_SETOR_ESCALA = rascunho.ultimoSetor;
    salvarEscalaSafe(chaveUltimoSetorEscalaSafe(), ULTIMO_SETOR_ESCALA);
  }

  const usarSetor = Boolean(rascunho.usarSetor);
  persistirUsarSetorEscala(usarSetor);
  const chkUsar = document.getElementById("chkUsarSetorEscala");
  if (chkUsar) chkUsar.checked = usarSetor;
  aplicarVisibilidadeSetorEConfig(usarSetor);

  marcarSetoresCheckboxesEscala(rascunho.setores || (ULTIMO_SETOR_ESCALA ? [ULTIMO_SETOR_ESCALA] : []));
  atualizarSelectMembrosPorSetorEscala();
  if (document.getElementById("areaEscala") && usarSetor && !(rascunho.setores || []).length && rascunho.area) {
    document.getElementById("areaEscala").value = rascunho.area;
  }
}

function incluirFuncaoEscala() {
  if (!exigirAlteracaoEscala("incluir funções")) return;
  const inp = document.getElementById("novaFuncaoEscala");
  const nome = inp ? inp.value.trim() : "";
  if (!nome) {
    alert("Digite o nome da nova função.");
    if (inp) inp.focus();
    return;
  }

  const rascunho = capturarRascunhoFormEscala();
  const atual = obterFuncoesDisponiveisEscala();
  if (!atual.some(x => normEscalaTexto(x) === normEscalaTexto(nome))) {
    atual.push(nome);
    salvarFuncoesDisponiveisEscala(atual);
  }
  const chaveNova = normEscalaTexto(nome);
  if (rascunho.qtdPorFuncao[chaveNova] === undefined) {
    rascunho.qtdPorFuncao[chaveNova] = obterQtdPadraoFuncao(nome);
  }

  telaEscalas();
  restaurarRascunhoFormEscala(rascunho);
}

function alterarFuncaoEscala() {
  if (!exigirAlteracaoEscala("alterar funções")) return;
  const sel = document.getElementById("selFuncaoGerenciarEscala");
  const inp = document.getElementById("editarNomeFuncaoEscala");
  const antiga = sel ? sel.value.trim() : "";
  const nova = inp ? inp.value.trim() : "";

  if (!antiga) {
    alert("Selecione uma função para alterar.");
    return;
  }
  if (!nova) {
    alert("Digite o novo nome da função.");
    if (inp) inp.focus();
    return;
  }

  const rascunho = capturarRascunhoFormEscala();
  const chaveAntiga = normEscalaTexto(antiga);
  const chaveNova = normEscalaTexto(nova);
  const qtdAntiga = rascunho.qtdPorFuncao[chaveAntiga];

  const atual = obterFuncoesDisponiveisEscala().map(fn =>
    normEscalaTexto(fn) === chaveAntiga ? nova : fn
  );
  salvarFuncoesDisponiveisEscala(atual);

  delete rascunho.qtdPorFuncao[chaveAntiga];
  rascunho.qtdPorFuncao[chaveNova] = qtdAntiga !== undefined ? qtdAntiga : obterQtdPadraoFuncao(nova);

  if (rascunho.integrantes) {
    rascunho.integrantes = rascunho.integrantes
      .split(/\r?\n/)
      .map(linha => {
        const partes = linha.split(/\s+[—–-]\s+/);
        if (partes.length >= 2) {
          const fnLinha = partes.slice(1).join(" - ").trim();
          if (normEscalaTexto(fnLinha) === chaveAntiga) {
            return `${partes[0].trim()} — ${nova}`;
          }
        }
        return linha;
      })
      .join("\n");
  }

  telaEscalas();
  restaurarRascunhoFormEscala(rascunho);
}

function excluirFuncaoEscala() {
  if (!exigirAlteracaoEscala("excluir funções")) return;
  const sel = document.getElementById("selFuncaoGerenciarEscala");
  const alvo = sel ? sel.value.trim() : "";

  if (!alvo) {
    alert("Selecione uma função para excluir.");
    return;
  }
  if (ehFuncaoPortaDoPulpito(alvo)) {
    alert('A função "Porta do Púlpito" faz parte da regra principal da escala e não pode ser excluída.');
    return;
  }

  const rascunho = capturarRascunhoFormEscala();
  delete rascunho.qtdPorFuncao[normEscalaTexto(alvo)];
  const restante = obterFuncoesDisponiveisEscala().filter(
    fn => normEscalaTexto(fn) !== normEscalaTexto(alvo)
  );
  salvarFuncoesDisponiveisEscala(restante);

  telaEscalas();
  restaurarRascunhoFormEscala(rascunho);
}

function obterMembrosDisponiveisEscala() {
  const ms = lerEscalaSafe(chaveMembrosEscalaSafe(), []);
  return Array.isArray(ms) ? ms : [];
}

function coletarSetoresDeColecaoGenerica(valor) {
  if (!valor) return [];
  if (Array.isArray(valor)) {
    return valor.flatMap(coletarSetoresDeColecaoGenerica);
  }
  if (typeof valor === "object") {
    const diretos = normalizarListaEscala(
      valor.nome || valor.setor || valor.depto || valor.departamento || valor.titulo || valor.label || ""
    );
    const aninhados = [
      valor.setores,
      valor.deptos,
      valor.departamentos,
      valor.lista,
      valor.itens,
      valor.opcoes
    ].flatMap(coletarSetoresDeColecaoGenerica);
    return [...diretos, ...aninhados];
  }
  return normalizarListaEscala(valor);
}

/**
 * Busca todos os setores/departamentos cadastrados no módulo de membros e departamentos,
 * independentemente de haver algum membro vinculado a eles no momento.
 */
function obterSetoresVinculadosMembrosEscala(membros = []) {
  // Fonte única: cadastro de setores do módulo Membros
  // (Informar Cargo / Setor / Departamento / EBD).
  const chave = chaveSetoresMembrosEscalaSafe();
  const cadastro = lerEscalaSafe(chave, []);

  // Aceita tanto listas simples quanto listas de objetos.
  const setoresCadastrados = coletarSetoresDeColecaoGenerica(cadastro);

  // Remove duplicados sem alterar a grafia cadastrada.
  const vistos = new Set();
  return setoresCadastrados.filter(setor => {
    const nome = String(setor || "").trim();
    const normalizado = normEscalaTexto(nome);
    if (!normalizado || vistos.has(normalizado)) return false;
    vistos.add(normalizado);
    return true;
  });
}

function obterSetoresMembroEscala(m) {
  if (!m || typeof m !== "object") return [];
  const camposPossiveis = [
    m.localEscala,
    m.setorEscala,
    m.localNaEscala,
    m.setores,
    m.setor,
    m.depto,
    m.departamento,
    m.area,
    m.posto
  ];
  const vistos = new Set();
  const resultado = [];

  camposPossiveis.flatMap(coletarSetoresDeColecaoGenerica).forEach(st => {
    const chave = normEscalaTexto(st);
    if (!chave || vistos.has(chave)) return;
    vistos.add(chave);
    resultado.push(st);
  });

  return resultado;
}

function obterSetoresEspecificosMembroEscala(m) {
  return obterSetoresMembroEscala(m).filter(st => {
    const n = normEscalaTexto(st);
    return n && n !== "geral" && n !== "nenhum" && n !== "nenhuma";
  });
}

function obterCargosMembroEscala(m) {
  if (!m || typeof m !== "object") return [];
  const listaCargos = coletarSetoresDeColecaoGenerica(m.cargos);
  const listaCargo = coletarSetoresDeColecaoGenerica(m.cargo);
  const vistos = new Set();
  const resultado = [];

  [...listaCargos, ...listaCargo].forEach(cg => {
    const chave = normEscalaTexto(cg);
    if (!chave || vistos.has(chave)) return;
    vistos.add(chave);
    resultado.push(cg);
  });

  return resultado;
}

function membroPertenceAosSetores(m, termosSetorNorm = []) {
  if (!Array.isArray(termosSetorNorm) || !termosSetorNorm.length) return true;
  const setoresMembro = obterSetoresMembroEscala(m).map(normEscalaTexto).filter(Boolean);
  if (!setoresMembro.length) return false;
  return setoresMembro.some(stMembro =>
    termosSetorNorm.some(alvo => stMembro === alvo || stMembro.includes(alvo) || alvo.includes(stMembro))
  );
}

function lerSetoresCheckboxesEscala() {
  return Array.from(document.querySelectorAll(".chk-setor-escala:checked"))
    .map(el => String(el.value || "").trim())
    .filter(Boolean);
}

function marcarSetoresCheckboxesEscala(setores) {
  const alvo = new Set(normalizarListaEscala(setores).map(normEscalaTexto));
  const marcados = [];
  document.querySelectorAll(".chk-setor-escala").forEach(el => {
    const deveMarcar = alvo.has(normEscalaTexto(el.value));
    el.checked = deveMarcar;
    if (deveMarcar) {
      marcados.push(String(el.value || "").trim());
    }
  });
  SETORES_SELECIONADOS_ESCALA = marcados;
  salvarEscalaSafe(chaveSetoresSelecionadosEscalaSafe(), marcados);
  if (marcados.length) {
    ULTIMO_SETOR_ESCALA = marcados[marcados.length - 1];
    salvarEscalaSafe(chaveUltimoSetorEscalaSafe(), ULTIMO_SETOR_ESCALA);
  }
}

function atualizarSelectMembrosPorSetorEscala() {
  const sel = document.getElementById("selMembroRapidoEscala");
  if (!sel) return;

  const todos = obterMembrosDisponiveisEscala();
  const chkUsar = document.getElementById("chkUsarSetorEscala");
  const usarSetor = chkUsar ? Boolean(chkUsar.checked) : USAR_SETOR_ESCALA;
  const setoresMarcados = lerSetoresCheckboxesEscala();

  if (setoresMarcados.length) {
    persistirSetoresSelecionadosEscala(setoresMarcados, setoresMarcados[setoresMarcados.length - 1]);
  }

  const setoresFiltro = usarSetor
    ? (setoresMarcados.length ? setoresMarcados : (ULTIMO_SETOR_ESCALA ? [ULTIMO_SETOR_ESCALA] : []))
    : [];

  const areaEl = document.getElementById("areaEscala");
  if (areaEl && setoresFiltro.length) {
    areaEl.value = setoresFiltro.join(", ");
  } else if (areaEl && ULTIMO_SETOR_ESCALA && !areaEl.value.trim()) {
    areaEl.value = ULTIMO_SETOR_ESCALA;
  }

  let candidatos = todos;
  if (setoresFiltro.length) {
    const termosFiltro = setoresFiltro.map(normEscalaTexto);
    candidatos = todos.filter(m => membroPertenceAosSetores(m, termosFiltro));
  }

  if (!candidatos.length) {
    const rotuloSetor = setoresFiltro.length ? ` (${setoresFiltro.join(", ")})` : "";
    sel.innerHTML = `<option value="">Nenhum membro no setor${escEscalaSafe(rotuloSetor)}</option>`;
    return;
  }

  sel.innerHTML = `
    <option value="">+ Inserir membro cadastrado...</option>
    ${candidatos.map(m => `
      <option value="${escEscalaSafe(m.nome)}">${escEscalaSafe(obterDescricaoMembroEscala(m))}</option>
    `).join("")}
  `;
}

function obterDescricaoMembroEscala(m) {
  const cargos = obterCargosMembroEscala(m);
  const setores = obterSetoresMembroEscala(m);

  const tags = [
    ...cargos.map(c => `Cargo: ${c}`),
    ...setores.map(s => `Setor: ${s}`)
  ];
  const fixa = m.fixa && m.fixa !== "Nenhuma" ? ` • Fixo: ${m.fixa}` : "";
  const prio = m.prio === 1 ? "P1" : m.prio === 2 ? "P2" : "P3";
  return `${m.nome}${tags.length ? ` (${tags.join(", ")})` : ""} [${prio}${fixa}]`;
}

function chaveIdentidadeMembroEscala(m) {
  if (m && typeof m === "object") {
    if (m.id !== undefined && m.id !== null && String(m.id).trim()) {
      return `id:${String(m.id).trim()}`;
    }
    return `nome:${normEscalaTexto(m.nome)}`;
  }
  return `nome:${normEscalaTexto(m)}`;
}

function nivelPrioridadePortaDoPulpito(m, termosConfigPulpito = [], termosSetorAtivo = []) {
  if (m && m.fixa && m.fixa !== "Nenhuma" && ehFuncaoPortaDoPulpito(m.fixa)) {
    return 0;
  }

  const cargos = obterCargosMembroEscala(m);
  const setores = obterSetoresMembroEscala(m);
  const termosMembro = [...cargos, ...setores].map(normEscalaTexto).filter(Boolean);

  const alvosEspecificos = termosConfigPulpito.length ? termosConfigPulpito : termosSetorAtivo;
  if (alvosEspecificos.length && termosMembro.some(t => alvosEspecificos.some(alvo => t.includes(alvo) || alvo.includes(t)))) {
    return 1;
  }

  const temCargoEspecifico = cargos.length > 0;
  const temSetorEspecifico = setores.some(s => normEscalaTexto(s) && normEscalaTexto(s) !== "geral");
  if (temCargoEspecifico || temSetorEspecifico) {
    return 2;
  }

  return 3;
}

function gerarSugestaoAutomaticaEscala() {
  if (!exigirAlteracaoEscala("gerar escala automática")) return;

  const txtIntegrantes = document.getElementById("integrantesEscala");
  if (txtIntegrantes) {
    txtIntegrantes.value = "";
  }

  carregarPreferenciasFuncoesEscala();

  const todos = obterMembrosDisponiveisEscala();
  if (!todos.length) {
    alert("Cadastre membros primeiro na aba Membros para gerar uma escala.");
    return;
  }

  const funcoesDisp = obterFuncoesDisponiveisEscala();
  const qtdPorFuncao = lerQuantidadesPorFuncaoNaTela(funcoesDisp);
  const prioridadePulpitoRaw = lerPrioridadePulpitoNaTela();

  const slotsFuncao = [];
  funcoesDisp.forEach(fn => {
    const chave = normEscalaTexto(fn);
    let qtd = Number(qtdPorFuncao[chave] ?? 0);
    if (ehFuncaoPortaDoPulpito(fn) && qtd > 1) qtd = 1;
    for (let i = 0; i < qtd; i++) {
      slotsFuncao.push(fn);
    }
  });

  if (!slotsFuncao.length) {
    alert("Defina a quantidade de pelo menos 1 pessoa em alguma função antes de gerar.");
    return;
  }

  const chkUsar = document.getElementById("chkUsarSetorEscala");
  const usarSetor = chkUsar ? Boolean(chkUsar.checked) : USAR_SETOR_ESCALA;
  const setoresMarcados = lerSetoresCheckboxesEscala();
  const areaInput = document.getElementById("areaEscala");
  const areaTexto = areaInput ? areaInput.value.trim() : "";

  const baseSetores = usarSetor
    ? (setoresMarcados.length
        ? setoresMarcados
        : (ULTIMO_SETOR_ESCALA ? [ULTIMO_SETOR_ESCALA] : normalizarListaEscala(areaTexto)))
    : [];

  const termosFiltro = baseSetores.map(normEscalaTexto).filter(Boolean);
  const termosConfigPulpito = normalizarListaEscala(prioridadePulpitoRaw).map(normEscalaTexto);

  let candidatos = todos.map(m => ({ ...m }));
  if (termosFiltro.length) {
    candidatos = candidatos.filter(m => membroPertenceAosSetores(m, termosFiltro));
    if (!candidatos.length) {
      alert(`Nenhum membro encontrado no setor selecionado (${baseSetores.join(", ")}).`);
      return;
    }
  }

  const escalasSalvas = lerEscalaSafe(chaveEscalasSafe(), []);
  const contagemUso = new Map();
  const ultimaAparicaoIdx = new Map();

  // Ordena o histórico pela data real da escala. Assim o rodízio não depende
  // da ordem em que as escalas foram gravadas no armazenamento.
  function dataOrdemEscala(item, indice) {
    const valor = item && (item.data || item.dataEscala || item.dataEvento || item.dia || item.createdAt);
    if (valor) {
      const texto = String(valor).trim();
      let data = new Date(texto);
      if (Number.isNaN(data.getTime())) {
        const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (br) data = new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]));
      }
      if (!Number.isNaN(data.getTime())) return data.getTime();
    }
    // Fallback para escalas antigas sem data reconhecível.
    return indice;
  }

  const historicoOrdenado = escalasSalvas
    .map((item, indice) => ({ item, ordem: dataOrdemEscala(item, indice), indice }))
    .filter(reg => !(ID_ESCALA_EDITANDO !== null && String(reg.item.id) === String(ID_ESCALA_EDITANDO)))
    .sort((a, b) => a.ordem - b.ordem || b.indice - a.indice);

  const membrosNaUltimaEscala = new Set();
  const registroUltimaEscala = historicoOrdenado.length
    ? historicoOrdenado[historicoOrdenado.length - 1]
    : null;

  historicoOrdenado.forEach((registro, idxHistorico) => {
    const itens = Array.isArray(registro.item.integrantes) ? registro.item.integrantes : [];
    itens.forEach(it => {
      if (registro === registroUltimaEscala) {
        if (it && it.nome) membrosNaUltimaEscala.add(`nome:${normEscalaTexto(it.nome)}`);
        if (it && it.membroId !== undefined && it.membroId !== null && String(it.membroId).trim()) {
          membrosNaUltimaEscala.add(`id:${String(it.membroId).trim()}`);
        }
      }
      const chaves = new Set();
      if (it.membroId !== undefined && it.membroId !== null && String(it.membroId).trim()) {
        chaves.add(`id:${String(it.membroId).trim()}`);
      }
      if (it.nome) chaves.add(`nome:${normEscalaTexto(it.nome)}`);
      chaves.forEach(ch => {
        contagemUso.set(ch, (contagemUso.get(ch) || 0) + 1);
        // Como o histórico está do mais antigo para o mais recente, sobrescrever
        // guarda a última participação real de cada membro.
        ultimaAparicaoIdx.set(ch, idxHistorico);
      });
    });
  });

  // Recupera também os objetos dos membros da escala anterior. Eles são
  // necessários como último recurso quando não há pessoas suficientes fora
  // da escala anterior para preencher todas as vagas. Sem esta lista, a
  // segunda geração podia parar com erro quando todos os disponíveis já
  // tinham sido escalados na semana anterior.
  const membrosDaUltimaEscala = todos.filter(m => {
    const chaveId = chaveIdentidadeMembroEscala(m);
    const chaveNome = `nome:${normEscalaTexto(m && m.nome)}`;
    return membrosNaUltimaEscala.has(chaveId) || membrosNaUltimaEscala.has(chaveNome);
  });

  function obterUsoMembro(m) {
    const idCh = m && m.id ? `id:${String(m.id).trim()}` : null;
    const nomeCh = `nome:${normEscalaTexto(m.nome)}`;
    return Math.max(
      idCh ? (contagemUso.get(idCh) || 0) : 0,
      contagemUso.get(nomeCh) || 0
    );
  }

  function obterDistanciaUltimaEscala(m) {
    const idCh = m && m.id ? `id:${String(m.id).trim()}` : null;
    const nomeCh = `nome:${normEscalaTexto(m.nome)}`;
    const idxId = idCh && ultimaAparicaoIdx.has(idCh) ? ultimaAparicaoIdx.get(idCh) : -1;
    const idxNome = ultimaAparicaoIdx.has(nomeCh) ? ultimaAparicaoIdx.get(nomeCh) : -1;
    const maisRecente = Math.max(idxId, idxNome);
    // Nunca escalado vem primeiro; depois, quem está há mais tempo sem participar.
    return maisRecente === -1 ? -1 : maisRecente;
  }

  candidatos.sort((a, b) => {
    const usoA = obterUsoMembro(a);
    const usoB = obterUsoMembro(b);
    if (usoA !== usoB) return usoA - usoB;

    const distA = obterDistanciaUltimaEscala(a);
    const distB = obterDistanciaUltimaEscala(b);
    if (distA !== distB) return distA - distB;

    const prioA = Number(a.prio || 3);
    const prioB = Number(b.prio || 3);
    if (prioA !== prioB) return prioA - prioB;

    return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR");
  });

  // Regra de rodízio: quem participou da escala imediatamente anterior
  // fica fora da primeira rodada. Só volta se ainda sobrarem vagas depois
  // de distribuir para os demais membros disponíveis.
  const candidatosRodizio = candidatos.filter(m => {
    const chave = chaveIdentidadeMembroEscala(m);
    const nomeChave = `nome:${normEscalaTexto(m.nome)}`;
    return !membrosNaUltimaEscala.has(chave) && !membrosNaUltimaEscala.has(nomeChave);
  });

  const usadasMembroChave = new Set();
  const setoresOcupadosNaEscala = new Set();
  const atribuicoes = new Array(slotsFuncao.length).fill(null);

  // 1) Preferências de função/local: cada vaga é preenchida primeiro
  // por quem marcou aquela função como preferência no cadastro.
  // O rodízio é independente para cada função: quem já ocupou a preferência
  // menos vezes (e há mais tempo) passa na frente na próxima escala.
  const usoPreferenciaFuncao = new Map();
  const ultimaPreferenciaFuncao = new Map();

  function chavePreferencia(membro, funcao) {
    return `nome:${normEscalaTexto(membro && membro.nome)}|${normEscalaTexto(funcao)}`;
  }

  function funcaoDoRegistroEscala(item) {
    if (!item) return '';
    if (typeof item === 'object') {
      const direta = item.funcao || item.cargo || item.setorEscala || item.localEscala;
      if (direta) return String(direta).trim();
      const texto = item.descricao || item.texto || item.nomeCompleto || '';
      if (texto) item = texto;
      else return '';
    }
    const texto = String(item);
    const separadores = [' — ', ' – ', ' - ', ' | '];
    for (const sep of separadores) {
      const pos = texto.lastIndexOf(sep);
      if (pos >= 0) return texto.slice(pos + sep.length).trim();
    }
    return '';
  }

  historicoOrdenado.forEach((registro, idxHistorico) => {
    const itens = Array.isArray(registro.item.integrantes) ? registro.item.integrantes : [];
    itens.forEach(it => {
      const nome = it && typeof it === 'object' ? (it.nome || it.membroNome || '') : String(it || '').split(' — ')[0];
      const membroRef = it && typeof it === 'object'
        ? { id: it.membroId || it.id, nome }
        : { nome };
      const funcao = funcaoDoRegistroEscala(it);
      if (!nome || !funcao) return;
      const chave = chavePreferencia(membroRef, funcao);
      usoPreferenciaFuncao.set(chave, (usoPreferenciaFuncao.get(chave) || 0) + 1);
      ultimaPreferenciaFuncao.set(chave, idxHistorico);
    });
  });

  // A preferência de escala vem EXCLUSIVAMENTE dos checkboxes gravados em
  // m.preferenciasEscala. Cargo, setor e campo "fixa" não transformam alguém
  // em preferido de uma função: isso evitava, por exemplo, colocar Igor na
  // Porta do Púlpito sem ele ter marcado essa opção.
  function preferenciasDoMembro(m) {
    const marcadas = Array.isArray(m && m.preferenciasEscala)
      ? m.preferenciasEscala
      : normalizarListaEscala(m && m.preferenciasEscala);
    return [...new Set(marcadas.map(normEscalaTexto).filter(Boolean))];
  }

  function membroPrefereFuncao(m, fn) {
    const fnNorm = normEscalaTexto(fn);
    return preferenciasDoMembro(m).some(pref => pref === fnNorm);
  }

  // Uma função com checkbox de preferência marcado por pelo menos um membro
  // fica RESERVADA a esse grupo. O rodízio geral nunca coloca um não-preferido
  // nessa vaga, mesmo quando o preferido participou da escala anterior em
  // outro setor ou já foi usado em outra vaga desta mesma escala.
  function funcaoTemPreferidos(fn) {
    // Consulta todos os membros cadastrados, não apenas os que passaram pelo
    // filtro de setor desta escala. Assim um filtro não libera a vaga para
    // alguém sem a preferência marcada.
    return todos.some(m => membroPrefereFuncao(m, fn));
  }

  // Primeiro preenche as vagas preferenciais. Diferente do rodízio geral,
  // esta fila considera TODOS os candidatos, inclusive quem esteve na escala
  // anterior em outro setor. Só impede repetir a mesma pessoa nesta escala.
  slotsFuncao.forEach((fn, idxSlot) => {
    if (atribuicoes[idxSlot]) return;
    // Normaliza a função desta vaga antes de registrar a ocupação.
    // Sem esta variável, o clique gerava ReferenceError (fnNorm is not defined)
    // assim que tentava atribuir um membro com preferência.
    const fnNorm = normEscalaTexto(fn);
    const preferidos = candidatos.filter(m => {
      const ch = chaveIdentidadeMembroEscala(m);
      return !usadasMembroChave.has(ch) && membroPrefereFuncao(m, fn);
    });
    if (!preferidos.length) return;

    preferidos.sort((a, b) => {
      const chaveA = chavePreferencia(a, fn);
      const chaveB = chavePreferencia(b, fn);
      // A fila da preferência é definida pela última vez em que cada
      // membro ocupou ESTA função. Quem nunca ocupou (ou está há mais
      // tempo sem ocupá-la) vem primeiro, mesmo que tenha sido escalado
      // recentemente em outro setor.
      const ultimaA = ultimaPreferenciaFuncao.has(chaveA) ? ultimaPreferenciaFuncao.get(chaveA) : -1;
      const ultimaB = ultimaPreferenciaFuncao.has(chaveB) ? ultimaPreferenciaFuncao.get(chaveB) : -1;
      if (ultimaA !== ultimaB) return ultimaA - ultimaB;
      const usoA = usoPreferenciaFuncao.get(chaveA) || 0;
      const usoB = usoPreferenciaFuncao.get(chaveB) || 0;
      if (usoA !== usoB) return usoA - usoB;
      const geralA = obterUsoMembro(a);
      const geralB = obterUsoMembro(b);
      if (geralA !== geralB) return geralA - geralB;
      const distA = obterDistanciaUltimaEscala(a);
      const distB = obterDistanciaUltimaEscala(b);
      if (distA !== distB) return distA - distB;
      return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
    });

    const escolhido = preferidos[0];
    usadasMembroChave.add(chaveIdentidadeMembroEscala(escolhido));
    setoresOcupadosNaEscala.add(fnNorm);
    atribuicoes[idxSlot] = `${escolhido.nome} — ${fn}`;
  });

  // 2) Demais vagas: qualquer membro ainda não usado pode ocupar outro setor,
  // inclusive quem tem preferência definida mas não foi escolhido nela nesta semana.
  let idxFila = 0;
  slotsFuncao.forEach((fn, idxSlot) => {
    if (atribuicoes[idxSlot]) return;
    // Se há pessoas com esta preferência cadastrada, não preencher com
    // alguém de fora do grupo. A vaga fica aguardando a fila preferencial.
    if (funcaoTemPreferidos(fn)) return;
    while (idxFila < candidatosRodizio.length && usadasMembroChave.has(chaveIdentidadeMembroEscala(candidatosRodizio[idxFila]))) {
      idxFila++;
    }
    if (idxFila < candidatosRodizio.length) {
      const escolhido = candidatosRodizio[idxFila];
      usadasMembroChave.add(chaveIdentidadeMembroEscala(escolhido));
      setoresOcupadosNaEscala.add(normEscalaTexto(fn));
      atribuicoes[idxSlot] = `${escolhido.nome} — ${fn}`;
      idxFila++;
    }
  });



  // Se ainda houver vagas e nenhum outro membro puder preenchê-las, permite
  // repetir alguém da escala anterior. Nunca repete a mesma pessoa nesta escala.
  if (atribuicoes.some(valor => !valor)) {
    // Se todos os membros aptos já participaram da escala anterior, libera
    // a repetição apenas como último recurso, mas ainda respeita a fila da
    // preferência: primeiro tenta o próximo membro do local/função preferido.
    slotsFuncao.forEach((fn, idxSlot) => {
      if (atribuicoes[idxSlot]) return;
      const fnNorm = normEscalaTexto(fn);
      const preferidosAnteriores = membrosDaUltimaEscala.filter(m => {
        const ch = chaveIdentidadeMembroEscala(m);
        return !usadasMembroChave.has(ch) && preferenciasDoMembro(m).some(pref =>
          pref === fnNorm || pref.includes(fnNorm) || fnNorm.includes(pref)
        );
      });
      preferidosAnteriores.sort((a, b) => {
        const chaveA = chavePreferencia(a, fn);
        const chaveB = chavePreferencia(b, fn);
        // Mantém a mesma fila de preferência no caso de precisar recorrer
        // a alguém que participou da escala imediatamente anterior.
        const ultimaA = ultimaPreferenciaFuncao.has(chaveA) ? ultimaPreferenciaFuncao.get(chaveA) : -1;
        const ultimaB = ultimaPreferenciaFuncao.has(chaveB) ? ultimaPreferenciaFuncao.get(chaveB) : -1;
        if (ultimaA !== ultimaB) return ultimaA - ultimaB;
        const usoA = usoPreferenciaFuncao.get(chaveA) || 0;
        const usoB = usoPreferenciaFuncao.get(chaveB) || 0;
        return usoA - usoB;
      });
      if (!preferidosAnteriores.length) return;
      const escolhido = preferidosAnteriores[0];
      usadasMembroChave.add(chaveIdentidadeMembroEscala(escolhido));
      setoresOcupadosNaEscala.add(fnNorm);
      atribuicoes[idxSlot] = `${escolhido.nome} — ${fn}`;
    });

    // Se ainda faltar alguém, completa com os demais da escala anterior.
    membrosDaUltimaEscala.forEach(m => {
      if (!atribuicoes.some(valor => !valor)) return;
      const ch = chaveIdentidadeMembroEscala(m);
      if (usadasMembroChave.has(ch)) return;
      const idxSlot = atribuicoes.findIndex((valor, i) => !valor && !funcaoTemPreferidos(slotsFuncao[i]));
      if (idxSlot < 0) return;
      const fn = slotsFuncao[idxSlot];
      usadasMembroChave.add(ch);
      setoresOcupadosNaEscala.add(normEscalaTexto(fn));
      atribuicoes[idxSlot] = `${m.nome} — ${fn}`;
    });
  }
  const linhas = atribuicoes.filter(Boolean);
  if (txtIntegrantes) {
    txtIntegrantes.value = linhas.join("\n");
  }
}

function parseIntegrantesTexto(texto) {
  return String(texto || "")
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)
    .map(linha => {
      const partes = linha.split(/\s+[—–-]\s+/);
      if (partes.length >= 2) {
        return {
          nome: partes[0].trim(),
          funcao: partes.slice(1).join(" - ").trim()
        };
      }
      return {
        nome: linha,
        funcao: "Escalado"
      };
    });
}

function addEscala() {
  if (!exigirAlteracaoEscala(ID_ESCALA_EDITANDO !== null ? "alterar escalas" : "criar escalas")) return;

  const funcoesDisp = obterFuncoesDisponiveisEscala();
  lerQuantidadesPorFuncaoNaTela(funcoesDisp);
  lerPrioridadePulpitoNaTela();

  const tituloEl = document.getElementById("tituloEscala");
  const dataEl = document.getElementById("dataEscala");
  const areaEl = document.getElementById("areaEscala");
  const integrantesEl = document.getElementById("integrantesEscala");
  const obsEl = document.getElementById("obsEscala");

  const titulo = tituloEl ? tituloEl.value.trim() : "";
  const data = dataEl ? dataEl.value.trim() : "";
  const setoresMarcados = lerSetoresCheckboxesEscala();
  const areaDigitada = areaEl ? areaEl.value.trim() : "";
  const setoresEfetivos = setoresMarcados.length
    ? setoresMarcados
    : (normalizarListaEscala(areaDigitada).length
        ? normalizarListaEscala(areaDigitada)
        : (ULTIMO_SETOR_ESCALA ? [ULTIMO_SETOR_ESCALA] : []));
  const area = setoresEfetivos.join(", ");
  const integrantesTexto = integrantesEl ? integrantesEl.value.trim() : "";
  const observacao = obsEl ? obsEl.value.trim() : "";

  if (!titulo) {
    alert("Informe o título ou culto da escala!");
    if (tituloEl) tituloEl.focus();
    return;
  }

  const integrantes = parseIntegrantesTexto(integrantesTexto);
  if (!integrantes.length) {
    alert("Adicione pelo menos um integrante (um por linha ou use 'Gerar escala automática').");
    if (integrantesEl) integrantesEl.focus();
    return;
  }

  const qtdPortaPulpito = integrantes.filter(it => ehFuncaoPortaDoPulpito(it.funcao)).length;
  if (qtdPortaPulpito > 1) {
    alert("Só pode ter uma pessoa escalada na Porta do Púlpito por escala!");
    if (integrantesEl) integrantesEl.focus();
    return;
  }

  if (setoresEfetivos.length) {
    persistirSetoresSelecionadosEscala(setoresEfetivos, setoresEfetivos[setoresEfetivos.length - 1]);
  }

  const chave = chaveEscalasSafe();
  const lista = lerEscalaSafe(chave, []);

  const dados = {
    titulo,
    data,
    area,
    setores: setoresEfetivos,
    integrantes,
    observacao
  };

  if (ID_ESCALA_EDITANDO !== null) {
    const idx = lista.findIndex(x => String(x.id) === String(ID_ESCALA_EDITANDO));
    if (idx >= 0) {
      lista[idx] = { ...lista[idx], ...dados };
    }
    ID_ESCALA_EDITANDO = null;
  } else {
    lista.unshift({ id: uidEscalaSafe(), ...dados });
  }

  salvarEscalaSafe(chave, lista);
  telaEscalas();
}

function iniciarEdicaoEscala(id) {
  if (!exigirAlteracaoEscala("editar escalas")) return;
  const lista = lerEscalaSafe(chaveEscalasSafe(), []);
  const alvo = lista.find(x => String(x.id) === String(id));
  if (!alvo) return;

  ID_ESCALA_EDITANDO = alvo.id;
  const setoresAlvo = normalizarListaEscala(alvo.setores).length
    ? normalizarListaEscala(alvo.setores)
    : normalizarListaEscala(alvo.area);

  if (setoresAlvo.length) {
    persistirSetoresSelecionadosEscala(setoresAlvo, setoresAlvo[setoresAlvo.length - 1]);
    persistirUsarSetorEscala(true);
  }

  telaEscalas();

  const tituloEl = document.getElementById("tituloEscala");
  const dataEl = document.getElementById("dataEscala");
  const areaEl = document.getElementById("areaEscala");
  const integrantesEl = document.getElementById("integrantesEscala");
  const obsEl = document.getElementById("obsEscala");

  marcarSetoresCheckboxesEscala(setoresAlvo);
  atualizarSelectMembrosPorSetorEscala();

  if (tituloEl) tituloEl.value = alvo.titulo || "";
  if (dataEl) dataEl.value = alvo.data || "";
  if (areaEl) areaEl.value = alvo.area || setoresAlvo.join(", ");
  if (integrantesEl) {
    integrantesEl.value = (alvo.integrantes || [])
      .map(it => (it.funcao && it.funcao !== "Escalado" ? `${it.nome} — ${it.funcao}` : it.nome))
      .join("\n");
  }
  if (obsEl) obsEl.value = alvo.observacao || "";
  if (tituloEl) tituloEl.focus();
}

function cancelarEdicaoEscala() {
  ID_ESCALA_EDITANDO = null;
  telaEscalas();
}

function delEscala(id) {
  if (!exigirAlteracaoEscala("excluir escalas")) return;
  if (String(ID_ESCALA_EDITANDO) === String(id)) {
    ID_ESCALA_EDITANDO = null;
  }
  const chave = chaveEscalasSafe();
  salvarEscalaSafe(chave, lerEscalaSafe(chave, []).filter(x => String(x.id) !== String(id)));
  telaEscalas();
}

function adicionarMembroAoTextareaEscala() {
  if (!exigirAlteracaoEscala("adicionar integrantes")) return;
  const selMembro = document.getElementById("selMembroRapidoEscala");
  const selFuncao = document.getElementById("selFuncaoMembroEscala");
  const txt = document.getElementById("integrantesEscala");
  if (!selMembro || !txt || !selMembro.value) return;

  const nome = selMembro.value.trim();
  const membroObj = obterMembrosDisponiveisEscala().find(m => normEscalaTexto(m.nome) === normEscalaTexto(nome));
  const setoresDoMembro = obterSetoresEspecificosMembroEscala(membroObj);
  const atuais = parseIntegrantesTexto(txt.value);
  const jaOcupados = new Set(atuais.map(it => normEscalaTexto(it.funcao)));

  const setorLivreMembro = setoresDoMembro.find(st => !jaOcupados.has(normEscalaTexto(st)));
  const funcaoEscolhida = setorLivreMembro || (selFuncao && selFuncao.value ? selFuncao.value.trim() : "Rodízio");

  if (ehFuncaoPortaDoPulpito(funcaoEscolhida) && atuais.some(it => ehFuncaoPortaDoPulpito(it.funcao))) {
    alert("Só pode ter uma pessoa escalada na Porta do Púlpito por escala!");
    return;
  }

  const novaLinha = `${nome} — ${funcaoEscolhida}`;
  const atual = txt.value.trim();
  txt.value = atual ? `${atual}\n${novaLinha}` : novaLinha;
  selMembro.selectedIndex = 0;
}

function listarEscalas() {
  const div = document.getElementById("listaEscalas");
  if (!div) return;

  const todas = lerEscalaSafe(chaveEscalasSafe(), []);
  const filtroNorm = normEscalaTexto(FILTRO_ESCALA_TEXTO);
  const editavel = podeAlterarEscalaAtual();

  const filtradas = todas.filter(e => {
    if (!filtroNorm) return true;
    const alvo = normEscalaTexto([
      e.titulo,
      e.data,
      e.area,
      ...(normalizarListaEscala(e.setores)),
      e.observacao,
      ...(e.integrantes || []).flatMap(i => [i.nome, i.funcao])
    ].filter(Boolean).join(" "));
    return alvo.includes(filtroNorm);
  });

  if (!filtradas.length) {
    div.innerHTML = "<p>Nenhuma escala cadastrada ou encontrada.</p>";
    return;
  }

  div.innerHTML = filtradas.map(e => {
    const itens = Array.isArray(e.integrantes) ? e.integrantes : [];
    const setoresExibicao = normalizarListaEscala(e.setores).length
      ? normalizarListaEscala(e.setores)
      : normalizarListaEscala(e.area);

    return `
      <div class="item">
        <div style="flex:1; min-width:220px;">
          <strong>${escEscalaSafe(e.titulo)}</strong>
          <p style="margin:4px 0;">
            ${e.data ? `📅 <strong>${escEscalaSafe(e.data)}</strong> • ` : ""}
            <span>${itens.length} escalado(s)</span>
          </p>
          ${setoresExibicao.map(st => `<span class="badge">Setor: ${escEscalaSafe(st)}</span>`).join(" ")}
          <ul style="margin:8px 0 6px 0; padding:0; list-style:none; display:flex; flex-direction:column; gap:6px;">
            ${itens.map((it, idxIt) => {
              const tel = formatarTelefoneVisualEscala(obterTelefoneMembroPorNomeEscala(it.nome));
              return `
                <li style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; background:#f8fafc; padding:6px 8px; border-radius:8px; border:1px solid #e2e8f0;">
                  <div>
                    <strong>${escEscalaSafe(it.nome)}</strong>
                    ${it.funcao ? ` — <span class="badge">${escEscalaSafe(it.funcao)}</span>` : ""}
                    ${tel ? `<span style="font-size:0.76rem; color:#64748b; margin-left:4px;">📱 ${escEscalaSafe(tel)}</span>` : ""}
                  </div>
                  <button type="button" class="tab-btn" style="padding:4px 9px; font-size:0.75rem; background:#16a34a; color:#ffffff; border-color:#15803d;"
                          onclick="enviarEscalaWhatsAppMembro('${escEscalaSafe(e.id)}', ${idxIt})">
                    📱 WhatsApp
                  </button>
                </li>
              `;
            }).join("")}
          </ul>
          ${e.observacao ? `<p style="margin:4px 0 0; font-size:0.84rem; color:#475569;">📝 ${escEscalaSafe(e.observacao)}</p>` : ""}
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end; align-items:flex-start;">
          <button type="button" class="tab-btn" style="padding:7px 10px; font-size:0.78rem; background:#15803d; color:#ffffff; border-color:#166534;"
                  onclick="enviarEscalaCompletaWhatsApp('${escEscalaSafe(e.id)}')">
            📤 WhatsApp (Todos)
          </button>
          ${editavel
            ? `
              <button type="button" class="btn" style="width:auto; margin-top:0; min-height:auto; padding:7px 11px; font-size:0.78rem;"
                      onclick="iniciarEdicaoEscala('${escEscalaSafe(e.id)}')">Alterar</button>
              <button type="button" class="btn-del" onclick="delEscala('${escEscalaSafe(e.id)}')">Excluir</button>
            `
            : ""}
        </div>
      </div>
    `;
  }).join("");
}



// ==================== ESCALA INDEPENDENTE DA SANTA CEIA ====================
function chaveFuncoesSantaCeiaSafe() { return "ig_santa_ceia_funcoes"; }
function chaveEscalasSantaCeiaSafe() { return "ig_santa_ceia_escalas"; }

function obterFuncoesSantaCeia() {
  const salvas = lerEscalaSafe(chaveFuncoesSantaCeiaSafe(), []);
  return Array.isArray(salvas) ? salvas.filter(x => x && x.nome && ["Masculina", "Feminina"].includes(x.categoria)).map(x => ({
    id: x.id || uidEscalaSafe(), nome: String(x.nome).trim(), categoria: x.categoria,
    quantidade: Math.max(1, Math.min(20, Number(x.quantidade) || 1))
  })) : [];
}

function salvarFuncoesSantaCeia(lista) {
  salvarEscalaSafe(chaveFuncoesSantaCeiaSafe(), lista);
}

function incluirFuncaoSantaCeia(categoria) {
  if (!exigirAlteracaoEscala("configurar funções da Santa Ceia")) return;
  const nomeEl = document.getElementById(categoria === "Masculina" ? "novaFuncaoSCMasculina" : "novaFuncaoSCFeminina");
  const qtdEl = document.getElementById(categoria === "Masculina" ? "qtdNovaSCMasculina" : "qtdNovaSCFeminina");
  const nome = nomeEl ? nomeEl.value.trim() : "";
  const quantidade = Math.max(1, Math.min(20, Number(qtdEl?.value) || 1));
  if (!nome) { alert("Digite o nome da função da Santa Ceia."); nomeEl?.focus(); return; }
  const lista = obterFuncoesSantaCeia();
  if (lista.some(f => f.categoria === categoria && normEscalaTexto(f.nome) === normEscalaTexto(nome))) {
    alert("Essa função já está cadastrada nessa categoria."); return;
  }
  lista.push({ id: uidEscalaSafe(), nome, categoria, quantidade });
  salvarFuncoesSantaCeia(lista);
  telaEscalas();
}

function alterarQuantidadeSantaCeia(id, valor) {
  const lista = obterFuncoesSantaCeia();
  const fn = lista.find(x => String(x.id) === String(id));
  if (!fn) return;
  fn.quantidade = Math.max(1, Math.min(20, Number(valor) || 1));
  salvarFuncoesSantaCeia(lista);
}

function excluirFuncaoSantaCeia(id) {
  if (!exigirAlteracaoEscala("excluir função da Santa Ceia")) return;
  if (!confirm("Excluir esta função da Santa Ceia? As escalas já salvas serão preservadas.")) return;
  salvarFuncoesSantaCeia(obterFuncoesSantaCeia().filter(x => String(x.id) !== String(id)));
  telaEscalas();
}

function membroParticipaSantaCeiaEscala(m) {
  return m && (m.participaSantaCeia === true || String(m.participaSantaCeia).toLowerCase() === "true" || m.participaSantaCeia === 1 || m.santaCeia === true);
}

function sexoMembroSantaCeiaEscala(m) {
  const sexo = normEscalaTexto(m?.sexo || m?.genero || "");
  if (sexo.startsWith("masc")) return "Masculina";
  if (sexo.startsWith("fem")) return "Feminina";
  return "";
}

function gerarEscalaSantaCeia() {
  if (!exigirAlteracaoEscala("gerar escala da Santa Ceia")) return;
  const funcoes = obterFuncoesSantaCeia();
  if (!funcoes.length) { alert("Cadastre primeiro as funções masculinas e/ou femininas da Santa Ceia."); return; }
  const titulo = (document.getElementById("tituloSantaCeia")?.value || "Santa Ceia").trim() || "Santa Ceia";
  const data = (document.getElementById("dataSantaCeia")?.value || "").trim();
  const membros = obterMembrosDisponiveisEscala().filter(m => membroParticipaSantaCeiaEscala(m) && sexoMembroSantaCeiaEscala(m));
  const historico = lerEscalaSafe(chaveEscalasSantaCeiaSafe(), []);
  const usados = new Set();
  const integrantes = [];
  const totalUso = new Map();
  const ultimaUso = new Map();
  historico.slice().reverse().forEach((esc, idx) => (esc.integrantes || []).forEach(it => {
    const k = String(it.membroId || normEscalaTexto(it.nome));
    totalUso.set(k, (totalUso.get(k) || 0) + 1);
    ultimaUso.set(k, idx);
  }));

  funcoes.forEach(fn => {
    const candidatos = membros.filter(m => sexoMembroSantaCeiaEscala(m) === fn.categoria && !usados.has(String(m.id || normEscalaTexto(m.nome))));
    candidatos.sort((a, b) => {
      const ka = String(a.id || normEscalaTexto(a.nome)), kb = String(b.id || normEscalaTexto(b.nome));
      const ua = totalUso.get(ka) || 0, ub = totalUso.get(kb) || 0;
      if (ua !== ub) return ua - ub;
      const la = ultimaUso.has(ka) ? ultimaUso.get(ka) : -1, lb = ultimaUso.has(kb) ? ultimaUso.get(kb) : -1;
      if (la !== lb) return la - lb;
      return String(a.nome).localeCompare(String(b.nome), "pt-BR");
    });
    candidatos.slice(0, fn.quantidade).forEach(m => {
      const k = String(m.id || normEscalaTexto(m.nome));
      usados.add(k);
      integrantes.push({ membroId: m.id || null, nome: m.nome, funcao: fn.nome, categoria: fn.categoria });
    });
  });
  if (!integrantes.length) { alert("Não há membros habilitados para a Santa Ceia com sexo cadastrado."); return; }
  const lista = lerEscalaSafe(chaveEscalasSantaCeiaSafe(), []);
  lista.unshift({ id: uidEscalaSafe(), titulo, data, integrantes, criadoEm: new Date().toISOString() });
  salvarEscalaSafe(chaveEscalasSantaCeiaSafe(), lista);
  telaEscalas();
  alert(`Escala da Santa Ceia gerada e salva com ${integrantes.length} participante(s).`);
}

function excluirEscalaSantaCeia(id) {
  if (!exigirAlteracaoEscala("excluir escala da Santa Ceia")) return;
  if (!confirm("Excluir esta escala da Santa Ceia?")) return;
  salvarEscalaSafe(chaveEscalasSantaCeiaSafe(), lerEscalaSafe(chaveEscalasSantaCeiaSafe(), []).filter(x => String(x.id) !== String(id)));
  telaEscalas();
}

function renderizarPainelSantaCeia(editavel) {
  const funcoes = obterFuncoesSantaCeia();
  const historico = lerEscalaSafe(chaveEscalasSantaCeiaSafe(), []);
  const categorias = ["Masculina", "Feminina"];
  const config = categorias.map(cat => `
    <div style="border:1px solid #e2e8f0;border-radius:9px;padding:9px;margin-top:8px;background:#fff;">
      <strong>${cat === "Masculina" ? "👨 Funções masculinas" : "👩 Funções femininas"}</strong>
      ${funcoes.filter(f => f.categoria === cat).map(f => `<div style="display:flex;align-items:center;gap:7px;margin-top:7px;flex-wrap:wrap;"><span style="flex:1;min-width:110px;">${escEscalaSafe(f.nome)}</span>${editavel ? `<label style="margin:0;font-size:.8rem;">Vagas <input type="number" min="1" max="20" value="${f.quantidade}" onchange="alterarQuantidadeSantaCeia('${escEscalaSafe(f.id)}',this.value)" style="width:58px;padding:5px;"></label><button type="button" class="btn-del" onclick="excluirFuncaoSantaCeia('${escEscalaSafe(f.id)}')">Excluir</button>` : `<span class="badge">${f.quantidade} vaga(s)</span>`}</div>`).join("") || `<p style="font-size:.82rem;color:#64748b;margin-top:6px;">Nenhuma função cadastrada.</p>`}
      ${editavel ? `<div style="display:flex;gap:6px;margin-top:9px;flex-wrap:wrap;"><input id="novaFuncaoSC${cat}" type="text" placeholder="Nome da função" style="flex:1;min-width:120px;padding:7px;"><input id="qtdNovaSC${cat}" type="number" min="1" max="20" value="1" aria-label="Quantidade de vagas" style="width:62px;padding:7px;"><button type="button" class="tab-btn" onclick="incluirFuncaoSantaCeia('${cat}')">+ Adicionar</button></div>` : ""}
    </div>`).join("");
  const lista = historico.length ? historico.map(e => `<div class="item" style="margin-top:8px;"><div style="flex:1;min-width:200px;"><strong>${escEscalaSafe(e.titulo || "Santa Ceia")}</strong><p style="margin:4px 0;font-size:.82rem;">${escEscalaSafe(e.data || "Sem data")} • ${(e.integrantes || []).length} participante(s)</p><ul style="margin:5px 0 0 18px;">${(e.integrantes || []).map((it, idx) => `<li style="margin:5px 0;">${escEscalaSafe(it.nome)} — ${escEscalaSafe(it.funcao)} (${escEscalaSafe(it.categoria || "")}) <button type="button" class="tab-btn" style="padding:3px 7px;font-size:.72rem;background:#16a34a;color:#fff;" onclick="enviarEscalaSantaCeiaWhatsApp('${escEscalaSafe(e.id)}',${idx})">📱 WhatsApp</button></li>`).join("")}</ul><button type="button" class="tab-btn" style="margin-top:8px;background:#15803d;color:#fff;" onclick="enviarTodosSantaCeiaWhatsApp('${escEscalaSafe(e.id)}')">📤 Enviar para todos</button></div>${editavel ? `<button type="button" class="btn-del" onclick="excluirEscalaSantaCeia('${escEscalaSafe(e.id)}')">Excluir</button>` : ""}</div>`).join("") : `<p style="font-size:.84rem;color:#64748b;margin-top:8px;">Nenhuma escala da Santa Ceia salva.</p>`;
  return `<section style="margin:16px 0;padding:12px;border:2px solid #0f766e;border-radius:12px;background:#f0fdfa;"><h3 style="margin:0 0 8px;color:#0f766e;">🍞 Escala da Santa Ceia</h3><p style="font-size:.82rem;color:#475569;margin:0 0 8px;">Escala independente da escala normal. Só entram membros marcados para participar da Santa Ceia e com sexo cadastrado. O mesmo membro pode participar das duas escalas.</p>${config}${editavel ? `<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;"><input id="tituloSantaCeia" type="text" placeholder="Título (ex.: Santa Ceia)" value="Santa Ceia" style="flex:1;min-width:140px;padding:8px;"><input id="dataSantaCeia" type="text" placeholder="Data" style="flex:1;min-width:110px;padding:8px;"><button type="button" class="tab-btn" onclick="gerarEscalaSantaCeia()">⚡ Gerar e salvar escala</button></div>` : ""}<h4 style="margin:14px 0 4px;">Histórico da Santa Ceia</h4>${lista}</section>`;
}

function telaEscalas() {
  const container = obterContainerEscalas();
  if (!container) return;

  carregarPreferenciasFuncoesEscala();

  const editavel = podeAlterarEscalaAtual();
  if (!editavel) {
    ID_ESCALA_EDITANDO = null;
  }

  const membros = obterMembrosDisponiveisEscala();
  const setoresDisponiveis = obterSetoresVinculadosMembrosEscala(membros);
  const funcoesDisponiveis = obterFuncoesDisponiveisEscala();

  const setoresAtivosParaMarcar = SETORES_SELECIONADOS_ESCALA.length
    ? SETORES_SELECIONADOS_ESCALA
    : (ULTIMO_SETOR_ESCALA ? [ULTIMO_SETOR_ESCALA] : []);
  const setoresMarcadosSet = new Set(setoresAtivosParaMarcar.map(normEscalaTexto));

  const emEdicao = Boolean(editavel && ID_ESCALA_EDITANDO !== null);
  const usarSetorAtivo = Boolean(editavel && USAR_SETOR_ESCALA);
  const displayPainel = usarSetorAtivo ? "block" : "none";
  const textoAreaInicial = setoresAtivosParaMarcar.length
    ? setoresAtivosParaMarcar.join(", ")
    : ULTIMO_SETOR_ESCALA;

  const blocoFormularioEdicao = editavel
    ? `
      ${emEdicao
        ? `<p style="font-size:0.84rem; color:#0f766e; font-weight:700; margin-bottom:10px;">✏️ Editando escala existente...</p>`
        : ""}

      <label for="tituloEscala">Título / Culto ou Evento</label>
      <input id="tituloEscala" type="text" placeholder="Ex.: Culto de Domingo à Noite">

      <label for="dataEscala">Data / Horário</label>
      <input id="dataEscala" type="text" placeholder="Ex.: 06/12/2026 - 19h">

      <div style="margin-top:10px; display:flex; flex-direction:column; gap:10px;">
        <div style="padding:10px; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc;">
          <label for="chkUsarSetorEscala" style="display:flex; align-items:center; gap:8px; margin:0; font-weight:700; cursor:pointer;">
            <input id="chkUsarSetorEscala" type="checkbox" ${usarSetorAtivo ? "checked" : ""}
                   onchange="alternarSeletorSetorEscala()"
                   style="width:16px; height:16px; min-width:16px; margin:0; cursor:pointer;">
            <span>Setor</span>
          </label>

          <div id="painelSetoresEscala" style="display:${displayPainel}; margin-top:8px;">
            <label style="margin-top:0; font-size:0.82rem;">Setores / departamentos cadastrados (marque os desejados)</label>
            <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:6px; margin-top:6px;">
              ${setoresDisponiveis.map((st, idx) => {
                const checked = setoresMarcadosSet.has(normEscalaTexto(st)) ? "checked" : "";
                return `
                  <label for="chkSetorEscala_${idx}" style="display:flex; align-items:center; gap:6px; margin:0; font-weight:600; cursor:pointer; background:#ffffff; padding:6px 8px; border:1px solid #e2e8f0; border-radius:8px;">
                    <input id="chkSetorEscala_${idx}" type="checkbox" class="chk-setor-escala" value="${escEscalaSafe(st)}" ${checked}
                           onchange="aoAlterarCheckboxSetorEscala(this)"
                           style="width:16px; height:16px; min-width:16px; margin:0; cursor:pointer;">
                    <span>${escEscalaSafe(st)}</span>
                  </label>
                `;
              }).join("")}
            </div>

            <label for="areaEscala" style="margin-top:10px;">Setor / Departamento / Área (opcional para filtro adicional)</label>
            <input id="areaEscala" type="text" value="${escEscalaSafe(textoAreaInicial)}"
                   placeholder="Ex.: Diaconato, Louvor, EBD...">
          </div>
        </div>

        <div id="painelConfigEscala" style="display:${displayPainel}; padding:10px; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc;">
          <label style="margin-top:0;">⚙️ Configuração</label>

          <label for="prioridadePulpitoEscala" style="margin-top:8px; font-size:0.82rem;">Prioridade Porta do Púlpito (setor ou cargo específico — função fixa na Porta do Púlpito entra primeiro)</label>
          <input id="prioridadePulpitoEscala" type="text" value="${escEscalaSafe(PRIORIDADE_PULPITO_ESCALA)}"
                 placeholder="Ex.: Diaconato, Presbítero, Dirigente..."
                 oninput="lerPrioridadePulpitoNaTela()"
                 onchange="lerPrioridadePulpitoNaTela()"
                 style="margin-top:4px; padding:7px 10px; font-size:0.82rem;">

          <label style="margin-top:10px; font-size:0.82rem;">Quantidade por função (salva automaticamente • Porta do Púlpito máx. 1)</label>
          <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:6px; margin-top:6px;">
            ${funcoesDisponiveis.map((fn, idx) => {
              const chave = normEscalaTexto(fn);
              const isPulpito = ehFuncaoPortaDoPulpito(fn);
              let valorAtual = QTD_POR_FUNCAO_ESCALA[chave] !== undefined
                ? QTD_POR_FUNCAO_ESCALA[chave]
                : obterQtdPadraoFuncao(fn);
              if (isPulpito && valorAtual > 1) valorAtual = 1;
              QTD_POR_FUNCAO_ESCALA[chave] = valorAtual;

              return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; background:#ffffff; padding:6px 8px; border:1px solid #e2e8f0; border-radius:8px;">
                  <label for="qtdFuncaoEscala_${idx}" style="margin:0; font-size:0.82rem; font-weight:600; flex:1;">
                    ${escEscalaSafe(fn)}${isPulpito ? " (máx. 1)" : ""}
                  </label>
                  <input id="qtdFuncaoEscala_${idx}" type="number" min="0" max="${isPulpito ? 1 : 20}" value="${valorAtual}"
                         oninput="lerQuantidadesPorFuncaoNaTela(obterFuncoesDisponiveisEscala())"
                         onchange="lerQuantidadesPorFuncaoNaTela(obterFuncoesDisponiveisEscala())"
                         style="width:54px; padding:4px 6px; font-size:0.82rem;">
                </div>
              `;
            }).join("")}
          </div>

          <label style="margin-top:10px; font-size:0.82rem;">Funções da escala (incluir, alterar ou excluir)</label>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
            <input id="novaFuncaoEscala" type="text" placeholder="Nova função..." style="flex:1; min-width:160px; padding:7px 10px; font-size:0.82rem;">
            <button type="button" class="tab-btn" style="padding:7px 10px; font-size:0.8rem;"
                    onclick="incluirFuncaoEscala()">+ Incluir função</button>
          </div>

          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
            <select id="selFuncaoGerenciarEscala" style="flex:1; min-width:150px; padding:7px 10px; font-size:0.82rem;">
              ${funcoesDisponiveis.map(fn => `<option value="${escEscalaSafe(fn)}">${escEscalaSafe(fn)}</option>`).join("")}
            </select>
            <input id="editarNomeFuncaoEscala" type="text" placeholder="Novo nome para alterar..." style="flex:1; min-width:150px; padding:7px 10px; font-size:0.82rem;">
            <button type="button" class="tab-btn" style="padding:7px 10px; font-size:0.8rem;"
                    onclick="alterarFuncaoEscala()">✏️ Alterar</button>
            <button type="button" class="btn-del" style="padding:7px 10px; font-size:0.8rem;"
                    onclick="excluirFuncaoEscala()">Excluir</button>
          </div>
        </div>
      </div>

      <div style="margin-top:10px; padding:10px; border:1px solid #e2e8f0; border-radius:10px; background:#f8fafc;">
        <label style="margin-top:0;">Montar escala</label>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:6px;">
          <button type="button" class="tab-btn" style="padding:7px 12px; font-size:0.8rem;"
                  onclick="gerarSugestaoAutomaticaEscala()">
            ⚡ Gerar escala automática
          </button>
        </div>

        ${membros.length
          ? `
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:8px;">
              <select id="selMembroRapidoEscala" style="flex:1; min-width:170px; padding:7px 10px; font-size:0.82rem;">
                <option value="">+ Inserir membro cadastrado...</option>
              </select>
              <select id="selFuncaoMembroEscala" style="min-width:140px; padding:7px 10px; font-size:0.82rem;">
                ${funcoesDisponiveis.map(fn => `<option value="${escEscalaSafe(fn)}">${escEscalaSafe(fn)}</option>`).join("")}
              </select>
              <button type="button" class="tab-btn" style="padding:7px 10px; font-size:0.8rem;"
                      onclick="adicionarMembroAoTextareaEscala()">
                Adicionar
              </button>
            </div>
          `
          : ""}
      </div>

      <label for="integrantesEscala">Integrantes e funções (1 por linha, ex.: "João Silva — Portão" • Máx. 1 na Porta do Púlpito)</label>
      <textarea id="integrantesEscala" rows="5" placeholder="Ex.:&#10;João Silva — Porta do Púlpito&#10;Maria Souza — Portão"></textarea>

      <label for="obsEscala">Observações (opcional)</label>
      <input id="obsEscala" type="text" placeholder="Ex.: Chegar 30 minutos antes">

      <button type="button" class="btn" onclick="addEscala()">
        ${emEdicao ? "Salvar alterações da escala" : "Salvar escala"}
      </button>
      ${emEdicao
        ? `<button type="button" class="btn" style="background:#64748b;" onclick="cancelarEdicaoEscala()">Cancelar edição</button>`
        : ""}
    `
    : `<p style="font-size:0.84rem; color:#475569; margin-bottom:10px;">Visualização das escalas cadastradas (somente leitura).</p>`;

  container.innerHTML = `
    <h2>📅 Escalas</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 16px;">
      <button type="button" id="btnSubAbaEscalaNormal" class="tab-btn active"
              style="display:inline-flex !important; visibility:visible !important; opacity:1 !important; position:relative; z-index:2;"
              onclick="trocarSubAbaEscalas('normal')">📋 Escala normal</button>
      <button type="button" id="btnSubAbaSantaCeia" class="tab-btn"
              style="display:inline-flex !important; visibility:visible !important; opacity:1 !important; position:relative; z-index:2;"
              onclick="trocarSubAbaEscalas('santa')">🍞 Santa Ceia</button>
    </div>

    <div id="painelSubAbaEscalaNormal">
      ${blocoFormularioEdicao}
      <h3>Escalas salvas</h3>
      <label for="buscaEscala">Pesquisar escala por título, data, setor ou pessoa</label>
      <input id="buscaEscala" type="search" value="${escEscalaSafe(FILTRO_ESCALA_TEXTO)}"
             placeholder="Digite para pesquisar..."
             oninput="FILTRO_ESCALA_TEXTO = this.value; listarEscalas();">
      <div id="listaEscalas" style="margin-top:10px;"></div>
    </div>

    <div id="painelSubAbaSantaCeia" style="display:none;">
      ${renderizarPainelSantaCeia(editavel)}
    </div>
  `;

  // Garante que os dois botões de navegação fiquem visíveis mesmo com CSS externo.
  const btnNormalSubAba = document.getElementById("btnSubAbaEscalaNormal");
  const btnSantaSubAba = document.getElementById("btnSubAbaSantaCeia");
  [btnNormalSubAba, btnSantaSubAba].forEach(btn => {
    if (btn) {
      btn.style.setProperty("display", "inline-flex", "important");
      btn.style.setProperty("visibility", "visible", "important");
      btn.style.setProperty("opacity", "1", "important");
    }
  });

  if (editavel) {
    persistirQuantidadesPorFuncao(QTD_POR_FUNCAO_ESCALA);
    persistirPrioridadePulpitoEscala(PRIORIDADE_PULPITO_ESCALA);
    persistirUsarSetorEscala(USAR_SETOR_ESCALA);
    if (setoresAtivosParaMarcar.length) {
      salvarEscalaSafe(chaveSetoresSelecionadosEscalaSafe(), setoresAtivosParaMarcar);
    }
    atualizarSelectMembrosPorSetorEscala();
  }
  listarEscalas();
  let subAbaSalva = "normal";
  try { subAbaSalva = localStorage.getItem("ig_escalas_subaba_ativa") || "normal"; } catch (e) {}
  trocarSubAbaEscalas(subAbaSalva === "santa" ? "santa" : "normal");
}

function trocarSubAbaEscalas(tipo) {
  const selecionada = tipo === "santa" ? "santa" : "normal";
  try { localStorage.setItem("ig_escalas_subaba_ativa", selecionada); } catch (e) {}
  const normal = selecionada !== "santa";
  const painelNormal = document.getElementById("painelSubAbaEscalaNormal");
  const painelSanta = document.getElementById("painelSubAbaSantaCeia");
  const botaoNormal = document.getElementById("btnSubAbaEscalaNormal");
  const botaoSanta = document.getElementById("btnSubAbaSantaCeia");
  if (painelNormal) painelNormal.style.display = normal ? "block" : "none";
  if (painelSanta) painelSanta.style.display = normal ? "none" : "block";
  if (botaoNormal) botaoNormal.classList.toggle("active", normal);
  if (botaoSanta) botaoSanta.classList.toggle("active", !normal);
}

function abrirAbaEscalas() {
  if (typeof usuarioPodeVerEscalas === "function" && !usuarioPodeVerEscalas()) {
    alert("Acesso restrito: sua conta não tem permissão para ver a aba Escalas.");
    return;
  }
  document.querySelectorAll(".tab-btn, .nav-btn, [data-aba]").forEach(el => {
    const alvo = el.getAttribute("data-aba");
    if (alvo) {
      el.classList.toggle("active", alvo === "escalas");
    } else if (el.id === "btnAbaEscalas") {
      el.classList.add("active");
    }
  });
  telaEscalas();
}

function encontrarBotoesEscalasExistentes() {
  const candidatos = Array.from(
    document.querySelectorAll("button, [role='tab'], .tab-btn, .nav-btn, [data-aba]")
  );
  const vistos = new Set();
  const resultado = [];

  candidatos.forEach(el => {
    if (!el || vistos.has(el)) return;
    const dataAba = normEscalaTexto(el.getAttribute("data-aba") || "");
    const idNorm = normEscalaTexto(el.id || "");
    const textoNorm = normEscalaTexto(el.textContent || "");

    // Considera somente o botão PRINCIPAL da navegação.
    // Não pode capturar os botões internos "Escala normal" e "Santa Ceia",
    // pois eles pertencem à tela de escalas e não à barra principal.
    const ehBotaoEscalas =
      dataAba === "escalas" ||
      idNorm === "btnabaescalas" ||
      textoNorm === "escalas" ||
      textoNorm === "📅 escalas";

    if (ehBotaoEscalas) {
      vistos.add(el);
      resultado.push(el);
    }
  });

  return resultado;
}

function garantirBotaoEscalas() {
  if (SINCRONIZANDO_DOM_ESCALAS) return;
  const podeVer = typeof usuarioPodeVerEscalas === "function" ? usuarioPodeVerEscalas() : true;
  const existentes = encontrarBotoesEscalasExistentes();

  SINCRONIZANDO_DOM_ESCALAS = true;
  if (OBS_ESCALAS_INSTANCIA) {
    try { OBS_ESCALAS_INSTANCIA.disconnect(); } catch (e) {}
  }

  try {
    let btnPrincipal = existentes[0] || null;

    if (!btnPrincipal) {
      const barraAbas =
        document.querySelector(".tabs, .nav-tabs, .menu-abas, .botoes-menu, nav, header") ||
        document.body;
      if (!barraAbas) return;

      btnPrincipal = document.createElement("button");
      btnPrincipal.id = "btnAbaEscalas";
      btnPrincipal.type = "button";
      btnPrincipal.className = "tab-btn";
      btnPrincipal.setAttribute("data-aba", "escalas");
      btnPrincipal.textContent = "📅 Escalas";
      btnPrincipal.style.cursor = "pointer";

      const btnMembros =
        document.getElementById("btnAbaMembros") ||
        document.querySelector('[data-aba="membros"]');
      if (btnMembros && btnMembros.parentNode) {
        btnMembros.parentNode.insertBefore(btnPrincipal, btnMembros.nextSibling);
      } else {
        barraAbas.appendChild(btnPrincipal);
      }
    } else if (!btnPrincipal.dataset.listenerEscalas) {
      btnPrincipal.dataset.listenerEscalas = "1";
      btnPrincipal.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        abrirAbaEscalas();
      });
    }

    existentes.slice(1).forEach(extra => {
      try { extra.remove(); } catch (e) {}
    });

    const novoDisplay = podeVer ? "" : "none";
    if (btnPrincipal.style.display !== novoDisplay) {
      btnPrincipal.style.display = novoDisplay;
    }
  } finally {
    SINCRONIZANDO_DOM_ESCALAS = false;
    conectarObservadorEscalas();
  }
}

function conectarObservadorEscalas() {
  if (!document.body || !OBS_ESCALAS_INSTANCIA) return;
  try {
    OBS_ESCALAS_INSTANCIA.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
}

function iniciarObservadorEscalas() {
  carregarPreferenciasFuncoesEscala();
  garantirBotaoEscalas();

  if (!document.body || OBS_ESCALAS_INSTANCIA) return;

  let agendado = false;
  OBS_ESCALAS_INSTANCIA = new MutationObserver(() => {
    if (SINCRONIZANDO_DOM_ESCALAS || agendado) return;
    agendado = true;
    setTimeout(() => {
      agendado = false;
      garantirBotaoEscalas();
    }, 80);
  });

  conectarObservadorEscalas();
}

Object.assign(window, {
  telaEscalas,
  abrirAbaEscalas,
  addEscala,
  iniciarEdicaoEscala,
  cancelarEdicaoEscala,
  delEscala,
  listarEscalas,
  gerarSugestaoAutomaticaEscala,
  alternarSeletorSetorEscala,
  aoAlterarCheckboxSetorEscala,
  lerQuantidadesPorFuncaoNaTela,
  lerPrioridadePulpitoNaTela,
  adicionarMembroAoTextareaEscala,
  atualizarSelectMembrosPorSetorEscala,
  incluirFuncaoEscala,
  alterarFuncaoEscala,
  excluirFuncaoEscala,
  enviarEscalaWhatsAppMembro,
  enviarEscalaCompletaWhatsApp,
  enviarEscalaSantaCeiaWhatsApp,
  enviarTodosSantaCeiaWhatsApp,
  usuarioPodeAlterarEscalas,
  garantirBotaoEscalas
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarObservadorEscalas);
} else {
  iniciarObservadorEscalas();
}
