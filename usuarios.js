const CHAVE_USUARIOS_MOD =
  (typeof K !== "undefined" && K && K.usuarios) ? K.usuarios : "ig_usuarios";

const CHAVE_SESSAO_MOD =
  (typeof K !== "undefined" && K && K.usuario) ? K.usuario : "ig_usuario_logado";

const CHAVE_FUNCOES_USUARIO_MOD = "ig_funcoes_usuario";
const CHAVE_CHECKBOXES_PERM_MOD = "ig_checkboxes_permissoes";

const CHECKBOXES_PADRAO_MOD = [
  {
    id: "chk_escalas_ver",
    rotulo: "Consultar / Ver Escalas",
    chave: "escalas_ver",
    acao: "permitir",
    aba: "escalas"
  },
  {
    id: "chk_escalas_alterar",
    rotulo: "Criar, Alterar e Excluir Escalas",
    chave: "escalas_alterar",
    acao: "permitir",
    aba: "escalas"
  },
  {
    id: "chk_membros_alterar",
    rotulo: "Acessar e Alterar Membros",
    chave: "membros_alterar",
    acao: "permitir",
    aba: "membros"
  },
  {
    id: "chk_ebd",
    rotulo: "Acessar EBD",
    chave: "ebd",
    acao: "permitir",
    aba: "ebd"
  },
  {
    id: "chk_ebd_todas_salas",
    rotulo: "Ver todas as salas da EBD (desmarque para restringir à sala vinculada)",
    chave: "ebdTodasSalas",
    acao: "permitir",
    aba: "ebd"
  },
  {
    id: "chk_ebd_restrita",
    rotulo: "Acesso Restrito EBD (Apenas Chamada e Relatórios)",
    chave: "ebdRestrita",
    acao: "permitir",
    aba: "ebd"
  },
  {
    id: "chk_louvor",
    rotulo: "Acessar Louvor",
    chave: "louvor",
    acao: "permitir",
    aba: "louvor"
  },
  {
    id: "chk_louvor_cadastrar",
    rotulo: "Louvor: Cadastrar novas músicas",
    chave: "louvor_musicas_cadastrar",
    acao: "permitir",
    aba: ""
  },
  {
    id: "chk_louvor_editar",
    rotulo: "Louvor: Editar e excluir músicas",
    chave: "louvor_musicas_editar",
    acao: "permitir",
    aba: ""
  },
  {
    id: "chk_louvor_repertorios",
    rotulo: "Louvor: Criar e excluir repertórios",
    chave: "louvor_repertorios_criar",
    acao: "permitir",
    aba: ""
  },
  {
    id: "chk_louvor_enviar_midia",
    rotulo: "Louvor: Enviar repertórios para Mídia",
    chave: "louvor_enviar_midia",
    acao: "permitir",
    aba: ""
  },
  {
    id: "chk_midia",
    rotulo: "Acessar Área Mídia (repertórios e arquivos)",
    chave: "midia",
    acao: "permitir",
    aba: "midia"
  },
  {
    id: "chk_publicar_mural",
    rotulo: "Publicar no Mural",
    chave: "publicarMural",
    acao: "permitir",
    aba: "mural"
  },
  {
    id: "chk_restrita",
    rotulo: "Acessar Área Restrita",
    chave: "restrita",
    acao: "permitir",
    aba: "restrita"
  }
];

const FUNCOES_PADRAO_MOD = [
  "Pastor",
  "Cooperador",
  "Diácono",
  "Presbítero",
  "Secretário(a)",
  "Secretária da EBD Jovens",
  "Líder de Setor",
  "Membro"
];

let ESTADO_USUARIOS_MOD = {
  editandoId: null,
  marcadosTemp: null,
  usuariosRemotos: [],
  carregando: false
};

