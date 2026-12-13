const K = {
  membros: "ig_membros",
  cargosSetores: "ig_cargos_setores",
  escalas: "ig_escalas",
  louvor: "ig_louvor",
  avisos: "ig_avisos",
  usuarios: "ig_usuarios",
  usuario: "ig_usuario_logado",
  ebdSalas: "ig_ebd_salas",
  ebdTrimestres: "ig_ebd_trimestres",
  ebdTrimestreAtivo: "ig_ebd_trimestre_ativo",
  ebdDados: "ig_ebd_dados"
};

const NIVEIS_ACESSO = {
  GERAL: "Secretária Geral",
  COORDENADOR_EBD: "Coordenador EBD",
  SECRETARIA_SALA: "Secretária de Sala",
  ADULTOS: "Secretária Sala de Adultos",
  JOVENS: "Secretária Sala de Jovens",
  CRIANCAS: "Secretária Sala Infantil"
};

const SALAS_PADRAO_EBD = [
  "Sala de Adultos",
  "Sala de Jovens",
  "Sala Infantil"
];

const SALAS_POR_NIVEL = {
  "Secretária Sala de Adultos": "Sala de Adultos",
  "Secretária Sala de Jovens": "Sala de Jovens",
  "Secretária Sala Infantil": "Sala Infantil"
};

const MEMORIA = {};

