let ESTADO_EBD = {
  abaInterna: "chamada",
  salaAtiva: "",
  confirmarApagarSala: "",
  presencasTemp: {},
  alunoCertificadoId: "",
  ultimaQtdEscala: 4,
  ultimaQtdEscalaPorSala: {},
  rascunhoAula: null
};

function obterContainerEBD() {
  return (
    document.getElementById("conteudo") ||
    document.getElementById("app") ||
    document.querySelector("main") ||
    document.body
  );
}

function escEBD(t) {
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

function lerEBD(chave, padrao) {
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

function salvarEBD(chave, valor) {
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

function chaveSalasEBD() {
  return (typeof K !== "undefined" && K && K.ebdSalas) ? K.ebdSalas : "ig_ebd_salas";
}

function chaveTrimestreEBD() {
  return (typeof K !== "undefined" && K && K.ebdTrimestre) ? K.ebdTrimestre : "ig_ebd_trimestre";
}

function chaveMembrosEBD() {
  return (typeof K !== "undefined" && K && K.membros) ? K.membros : "ig_membros_cadastro";
}

function normalizarNomeEBD(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function obterAlunosDaSalaEBD(dadosTrimestre, sala) {
  const alunosSalvos = ((dadosTrimestre && dadosTrimestre.alunos) || []).filter(a => a.sala === sala);
  let membrosSala = [];

  if (typeof window.obterMembrosEBD === "function") {
    try {
      membrosSala = window.obterMembrosEBD(sala) || [];
    } catch (e) {}
  } else {
    const todosMembros = lerEBD(chaveMembrosEBD(), []);
    const salaNorm = normalizarNomeEBD(sala);
    membrosSala = (Array.isArray(todosMembros) ? todosMembros : []).filter(m => {
      if (!m) return false;
      const participa = typeof m.ebd === "boolean"
        ? m.ebd
        : Boolean(m.salaEbd && String(m.salaEbd).trim());
      if (!participa) return false;
      return normalizarNomeEBD(m.salaEbd || "") === salaNorm;
    });
  }

  const combinados = [];
  const idsVistos = new Set();
  const nomesVistos = new Set();

  alunosSalvos.forEach(a => {
    const idKey = String(a.id || "");
    const nomeKey = normalizarNomeEBD(a.nome);
    if (idKey) idsVistos.add(idKey);
    if (nomeKey) nomesVistos.add(nomeKey);
    combinados.push({
      ...a,
      sala: a.sala || sala
    });
  });

  membrosSala.forEach(m => {
    const idKey = String(m.id || "");
    const nomeKey = normalizarNomeEBD(m.nome);
    if ((idKey && idsVistos.has(idKey)) || (nomeKey && nomesVistos.has(nomeKey))) {
      return;
    }
    if (idKey) idsVistos.add(idKey);
    if (nomeKey) nomesVistos.add(nomeKey);
    combinados.push({
      id: m.id,
      membroId: m.id,
      nome: m.nome,
      telefone: m.telefone || "",
      sala: m.salaEbd || sala,
      origemMembro: true
    });
  });

  return combinados;
}

function trimestrePadraoNomeEBD() {
  return (typeof TRIMESTRE_PADRAO_NOME !== "undefined" && TRIMESTRE_PADRAO_NOME)
    ? String(TRIMESTRE_PADRAO_NOME)
    : "4º Trimestre / 2026";
}

function criarEstruturaTrimestreEBD(nome) {
  if (typeof criarEstruturaTrimestre === "function") {
    try {
      const est = criarEstruturaTrimestre(nome);
      if (est && typeof est === "object") {
        return {
          nome: est.nome || nome,
          revistasPorSala: (est.revistasPorSala && typeof est.revistasPorSala === "object") ? est.revistasPorSala : {},
          alunos: Array.isArray(est.alunos) ? est.alunos : [],
          professores: Array.isArray(est.professores) ? est.professores : [],
          aulas: Array.isArray(est.aulas) ? est.aulas : []
        };
      }
    } catch (e) {}
  }
  return {
    nome,
    revistasPorSala: {},
    alunos: [],
    professores: [],
    aulas: []
  };
}

function obterSalasEBD() {
  const lista = lerEBD(chaveSalasEBD(), null);
  if (Array.isArray(lista) && lista.length) {
    return lista.map(s => String(s || "").trim()).filter(Boolean);
  }
  if (typeof SALAS_PADRAO_EBD !== "undefined" && Array.isArray(SALAS_PADRAO_EBD) && SALAS_PADRAO_EBD.length) {
    return SALAS_PADRAO_EBD.map(s => String(s || "").trim()).filter(Boolean);
  }
  return ["Sala de Adultos", "Sala de Jovens", "Sala Infantil"];
}

function salvarSalasEBD(listaSalas) {
  const limpas = [...new Set(
    (Array.isArray(listaSalas) ? listaSalas : [])
      .map(s => String(s || "").trim())
      .filter(Boolean)
  )];
  salvarEBD(chaveSalasEBD(), limpas);
}

function obterBaseEBD() {
  const padrao = trimestrePadraoNomeEBD();
  const raw = lerEBD(chaveTrimestreEBD(), null);

  if (typeof normalizarBaseEBD === "function") {
    try {
      const norm = normalizarBaseEBD(raw);
      if (norm && norm.trimestres && typeof norm.trimestres === "object") {
        const ativo = (norm.trimestreAtivo && norm.trimestres[norm.trimestreAtivo])
          ? norm.trimestreAtivo
          : (Object.keys(norm.trimestres)[0] || padrao);
        return {
          trimestreAtivo: ativo,
          trimestres: norm.trimestres
        };
      }
    } catch (e) {}
  }

  if (raw && raw.trimestres && typeof raw.trimestres === "object") {
    const ativo = (raw.trimestreAtivo && raw.trimestres[raw.trimestreAtivo])
      ? raw.trimestreAtivo
      : (Object.keys(raw.trimestres)[0] || padrao);
    return {
      trimestreAtivo: ativo,
      trimestres: raw.trimestres
    };
  }

  return {
    trimestreAtivo: padrao,
    trimestres: {
      [padrao]: criarEstruturaTrimestreEBD(padrao)
    }
  };
}

function salvarBaseEBD(base) {
  let normalizada = base;
  if (typeof normalizarBaseEBD === "function") {
    try {
      normalizada = normalizarBaseEBD(base) || base;
    } catch (e) {
      normalizada = base;
    }
  }
  salvarEBD(chaveTrimestreEBD(), normalizada);
}

function obterDadosTrimestre(baseArg) {
  const base = baseArg || obterBaseEBD();
  const padrao = trimestrePadraoNomeEBD();
  const nomeAtivo = base.trimestreAtivo || padrao;
  if (!base.trimestres[nomeAtivo]) {
    base.trimestres[nomeAtivo] = criarEstruturaTrimestreEBD(nomeAtivo);
  }
  const d = base.trimestres[nomeAtivo];
  d.alunos = Array.isArray(d.alunos) ? d.alunos : [];
  d.professores = Array.isArray(d.professores) ? d.professores : [];
  d.aulas = Array.isArray(d.aulas) ? d.aulas : [];
  d.revistasPorSala = (d.revistasPorSala && typeof d.revistasPorSala === "object") ? d.revistasPorSala : {};
  return d;
}

function obterRevistaDaSala(dadosTrimestre, sala) {
  const mapa = (dadosTrimestre && dadosTrimestre.revistasPorSala) || {};
  const rev = mapa[sala] || {};
  return {
    nome: rev.nome || "",
    url: rev.url || ""
  };
}

function obterQtdEscalaSalvaEBD(sala) {
  const mapa = ESTADO_EBD.ultimaQtdEscalaPorSala || {};
  const valorSala = mapa[sala];
  const baseQtd = valorSala !== undefined ? valorSala : ESTADO_EBD.ultimaQtdEscala;
  const num = parseInt(baseQtd, 10);
  return Number.isFinite(num) && num >= 1 ? Math.min(20, num) : 4;
}

function atualizarQtdEscalaTempEBD(valor) {
  const num = parseInt(valor, 10);
  if (!Number.isFinite(num) || num < 1) return;
  const limitada = Math.min(20, num);
  ESTADO_EBD.ultimaQtdEscala = limitada;
  const sala = ESTADO_EBD.salaAtiva || obterSalasEBD()[0] || "";
  if (sala) {
    if (!ESTADO_EBD.ultimaQtdEscalaPorSala || typeof ESTADO_EBD.ultimaQtdEscalaPorSala !== "object") {
      ESTADO_EBD.ultimaQtdEscalaPorSala = {};
    }
    ESTADO_EBD.ultimaQtdEscalaPorSala[sala] = limitada;
  }
}

function aulaEstaEmAbertoEBD(aula) {
  if (!aula) return false;
  if (aula.chamadaPendente === false) return false;
  if (aula.chamadaPendente === true) return true;
  const presencas = aula.presencas && typeof aula.presencas === "object" ? aula.presencas : {};
  return Object.keys(presencas).length === 0;
}

function obterLicoesEmAbertoEBD(aulasSala) {
  const lista = Array.isArray(aulasSala) ? aulasSala : [];
  return lista
    .filter(aulaEstaEmAbertoEBD)
    .sort((a, b) => String(a.data || "").localeCompare(String(b.data || "")));
}

function abrirLicaoParaChamadaEBD(aulaId) {
  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  const aula = (dados.aulas || []).find(a => String(a.id) === String(aulaId));
  if (!aula) return;

  const alunosSala = obterAlunosDaSalaEBD(dados, aula.sala);
  const presencasCarregadas = {};
  alunosSala.forEach(al => {
    presencasCarregadas[al.id] = (aula.presencas && aula.presencas[al.id] === "F") ? "F" : "P";
  });

  ESTADO_EBD.salaAtiva = aula.sala;
  ESTADO_EBD.abaInterna = "chamada";
  ESTADO_EBD.presencasTemp = presencasCarregadas;
  ESTADO_EBD.rascunhoAula = {
    dataBR: isoParaBREBD(aula.data),
    professor: aula.professor || "",
    tema: aula.tema || "",
    oferta: Number(aula.oferta || 0),
    visitantes: Number(aula.visitantes || 0)
  };

  telaEBD();

  const campoTema = document.getElementById("ebdAulaTema");
  if (campoTema) {
    campoTema.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function formatarMoeda(valor) {
  const num = Number(valor || 0);
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function proximoDiaEBD(offset = 0) {
  if (typeof proximoDia === "function") {
    try {
      const r = proximoDia(offset);
      if (r) return String(r);
    } catch (e) {}
  }
  const d = new Date();
  d.setDate(d.getDate() + Number(offset || 0));
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function brParaISOEBD(br) {
  if (typeof brParaISO === "function") {
    try {
      const r = brParaISO(br);
      if (r) return String(r);
    } catch (e) {}
  }
  const m = String(br || "").trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
}

function isoParaBREBD(iso) {
  if (typeof isoParaBR === "function") {
    try {
      const r = isoParaBR(iso);
      if (r) return String(r);
    } catch (e) {}
  }
  const p = String(iso || "").split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : String(iso || "");
}

function mascararDataEBD(input) {
  if (typeof mascararData === "function") {
    try {
      mascararData(input);
      return;
    } catch (e) {}
  }
  if (!input) return;
  let v = String(input.value || "").replace(/\D/g, "").slice(0, 8);
  if (v.length > 4) v = `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}`;
  else if (v.length > 2) v = `${v.slice(0, 2)}/${v.slice(2)}`;
  input.value = v;
}

function uidEBD() {
  if (typeof uid === "function") {
    try {
      return String(uid());
    } catch (e) {}
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function resolverSalaVinculadaEBD(u, todasSalas = []) {
  if (!u || typeof u !== "object") return "";
  let bruta = "";
  if (u.salaVinculada) {
    bruta = String(u.salaVinculada).trim();
  } else if (typeof obterSalaVinculadaAoUsuario === "function") {
    try {
      bruta = String(obterSalaVinculadaAoUsuario(u) || "").trim();
    } catch (e) {}
  }
  if (!bruta) return "";

  const normBruta = normalizarNomeEBD(bruta);
  const matchExato = todasSalas.find(s => normalizarNomeEBD(s) === normBruta);
  if (matchExato) return matchExato;

  const matchParcial = todasSalas.find(s => {
    const ns = normalizarNomeEBD(s);
    return ns.includes(normBruta) || normBruta.includes(ns);
  });
  return matchParcial || bruta;
}

function podeGerenciarSalaEBD(sala) {
  const u = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
  const todasSalas = obterSalasEBD();
  const salaVinculada = resolverSalaVinculadaEBD(u, todasSalas);
  const perms = obterPermissoesEBDAtual(u);
  const deveVerTodas = Boolean(perms.ebdTodasSalas) && !salaVinculada;
  if (deveVerTodas) return true;
  if (!salaVinculada) return true;
  return normalizarNomeEBD(sala) === normalizarNomeEBD(salaVinculada);
}

function exigirPermissaoEdicaoEBD(area) {
  if (typeof exigirPermissaoEdicao === "function") {
    try {
      return Boolean(exigirPermissaoEdicao(area));
    } catch (e) {}
  }
  return true;
}

function obterPermissoesEBDAtual(usuario) {
  const u = usuario || (typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null);
  let basePerms = {};
  if (typeof obterPermissoesGranulares === "function") {
    try {
      basePerms = obterPermissoesGranulares(u) || {};
    } catch (e) {}
  }

  const custom = (u && u.camposPermitidos && typeof u.camposPermitidos === "object")
    ? u.camposPermitidos
    : {};

  const ebdRestrita = Boolean(
    typeof custom.ebdRestrita === "boolean"
      ? custom.ebdRestrita
      : typeof (u && u.ebdRestrita) === "boolean"
        ? u.ebdRestrita
        : basePerms.ebdRestrita
  );

  const escalaBloqueadaPorChave =
    custom.ebdGerenciarEscala === false ||
    (u && u.ebdGerenciarEscala === false) ||
    basePerms.ebdGerenciarEscala === false;

  const gerenciarEscala = (ebdRestrita || escalaBloqueadaPorChave)
    ? false
    : typeof custom.ebdGerenciarEscala === "boolean"
      ? custom.ebdGerenciarEscala
      : typeof (u && u.ebdGerenciarEscala) === "boolean"
        ? u.ebdGerenciarEscala
        : Boolean(basePerms.ebdGerenciarEscala !== undefined ? basePerms.ebdGerenciarEscala : true);

  const temSalaVinculada = Boolean(u && String(u.salaVinculada || "").trim());
  const todasSalasFlag = temSalaVinculada
    ? false
    : typeof custom.ebdTodasSalas === "boolean"
      ? custom.ebdTodasSalas
      : typeof (u && u.ebdTodasSalas) === "boolean"
        ? u.ebdTodasSalas
        : true;

  const excluirAlunoFlag = ebdRestrita
    ? false
    : typeof custom.ebdExcluirAluno === "boolean"
      ? custom.ebdExcluirAluno
      : typeof (u && u.ebdExcluirAluno) === "boolean"
        ? u.ebdExcluirAluno
        : Boolean(basePerms.ebdExcluirAluno);

  const gerenciarProfessores = ebdRestrita
    ? false
    : typeof custom.ebdGerenciarProfessores === "boolean"
      ? custom.ebdGerenciarProfessores
      : typeof (u && u.ebdGerenciarProfessores) === "boolean"
        ? u.ebdGerenciarProfessores
        : Boolean(basePerms.ebdGerenciarProfessores !== undefined ? basePerms.ebdGerenciarProfessores : true);

  const gerenciarSalasETrimestre = ebdRestrita
    ? false
    : typeof custom.ebdGerenciarSalasETrimestre === "boolean"
      ? custom.ebdGerenciarSalasETrimestre
      : typeof (u && u.ebdGerenciarSalasETrimestre) === "boolean"
        ? u.ebdGerenciarSalasETrimestre
        : Boolean(basePerms.ebdGerenciarSalasETrimestre !== undefined ? basePerms.ebdGerenciarSalasETrimestre : true);

  return {
    ...basePerms,
    ebdRestrita,
    ebd: typeof custom.ebd === "boolean" ? custom.ebd : Boolean(basePerms.ebd !== undefined ? basePerms.ebd : true),
    ebdTodasSalas: todasSalasFlag,
    ebdIncluirAluno: ebdRestrita
      ? false
      : typeof custom.ebdIncluirAluno === "boolean"
        ? custom.ebdIncluirAluno
        : Boolean(basePerms.ebdIncluirAluno !== undefined ? basePerms.ebdIncluirAluno : true),
    ebdExcluirAluno: excluirAlunoFlag,
    ebdMarcarChamada: ebdRestrita
      ? true
      : typeof custom.ebdMarcarChamada === "boolean"
        ? custom.ebdMarcarChamada
        : Boolean(basePerms.ebdMarcarChamada !== undefined ? basePerms.ebdMarcarChamada : true),
    ebdVisitantesEOferta: ebdRestrita
      ? false
      : typeof custom.ebdVisitantesEOferta === "boolean"
        ? custom.ebdVisitantesEOferta
        : Boolean(basePerms.ebdVisitantesEOferta !== undefined ? basePerms.ebdVisitantesEOferta : true),
    ebdGerenciarProfessores: gerenciarProfessores,
    ebdGerenciarEscala: gerenciarEscala,
    ebdGerenciarSalasETrimestre: gerenciarSalasETrimestre,
    ebdVerRelatorios: ebdRestrita
      ? true
      : typeof custom.ebdVerRelatorios === "boolean"
        ? custom.ebdVerRelatorios
        : Boolean(basePerms.ebdVerRelatorios !== undefined ? basePerms.ebdVerRelatorios : true)
  };
}

function podeExcluirAlunoEBD(perms, usuario) {
  const u = usuario || (typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null);
  const p = perms || obterPermissoesEBDAtual(u);
  if (p && p.ebdRestrita) return false;
  const custom = (u && u.camposPermitidos && typeof u.camposPermitidos === "object")
    ? u.camposPermitidos
    : {};

  if (typeof custom.ebdExcluirAluno === "boolean") return custom.ebdExcluirAluno;
  if (typeof (u && u.ebdExcluirAluno) === "boolean") return u.ebdExcluirAluno;
  return Boolean(p && p.ebdExcluirAluno);
}

function obterProfessorDaDataEBD(dadosTrimestre, sala, dataISO, profsSala = []) {
  if (!dataISO) return "";
  const aulaExistente = ((dadosTrimestre && dadosTrimestre.aulas) || []).find(a => a.sala === sala && a.data === dataISO);
  if (aulaExistente && aulaExistente.professor && aulaExistente.professor !== "A definir") {
    return aulaExistente.professor;
  }
  if (Array.isArray(profsSala) && profsSala.length) {
    return profsSala[0].nome;
  }
  return "";
}

function acionarSairEBD() {
  if (typeof sairDoSistema === "function") {
    sairDoSistema();
    return;
  }
  if (typeof sairUsuario === "function") {
    sairUsuario();
    return;
  }
  if (typeof marcarSessaoDeslogada === "function") {
    marcarSessaoDeslogada(true);
  }
  if (typeof K !== "undefined" && K && K.usuario) {
    salvarEBD(K.usuario, null);
  }
  if (typeof abrir === "function") {
    abrir("mural");
  }
}

function abrirAbaEBD(abaInterna = null) {
  if (abaInterna) {
    ESTADO_EBD.abaInterna = abaInterna;
  }
  document.querySelectorAll(".tab-btn, .nav-btn, [data-aba]").forEach(el => {
    const alvo = el.getAttribute("data-aba");
    if (alvo) {
      el.classList.toggle("active", alvo === "ebd");
    }
  });
  const btnEBD = document.getElementById("btnAbaEBD");
  if (btnEBD) btnEBD.classList.add("active");
  telaEBD();
}

function abrirEBD(abaInterna = null) {
  abrirAbaEBD(abaInterna);
}

function trocarSubAbaEBD(subAba) {
  const perms = obterPermissoesEBDAtual();
  if ((perms.ebdRestrita || perms.ebdGerenciarEscala === false) && subAba === "escala") {
    alert("Acesso restrito: você não tem permissão para gerenciar escalas na EBD.");
    ESTADO_EBD.abaInterna = "chamada";
    telaEBD();
    return;
  }
  if (perms.ebdRestrita && subAba === "salas") {
    alert("Acesso restrito: você só pode acessar Chamada e Relatórios.");
    ESTADO_EBD.abaInterna = "chamada";
    telaEBD();
    return;
  }
  ESTADO_EBD.abaInterna = subAba;
  ESTADO_EBD.confirmarApagarSala = "";
  telaEBD();
}

function renderizarSubAbasEBD(perms) {
  const atual = ESTADO_EBD.abaInterna || "chamada";
  const podeVerEscala = Boolean(
    !perms.ebdRestrita &&
    perms.ebdGerenciarEscala !== false &&
    (perms.ebdGerenciarProfessores || perms.ebdGerenciarEscala)
  );

  const abas = [
    { id: "chamada", rotulo: "✅ Chamada & Alunos", visivel: true },
    { id: "escala", rotulo: "📅 Escala & Revista", visivel: podeVerEscala },
    {
      id: "salas",
      rotulo: "🏫 Salas & Trimestre",
      visivel: Boolean(!perms.ebdRestrita && perms.ebdGerenciarSalasETrimestre && perms.ebdTodasSalas)
    },
    { id: "relatorios", rotulo: "📊 Relatórios & Cert.", visivel: Boolean(perms.ebdVerRelatorios) }
  ].filter(a => a.visivel);

  if (!abas.some(a => a.id === atual)) {
    ESTADO_EBD.abaInterna = "chamada";
  }

  return `
    <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px; margin:10px 0 14px;">
      ${abas.map(a => {
        const ativa = (ESTADO_EBD.abaInterna || "chamada") === a.id;
        return `
          <button type="button"
                  onclick="trocarSubAbaEBD('${a.id}')"
                  style="margin-top:0; padding:10px 8px; border-radius:10px; font-size:0.8rem; font-weight:700; cursor:pointer;
                         border:1px solid ${ativa ? "#0f766e" : "#cbd5e1"};
                         background:${ativa ? "#0f766e" : "#f8fafc"};
                         color:${ativa ? "#ffffff" : "#1e293b"};">
            ${a.rotulo}
          </button>
        `;
      }).join("")}
    </div>
  `;
}

function renderizarBlocoSalasETrimestreEBD(sala, nomeTrimestre, listaTrimestres, salasEBD, perms) {
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    return `<p style="font-size:0.84rem; color:#64748b;">Acesso restrito para alterar salas ou trimestres.</p>`;
  }

  const aguardandoConfirmacao = ESTADO_EBD.confirmarApagarSala === sala;

  return `
    <h3>🗓 Trimestre da EBD</h3>
    <label for="ebdTrimestreSelect">Trimestre ativo</label>
    <select id="ebdTrimestreSelect" onchange="trocarTrimestreEBD(this.value)">
      ${listaTrimestres.map(t => `<option value="${escEBD(t)}" ${t === nomeTrimestre ? "selected" : ""}>${escEBD(t)}</option>`).join("")}
    </select>

    <label for="ebdNovoTrimestreNome">Criar ou abrir outro trimestre</label>
    <div style="display:flex; gap:8px;">
      <input id="ebdNovoTrimestreNome" type="text" placeholder="Ex.: 1º Trimestre / 2027" style="flex:1;">
      <button type="button" class="btn" style="width:auto; min-height:46px; margin-top:0; padding:0 14px;" onclick="criarTrimestreEBD()">
        + Trimestre
      </button>
    </div>

    <h3>🏫 Criar, Renomear ou Apagar Salas da EBD</h3>
    <label for="ebdNovaSalaNome">Nova sala</label>
    <div style="display:flex; gap:8px;">
      <input id="ebdNovaSalaNome" type="text" placeholder="Ex.: Sala de Adolescentes" style="flex:1;">
      <button type="button" class="btn" style="width:auto; min-height:46px; margin-top:0; padding:0 14px;" onclick="criarSalaEBD()">
        + Sala
      </button>
    </div>

    <label for="ebdEditarSalaNovoNome">Renomear sala selecionada (${escEBD(sala)})</label>
    <div style="display:flex; gap:8px;">
      <input id="ebdEditarSalaNovoNome" type="text" value="${escEBD(sala)}" placeholder="Novo nome da sala" style="flex:1;">
      <button type="button" class="btn" style="width:auto; min-height:46px; margin-top:0; padding:0 14px;" onclick="renomearSalaEBD()">
        Salvar Nome
      </button>
    </div>

    <label>Apagar sala</label>
    ${aguardandoConfirmacao
      ? `<div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; background:#fef2f2; border:1px solid #fecaca; padding:10px; border-radius:10px;">
           <span style="font-size:0.82rem; color:#991b1b; font-weight:700; flex:1; min-width:180px;">
             Confirmar exclusão da "${escEBD(sala)}" e seus dados?
           </span>
           <button type="button" class="btn-del" style="min-height:40px; padding:0 14px; background:#dc2626; color:#ffffff;" onclick="confirmarApagarSalaEBD()">
             ✓ Confirmar Apagar
           </button>
           <button type="button" class="tab-btn" style="min-height:40px; padding:0 12px;" onclick="cancelarApagarSalaEBD()">
             Cancelar
           </button>
         </div>`
      : `<div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
           <button type="button" class="btn-del" style="min-height:44px; padding:0 16px;" onclick="solicitarConfirmacaoApagarSalaEBD()">
             🗑 Apagar "${escEBD(sala)}"
           </button>
           <span style="font-size:0.78rem; color:#64748b;">
             Total de salas: <strong>${salasEBD.length}</strong>
           </span>
         </div>`}
  `;
}

function renderizarBlocoEscalaERevistaEBD(sala, nomeTrimestre, revistaSala, profsSala, aulasSala, perms) {
  if (perms.ebdRestrita || perms.ebdGerenciarEscala === false) {
    return `<p style="font-size:0.84rem; color:#64748b;">Acesso restrito: você não tem permissão para gerenciar escalas na EBD.</p>`;
  }

  const dataProx = proximoDiaEBD(0);
  const qtdEscalaAtual = obterQtdEscalaSalvaEBD(sala);

  return `
    ${perms.ebdGerenciarProfessores
      ? `<h3>👩‍🏫 Professores da ${escEBD(sala)}</h3>
         <label for="ebdNovoProf">Nome do professor(a)</label>
         <input id="ebdNovoProf" type="text" placeholder="Ex.: Irmã Marta">

         <label for="ebdTelProf">Telefone / WhatsApp (opcional)</label>
         <input id="ebdTelProf" type="tel" inputmode="tel" placeholder="Ex.: (18) 99999-9999">

         <button type="button" class="btn" onclick="cadastrarProfessorEBD()">Salvar Professor</button>

         <div id="listaProfsSala" style="margin-top:10px;">
           ${profsSala.length
             ? profsSala.map(p => {
                 const qtdAulasProf = aulasSala.filter(a => a.professor === p.nome).length;
                 return `
                   <div class="item">
                     <div>
                       <strong>${escEBD(p.nome)}</strong>
                       <p>${p.telefone ? `📱 ${escEBD(p.telefone)} • ` : ""}Aulas no trimestre: <strong>${qtdAulasProf}</strong></p>
                       <span class="badge">${escEBD(sala)}</span>
                     </div>
                     <button type="button" class="btn-del" onclick="excluirProfessorEBD('${escEBD(p.id)}')">Excluir</button>
                   </div>
                 `;
               }).join("")
             : `<p style="font-size:0.84rem; color:#64748b;">Nenhum professor cadastrado nesta sala.</p>`}
         </div>`
      : ""}

    ${perms.ebdGerenciarEscala
      ? `<h3>📅 Escalar Professores nas Aulas</h3>
         <label for="ebdEscDataInicial">Primeira data da escala (DD/MM/AAAA)</label>
         <input id="ebdEscDataInicial" type="text" inputmode="numeric" maxlength="10"
                value="${escEBD(dataProx)}" oninput="mascararDataEBD(this)">

         <label for="ebdEscQtdAulas">Quantos domingos / aulas escalar?</label>
         <input id="ebdEscQtdAulas" type="number" min="1" max="20" value="${qtdEscalaAtual}"
                oninput="atualizarQtdEscalaTempEBD(this.value)" onchange="atualizarQtdEscalaTempEBD(this.value)">

         <button type="button" class="btn" onclick="gerarEscalaProfessoresEBD()">
           ⚡ Gerar Escala de Professores
         </button>`
      : ""}
  `;
}

function renderizarLicoesEmAbertoEBD(sala, aulasSala, perms) {
  const pendentes = obterLicoesEmAbertoEBD(aulasSala);

  return `
    <h3>📌 Lições em Aberto (${escEBD(sala)})</h3>
    ${pendentes.length
      ? pendentes.map(aula => {
          const dataBR = isoParaBREBD(aula.data);
          return `
            <div class="item" style="background:#fffbeb; border-color:#fde68a;">
              <div>
                <strong>${escEBD(dataBR)} • ${escEBD(aula.tema || "Lição sem título")}</strong>
                <p>👩‍🏫 Professor(a): <strong>${escEBD(aula.professor || "A definir")}</strong></p>
                <span class="badge" style="background:#fef3c7; color:#92400e;">Chamada pendente</span>
              </div>
              ${perms.ebdMarcarChamada
                ? `<button type="button" class="btn" style="width:auto; min-height:38px; margin-top:0; padding:0 12px; font-size:0.78rem;"
                           onclick="abrirLicaoParaChamadaEBD('${escEBD(aula.id)}')">
                     📋 Fazer Chamada
                   </button>`
                : ""}
            </div>
          `;
        }).join("")
      : `<p style="font-size:0.84rem; color:#64748b;">Nenhuma lição em aberto para chamada nesta sala.</p>`}
  `;
}

function renderizarBlocoChamadaEBD(sala, alunosSala, profsSala, dataPadraoAulaBR, profDaData, perms, nomeTrimestre, aulasSala) {
  const rascunho = ESTADO_EBD.rascunhoAula;
  const dataValor = rascunho && rascunho.dataBR ? rascunho.dataBR : dataPadraoAulaBR;
  const profSelecionado = rascunho && rascunho.professor ? rascunho.professor : profDaData;
  const temaValor = rascunho && rascunho.tema !== undefined ? rascunho.tema : "";
  const ofertaValor = rascunho && rascunho.oferta !== undefined ? Number(rascunho.oferta || 0) : "";
  const visitantesValor = rascunho && rascunho.visitantes !== undefined ? Number(rascunho.visitantes || 0) : 0;

  return `
    ${renderizarLicoesEmAbertoEBD(sala, aulasSala, perms)}

    ${(!perms.ebdRestrita && perms.ebdIncluirAluno)
      ? `<h3>👤 Incluir Aluno na ${escEBD(sala)}</h3>
         <label for="ebdNovoAluno">Nome do aluno(a)</label>
         <input id="ebdNovoAluno" type="text" placeholder="Ex.: Lucas Almeida">
         <button type="button" class="btn" onclick="cadastrarAlunoEBD()">Incluir Aluno</button>`
      : ""}

    ${(perms.ebdMarcarChamada || (!perms.ebdRestrita && perms.ebdVisitantesEOferta))
      ? `<h3>✅ Chamada e Registro da Sala (${escEBD(sala)})</h3>
         <label for="ebdAulaData">Data da aula (DD/MM/AAAA)</label>
         <input id="ebdAulaData" type="text" inputmode="numeric" maxlength="10"
                value="${escEBD(dataValor)}"
                oninput="mascararDataEBD(this); atualizarProfessorDaDataNoFormulario()"
                onchange="atualizarProfessorDaDataNoFormulario()">

         ${(!perms.ebdRestrita && perms.ebdGerenciarProfessores)
           ? `<label for="ebdAulaProfSelect">Professor(a) da aula</label>
              <select id="ebdAulaProfSelect">
                <option value="">Selecione um professor cadastrado...</option>
                ${profsSala.map(p => `<option value="${escEBD(p.nome)}" ${p.nome === profSelecionado ? "selected" : ""}>${escEBD(p.nome)}</option>`).join("")}
              </select>`
           : `<input id="ebdAulaProfSelect" type="hidden" value="${escEBD(profSelecionado)}">`}

         <label for="ebdAulaTema">Lição / Assunto</label>
         <input id="ebdAulaTema" type="text" value="${escEBD(temaValor)}" placeholder="Ex.: Lição 04 — O poder da oração">

         ${(!perms.ebdRestrita && perms.ebdVisitantesEOferta)
           ? `<label for="ebdOfertaValor">Valor da Oferta (R$)</label>
              <input id="ebdOfertaValor" type="number" step="0.01" min="0" value="${ofertaValor !== "" ? escEBD(ofertaValor) : ""}" placeholder="Ex.: 45.00">

              <label for="ebdQtdVisitantes">Quantidade de Visitantes</label>
              <input id="ebdQtdVisitantes" type="number" min="0" value="${escEBD(visitantesValor)}">`
           : ""}

         ${perms.ebdMarcarChamada
           ? `<label>Presença ou Falta dos Alunos (${escEBD(sala)})</label>
              <div id="listaChamadaAlunos">
                ${alunosSala.length
                  ? alunosSala.map(aluno => {
                      const statusAtual = ESTADO_EBD.presencasTemp[aluno.id] || "P";
                      return `
                        <div class="item">
                          <div>
                            <strong>${escEBD(aluno.nome)}</strong>
                            ${aluno.origemMembro ? `<span class="badge" style="margin-left:6px;">Membro</span>` : ""}
                          </div>
                          <div style="display:flex; gap:6px;">
                            <button type="button"
                                    onclick="marcarPresencaTemp('${escEBD(aluno.id)}', 'P')"
                                    style="padding:6px 10px; border-radius:8px; font-weight:700; font-size:0.78rem; border:1px solid #16a34a; cursor:pointer;
                                           background:${statusAtual === "P" ? "#16a34a" : "#fff"};
                                           color:${statusAtual === "P" ? "#fff" : "#16a34a"};">
                              Presente
                            </button>
                            <button type="button"
                                    onclick="marcarPresencaTemp('${escEBD(aluno.id)}', 'F')"
                                    style="padding:6px 10px; border-radius:8px; font-weight:700; font-size:0.78rem; border:1px solid #e11d48; cursor:pointer;
                                           background:${statusAtual === "F" ? "#e11d48" : "#fff"};
                                           color:${statusAtual === "F" ? "#fff" : "#e11d48"};">
                              Falta
                            </button>
                          </div>
                        </div>
                      `;
                    }).join("")
                  : `<p style="font-size:0.84rem; color:#64748b;">Inclua alunos ou vincule membros a esta sala para marcar presença ou falta.</p>`}
              </div>`
           : ""}

         <button type="button" class="btn" onclick="salvarChamadaAulaEBD()">
           Salvar Registro da Aula
         </button>`
      : ""}

    ${perms.ebdVerRelatorios
      ? `<h3>📊 Relatório da Sala (${escEBD(sala)} • ${escEBD(nomeTrimestre)})</h3>
         ${renderizarRelatorioSalaEBD(sala, alunosSala, aulasSala, perms)}`
      : ""}
  `;
}

function renderizarRelatorioSalaEBD(sala, alunosSala, aulasSala, perms) {
  if (perms && perms.ebdVerRelatorios === false) {
    return "";
  }

  const listaAlunos = Array.isArray(alunosSala) ? alunosSala : [];
  const listaAulas = Array.isArray(aulasSala) ? aulasSala : [];
  const permitirRemoverAluno = podeExcluirAlunoEBD(perms);
  let html = "";

  if (!listaAlunos.length) {
    html += `<p style="font-size:0.84rem; color:#64748b;">Nenhum aluno cadastrado na sala <strong>${escEBD(sala)}</strong>.</p>`;
  } else {
    html += listaAlunos.map(aluno => {
      let presencas = 0;
      let faltas = 0;
      listaAulas.forEach(aula => {
        if (aulaEstaEmAbertoEBD(aula)) return;
        const st = (aula.presencas && aula.presencas[aluno.id]) || "F";
        if (st === "P") presencas++;
        else faltas++;
      });

      return `
        <div class="item">
          <div>
            <strong>${escEBD(aluno.nome)}</strong>
            ${aluno.origemMembro ? `<span class="badge" style="margin-left:6px;">Membro</span>` : ""}
            <p>
              <span class="badge" style="background:#dcfce7; color:#166534;">Presenças: ${presencas}</span>
              <span class="badge" style="background:#fee2e2; color:#991b1b;">Faltas: ${faltas}</span>
            </p>
          </div>
          ${(permitirRemoverAluno && !aluno.origemMembro)
            ? `<button type="button" class="btn-del" onclick="excluirAlunoEBD('${escEBD(aluno.id)}')">Remover</button>`
            : ""}
        </div>
      `;
    }).join("");
  }

  if (listaAulas.length) {
    html += `<h4 style="font-size:0.92rem; margin:14px 0 8px; color:#334155;">Aulas, Ofertas e Visitantes (${escEBD(sala)})</h4>`;
    html += listaAulas.map(aula => {
      const totalP = Object.values(aula.presencas || {}).filter(v => v === "P").length;
      const totalF = Object.values(aula.presencas || {}).filter(v => v === "F").length;
      const dataBR = isoParaBREBD(aula.data);
      const emAberto = aulaEstaEmAbertoEBD(aula);

      return `
        <div class="item">
          <div>
            <strong>${escEBD(dataBR)} • ${escEBD(aula.tema || "Aula da EBD")}</strong>
            <p>👩‍🏫 Professor(a): <strong>${escEBD(aula.professor || "A definir")}</strong></p>
            ${emAberto
              ? `<p><span class="badge" style="background:#fef3c7; color:#92400e;">Chamada pendente</span></p>`
              : `<p>
                   Presentes: <strong>${totalP}</strong> • Faltas: <strong>${totalF}</strong> •
                   Visitantes: <strong>${Number(aula.visitantes || 0)}</strong>
                 </p>`}
            <span class="badge badge-fixo">Oferta: ${escEBD(formatarMoeda(aula.oferta))}</span>
          </div>
          ${perms && !perms.ebdRestrita && perms.ebdGerenciarSalasETrimestre && perms.ebdTodasSalas
            ? `<button type="button" class="btn-del" onclick="excluirAulaEBD('${escEBD(aula.id)}')">Excluir</button>`
            : ""}
        </div>
      `;
    }).join("");
  } else {
    html += `<p style="font-size:0.84rem; color:#64748b; margin-top:8px;">Nenhuma aula registrada nesta sala ainda.</p>`;
  }

  return html;
}

function renderizarRelatorioGeralTodasSalasEBD(dadosTrimestre, nomeTrimestre, salasExibidas) {
  const todasAulas = Array.isArray(dadosTrimestre && dadosTrimestre.aulas) ? dadosTrimestre.aulas : [];
  const listaSalas = Array.isArray(salasExibidas) ? salasExibidas : [];

  return listaSalas.map(nomeSala => {
    const alunosDaSala = obterAlunosDaSalaEBD(dadosTrimestre, nomeSala);
    const aulasDaSala = todasAulas.filter(a => a.sala === nomeSala);
    const ofertaSala = aulasDaSala.reduce((acc, a) => acc + Number(a.oferta || 0), 0);
    const visitantesSala = aulasDaSala.reduce((acc, a) => acc + Number(a.visitantes || 0), 0);

    return `
      <div class="item">
        <div>
          <strong>${escEBD(nomeSala)}</strong>
          <p>Alunos: <strong>${alunosDaSala.length}</strong> • Aulas: <strong>${aulasDaSala.length}</strong> • Visitantes: <strong>${visitantesSala}</strong></p>
          <span class="badge badge-fixo">Oferta: ${escEBD(formatarMoeda(ofertaSala))}</span>
        </div>
      </div>
    `;
  }).join("");
}

function renderizarBlocoRelatoriosECertificadoEBD(sala, nomeTrimestre, dados, alunosSala, aulasSala, salasDisponiveis, perms) {
  if (perms && perms.ebdVerRelatorios === false) {
    return `<p style="font-size:0.84rem; color:#64748b;">Acesso restrito para visualizar relatórios e certificados.</p>`;
  }

  const listaAlunos = Array.isArray(alunosSala) ? alunosSala : [];

  return `
    <h3>📊 Relatório da Sala (${escEBD(sala)} • ${escEBD(nomeTrimestre)})</h3>
    ${renderizarRelatorioSalaEBD(sala, listaAlunos, aulasSala, perms)}

    ${(!perms.ebdRestrita && perms.ebdTodasSalas)
      ? `<h3>📋 Relatório Geral de Todas as Salas (${escEBD(nomeTrimestre)})</h3>
         ${renderizarRelatorioGeralTodasSalasEBD(dados, nomeTrimestre, salasDisponiveis)}`
      : ""}

    <h3>🎓 Certificado de Fim de Trimestre (${escEBD(nomeTrimestre)})</h3>
    <label for="ebdAlunoCertSelect">Selecione o aluno para gerar o certificado</label>
    <select id="ebdAlunoCertSelect" onchange="selecionarAlunoCertificado(this.value)">
      ${listaAlunos.length
        ? listaAlunos.map(a => `
            <option value="${escEBD(a.id)}" ${String(a.id) === String(ESTADO_EBD.alunoCertificadoId) ? "selected" : ""}>
              ${escEBD(a.nome)}
            </option>
          `).join("")
        : `<option value="">Nenhum aluno cadastrado na sala</option>`}
    </select>

    <button type="button" class="btn btn-zap" onclick="imprimirCertificadoEBD()">
      🖨 Imprimir Certificado
    </button>
  `;
}

function telaEBD() {
  const container = obterContainerEBD();
  if (!container) return;

  try {
    const u = typeof obterUsuarioLogado === "function" ? obterUsuarioLogado() : null;
    if (!u) {
      container.innerHTML = `
        <h2>🔐 Acesso Restrito • EBD</h2>
        <p style="font-size:0.85rem; color:#475569; margin:8px 0 12px;">
          Faça login na Área Restrita para acessar a EBD.
        </p>
        <button type="button" class="btn" onclick="abrir('restrita')">Ir para Login</button>
      `;
      return;
    }

    const perms = obterPermissoesEBDAtual(u);

    if (!perms.ebd) {
      container.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <h2>⛔ Sem Permissão na EBD</h2>
          <button type="button" class="btn-del" onclick="acionarSairEBD()">🚪 Sair</button>
        </div>
        <p style="font-size:0.85rem; color:#475569; margin-top:8px;">
          Seu usuário não possui permissão para acessar a EBD.
        </p>
      `;
      return;
    }

    const todasSalas = obterSalasEBD();
    if (!todasSalas.length) {
      todasSalas.push("Sala de Adultos");
      salvarSalasEBD(todasSalas);
    }

    const salaVinculada = resolverSalaVinculadaEBD(u, todasSalas);
    const deveVerTodas = Boolean(perms.ebdTodasSalas) && !salaVinculada;

    const salasDisponiveis = deveVerTodas
      ? todasSalas
      : (salaVinculada ? [salaVinculada] : []);

    if (!deveVerTodas && !salasDisponiveis.length) {
      container.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <h2>⛔ Sem Sala Vinculada</h2>
          <button type="button" class="btn-del" onclick="acionarSairEBD()">🚪 Sair</button>
        </div>
        <p style="font-size:0.85rem; color:#475569; margin-top:8px;">
          Seu usuário está restrito a uma sala específica, mas não há sala vinculada cadastrada.
        </p>
      `;
      return;
    }

    if (!ESTADO_EBD.salaAtiva || !salasDisponiveis.includes(ESTADO_EBD.salaAtiva)) {
      ESTADO_EBD.salaAtiva = salasDisponiveis[0];
    }

    const base = obterBaseEBD();
    const listaTrimestres = Object.keys(base.trimestres);
    const nomeTrimestre = base.trimestreAtivo;
    const dados = obterDadosTrimestre(base);

    const sala = ESTADO_EBD.salaAtiva || salasDisponiveis[0];
    const revistaSala = obterRevistaDaSala(dados, sala);

    const alunosSala = obterAlunosDaSalaEBD(dados, sala);
    const profsSala = dados.professores.filter(p => p.sala === sala);
    const aulasSala = [...dados.aulas]
      .filter(a => a.sala === sala)
      .sort((a, b) => String(a.data || "").localeCompare(String(b.data || "")));

    const totalOfertaSala = aulasSala.reduce((acc, a) => acc + Number(a.oferta || 0), 0);
    const totalVisitantesSala = aulasSala.reduce((acc, a) => acc + Number(a.visitantes || 0), 0);

    if (!alunosSala.some(a => String(a.id) === String(ESTADO_EBD.alunoCertificadoId))) {
      ESTADO_EBD.alunoCertificadoId = alunosSala.length ? alunosSala[0].id : "";
    }

    const dataPadraoAulaBR = proximoDiaEBD(0);
    const dataPadraoAulaISO = brParaISOEBD(dataPadraoAulaBR);
    const profDaData = obterProfessorDaDataEBD(dados, sala, dataPadraoAulaISO, profsSala);

    const seletorSalaHTML = deveVerTodas
      ? `<label for="ebdSalaSelect">Sala Ativa</label>
         <select id="ebdSalaSelect" onchange="trocarSalaEBD(this.value)">
           ${salasDisponiveis.map(s => `<option value="${escEBD(s)}" ${s === sala ? "selected" : ""}>${escEBD(s)}</option>`).join("")}
         </select>`
      : `<div class="item" style="margin:8px 0;">
           <div>
             <strong>🏫 Sua Sala: ${escEBD(sala)}</strong>
             <p>Acesso restrito exclusivamente a esta sala.</p>
           </div>
         </div>`;

    let conteudoSubAba = "";
    if (ESTADO_EBD.abaInterna === "salas") {
      conteudoSubAba = renderizarBlocoSalasETrimestreEBD(sala, nomeTrimestre, listaTrimestres, todasSalas, perms);
    } else if (ESTADO_EBD.abaInterna === "escala") {
      conteudoSubAba = renderizarBlocoEscalaERevistaEBD(sala, nomeTrimestre, revistaSala, profsSala, aulasSala, perms);
    } else if (ESTADO_EBD.abaInterna === "relatorios") {
      conteudoSubAba = renderizarBlocoRelatoriosECertificadoEBD(sala, nomeTrimestre, dados, alunosSala, aulasSala, salasDisponiveis, perms);
    } else {
      conteudoSubAba = renderizarBlocoChamadaEBD(sala, alunosSala, profsSala, dataPadraoAulaBR, profDaData, perms, nomeTrimestre, aulasSala);
    }

    container.innerHTML = `
      <div class="no-print">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <h2 style="margin-bottom:0;">📖 EBD — ${escEBD(u.nome || u.usuario)}</h2>
          <button type="button" class="btn-del" onclick="acionarSairEBD()">🚪 Sair</button>
        </div>
        <p style="font-size:0.82rem; color:#64748b; margin:6px 0 8px;">
          Trimestre: <strong>${escEBD(nomeTrimestre)}</strong> • Função: <strong>${escEBD(u.funcao || u.nivelAcesso || "")}</strong>
        </p>

        ${seletorSalaHTML}

        <div class="metricas">
          <div class="metrica">
            <strong>${alunosSala.length}</strong>
            <span>Alunos</span>
          </div>
          <div class="metrica">
            <strong>${escEBD(formatarMoeda(totalOfertaSala))}</strong>
            <span>Ofertas</span>
          </div>
          <div class="metrica">
            <strong>${totalVisitantesSala}</strong>
            <span>Visitantes</span>
          </div>
        </div>

        ${renderizarSubAbasEBD(perms)}
        ${conteudoSubAba}
      </div>

      ${perms.ebdVerRelatorios ? renderizarBlocoCertificadoEBD(nomeTrimestre, sala, alunosSala, aulasSala) : ""}
    `;
  } catch (err) {
    console.error("Erro em telaEBD():", err);
    container.innerHTML = `
      <h2>⚠️ Erro ao abrir a EBD</h2>
      <p style="color:#991b1b; font-size:0.86rem;">
        ${escEBD(err && err.message ? err.message : "Erro inesperado ao carregar a tela da EBD.")}
      </p>
      <button type="button" class="btn-del" style="margin-top:10px;" onclick="acionarSairEBD()">🚪 Sair</button>
    `;
  }
}

function atualizarProfessorDaDataNoFormulario() {
  const campoData = document.getElementById("ebdAulaData");
  const campoProf = document.getElementById("ebdAulaProfSelect");
  if (!campoData || !campoProf) return;

  const dataISO = brParaISOEBD(campoData.value);
  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  const sala = ESTADO_EBD.salaAtiva || obterSalasEBD()[0] || "";
  const profsSala = dados.professores.filter(p => p.sala === sala);
  const prof = obterProfessorDaDataEBD(dados, sala, dataISO, profsSala);

  if (campoProf.tagName === "SELECT") {
    if (prof && [...campoProf.options].some(o => o.value === prof)) {
      campoProf.value = prof;
    }
  } else {
    campoProf.value = prof || "";
  }
}

function criarSalaEBD() {
  if (!exigirPermissaoEdicaoEBD("ebd")) return;
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    alert("Você não tem permissão para criar salas.");
    return;
  }

  const campo = document.getElementById("ebdNovaSalaNome");
  const novoNome = campo ? campo.value.trim() : "";
  if (!novoNome) {
    alert("Digite o nome da nova sala.");
    if (campo) campo.focus();
    return;
  }

  const salas = obterSalasEBD();
  if (salas.some(s => s.toLowerCase() === novoNome.toLowerCase())) {
    alert("Já existe uma sala com esse nome.");
    return;
  }

  salas.push(novoNome);
  salvarSalasEBD(salas);
  ESTADO_EBD.salaAtiva = novoNome;
  ESTADO_EBD.confirmarApagarSala = "";
  alert(`Sala "${novoNome}" criada com sucesso!`);
  telaEBD();
}

function renomearSalaEBD() {
  if (!exigirPermissaoEdicaoEBD("ebd")) return;
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    alert("Você não tem permissão para renomear salas.");
    return;
  }

  const salas = obterSalasEBD();
  const salaAntiga = ESTADO_EBD.salaAtiva || salas[0];
  const campo = document.getElementById("ebdEditarSalaNovoNome");
  const novoNome = campo ? campo.value.trim() : "";

  if (!novoNome) {
    alert("Digite o novo nome da sala.");
    return;
  }

  if (salas.some(s => s !== salaAntiga && s.toLowerCase() === novoNome.toLowerCase())) {
    alert("Já existe outra sala com esse nome.");
    return;
  }

  const novasSalas = salas.map(s => (s === salaAntiga ? novoNome : s));
  salvarSalasEBD(novasSalas);

  const base = obterBaseEBD();
  Object.keys(base.trimestres).forEach(nomeTrim => {
    const trim = base.trimestres[nomeTrim];
    if (!trim) return;
    if (trim.revistasPorSala && trim.revistasPorSala[salaAntiga]) {
      trim.revistasPorSala[novoNome] = trim.revistasPorSala[salaAntiga];
      delete trim.revistasPorSala[salaAntiga];
    }
    trim.alunos = (trim.alunos || []).map(a => (a.sala === salaAntiga ? { ...a, sala: novoNome } : a));
    trim.professores = (trim.professores || []).map(p => (p.sala === salaAntiga ? { ...p, sala: novoNome } : p));
    trim.aulas = (trim.aulas || []).map(au => (au.sala === salaAntiga ? { ...au, sala: novoNome } : au));
  });
  salvarBaseEBD(base);

  ESTADO_EBD.salaAtiva = novoNome;
  ESTADO_EBD.confirmarApagarSala = "";
  alert(`Sala renomeada para "${novoNome}"!`);
  telaEBD();
}

function solicitarConfirmacaoApagarSalaEBD() {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    alert("Você não tem permissão para apagar salas.");
    return;
  }
  const salas = obterSalasEBD();
  if (salas.length <= 1) {
    alert("É necessário manter pelo menos uma sala na EBD.");
    return;
  }
  ESTADO_EBD.confirmarApagarSala = ESTADO_EBD.salaAtiva || salas[0];
  telaEBD();
}

function cancelarApagarSalaEBD() {
  ESTADO_EBD.confirmarApagarSala = "";
  telaEBD();
}

function confirmarApagarSalaEBD() {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    alert("Você não tem permissão para apagar salas.");
    return;
  }

  const salas = obterSalasEBD();
  const salaAlvo = ESTADO_EBD.confirmarApagarSala || ESTADO_EBD.salaAtiva || salas[0];
  if (!salaAlvo || salas.length <= 1) return;

  const restantes = salas.filter(s => s !== salaAlvo);
  salvarSalasEBD(restantes);

  const base = obterBaseEBD();
  Object.keys(base.trimestres).forEach(nomeTrim => {
    const trim = base.trimestres[nomeTrim];
    if (!trim) return;
    if (trim.revistasPorSala && trim.revistasPorSala[salaAlvo]) {
      delete trim.revistasPorSala[salaAlvo];
    }
    trim.alunos = (trim.alunos || []).filter(a => a.sala !== salaAlvo);
    trim.professores = (trim.professores || []).filter(p => p.sala !== salaAlvo);
    trim.aulas = (trim.aulas || []).filter(au => au.sala !== salaAlvo);
  });
  salvarBaseEBD(base);

  ESTADO_EBD.salaAtiva = restantes[0] || "";
  ESTADO_EBD.confirmarApagarSala = "";
  alert(`Sala "${salaAlvo}" apagada!`);
  telaEBD();
}

function apagarSalaEBD() {
  solicitarConfirmacaoApagarSalaEBD();
}

function trocarTrimestreEBD(novoNome) {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    alert("Você não tem permissão para alterar trimestres.");
    return;
  }
  const base = obterBaseEBD();
  if (!base.trimestres[novoNome]) {
    base.trimestres[novoNome] = criarEstruturaTrimestreEBD(novoNome);
  }
  base.trimestreAtivo = novoNome;
  salvarBaseEBD(base);
  telaEBD();
}

function criarTrimestreEBD() {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    alert("Você não tem permissão para criar trimestres.");
    return;
  }
  const campo = document.getElementById("ebdNovoTrimestreNome");
  const nome = campo ? campo.value.trim() : "";
  if (!nome) {
    alert("Digite o nome do novo trimestre.");
    return;
  }

  const base = obterBaseEBD();
  if (!base.trimestres[nome]) {
    base.trimestres[nome] = criarEstruturaTrimestreEBD(nome);
  }
  base.trimestreAtivo = nome;
  salvarBaseEBD(base);
  alert(`Trimestre "${nome}" ativado!`);
  telaEBD();
}

function trocarSalaEBD(novaSala) {
  if (!podeGerenciarSalaEBD(novaSala)) {
    alert("Você só pode acessar a sala vinculada ao seu usuário.");
    return;
  }
  ESTADO_EBD.salaAtiva = novaSala;
  ESTADO_EBD.confirmarApagarSala = "";
  ESTADO_EBD.presencasTemp = {};
  ESTADO_EBD.rascunhoAula = null;
  telaEBD();
}

function cadastrarProfessorEBD() {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarProfessores) {
    alert("Você não tem permissão para cadastrar professores.");
    return;
  }
  const sala = ESTADO_EBD.salaAtiva || obterSalasEBD()[0];
  if (!podeGerenciarSalaEBD(sala)) {
    alert("Você só pode cadastrar professores na sua sala.");
    return;
  }

  const nome = (document.getElementById("ebdNovoProf")?.value || "").trim();
  const telefone = (document.getElementById("ebdTelProf")?.value || "").trim();
  if (!nome) {
    alert("Digite o nome do professor(a).");
    return;
  }

  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  dados.professores.push({
    id: uidEBD(),
    nome,
    telefone,
    sala
  });
  salvarBaseEBD(base);
  telaEBD();
}

function excluirProfessorEBD(profId) {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarProfessores) {
    alert("Você não tem permissão para excluir professores.");
    return;
  }
  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  dados.professores = dados.professores.filter(p => String(p.id) !== String(profId));
  salvarBaseEBD(base);
  telaEBD();
}

function gerarEscalaProfessoresEBD() {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || perms.ebdGerenciarEscala === false || !perms.ebdGerenciarEscala) {
    alert("Você não tem permissão para gerar escala de professores.");
    return;
  }
  const sala = ESTADO_EBD.salaAtiva || obterSalasEBD()[0];
  if (!podeGerenciarSalaEBD(sala)) {
    alert("Você só pode gerar escala para a sua sala.");
    return;
  }

  const dataInicialISO = brParaISOEBD(document.getElementById("ebdEscDataInicial")?.value);
  const rawQtd = document.getElementById("ebdEscQtdAulas")?.value;
  const qtdAulas = Math.max(1, Math.min(20, parseInt(rawQtd || String(obterQtdEscalaSalvaEBD(sala)), 10)));

  atualizarQtdEscalaTempEBD(qtdAulas);

  if (!dataInicialISO) {
    alert("Digite uma data inicial válida no formato DD/MM/AAAA.");
    return;
  }

  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  const profsSala = dados.professores.filter(p => p.sala === sala);
  if (!profsSala.length) {
    alert(`Cadastre ao menos um professor na ${sala} antes de gerar a escala.`);
    return;
  }

  const contagem = {};
  profsSala.forEach(p => { contagem[p.nome] = 0; });
  dados.aulas.filter(a => a.sala === sala && a.professor).forEach(a => {
    contagem[a.professor] = (contagem[a.professor] || 0) + 1;
  });

  const partes = dataInicialISO.split("-").map(Number);
  const baseData = new Date(partes[0], partes[1] - 1, partes[2], 12, 0, 0);

  for (let i = 0; i < qtdAulas; i++) {
    const d = new Date(baseData.getFullYear(), baseData.getMonth(), baseData.getDate() + (i * 7));
    const isoAula = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const escolhido = [...profsSala].sort((a, b) => (contagem[a.nome] || 0) - (contagem[b.nome] || 0))[0];
    contagem[escolhido.nome] = (contagem[escolhido.nome] || 0) + 1;

    const idxExistente = dados.aulas.findIndex(a => a.sala === sala && a.data === isoAula);
    if (idxExistente >= 0) {
      const jaTemChamada = dados.aulas[idxExistente].chamadaPendente === false ||
        (dados.aulas[idxExistente].presencas && Object.keys(dados.aulas[idxExistente].presencas).length > 0);
      dados.aulas[idxExistente] = {
        ...dados.aulas[idxExistente],
        professor: escolhido.nome,
        chamadaPendente: jaTemChamada ? false : true
      };
    } else {
      dados.aulas.push({
        id: `${uidEBD()}_${i}`,
        sala,
        data: isoAula,
        professor: escolhido.nome,
        tema: `Aula ${i + 1} — ${base.trimestreAtivo}`,
        oferta: 0,
        visitantes: 0,
        presencas: {},
        chamadaPendente: true
      });
    }
  }

  salvarBaseEBD(base);
  alert(`Escala gerada para ${qtdAulas} aula(s) na ${sala}!`);
  telaEBD();
}

