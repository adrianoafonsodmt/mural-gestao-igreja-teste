function telaMuralPublico() {
  const avisos = ler(K.avisos, []);
  const trim = ler(K.ebdTrimestre, { aulas: [] });
  const aulasEBD = Array.isArray(trim.aulas) ? trim.aulas : [];
  const louvor = ler(K.louvor, []);

  document.getElementById("conteudo").innerHTML = `
    <h2>📢 Avisos e Notificações</h2>
    <p style="font-size:0.84rem; color:#64748b; margin-bottom:12px;">
      Mural aberto para todos os membros acompanharem os comunicados e programações da igreja.
    </p>

    ${avisos.length
      ? avisos.map(a => `
          <div class="item item-aviso">
            <div>
              <span class="badge ${a.categoria === "Urgente" ? "badge-urgente" : "badge-fixo"}">${esc(a.categoria || "Aviso")}</span>
              ${a.data ? `<span class="badge">${esc(a.data)}</span>` : ""}
              <strong style="display:block; margin-top:5px;">${esc(a.titulo)}</strong>
              <p style="color:#334155; margin-top:4px;">${esc(a.mensagem)}</p>
            </div>
          </div>
        `).join("")
      : "<p>Nenhum aviso publicado no momento.</p>"}

    <h3>📖 Próxima Escola Dominical</h3>
    ${aulasEBD.length
      ? aulasEBD.slice(0, 3).map(e => `
          <div class="item">
            <div>
              <strong>${esc(isoParaBR(e.data))} • ${esc(e.sala)}</strong>
              <p>Professor(a): <strong>${esc(e.professor || "A definir")}</strong> • Tema: ${esc(e.tema || "Lição da semana")}</p>
            </div>
          </div>
        `).join("")
      : "<p>Nenhuma aula da Escola Dominical publicada ainda.</p>"}

    <h3>🎵 Próximo Louvor</h3>
    ${louvor.length
      ? louvor.slice(0, 3).map(l => `
          <div class="item">
            <div>
              <strong>${esc(isoParaBR(l.data))} • ${esc(l.culto)}</strong>
              <p>Ministro: <strong>${esc(l.ministro)}</strong> • Equipe: ${esc(l.equipe || "-")}</p>
              ${l.musicas ? `<p>🎶 ${esc(l.musicas)}</p>` : ""}
            </div>
          </div>
        `).join("")
      : "<p>Nenhuma escala de louvor publicada ainda.</p>"}
  `;
}

function telaEscalasPublicas() {
  const todas = [...ler(K.escalas, [])].sort((a, b) =>
    `${a.data} ${a.hora}`.localeCompare(`${b.data} ${b.hora}`)
  );

  document.getElementById("conteudo").innerHTML = `
    <h2>📅 Escala Geral da Igreja</h2>
    <p style="font-size:0.84rem; color:#64748b; margin-bottom:12px;">
      Consulta aberta das escalas por setor e culto. Para editar ou ver sua área de liderança, acesse <strong>Cargos / Líderes</strong>.
    </p>

    ${todas.length
      ? todas.map(i => `
          <div class="item">
            <div>
              <strong>${esc(i.nome)} • ${esc(i.funcao)}</strong>
              <p>${esc(isoParaBR(i.data))} (${esc(i.hora)}) — ${esc(i.culto)}</p>
              <span class="badge">${esc(i.depto)}</span>
            </div>
          </div>
        `).join("")
      : "<p>Nenhuma escala publicada no momento.</p>"}
  `;
}

function telaGerenciarAvisos() {
  const editavel = podeEditar();
  const avisos = ler(K.avisos, []);

  document.getElementById("conteudo").innerHTML = `
    <h2>📢 Publicar Avisos e Notificações</h2>
    ${!editavel ? `<p style="font-size:0.84rem; color:#be123c; margin-bottom:10px;">Modo somente leitura: você não pode publicar ou excluir avisos.</p>` : ""}

    <label for="avTitulo">Título do aviso</label>
    <input id="avTitulo" type="text" placeholder="Ex.: Ensaio geral neste sábado às 19h" ${editavel ? "" : "disabled"}>

    <label for="avCat">Tipo</label>
    <select id="avCat" ${editavel ? "" : "disabled"}>
      <option value="Aviso Geral">Aviso Geral</option>
      <option value="Notificação">Notificação</option>
      <option value="Urgente">Urgente</option>
      <option value="Evento">Evento</option>
    </select>

    <label for="avData">Data de referência</label>
    <input id="avData" type="text" inputmode="numeric" maxlength="10"
           value="${proximoDia(0)}" oninput="mascararData(this)" ${editavel ? "" : "disabled"}>

    <label for="avMsg">Mensagem</label>
    <textarea id="avMsg" placeholder="Escreva os detalhes do comunicado..." ${editavel ? "" : "disabled"}></textarea>

    <button type="button" class="btn" onclick="addAviso()">Publicar no mural aberto</button>

    <h3>Avisos ativos no mural</h3>
    ${avisos.length
      ? avisos.map(a => `
          <div class="item item-aviso">
            <div>
              <strong>${esc(a.titulo)}</strong>
              <p>${esc(a.categoria)} ${a.data ? `• ${esc(a.data)}` : ""}</p>
              <p>${esc(a.mensagem)}</p>
            </div>
            ${editavel
              ? `<button type="button" class="btn-del" onclick="delAviso('${esc(a.id)}')">Excluir</button>`
              : ""}
          </div>
        `).join("")
      : "<p>Nenhum aviso cadastrado.</p>"}
  `;
}

function addAviso() {
  if (!exigirPermissaoEdicao("publicar avisos")) return;
  const titulo = document.getElementById("avTitulo").value.trim();
  const categoria = document.getElementById("avCat").value;
  const data = document.getElementById("avData").value.trim();
  const mensagem = document.getElementById("avMsg").value.trim();

  if (!titulo || !mensagem) {
    return alert("Preencha o título e a mensagem do aviso.");
  }

  const lista = ler(K.avisos, []);
  lista.unshift({ id: uid(), titulo, categoria, data, mensagem });
  salvar(K.avisos, lista);
  alert("Aviso publicado no mural aberto!");
  telaGerenciarAvisos();
}

function delAviso(id) {
  if (!exigirPermissaoEdicao("excluir avisos")) return;
  salvar(K.avisos, ler(K.avisos, []).filter(a => String(a.id) !== String(id)));
  telaGerenciarAvisos();
}
