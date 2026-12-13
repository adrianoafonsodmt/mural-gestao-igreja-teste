function telaLideres() {
  const deptos = ler(K.deptos, []);
  document.getElementById("conteudo").innerHTML = `
    <h2>🔐 Líderes</h2>
    <label for="nLid">Nome</label>
    <input id="nLid" type="text" placeholder="Nome do líder">

    <label for="dLid">Departamento</label>
    <select id="dLid">
      ${deptos.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}
    </select>

    <button type="button" class="btn" onclick="addLid()">Cadastrar líder</button>

    <h3>Líderes cadastrados</h3>
    <div id="listaLid"></div>
  `;
  listarLid();
}

function addLid() {
  const campo = document.getElementById("nLid");
  const nome = campo.value.trim();
  const depto = document.getElementById("dLid").value;
  if (!nome) return;
  const l = ler(K.lideres, []);
  l.push({ id: uid(), nome, depto });
  salvar(K.lideres, l);
  campo.value = "";
  listarLid();
}

function listarLid() {
  const div = document.getElementById("listaLid");
  if (!div) return;
  const l = ler(K.lideres, []);
  div.innerHTML = l.length
    ? l.map(x => `
        <div class="item">
          <div>
            <strong>${esc(x.nome)}</strong>
            <p>Líder: ${esc(x.depto)}</p>
          </div>
          <button type="button" class="btn-del" onclick="delLid('${esc(x.id)}')">Excluir</button>
        </div>
      `).join("")
    : "<p>Nenhum líder cadastrado.</p>";
}

function delLid(id) {
  salvar(K.lideres, ler(K.lideres, []).filter(x => x.id !== id));
  listarLid();
}