function cadastrarAlunoEBD() {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdIncluirAluno) {
    alert("Você não tem permissão para incluir alunos.");
    return;
  }
  const sala = ESTADO_EBD.salaAtiva || obterSalasEBD()[0];
  if (!podeGerenciarSalaEBD(sala)) {
    alert("Você só pode incluir alunos na sua sala.");
    return;
  }

  const campo = document.getElementById("ebdNovoAluno");
  const nome = campo ? campo.value.trim() : "";
  if (!nome) {
    alert("Digite o nome do aluno.");
    return;
  }

  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  dados.alunos.push({
    id: uidEBD(),
    nome,
    sala
  });
  salvarBaseEBD(base);
  alert("Aluno incluído com sucesso!");
  telaEBD();
}

function marcarPresencaTemp(alunoId, situacao) {
  const perms = obterPermissoesEBDAtual();
  if (!perms.ebdMarcarChamada) {
    alert("Você não tem permissão para marcar chamada.");
    return;
  }
  ESTADO_EBD.presencasTemp[alunoId] = situacao;
  telaEBD();
}

function salvarChamadaAulaEBD() {
  const perms = obterPermissoesEBDAtual();
  if (!perms.ebdMarcarChamada && (perms.ebdRestrita || !perms.ebdVisitantesEOferta)) {
    alert("Você não tem permissão para salvar chamada ou dados da aula.");
    return;
  }

  const sala = ESTADO_EBD.salaAtiva || obterSalasEBD()[0];
  if (!podeGerenciarSalaEBD(sala)) {
    alert("Você só pode salvar dados da sua sala.");
    return;
  }

  const dataISO = brParaISOEBD(document.getElementById("ebdAulaData")?.value);
  const tema = (document.getElementById("ebdAulaTema")?.value || "").trim() || "Aula da EBD";

  if (!dataISO) {
    alert("Digite uma data válida no formato DD/MM/AAAA.");
    return;
  }

  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  const idxExistente = dados.aulas.findIndex(a => a.sala === sala && a.data === dataISO);
  const anterior = idxExistente >= 0 ? dados.aulas[idxExistente] : null;

  const oferta = (!perms.ebdRestrita && perms.ebdVisitantesEOferta)
    ? Math.max(0, Number(document.getElementById("ebdOfertaValor")?.value || 0))
    : Number(anterior?.oferta || 0);

  const visitantes = (!perms.ebdRestrita && perms.ebdVisitantesEOferta)
    ? Math.max(0, parseInt(document.getElementById("ebdQtdVisitantes")?.value || "0", 10))
    : Number(anterior?.visitantes || 0);

  const profsSala = dados.professores.filter(p => p.sala === sala);
  const professor = (!perms.ebdRestrita && perms.ebdGerenciarProfessores)
    ? ((document.getElementById("ebdAulaProfSelect")?.value || "").trim() || obterProfessorDaDataEBD(dados, sala, dataISO, profsSala) || "A definir")
    : (anterior?.professor || obterProfessorDaDataEBD(dados, sala, dataISO, profsSala) || "A definir");

  const alunosSala = obterAlunosDaSalaEBD(dados, sala);
  const presencas = anterior && anterior.presencas ? { ...anterior.presencas } : {};
  if (perms.ebdMarcarChamada) {
    if (alunosSala.length) {
      alunosSala.forEach(a => {
        presencas[a.id] = ESTADO_EBD.presencasTemp[a.id] === "F" ? "F" : "P";
      });
    } else {
      presencas._registrado = "OK";
    }
  }

  const chamadaSalva = perms.ebdMarcarChamada ? true : (Object.keys(presencas).length > 0);

  const registroAula = {
    id: anterior ? anterior.id : uidEBD(),
    sala,
    data: dataISO,
    professor,
    tema,
    oferta,
    visitantes,
    presencas,
    chamadaPendente: !chamadaSalva
  };

  if (idxExistente >= 0) dados.aulas[idxExistente] = registroAula;
  else dados.aulas.push(registroAula);

  ESTADO_EBD.presencasTemp = {};
  ESTADO_EBD.rascunhoAula = null;
  salvarBaseEBD(base);
  alert("Dados da aula salvos com sucesso!");
  telaEBD();
}

