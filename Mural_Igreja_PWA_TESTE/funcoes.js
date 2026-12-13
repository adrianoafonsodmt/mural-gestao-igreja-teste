function telaFuncoes() {
  const deptos = ler(K.deptos, []);
  const editavel = podeEditar();
  document.getElementById("conteudo").innerHTML = `
    <h2>📋 Funções e Portas</h2>
    ${!editavel ? `<p style="font-size:0.84rem; color:#be123c; margin-bottom:10px;">Modo somente leitura: seu usuário não pode criar ou excluir funções.</p>` : ""}

    <label for="dFun">Departamento</label>
    <select id="dFun" onchange="listarFun()">
      ${deptos.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}
    </select>

    <label for="nFun">Nova função / porta</label>
    <input id="nFun" type="text" placeholder="Ex.: Porta do Púlpito" ${editavel ? "" : "disabled"}>
    <button type="button" class="btn" onclick="addFun()">Adicionar função</button>

    <h3>Funções do setor</h3>
    <div id="listaFun"></div>
  `;
  listarFun();
}

function addFun() {
  if (!exigirPermissaoEdicao("criar funções")) return;

  const d = document.getElementById("dFun").value;
  const campo = document.getElementById("nFun");
  const n = campo.value.trim();
  if (!n) return;
  const m = ler(K.funcoes, {});
  m[d] = m[d] || [];
  if (!m[d].includes(n)) {
    m[d].push(n);
    salvar(K.funcoes, m);
  }
  campo.value = "";
  listarFun();
}

function listarFun() {
  const d = document.getElementById("dFun")?.value;
  const div = document.getElementById("listaFun");
  if (!div || !d) return;
  const editavel = podeEditar();
  const l = ler(K.funcoes, {})[d] || [];
  div.innerHTML = l.length
    ? l.map((f, i) => `
        <div class="item">
          <strong>${esc(f)}</strong>
          ${editavel ? `<button type="button" class="btn-del" onclick="delFun(${i})">Excluir</button>` : ""}
        </div>
      `).join("")
    : "<p>Nenhuma função cadastrada.</p>";
}

function delFun(i) {
  if (!exigirPermissaoEdicao("excluir funções")) return;
  const d = document.getElementById("dFun").value;
  const m = ler(K.funcoes, {});
  (m[d] || []).splice(i, 1);
  salvar(K.funcoes, m);
  listarFun();
}
