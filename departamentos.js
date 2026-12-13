function telaDeptos() {
  const editavel = podeEditar();
  document.getElementById("conteudo").innerHTML = `
    <h2>🏛 Departamentos</h2>
    ${!editavel ? `<p style="font-size:0.84rem; color:#be123c; margin-bottom:10px;">Modo somente leitura: seu usuário não pode criar ou excluir departamentos.</p>` : ""}

    <label for="nDep">Novo departamento</label>
    <input id="nDep" type="text" placeholder="Ex.: Infantil" ${editavel ? "" : "disabled"}>
    <button type="button" class="btn" onclick="addDepto()">Adicionar</button>

    <h3>Lista de setores</h3>
    <div id="listaDep"></div>
  `;
  listarDeptos();
}

function addDepto() {
  if (!exigirPermissaoEdicao("criar departamentos")) return;

  const campo = document.getElementById("nDep");
  const nome = campo.value.trim();
  if (!nome) return;
  const ds = ler(K.deptos, []);
  if (!ds.includes(nome)) {
    ds.push(nome);
    salvar(K.deptos, ds);
  }
  campo.value = "";
  listarDeptos();
}

function listarDeptos() {
  const div = document.getElementById("listaDep");
  if (!div) return;
  const editavel = podeEditar();
  div.innerHTML = ler(K.deptos, []).map((d, i) => `
    <div class="item">
      <strong>${esc(d)}</strong>
      ${editavel ? `<button type="button" class="btn-del" onclick="delDep(${i})">Excluir</button>` : ""}
    </div>
  `).join("");
}

function delDep(i) {
  if (!exigirPermissaoEdicao("excluir departamentos")) return;
  const ds = ler(K.deptos, []);
  ds.splice(i, 1);
  salvar(K.deptos, ds);
  listarDeptos();
}