function excluirAlunoEBD(alunoId) {
  if (!podeExcluirAlunoEBD(obterPermissoesEBDAtual())) {
    alert("Você não tem permissão para remover alunos.");
    return;
  }
  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  dados.alunos = dados.alunos.filter(a => String(a.id) !== String(alunoId));
  salvarBaseEBD(base);
  telaEBD();
}

function excluirAulaEBD(aulaId) {
  const perms = obterPermissoesEBDAtual();
  if (perms.ebdRestrita || !perms.ebdGerenciarSalasETrimestre || !perms.ebdTodasSalas) {
    alert("Você não tem permissão para excluir aulas.");
    return;
  }
  const base = obterBaseEBD();
  const dados = obterDadosTrimestre(base);
  dados.aulas = dados.aulas.map(aula => {
    if (String(aula.id) !== String(aulaId)) return aula;
    return {
      ...aula,
      presencas: {},
      oferta: 0,
      visitantes: 0,
      chamadaPendente: true
    };
  });
  salvarBaseEBD(base);
  telaEBD();
}

function selecionarAlunoCertificado(alunoId) {
  ESTADO_EBD.alunoCertificadoId = alunoId;
  telaEBD();
}

function renderizarBlocoCertificadoEBD(nomeTrimestre, sala, alunosSala, aulasSala) {
  const aluno = alunosSala.find(a => String(a.id) === String(ESTADO_EBD.alunoCertificadoId)) || alunosSala[0];
  if (!aluno) return "";

  let totalPresencas = 0;
  let totalAulasConcluidas = 0;
  aulasSala.forEach(aula => {
    if (aulaEstaEmAbertoEBD(aula)) return;
    totalAulasConcluidas++;
    if (aula.presencas && aula.presencas[aluno.id] === "P") totalPresencas++;
  });

  const dataEmissao = proximoDiaEBD(0);

  return `
    <div class="area-certificado" id="certificadoImpressao">
      <div class="cert-selo">Certificado de Participação • Escola Dominical</div>
      <h4 class="cert-igreja">Igreja</h4>
      <p class="cert-subtitulo">Certificamos com alegria que</p>
      <div class="nome-aluno-cert">${escEBD(aluno.nome)}</div>
      <p class="cert-texto">
        participou ativamente da <strong>${escEBD(sala)}</strong> durante o <strong>${escEBD(nomeTrimestre)}</strong>,
        registrando <strong>${totalPresencas} ${totalPresencas === 1 ? "presença" : "presenças"}</strong>
        ${totalAulasConcluidas ? `em <strong>${totalAulasConcluidas} ${totalAulasConcluidas === 1 ? "aula concluída" : "aulas concluídas"}</strong>` : ""}.
      </p>
      <p style="font-size:0.82rem; color:#64748b; margin-bottom:14px;">
        Emitido em ${escEBD(dataEmissao)}
      </p>
      <div class="cert-assinaturas">
        <div class="cert-assinatura-box">
          <div class="cert-linha"></div>
          <strong>Coordenação EBD</strong>
        </div>
        <div class="cert-assinatura-box">
          <div class="cert-linha"></div>
          <strong>${escEBD(sala)}</strong>
        </div>
      </div>
    </div>
  `;
}

function imprimirCertificadoEBD() {
  window.print();
}

function ligarEventosBotoesEBD() {
  const botoes = document.querySelectorAll('#btnAbaEBD, [data-aba="ebd"]');
  botoes.forEach(btn => {
    if (btn.dataset.ebdBound === "1") return;
    btn.dataset.ebdBound = "1";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      abrirAbaEBD();
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", ligarEventosBotoesEBD);
} else {
  ligarEventosBotoesEBD();
}