function esc(t) {
  return String(t ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function uid() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function ler(chave, padrao = null) {
  try {
    const raw = localStorage.getItem(String(chave));
    if (raw === null) return padrao;
    return JSON.parse(raw);
  } catch (e) {
    return MEMORIA[chave] !== undefined ? MEMORIA[chave] : padrao;
  }
}

function salvar(chave, valor) {
  MEMORIA[chave] = valor;
  try { localStorage.setItem(String(chave), JSON.stringify(valor)); } catch (e) {}
  if (typeof agendarSincronizacao === "function") agendarSincronizacao(String(chave), valor);
}

function marcarSessaoDeslogada(deslogada) {
  window._sessaoEncerradaManualmente = Boolean(deslogada);
  try {
    if (deslogada) {
      localStorage.setItem("ig_sessao_deslogada", "1");
    } else {
      localStorage.removeItem("ig_sessao_deslogada");
    }
  } catch (e) {}
}

function sessaoEstaDeslogada() {
  if (window._sessaoEncerradaManualmente) return true;
  try {
    return localStorage.getItem("ig_sessao_deslogada") === "1";
  } catch (e) {
    return false;
  }
}

function obterUsuarioLogado() {
  if (sessaoEstaDeslogada()) return null;
  const u = ler(K.usuario, null);
  if (u && typeof u === "object") return u;
  return null;
}

function ehUsuarioAdminPadrao(u) {
  if (!u || typeof u !== "object") return false;
  const id = String(u.id || "").toLowerCase();
  const login = String(u.usuario || "").toLowerCase();
  const nivel = String(u.nivelAcesso || "").toLowerCase();
  const perfil = String(u.perfil || "").toLowerCase();
  return (
    id === "user_sec_geral" ||
    id === "admin" ||
    login === "admin" ||
    nivel.includes("admin") ||
    perfil.includes("administrador")
  );
}

function normalizarPerfilUsuario(u) {
  if (!u || typeof u !== "object") return "Secretária de Sala";
  if (ehUsuarioAdminPadrao(u)) return "Administrador Geral";
  if (u.perfil) return String(u.perfil);

  const nivel = String(u.nivelAcesso || "").toLowerCase();
  if (nivel.includes("geral")) return "Secretária Geral";
  if (nivel.includes("coordenador")) return "Coordenador EBD";
  return "Secretária de Sala";
}

function obterSalaVinculadaAoUsuario(u) {
  if (!u || typeof u !== "object") return "";
  if (u.salaVinculada) return String(u.salaVinculada).trim();
  const nivel = String(u.nivelAcesso || "");
  if (SALAS_POR_NIVEL[nivel]) return SALAS_POR_NIVEL[nivel];
  if (nivel.startsWith("Secretária — ")) {
    return nivel.slice("Secretária — ".length).trim();
  }
  return "";
}

function obterPermissoesGranulares(u = obterUsuarioLogado()) {
  if (!u) {
    return {
      mural: true,
      publicarMural: false,
      membros: false,
      membros_alterar: false,
      membros_cargos_setores: false,
      escalas: false,
      louvor: false,
      ebd: false,
      restrita: true,
      ebdGerenciarSalasETrimestre: false,
      ebdIncluirAluno: false,
      ebdExcluirAluno: false,
      ebdMarcarChamada: false,
      ebdVisitantesEOferta: false,
      ebdGerenciarProfessores: false,
      ebdGerenciarEscala: false,
      ebdVerRelatorios: false,
      ebdGerenciarUsuarios: false
    };
  }

  if (ehUsuarioAdminPadrao(u)) {
    return {
      mural: true,
      publicarMural: true,
      membros: true,
      membros_alterar: true,
      membros_cargos_setores: true,
      escalas: true,
      louvor: true,
      ebd: true,
      restrita: true,
      ebdGerenciarSalasETrimestre: true,
      ebdIncluirAluno: true,
      ebdExcluirAluno: true,
      ebdMarcarChamada: true,
      ebdVisitantesEOferta: true,
      ebdGerenciarProfessores: true,
      ebdGerenciarEscala: true,
      ebdVerRelatorios: true,
      ebdGerenciarUsuarios: true
    };
  }

  const base = (typeof obterCamposPadraoPorNivel === "function")
    ? obterCamposPadraoPorNivel(u.nivelAcesso || u.perfil)
    : {};

  const custom = (u.camposPermitidos && typeof u.camposPermitidos === "object")
    ? u.camposPermitidos
    : {};

  return {
    ...base,
    ...custom,
    publicarMural: typeof custom.publicarMural === "boolean"
      ? custom.publicarMural
      : Boolean(u.podePublicarMural ?? base.publicarMural),
    membros_cargos_setores: typeof custom.membros_cargos_setores === "boolean"
      ? custom.membros_cargos_setores
      : Boolean(u.podeGerenciarCargosSetores ?? base.membros_cargos_setores)
  };
}

function podeGerenciarSecretariasEBD(u = obterUsuarioLogado()) {
  if (!u) return false;
  if (ehUsuarioAdminPadrao(u)) return true;
  const perms = obterPermissoesGranulares(u);
  if (typeof perms.ebdGerenciarUsuarios === "boolean") {
    return perms.ebdGerenciarUsuarios;
  }
  const nivel = String(u.nivelAcesso || "").toLowerCase();
  return nivel.includes("geral");
}

function podeAcessarMembros(u = obterUsuarioLogado()) {
  const p = obterPermissoesGranulares(u);
  return Boolean(p.membros || p.membros_alterar || p.membros_cargos_setores);
}

function podeAcessarEBD(u = obterUsuarioLogado()) {
  const p = obterPermissoesGranulares(u);
  return Boolean(p.ebd);
}

function atualizarStatusTopo() {
  const el = document.getElementById("statusUsuarioTopo");
  if (!el) return;
  const u = obterUsuarioLogado();
  if (!u) {
    el.textContent = "Modo Público";
    return;
  }
  const sala = obterSalaVinculadaAoUsuario(u);
  el.textContent = `${u.nome || u.usuario} (${u.nivelAcesso || u.perfil || "Usuário"})${sala ? ` • ${sala}` : ""}`;
}

function aplicarPermissoesNaInterface() {
  const u = obterUsuarioLogado();
  const p = obterPermissoesGranulares(u);

  const btnMembros = document.getElementById("tab-membros");
  if (btnMembros) btnMembros.style.display = p.membros || p.membros_alterar || p.membros_cargos_setores ? "" : "none";

  const btnEbd = document.getElementById("tab-ebd");
  if (btnEbd) btnEbd.style.display = p.ebd ? "" : "none";

  const btnEscalas = document.getElementById("tab-escalas");
  if (btnEscalas) btnEscalas.style.display = (u && p.escalas) ? "" : "none";

  const btnLouvor = document.getElementById("tab-louvor");
  if (btnLouvor) btnLouvor.style.display = (u && p.louvor) ? "" : "none";
}

function atualizarVisibilidadeBotaoMembros() {
  aplicarPermissoesNaInterface();
}

function garantirDadosIniciais() {
  let usuarios = ler(K.usuarios, null);
  if (!Array.isArray(usuarios)) {
    usuarios = [];
    salvar(K.usuarios, usuarios);
  }

  let salas = ler(K.ebdSalas, null);
  if (!Array.isArray(salas) || !salas.length) {
    salas = [...SALAS_PADRAO_EBD];
    salvar(K.ebdSalas, salas);
  }

  if (!Array.isArray(ler(K.avisos, null))) {
    salvar(K.avisos, []);
  }
  if (!Array.isArray(ler(K.membros, null))) {
    salvar(K.membros, []);
  }
  if (!Array.isArray(ler(K.escalas, null))) {
    salvar(K.escalas, []);
  }
  if (!Array.isArray(ler(K.louvor, null))) {
    salvar(K.louvor, []);
  }
}