function escMod(t) {
  if (typeof esc === "function") {
    try { return esc(t); } catch (e) {}
  }
  return String(t ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function lerMod(chave, padrao) {
  if (!chave) return padrao;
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

function salvarMod(chave, valor) {
  if (!chave) return;
  if (typeof salvar === "function") {
    try { salvar(chave, valor); } catch (e) {}
  }
  try {
    localStorage.setItem(String(chave), JSON.stringify(valor));
  } catch (e) {}
}

function uidMod() {
  if (typeof uid === "function") {
    try { return String(uid()); } catch (e) {}
  }
  return `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function obterUsuarioAtualMod() {
  if (typeof sessaoEstaDeslogada === "function" && sessaoEstaDeslogada()) return null;
  if (window._sessaoEncerradaManualmente) return null;
  if (typeof obterUsuarioLogado === "function") {
    try { return obterUsuarioLogado(); } catch (e) {}
  }
  return lerMod(CHAVE_SESSAO_MOD, null);
}

function podeGerenciarUsuariosMod() {
  const u = obterUsuarioAtualMod();
  if (!u) return false;
  const id = String(u.id || "").trim().toLowerCase();
  const login = String(u.usuario || "").trim().toLowerCase();
  const nivel = String(u.nivelAcesso || u.perfil || "").trim().toLowerCase();
  return (
    id === "admin" ||
    id === "user_sec_geral" ||
    login === "admin" ||
    nivel.includes("admin") ||
    nivel.includes("geral")
  );
}

function obterSalasEBDDisponiveisMod() {
  if (typeof obterSalasEBD === "function") {
    try {
      const ativas = obterSalasEBD();
      if (Array.isArray(ativas) && ativas.length) {
        return [...new Set(ativas.map(s => String(s || "").trim()).filter(Boolean))];
      }
    } catch (e) {}
  }
  const chaveSalas = (typeof K !== "undefined" && K && K.ebdSalas) ? K.ebdSalas : "ig_ebd_salas";
  const salvas = lerMod(chaveSalas, null);
  if (Array.isArray(salvas) && salvas.length) {
    return [...new Set(salvas.map(s => String(s || "").trim()).filter(Boolean))];
  }
  if (typeof SALAS_PADRAO_EBD !== "undefined" && Array.isArray(SALAS_PADRAO_EBD) && SALAS_PADRAO_EBD.length) {
    return [...new Set(SALAS_PADRAO_EBD.map(s => String(s || "").trim()).filter(Boolean))];
  }
  return ["Sala de Adultos", "Sala de Jovens", "Sala Infantil"];
}

function obterCheckboxesConfigMod() {
  const salvos = lerMod(CHAVE_CHECKBOXES_PERM_MOD, null);
  const listaBase = Array.isArray(salvos) && salvos.length ? salvos : CHECKBOXES_PADRAO_MOD;
  const lista = [...listaBase];
  CHECKBOXES_PADRAO_MOD.forEach(padrao => {
    if (!lista.some(item => String(item.chave || "").toLowerCase() === padrao.chave.toLowerCase() || String(item.id || "") === padrao.id)) lista.push(padrao);
  });
  return lista.map((item, idx) => ({
    id: String(item.id || `chk_custom_${idx}`),
    rotulo: String(item.rotulo || item.chave || `Permissão ${idx + 1}`).trim(),
    chave: String(item.chave || "permissao_custom").trim(),
    acao: item.acao === "bloquear" ? "bloquear" : "permitir",
    aba: String(item.aba || "").trim()
  }));
}

function salvarCheckboxesConfigMod(lista) {
  salvarMod(CHAVE_CHECKBOXES_PERM_MOD, lista);
}

function capturarMarcadosNaTelaMod() {
  const configs = obterCheckboxesConfigMod();
  const marcados = {};
  configs.forEach(cfg => {
    const el = document.getElementById(`permChk_${cfg.id}`);
    if (el) {
      marcados[cfg.id] = Boolean(el.checked);
    }
  });
  ESTADO_USUARIOS_MOD.marcadosTemp = marcados;
  return marcados;
}

function obterMarcadosIniciaisUsuarioMod(usuarioObj) {
  if (ESTADO_USUARIOS_MOD.marcadosTemp && typeof ESTADO_USUARIOS_MOD.marcadosTemp === "object") {
    return { ...ESTADO_USUARIOS_MOD.marcadosTemp };
  }
  const configs = obterCheckboxesConfigMod();
  const campos = (usuarioObj && usuarioObj.camposPermitidos && typeof usuarioObj.camposPermitidos === "object")
    ? usuarioObj.camposPermitidos
    : {};
  const abas = Array.isArray(usuarioObj && usuarioObj.abasPermitidas)
    ? usuarioObj.abasPermitidas.map(a => String(a).toLowerCase())
    : [];
  const temSalaVinculada = Boolean(usuarioObj && String(usuarioObj.salaVinculada || "").trim());

  const estado = {};
  configs.forEach(cfg => {
    const chave = cfg.chave;
    let ativo = false;

    if (chave === "ebdTodasSalas") {
      if (temSalaVinculada) {
        ativo = false;
      } else if (typeof campos.ebdTodasSalas === "boolean") {
        ativo = campos.ebdTodasSalas;
      } else {
        ativo = true;
      }
    } else if (typeof campos[chave] === "boolean") {
      ativo = campos[chave];
    } else if (chave === "escalas_alterar" && typeof usuarioObj?.podeGerenciarEscalas === "boolean") {
      ativo = usuarioObj.podeGerenciarEscalas;
    } else if (chave === "membros_alterar" && typeof usuarioObj?.podeGerenciarMembros === "boolean") {
      ativo = usuarioObj.podeGerenciarMembros;
    } else if (chave === "publicarMural" && typeof usuarioObj?.podePublicarMural === "boolean") {
      ativo = usuarioObj.podePublicarMural;
    } else if (cfg.aba && abas.includes(cfg.aba.toLowerCase())) {
      ativo = true;
    }

    if (cfg.acao === "bloquear") {
      ativo = !ativo;
    }
    estado[cfg.id] = Boolean(ativo);
  });
  return estado;
}

function criarCheckboxPersonalizadoMod() {
  if (!podeGerenciarUsuariosMod()) {
    alert("Apenas administradores podem criar novos checkboxes de permissão.");
    return;
  }

  const rotulo = (document.getElementById("novoChkRotulo")?.value || "").trim();
  const chaveRaw = (document.getElementById("novoChkChave")?.value || "").trim();
  const acao = (document.getElementById("novoChkAcao")?.value || "permitir").trim();
  const aba = (document.getElementById("novoChkAba")?.value || "").trim();

  if (!rotulo) {
    alert("Digite o texto/rótulo do checkbox.");
    return;
  }

  const chave = chaveRaw || rotulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "") || `perm_${Date.now()}`;

  capturarMarcadosNaTelaMod();

  const atuais = obterCheckboxesConfigMod();
  const novoId = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  atuais.push({
    id: novoId,
    rotulo,
    chave,
    acao: acao === "bloquear" ? "bloquear" : "permitir",
    aba
  });

  salvarCheckboxesConfigMod(atuais);
  ESTADO_USUARIOS_MOD.marcadosTemp[novoId] = true;
  telaUsuarios();
}

function excluirCheckboxPersonalizadoMod(chkId) {
  if (!podeGerenciarUsuariosMod()) return;
  capturarMarcadosNaTelaMod();
  const filtrada = obterCheckboxesConfigMod().filter(c => c.id !== chkId);
  salvarCheckboxesConfigMod(filtrada);
  if (ESTADO_USUARIOS_MOD.marcadosTemp) {
    delete ESTADO_USUARIOS_MOD.marcadosTemp[chkId];
  }
  telaUsuarios();
}

function montarPermissoesDeCheckboxesMod(marcadosMapa, salaVinculada = "") {
  const configs = obterCheckboxesConfigMod();
  const camposPermitidos = { mural: true };
  const abasSet = new Set(["mural"]);
  const salaLimpa = String(salaVinculada || "").trim();

  configs.forEach(cfg => {
    const marcado = Boolean(marcadosMapa && marcadosMapa[cfg.id]);
    const valorBooleano = cfg.acao === "bloquear" ? !marcado : marcado;
    camposPermitidos[cfg.chave] = valorBooleano;

    if (cfg.chave === "escalas_ver" && valorBooleano) {
      camposPermitidos.escalas = true;
      abasSet.add("escalas");
    }
    if (cfg.chave === "escalas_alterar" && valorBooleano) {
      camposPermitidos.escalas = true;
      camposPermitidos.escalas_ver = true;
      abasSet.add("escalas");
    }
    if (cfg.chave === "membros_alterar" && valorBooleano) {
      camposPermitidos.membros = true;
      abasSet.add("membros");
    }
    if (cfg.chave === "ebdRestrita" && valorBooleano) {
      camposPermitidos.ebd = true;
      camposPermitidos.ebdMarcarChamada = true;
      camposPermitidos.ebdVerRelatorios = true;
      camposPermitidos.ebdGerenciarEscala = false;
      camposPermitidos.ebdGerenciarProfessores = false;
      camposPermitidos.ebdGerenciarSalasETrimestre = false;
      abasSet.add("ebd");
    }
    if (cfg.aba && valorBooleano) {
      camposPermitidos[cfg.aba] = true;
      abasSet.add(cfg.aba);
    }
  });

  const subPermissoesLouvor = ["louvor_musicas_cadastrar", "louvor_musicas_editar", "louvor_repertorios_criar", "louvor_enviar_midia"];
  if (subPermissoesLouvor.some(chave => camposPermitidos[chave] === true)) {
    camposPermitidos.louvor = true;
    abasSet.add("louvor");
  }

  if (camposPermitidos.ebdRestrita) {
    camposPermitidos.ebd = true;
    camposPermitidos.ebdMarcarChamada = true;
    camposPermitidos.ebdVerRelatorios = true;
    camposPermitidos.ebdGerenciarEscala = false;
    camposPermitidos.ebdGerenciarProfessores = false;
    camposPermitidos.ebdGerenciarSalasETrimestre = false;
    abasSet.add("ebd");
  }

  if (salaLimpa) {
    camposPermitidos.ebd = true;
    camposPermitidos.ebdTodasSalas = false;
    abasSet.add("ebd");
  } else if (typeof camposPermitidos.ebdTodasSalas !== "boolean") {
    camposPermitidos.ebdTodasSalas = true;
  }

  return {
    podeGerenciarEscalas: Boolean(camposPermitidos.escalas_alterar),
    podeGerenciarMembros: Boolean(camposPermitidos.membros_alterar),
    podePublicarMural: Boolean(camposPermitidos.publicarMural),
    ebdTodasSalas: Boolean(camposPermitidos.ebdTodasSalas),
    ebdRestrita: Boolean(camposPermitidos.ebdRestrita),
    ebdGerenciarEscala: camposPermitidos.ebdGerenciarEscala !== false && !camposPermitidos.ebdRestrita,
    abasPermitidas: Array.from(abasSet),
    camposPermitidos
  };
}

function normalizarFuncoesMod(lista) {
  const unicos = [];
  const vistos = new Set();
  (Array.isArray(lista) ? lista : []).forEach(item => {
    const limpo = String(item || "").trim();
    if (!limpo) return;
    const chave = limpo.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      unicos.push(limpo);
    }
  });
  return unicos;
}

function obterFuncoesUsuarioMod() {
  const salvas = lerMod(CHAVE_FUNCOES_USUARIO_MOD, null);
  const base = Array.isArray(salvas) && salvas.length ? [...salvas] : [...FUNCOES_PADRAO_MOD];
  const usuarios = lerMod(CHAVE_USUARIOS_MOD, []);
  if (Array.isArray(usuarios)) {
    usuarios.forEach(u => {
      if (u && u.funcao) base.push(u.funcao);
      if (u && u.cargo) base.push(u.cargo);
    });
  }
  return normalizarFuncoesMod(base);
}

function salvarFuncoesUsuarioMod(lista) {
  const limpas = normalizarFuncoesMod(lista);
  salvarMod(CHAVE_FUNCOES_USUARIO_MOD, limpas);
  return limpas;
}

function criarFuncaoUsuarioMod() {
  if (!podeGerenciarUsuariosMod()) {
    alert("Apenas administradores podem criar funções.");
    return;
  }
  const inp = document.getElementById("novaFuncaoUsuarioInput");
  const nome = (inp?.value || "").trim();
  if (!nome) {
    alert("Digite o nome da função.");
    return;
  }
  const atualizada = salvarFuncoesUsuarioMod([...obterFuncoesUsuarioMod(), nome]);
  const sel = document.getElementById("funcaoUsuarioSelect");
  if (sel) {
    sel.innerHTML = atualizada.map(fn => `
      <option value="${escMod(fn)}" ${fn.toLowerCase() === nome.toLowerCase() ? "selected" : ""}>${escMod(fn)}</option>
    `).join("");
  }
  if (inp) inp.value = "";
}

function excluirFuncaoUsuarioMod() {
  if (!podeGerenciarUsuariosMod()) {
    alert("Apenas administradores podem excluir funções.");
    return;
  }
  const sel = document.getElementById("funcaoUsuarioSelect");
  const alvo = (sel?.value || "").trim();
  if (!alvo) return;
  const restante = obterFuncoesUsuarioMod().filter(fn => fn.toLowerCase() !== alvo.toLowerCase());
  const finalLista = salvarFuncoesUsuarioMod(restante);
  if (sel) {
    sel.innerHTML = finalLista.map(fn => `
      <option value="${escMod(fn)}">${escMod(fn)}</option>
    `).join("");
  }
}

function aoAlterarSalaVinculadaMod(valor) {
  const temSala = Boolean(String(valor || "").trim());
  const configs = obterCheckboxesConfigMod();
  configs.forEach(cfg => {
    if (cfg.chave === "ebdTodasSalas") {
      const el = document.getElementById(`permChk_${cfg.id}`);
      if (el) el.checked = cfg.acao === "bloquear" ? temSala : !temSala;
    }
    if (cfg.chave === "ebd" && temSala) {
      const el = document.getElementById(`permChk_${cfg.id}`);
      if (el) el.checked = cfg.acao !== "bloquear";
    }
  });
}

async function entrarComUsuario() {
  const login = (document.getElementById("loginUsuarioInput")?.value || "").trim();
  const senha = document.getElementById("loginSenhaInput")?.value || "";
  try {
    await autenticarSupabase(login, senha);
    if (typeof atualizarPermissoesBotoesUI === "function") atualizarPermissoesBotoesUI();
    if (typeof atualizarStatusTopo === "function") atualizarStatusTopo();
    if (typeof abrir === "function") abrir("mural");
  } catch (erro) {
    alert(erro.message || "Usuário ou senha inválidos.");
  }
}

async function salvarUsuario() {
  if (!podeGerenciarUsuariosMod()) {
    alert("Apenas administradores autorizados podem gerenciar usuários.");
    return;
  }

  const editando = Boolean(ESTADO_USUARIOS_MOD.editandoId);
  const nome = (document.getElementById("cadNomeUsuario")?.value || "").trim();
  const usuario = (document.getElementById("cadLoginUsuario")?.value || "").trim().toLowerCase();
  const senha = document.getElementById("cadSenhaUsuario")?.value || "";
  const nivelAcesso = (document.getElementById("cadNivelAcesso")?.value || "Personalizado").trim();
  const funcaoSel = (document.getElementById("funcaoUsuarioSelect")?.value || "").trim();
  const funcaoAvulsa = (document.getElementById("cadFuncaoAvulsa")?.value || "").trim();
  const funcao = funcaoAvulsa || funcaoSel || "Membro";
  const salaVinculada = (document.getElementById("cadSalaVinculada")?.value || "").trim();
  const ativoEl = document.getElementById("cadUsuarioAtivo");
  const ativo = ativoEl ? Boolean(ativoEl.checked) : true;

  if (!nome || !usuario) {
    alert("Preencha nome e login.");
    return;
  }
  if (!editando && !senha) {
    alert("Informe a senha do novo usuário.");
    return;
  }
  if (senha && senha.length < 8) {
    alert("A senha deve ter pelo menos 8 caracteres.");
    return;
  }

  const atual = obterUsuarioAtualMod();
  if (editando && atual && String(atual.id) === String(ESTADO_USUARIOS_MOD.editandoId) && !ativo) {
    alert("Não é permitido desativar a própria conta.");
    return;
  }

  salvarFuncoesUsuarioMod([...obterFuncoesUsuarioMod(), funcao]);
  const marcados = capturarMarcadosNaTelaMod();
  const perms = montarPermissoesDeCheckboxesMod(marcados, salaVinculada);
  const permissoes = {
    ...perms.camposPermitidos,
    ...perms,
    funcao,
    cargo: funcao,
    salaVinculada,
    abasPermitidas: perms.abasPermitidas
  };

  const botao = document.querySelector('button[onclick="salvarUsuario()"]');
  if (botao) {
    botao.disabled = true;
    botao.textContent = "Salvando...";
  }

  try {
    const corpo = editando
      ? { action: "update", userId: ESTADO_USUARIOS_MOD.editandoId, nome, usuario, senha, nivelAcesso, perfil: nivelAcesso, permissoes, ativo }
      : { action: "create", nome, usuario, senha, nivelAcesso, perfil: nivelAcesso, permissoes };

    const { data, error } = await iniciarClienteSupabase().functions.invoke(
      "gerenciar-usuarios",
      { body: corpo }
    );

    if (error) throw new Error(data?.error || error.message || "Falha ao salvar usuário.");
    if (data?.error) throw new Error(data.error);

    ESTADO_USUARIOS_MOD.editandoId = null;
    ESTADO_USUARIOS_MOD.marcadosTemp = null;
    const campoSenha = document.getElementById("cadSenhaUsuario");
    if (campoSenha) campoSenha.value = "";

    await carregarUsuariosRemotosMod();
    alert(editando ? "Usuário atualizado com sucesso!" : "Usuário criado com segurança no Supabase.");
    telaUsuarios();
  } catch (e) {
    alert(e.message || "Não foi possível salvar o usuário.");
  } finally {
    if (botao) {
      botao.disabled = false;
      botao.textContent = editando ? "💾 Salvar Alterações" : "➕ Salvar Usuário";
    }
  }
}

async function carregarUsuariosRemotosMod() {
  if (!podeGerenciarUsuariosMod()) return [];
  try {
    const { data, error } = await iniciarClienteSupabase().functions.invoke("gerenciar-usuarios", { body: { action: "list" } });
    if (error) throw new Error(data?.error || error.message);
    if (data?.error) throw new Error(data.error);
    ESTADO_USUARIOS_MOD.usuariosRemotos = (data.users || []).map(u => ({
      id: u.user_id, nome: u.nome, usuario: u.usuario, perfil: u.perfil,
      nivelAcesso: u.nivel_acesso, ativo: u.ativo,
      camposPermitidos: u.permissoes || {},
      abasPermitidas: u.permissoes?.abasPermitidas || [],
      funcao: u.permissoes?.funcao || u.permissoes?.cargo || "Membro",
      cargo: u.permissoes?.cargo || u.permissoes?.funcao || "Membro",
      salaVinculada: u.permissoes?.salaVinculada || ""
    }));
    return ESTADO_USUARIOS_MOD.usuariosRemotos;
  } catch (e) {
    console.error("Falha ao carregar usuários do servidor:", e);
    return ESTADO_USUARIOS_MOD.usuariosRemotos;
  }
}

async function alternarAtivoUsuarioMod(id, ativo) {
  if (!podeGerenciarUsuariosMod()) return;
  const atual = obterUsuarioAtualMod();
  if (atual && String(atual.id) === String(id)) { alert("Não é permitido desativar a própria conta."); return; }
  const acao = ativo ? "desativar" : "reativar";
  if (!confirm(`Deseja ${acao} o acesso deste usuário?`)) return;
  try {
    const { data, error } = await iniciarClienteSupabase().functions.invoke("gerenciar-usuarios", {
      body: { action: "set_active", userId: id, ativo: !ativo }
    });
    if (error) throw new Error(data?.error || error.message);
    if (data?.error) throw new Error(data.error);
    await carregarUsuariosRemotosMod();
    telaUsuarios();
  } catch (e) { alert(e.message || "Não foi possível alterar o acesso."); }
}

function editarUsuario(id) {
  if (!podeGerenciarUsuariosMod()) return;
  ESTADO_USUARIOS_MOD.editandoId = String(id || "");
  ESTADO_USUARIOS_MOD.marcadosTemp = null;
  telaUsuarios();
}

function cancelarEdicaoUsuario() {
  ESTADO_USUARIOS_MOD.editandoId = null;
  ESTADO_USUARIOS_MOD.marcadosTemp = null;
  telaUsuarios();
}

function excluirUsuario(id) {
  if (!podeGerenciarUsuariosMod()) return;
  const lista = lerMod(CHAVE_USUARIOS_MOD, []);
  const alvo = (Array.isArray(lista) ? lista : []).find(item => String(item.id) === String(id));
  if (alvo && (String(alvo.id) === "user_sec_geral" || String(alvo.usuario || "").toLowerCase() === "admin")) {
    alert("A conta principal de administrador não pode ser excluída.");
    return;
  }
  const filtrada = (Array.isArray(lista) ? lista : []).filter(item => String(item.id) !== String(id));
  salvarMod(CHAVE_USUARIOS_MOD, filtrada);
  if (String(ESTADO_USUARIOS_MOD.editandoId) === String(id)) {
    ESTADO_USUARIOS_MOD.editandoId = null;
    ESTADO_USUARIOS_MOD.marcadosTemp = null;
  }
  telaUsuarios();
}

function blocoGerenciarUsuarios() {
  const atual = obterUsuarioAtualMod();
  const podeGerenciar = podeGerenciarUsuariosMod();
  const listaUsuarios = ESTADO_USUARIOS_MOD.usuariosRemotos || [];

  const editando = podeGerenciar && ESTADO_USUARIOS_MOD.editandoId
    ? listaUsuarios.find(u => String(u.id) === String(ESTADO_USUARIOS_MOD.editandoId)) || null
    : null;

  const funcoesDisp = obterFuncoesUsuarioMod();
  const funcaoAtual = editando ? String(editando.funcao || editando.cargo || "Membro") : "Membro";
  const funcaoNaLista = funcoesDisp.some(f => f.toLowerCase() === funcaoAtual.toLowerCase());
  const nivelAtual = editando ? String(editando.nivelAcesso || editando.perfil || "Personalizado") : "Personalizado";
  const salaVinculadaAtual = editando ? String(editando.salaVinculada || "").trim() : "";
  const salasDisp = obterSalasEBDDisponiveisMod();
  const salaExisteNaLista = salasDisp.some(s => s.toLowerCase() === salaVinculadaAtual.toLowerCase());

  const checkboxesConfig = obterCheckboxesConfigMod();
  const marcadosEstado = obterMarcadosIniciaisUsuarioMod(editando);

  const blocoLoginHTML = `
    <div class="item" style="margin-bottom:12px;">
      <div>
        ${atual
          ? `<strong>👤 Logado: ${escMod(atual.nome || atual.usuario)}</strong>
             <p>Nível: <strong>${escMod(atual.nivelAcesso || atual.perfil || "Usuário")}</strong> • Função: <strong>${escMod(atual.funcao || atual.cargo || "Membro")}</strong>${atual.salaVinculada ? ` • Sala: <strong>${escMod(atual.salaVinculada)}</strong>` : ""}</p>`
          : `<strong>🔓 Sem usuário logado</strong>
             <p>Entre com seu login e senha para acessar os recursos restritos.</p>`}
      </div>
      ${atual
        ? `<button type="button" class="btn-del" onclick="sairDoSistema()">🚪 Sair</button>`
        : ""}
    </div>

    <label for="loginUsuarioInput">Usuário (login)</label>
    <input id="loginUsuarioInput" type="text" placeholder="Ex.: admin" autocomplete="username">

    <label for="loginSenhaInput">Senha</label>
    <input id="loginSenhaInput" type="password" placeholder="Digite sua senha" autocomplete="current-password">

    <button type="button" class="btn" onclick="entrarComUsuario()">🔑 Entrar</button>
  `;

  const blocoCadastroHTML = podeGerenciar
    ? `
      <h3>${editando ? "✏️ Alterar Usuário" : "➕ Criar Usuário, Função e Permissões"}</h3>

      <label for="cadNomeUsuario">Nome completo</label>
      <input id="cadNomeUsuario" type="text" value="${escMod(editando?.nome || "")}" placeholder="Ex.: Ana Paula">

      <label for="cadLoginUsuario">Usuário (login)</label>
      <input id="cadLoginUsuario" type="text" value="${escMod(editando?.usuario || "")}" placeholder="Ex.: ana.jovens">

      <label for="cadSenhaUsuario">${editando ? "Nova senha (deixe em branco para manter)" : "Senha"}</label>
      <input id="cadSenhaUsuario" type="password" value="" placeholder="${editando ? "Manter senha atual" : "Digite a senha"}">

      <label for="cadNivelAcesso">Nível de acesso / Perfil</label>
      <input id="cadNivelAcesso" type="text" list="listaPerfisSistema" value="${escMod(nivelAtual)}" placeholder="Escolha ou digite um perfil">
      <datalist id="listaPerfisSistema">
        <option value="Administrador"></option><option value="Pastor"></option>
        <option value="Secretária Geral"></option><option value="Coordenador EBD"></option>
        <option value="Secretária de Sala"></option><option value="Louvor"></option>
        <option value="Mídia"></option><option value="Membro"></option>
      </datalist>

      <label for="funcaoUsuarioSelect">Função</label>
      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
        <select id="funcaoUsuarioSelect" style="flex:1; min-width:160px;">
          ${funcoesDisp.map(fn => `
            <option value="${escMod(fn)}" ${funcaoNaLista && fn.toLowerCase() === funcaoAtual.toLowerCase() ? "selected" : ""}>${escMod(fn)}</option>
          `).join("")}
        </select>
        <button type="button" class="btn-del" onclick="excluirFuncaoUsuarioMod()">Excluir função</button>
      </div>

      <label for="novaFuncaoUsuarioInput">Criar nova função na lista</label>
      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
        <input id="novaFuncaoUsuarioInput" type="text" placeholder="Ex.: Secretária da EBD Jovens..." style="flex:1; min-width:160px;">
        <button type="button" class="tab-btn" onclick="criarFuncaoUsuarioMod()">+ Criar função</button>
      </div>

      <label for="cadFuncaoAvulsa">Função específica deste usuário (opcional)</label>
      <input id="cadFuncaoAvulsa" type="text" value="${escMod(!funcaoNaLista && editando ? funcaoAtual : "")}" placeholder="Sobrescreve apenas para este usuário">

      <label for="cadSalaVinculada">Sala ativa na EBD (selecione para restringir apenas a essa sala)</label>
      <select id="cadSalaVinculada" onchange="aoAlterarSalaVinculadaMod(this.value)">
        <option value="">Todas as salas ativas da EBD (sem restrição)</option>
        ${salasDisp.map(s => `
          <option value="${escMod(s)}" ${s.toLowerCase() === salaVinculadaAtual.toLowerCase() ? "selected" : ""}>
            ${escMod(s)}
          </option>
        `).join("")}
        ${salaVinculadaAtual && !salaExisteNaLista
          ? `<option value="${escMod(salaVinculadaAtual)}" selected>${escMod(salaVinculadaAtual)}</option>`
          : ""}
      </select>

      <label style="margin-top:14px;">☑️ Permissões por Checkbox (marque o que este usuário pode fazer)</label>
      <div style="display:flex; flex-direction:column; gap:6px; margin-top:6px;">
        ${checkboxesConfig.map(cfg => {
          const isChecked = Boolean(marcadosEstado[cfg.id]);
          const descAcao = cfg.acao === "bloquear"
            ? `bloqueia "${cfg.chave}" quando marcado`
            : `ativa "${cfg.chave}"${cfg.aba ? ` (aba ${cfg.aba})` : ""}`;
          return `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px;">
              <label for="permChk_${escMod(cfg.id)}" style="display:flex; align-items:center; gap:8px; margin:0; cursor:pointer; flex:1; font-weight:600;">
                <input id="permChk_${escMod(cfg.id)}" type="checkbox" ${isChecked ? "checked" : ""}
                       style="width:16px; height:16px; min-width:16px; margin:0; cursor:pointer;">
                <span>
                  ${escMod(cfg.rotulo)}
                  <small style="display:block; color:#64748b; font-weight:400;">Ação: ${escMod(descAcao)}</small>
                </span>
              </label>
              <button type="button" class="btn-del" style="padding:5px 8px; font-size:0.74rem;"
                      onclick="excluirCheckboxPersonalizadoMod('${escMod(cfg.id)}')">
                ✕
              </button>
            </div>
          `;
        }).join("")}
      </div>

      <div style="padding:10px; border:1px dashed #cbd5e1; border-radius:10px; background:#f8fafc; margin-top:10px;">
        <strong style="font-size:0.84rem; display:block; margin-bottom:6px;">➕ Incluir novo Checkbox e definir o que ele faz</strong>

        <label for="novoChkRotulo" style="margin-top:4px;">Nome exibido no checkbox</label>
        <input id="novoChkRotulo" type="text" placeholder="Ex.: Bloquear Escalas na EBD">

        <label for="novoChkChave">Chave / Regra que ele controla</label>
        <input id="novoChkChave" type="text" placeholder="Ex.: ebdGerenciarEscala, ebdRestrita, escalas_alterar">

        <label for="novoChkAcao">O que marcar o checkbox faz</label>
        <select id="novoChkAcao">
          <option value="permitir">Permitir / Ativar essa chave (true)</option>
          <option value="bloquear">Bloquear / Desativar essa chave (false)</option>
        </select>

        <label for="novoChkAba">Vincular a alguma aba (opcional)</label>
        <select id="novoChkAba">
          <option value="">Nenhuma aba extra</option>
          <option value="mural">mural</option>
          <option value="membros">membros</option>
          <option value="escalas">escalas</option>
          <option value="louvor">louvor</option>
          <option value="ebd">ebd</option>
          <option value="restrita">restrita</option>
        </select>

        <button type="button" class="tab-btn" style="margin-top:10px; width:100%;" onclick="criarCheckboxPersonalizadoMod()">
          + Adicionar Checkbox
        </button>
      </div>

      <div style="padding:10px; margin-top:10px; border:1px solid #cbd5e1; border-radius:10px; background:#f8fafc;">
        <label for="cadUsuarioAtivo" style="display:flex; align-items:center; gap:9px; margin:0; cursor:pointer; font-weight:600;">
          <input id="cadUsuarioAtivo" type="checkbox" ${!editando || editando.ativo !== false ? "checked" : ""} style="width:18px; height:18px;">
          🟢 Usuário ativo (pode acessar o sistema)
        </label>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
        <button type="button" class="btn" onclick="salvarUsuario()">
          ${editando ? "💾 Salvar Alterações" : "➕ Salvar Usuário"}
        </button>
        ${editando
          ? `<button type="button" class="tab-btn" onclick="cancelarEdicaoUsuario()">Cancelar</button>`
          : ""}
      </div>
    `
    : "";

  const listaUsuariosHTML = podeGerenciar
    ? `
      <h3>Usuários Cadastrados</h3>
      ${listaUsuarios.length
        ? listaUsuarios.map(u => {
            const chavesAtivas = Object.entries(u.camposPermitidos || {})
              .filter(([, v]) => v === true)
              .map(([k]) => k);
            return `
              <div class="item">
                <div>
                  <strong>${escMod(u.nome || u.usuario)}</strong>
                  <p>👤 Login: ${escMod(u.usuario || "")} • ${u.ativo ? "🟢 Ativo" : "🔴 Desativado"}</p>
                  <p>🎖️ Função: <strong>${escMod(u.funcao || u.cargo || "Membro")}</strong> • 🔐 Nível: <strong>${escMod(u.nivelAcesso || u.perfil || "Personalizado")}</strong></p>
                  ${u.salaVinculada ? `<p>🏫 Sala EBD restrita: <strong>${escMod(u.salaVinculada)}</strong></p>` : ""}
                  ${chavesAtivas.length
                    ? `<p>✅ Ativos: <strong>${escMod(chavesAtivas.join(", "))}</strong></p>`
                    : `<p>👁️ Somente consulta/padrão</p>`}
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; flex-shrink:0;">
                  <button type="button" class="tab-btn" onclick="editarUsuario('${escMod(u.id)}')">✏️ Editar</button>
                  <button type="button" class="btn-del" onclick="alternarAtivoUsuarioMod('${escMod(u.id)}', ${u.ativo ? "true" : "false"})">${u.ativo ? "Desativar" : "Reativar"}</button>
                </div>
              </div>
            `;
          }).join("")
        : `<p>Nenhum usuário cadastrado.</p>`}
    `
    : "";

  return `
    <h2>🔐 Área Restrita</h2>
    ${blocoLoginHTML}
    ${blocoCadastroHTML}
    ${listaUsuariosHTML}
  `;
}

function telaUsuarios() {
  const c =
    document.getElementById("conteudo") ||
    document.getElementById("app") ||
    document.querySelector("main") ||
    document.body;
  if (!c) return;
  c.innerHTML = blocoGerenciarUsuarios();
  if (podeGerenciarUsuariosMod() && !ESTADO_USUARIOS_MOD.carregando) {
    ESTADO_USUARIOS_MOD.carregando = true;
    carregarUsuariosRemotosMod().then(() => { if (c.isConnected) c.innerHTML = blocoGerenciarUsuarios(); })
      .finally(() => { ESTADO_USUARIOS_MOD.carregando = false; });
  }
}

Object.assign(window, {
  telaUsuarios,
  blocoGerenciarUsuarios,
  entrarComUsuario,
  salvarUsuario,
  editarUsuario,
  cancelarEdicaoUsuario,
  excluirUsuario,
  criarFuncaoUsuarioMod,
  excluirFuncaoUsuarioMod,
  criarCheckboxPersonalizadoMod,
  excluirCheckboxPersonalizadoMod,
  aoAlterarSalaVinculadaMod,
  carregarUsuariosRemotosMod,
  alternarAtivoUsuarioMod
});
