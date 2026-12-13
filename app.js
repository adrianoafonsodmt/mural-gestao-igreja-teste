function iniciarDados() {
  if (typeof garantirDadosIniciais === "function") {
    garantirDadosIniciais();
  }
}

function alternarSubmenu(tipo) {
  const subEscalas = document.getElementById("sub-escalas");
  const subRestrito = document.getElementById("sub-restrito");

  if (tipo === "escalas") {
    if (subEscalas) subEscalas.classList.toggle("aberto");
    if (subRestrito) subRestrito.classList.remove("aberto");
  } else if (tipo === "restrito") {
    if (subRestrito) subRestrito.classList.toggle("aberto");
    if (subEscalas) subEscalas.classList.remove("aberto");
  }
}

function fecharSubmenus() {
  const subEscalas = document.getElementById("sub-escalas");
  const subRestrito = document.getElementById("sub-restrito");

  if (subEscalas) subEscalas.classList.remove("aberto");
  if (subRestrito) subRestrito.classList.remove("aberto");
}

function marcarAbaAtiva(aba) {
  document.querySelectorAll("[data-aba]").forEach(b => {
    const ativa =
      b.getAttribute("data-aba") === aba ||
      ((aba === "restrito_login" || aba === "restrito_conta") &&
        b.getAttribute("data-aba") === "restrita") ||
      (aba === "restrito_escalas" &&
        b.getAttribute("data-aba") === "escalas");

    b.classList.toggle("active", Boolean(ativa));
    b.classList.toggle("ativa", Boolean(ativa));
  });
}

function mostrarErroAba(destino, erro) {
  const c = document.getElementById("conteudo");
  if (!c) return;

  console.error("Erro ao abrir a aba:", destino, erro);

  c.innerHTML = `
    <div style="
      padding:20px;
      margin:12px 0;
      background:#fff1f2;
      border:1px solid #fecdd3;
      border-radius:12px;
      color:#9f1239;
    ">
      <h2>⚠️ Não foi possível abrir esta tela</h2>

      <p style="margin-top:10px;">
        Ocorreu um erro ao carregar a aba
        <strong>${destino}</strong>.
      </p>

      <p style="
        margin-top:10px;
        padding:10px;
        background:#fff;
        border-radius:8px;
        font-size:13px;
        overflow-wrap:anywhere;
      ">
        ${String(erro?.message || erro || "Erro desconhecido")}
      </p>

      <button type="button"
        onclick="abrir('mural')"
        style="
          margin-top:12px;
          padding:10px 16px;
          border:0;
          border-radius:8px;
          background:#0f766e;
          color:white;
          font-weight:bold;
        ">
        Voltar ao Mural
      </button>
    </div>
  `;
}

function abrir(aba, fecharMenu = false) {
  iniciarDados();

  if (fecharMenu && typeof toggleMenu === "function") {
    toggleMenu(false);
  }

  let destino = aba || "mural";

  if (destino === "restrita") {
    destino = "restrito_conta";
  }

  if (
    destino === "membros" &&
    typeof podeAcessarMembros === "function" &&
    !podeAcessarMembros()
  ) {
    alert("Você não tem permissão para acessar Membros.");
    destino = "mural";
  }

  if (destino === "midia" && typeof midiaPodeAcessar === "function" && !midiaPodeAcessar()) {
    alert("Você não tem permissão para acessar a área Mídia.");
    destino = "mural";
  }

  if (
    destino === "ebd" &&
    typeof podeAcessarEBD === "function" &&
    !podeAcessarEBD()
  ) {
    alert("Você não tem permissão para acessar a EBD.");
    destino = "mural";
  }

  if (
    destino !== "escalas" &&
    destino !== "restrito_escalas"
  ) {
    fecharSubmenus();
  }

  marcarAbaAtiva(destino);

  const c = document.getElementById("conteudo");
  if (!c) return;

  try {
    if (destino === "mural") {

      if (typeof telaMuralPublico === "function") {
        telaMuralPublico();
      } else if (typeof telaMural === "function") {
        telaMural();
      }

    } else if (destino === "ebd") {

      if (typeof telaEBD === "function") {
        telaEBD();
      }

    } else if (destino === "membros") {

      if (typeof telaMembros === "function") {
        telaMembros();
      }

    } else if (destino === "louvor") {

      if (typeof telaLouvor === "function") {
        telaLouvor();
      }

    } else if (destino === "midia") {

      if (typeof telaMidia === "function") telaMidia();

    } else if (
      destino === "escalas" ||
      destino === "restrito_escalas"
    ) {

      if (typeof abrirAbaEscalas === "function") {
        abrirAbaEscalas();
      } else if (typeof telaEscalas === "function") {
        telaEscalas();
      } else {
        throw new Error(
          "A função abrirAbaEscalas() e a função telaEscalas() não foram encontradas. Verifique se o arquivo escalas.js foi carregado."
        );
      }

    } else if (
      destino === "restrito_login" ||
      destino === "restrito_conta"
    ) {

      if (typeof telaUsuarios === "function") {
        telaUsuarios();
      } else if (typeof telaRestrita === "function") {
        telaRestrita();
      }

    } else {

      if (typeof telaMuralPublico === "function") {
        telaMuralPublico();
      } else if (typeof telaMural === "function") {
        telaMural();
      }

    }

  } catch (erro) {
    mostrarErroAba(destino, erro);
  }

  if (typeof atualizarStatusTopo === "function") {
    atualizarStatusTopo();
  }

  if (typeof aplicarPermissoesNaInterface === "function") {
    aplicarPermissoesNaInterface();
  }

  if (typeof atualizarVisibilidadeBotaoMembros === "function") {
    atualizarVisibilidadeBotaoMembros();
  }
}

function renderizarSubmenuEscalas() {
  const el = document.getElementById("sub-escalas");
  if (!el) return;

  el.innerHTML = `
    <button type="button"
      class="sub-btn"
      onclick="abrir('escalas', true)">
      📋 Escalas Gerais
    </button>

    <button type="button"
      class="sub-btn"
      onclick="abrir('restrito_escalas', true)">
      🗓️ Escalas da Semana
    </button>
  `;
}

function renderizarSubmenuRestrito() {
  const el = document.getElementById("sub-restrito");
  if (!el) return;

  el.innerHTML = `
    <button type="button"
      class="sub-btn"
      onclick="abrir('restrito_conta', true)">
      🔐 Conta & Usuários
    </button>

    <button type="button"
      class="sub-btn"
      onclick="abrir('restrito_login', true)">
      🔑 Trocar Conta / Login
    </button>
  `;
}

window.addEventListener("DOMContentLoaded", () => {
  iniciarDados();

  renderizarSubmenuEscalas();
  renderizarSubmenuRestrito();

  abrir("mural");
});