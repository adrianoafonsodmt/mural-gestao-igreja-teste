/* LOUVOR — letras, tons por instrumento, repertórios e histórico.
   Preserva os registros antigos armazenados em K.louvor. */
const LV_CH_MUSICAS = "ig_louvor_musicas";
const LV_CH_REPERTORIOS = "ig_louvor_repertorios";
const LV_CH_AVISOS_MIDIA = "ig_midia_avisos";

function lvLer(chave, padrao = []) {
  try { if (typeof ler === "function") { const v = ler(chave, padrao); if (v != null) return v; } } catch(e) {}
  try { const v = localStorage.getItem(chave); return v ? JSON.parse(v) : padrao; } catch(e) { return padrao; }
}
function lvSalvar(chave, valor) {
  try { if (typeof salvar === "function") salvar(chave, valor); } catch(e) {}
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch(e) {}
}
function lvEsc(v) {
  if (typeof esc === "function") return esc(v == null ? "" : String(v));
  return String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function lvUid() {
  try { if (typeof uid === "function") return String(uid()); } catch(e) {}
  return "lv_" + Date.now() + "_" + Math.random().toString(36).slice(2,8);
}
function lvUsuario() {
  try { if (typeof obterUsuarioLogado === "function") return obterUsuarioLogado(); } catch(e) {}
  try { return lvLer(typeof K !== "undefined" && K.usuario ? K.usuario : "ig_usuario_logado", null); } catch(e) {}
  return null;
}
function lvAdmin(u = lvUsuario()) {
  if (!u) return false;
  const perfil = String(u.nivelAcesso || u.perfil || u.cargo || "").toLowerCase();
  const login = String(u.usuario || u.login || "").toLowerCase();
  return login === "admin" || String(u.id || "").toLowerCase() === "admin" || perfil.includes("admin") || u.admin === true;
}
function lvResponsavel(u = lvUsuario()) {
  if (!u) return false;
  const p = u.camposPermitidos && typeof u.camposPermitidos === "object" ? u.camposPermitidos : {};
  return u.responsavelLouvor === true || u.podeGerenciarLouvor === true || p.responsavelLouvor === true || p.louvorGerenciar === true;
}
function lvPode(chave) {
  const u = lvUsuario();
  if (!u) return false;
  if (lvAdmin(u) || lvResponsavel(u)) return true;
  const p = u.camposPermitidos && typeof u.camposPermitidos === "object" ? u.camposPermitidos : {};
  return p[chave] === true;
}
function lvPodeVer() { const u=lvUsuario(); return !!u && (lvAdmin(u) || lvResponsavel(u) || !!(u.camposPermitidos && u.camposPermitidos.louvor === true)); }
function lvPodeCadastrarMusica() { return lvPode("louvor_musicas_cadastrar"); }
function lvPodeEditarMusica() { return lvPode("louvor_musicas_editar"); }
function lvPodeCriarRepertorio() { return lvPode("louvor_repertorios_criar"); }
function lvPodeEnviarMidia() { return lvPode("louvor_enviar_midia"); }
function podeGerenciarLouvor() { return lvPodeCadastrarMusica() || lvPodeEditarMusica() || lvPodeCriarRepertorio() || lvPodeEnviarMidia(); }
function lvAvisosMidia() { const a=lvLer(LV_CH_AVISOS_MIDIA,[]); return Array.isArray(a)?a:[]; }
function lvMusicas() { const a=lvLer(LV_CH_MUSICAS,[]); return Array.isArray(a)?a:[]; }
function lvRepertorios() { const a=lvLer(LV_CH_REPERTORIOS,[]); return Array.isArray(a)?a:[]; }
function lvChaveAntiga() { return typeof K!=="undefined" && K.louvor ? K.louvor : "ig_louvor"; }
function lvSafeUrl(v) {
  const raw=String(v||"").trim();
  try { const u=new URL(raw); return (u.protocol==="https:"||u.protocol==="http:")?u.href:""; } catch(e) { return ""; }
}
function lvDataBR(d) {
  try { if(typeof isoParaBR==="function") return isoParaBR(d); } catch(e) {}
  const p=String(d||"").split("-"); return p.length===3?`${p[2]}/${p[1]}/${p[0]}`:String(d||"");
}
function lvDataISO(d) {
  try { if(typeof brParaISO==="function") return brParaISO(d)||""; } catch(e) {}
  const m=String(d||"").match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m?`${m[3]}-${m[2]}-${m[1]}`:"";
}
function lvHoje() {
  try { if(typeof proximoDia==="function") return proximoDia(0); } catch(e) {}
  const d=new Date(); return `${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth()+1).padStart(2,"0")}/${d.getFullYear()}`;
}
const LV_INSTRUMENTOS = ["Vocal","Violão","Teclado","Guitarra","Baixo","Bateria","Outro"];
const LV_TONS = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];

function telaLouvor() {
  const c=document.getElementById("conteudo"); if(!c)return;
  if (!lvPodeVer()) { c.innerHTML="<h2>🎵 Grupo de Louvor</h2><p>Seu usuário não tem permissão para acessar esta área.</p>"; return; }
  const podeCadastrar=lvPodeCadastrarMusica(), podeEditar=lvPodeEditarMusica(), podeRepertorio=lvPodeCriarRepertorio(), podeEnviar=lvPodeEnviarMidia();
  const musicas=lvMusicas().slice().sort((a,b)=>String(a.nome).localeCompare(String(b.nome)));
  const reps=lvRepertorios().slice().sort((a,b)=>String(b.data).localeCompare(String(a.data)));
  const antigos=lvLer(lvChaveAntiga(),[]);
  const listaAntiga=Array.isArray(antigos)?antigos:[];
  c.innerHTML=`
    <h2>🎵 Grupo de Louvor</h2>
    <p style="font-size:.88rem;color:#475569;margin:6px 0 12px">Letras completas, tons por instrumento e repertórios dos cultos e eventos.</p>
    ${!podeCadastrar&&!podeEditar&&!podeRepertorio&&!podeEnviar?'<p style="padding:9px;background:#f1f5f9;border-radius:8px;font-size:.85rem;margin-bottom:12px">👁️ Modo consulta. Você pode visualizar músicas, letras e repertórios.</p>':""}
    ${podeCadastrar||podeEditar?`
      <section class="item" style="display:block;margin-bottom:14px">
        <h3>🎼 Cadastrar música</h3>
        <input type="hidden" id="lvMusicaId">
        <label>Nome do louvor</label><input id="lvMusicaNome" placeholder="Nome da música">
        <label>Cantor / Grupo</label><input id="lvMusicaArtista" placeholder="Cantor ou grupo">
        <label>Link para ouvir (YouTube, Spotify etc.)</label><input id="lvMusicaLink" type="url" placeholder="https://...">
        <label>Tom principal</label><select id="lvMusicaTom"><option value="">Não definido</option>${LV_TONS.map(t=>`<option>${t}</option>`).join("")}</select>
        <h4 style="margin:12px 0 5px">Tom por instrumento</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:7px">
          ${LV_INSTRUMENTOS.map((i,n)=>`<div><label>${i}</label><select id="lvTom${n}"><option value="">Usar tom principal</option>${LV_TONS.map(t=>`<option>${t}</option>`).join("")}</select></div>`).join("")}
        </div>
        <label>Letra completa</label><textarea id="lvMusicaLetra" rows="7" placeholder="Digite ou cole a letra completa"></textarea>
        <button class="btn" type="button" onclick="salvarMusicaLouvor()">💾 Salvar música</button>
        <button class="tab-btn" type="button" onclick="limparMusicaLouvor()">Limpar</button>
      </section>`:""}
    <h3>📚 Músicas cadastradas (${musicas.length})</h3>
    <input id="lvBuscaMusica" type="search" placeholder="Pesquisar música ou cantor..." oninput="filtrarMusicasLouvor()">
    <div id="lvListaMusicas">${musicas.length?musicas.map(m=>lvRenderMusica(m,podeEditar)).join(""):"<p>Nenhuma música cadastrada.</p>"}</div>
    <hr style="margin:18px 0;border:0;border-top:1px solid #cbd5e1">
    <h3>📋 Criar repertório / escala do louvor</h3>
    ${podeRepertorio?`
      <label>Data do evento (DD/MM/AAAA)</label><input id="lvData" inputmode="numeric" maxlength="10" value="${lvEsc(lvHoje())}" oninput="if(typeof mascararData==='function')mascararData(this)">
      <label>Culto / Evento</label><select id="lvCulto">${["Culto de domingo","Culto de quarta-feira","Santa Ceia","Congresso","Culto de jovens","Ensaio Geral","Outro evento"].map(x=>`<option>${x}</option>`).join("")}</select>
      <label>Nome do evento (opcional)</label><input id="lvNomeEvento" placeholder="Ex.: Congresso Somos Um">
      <label>Ministro(a) de Louvor</label><input id="lvMinistro" placeholder="Quem vai dirigir o louvor">
      <label>Vocal e instrumentistas</label><input id="lvEquipe" placeholder="Ex.: Ana (Vocal), Pedro (Violão), Lucas (Teclado)">
      <label>Selecione as músicas na ordem de execução</label>
      <div id="lvEscolhaMusicas" style="border:1px solid #cbd5e1;border-radius:8px;padding:8px">
        ${musicas.length?musicas.map(m=>`<label style="display:flex;gap:8px;align-items:center;padding:5px 0"><input class="lvMusicaCheck" type="checkbox" value="${lvEsc(m.id)}" style="width:auto"><span>${lvEsc(m.nome)} ${m.tomPrincipal?"("+lvEsc(m.tomPrincipal)+")":""}</span></label>`).join(""):"<small>Cadastre as músicas acima primeiro.</small>"}
      </div>
      <label>Ordem / observações</label><textarea id="lvOrdemTexto" rows="3" placeholder="Observações sobre a execução"></textarea>
      <button class="btn" type="button" onclick="salvarRepertorioLouvor()">💾 Salvar repertório</button>
    `:'<p style="font-size:.85rem;color:#64748b">Somente a equipe responsável pode criar repertórios.</p>'}
    <h3 style="margin-top:18px">🗂️ Repertórios e histórico</h3>
    <div id="lvListaRepertorios">
      ${reps.map(r=>lvRenderRepertorio(r,podeEnviar,podeRepertorio)).join("")}
      ${listaAntiga.map(l=>lvRenderAntigo(l)).join("")}
      ${!reps.length&&!listaAntiga.length?"<p>Nenhum repertório cadastrado.</p>":""}
    </div>
    <button class="btn btn-zap" type="button" onclick="copiarLouvorZap()">📲 Copiar repertórios para WhatsApp</button>
    ${lvAdmin()?lvPainelResponsavel(): ""}
  `;
}

function lvRenderMusica(m,pode) {
  const tons=m.tons||{};
  const detalhe=LV_INSTRUMENTOS.map(i=>tons[i]?`${i}: ${lvEsc(tons[i])}`:"").filter(Boolean).join(" • ");
  return `<article class="item" style="display:block;margin:8px 0">
    <strong>🎵 ${lvEsc(m.nome)}</strong>${m.artista?`<p>Cantor/Grupo: ${lvEsc(m.artista)}</p>`:""}
    <p>Tom principal: <b>${lvEsc(m.tomPrincipal||"Não definido")}</b></p>
    <p style="font-size:.84rem;color:#475569">${detalhe||"Tons individuais não informados"}</p>
    ${lvSafeUrl(m.link)?`<p>🔊 <a href="${lvEsc(lvSafeUrl(m.link))}" target="_blank" rel="noopener">Ouvir esta música</a></p>`:""}
    <details style="margin-top:8px"><summary>📖 Ver letra completa</summary><div style="white-space:pre-wrap;margin-top:8px">${lvEsc(m.letra||"Letra não cadastrada.")}</div></details>
    ${pode?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="tab-btn" onclick="editarMusicaLouvor('${lvEsc(m.id)}')">✏️ Editar</button><button class="btn-del" onclick="excluirMusicaLouvor('${lvEsc(m.id)}')">Excluir</button></div>`:""}
  </article>`;
}
function lvRenderRepertorio(r,podeEnviar,podeGerenciar) {
  const ms=(r.musicas||[]).map((m,i)=>`${i+1}. ${m.nome}${m.tom?" ("+m.tom+")":""}`).join("\n");
  return `<article class="item" style="display:block;margin:8px 0">
    <strong>📅 ${lvEsc(lvDataBR(r.data))} • ${lvEsc(r.tipo||r.culto||"Evento")}</strong>
    ${r.evento?`<p>Evento: ${lvEsc(r.evento)}</p>`:""}${r.ministro?`<p>🎤 Ministro(a): ${lvEsc(r.ministro)}</p>`:""}${r.equipe?`<p>🎸 Equipe: ${lvEsc(r.equipe)}</p>`:""}
    ${ms?`<p style="white-space:pre-line;margin-top:6px">🎶 ${lvEsc(ms)}</p>`:""}${r.observacoes?`<p style="white-space:pre-line">Observações: ${lvEsc(r.observacoes)}</p>`:""}
    ${podeEnviar||podeGerenciar?`<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px">${podeEnviar?`<button class="btn" type="button" onclick="enviarRepertorioParaMidia('${lvEsc(r.id)}')">📺 Enviar para Mídia</button>`:""}${podeGerenciar?`<button class="btn-del" type="button" onclick="excluirRepertorioLouvor('${lvEsc(r.id)}')">Excluir repertório</button>`:""}</div>`:""}
  </article>`;
}
function lvRenderAntigo(l) {
  return `<article class="item" style="display:block;margin:8px 0"><strong>📅 ${lvEsc(lvDataBR(l.data))} • ${lvEsc(l.culto||"Escala antiga")}</strong>
    ${l.ministro?`<p>🎤 Ministro(a): ${lvEsc(l.ministro)}</p>`:""}${l.equipe?`<p>🎸 Equipe: ${lvEsc(l.equipe)}</p>`:""}
    ${l.musicas?`<p style="white-space:pre-line">🎶 ${lvEsc(l.musicas)}</p>`:""}<small>Registro anterior do sistema</small></article>`;
}
function limparMusicaLouvor() {
  ["lvMusicaId","lvMusicaNome","lvMusicaArtista","lvMusicaLink","lvMusicaLetra"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
  const t=document.getElementById("lvMusicaTom");if(t)t.value="";
  LV_INSTRUMENTOS.forEach((_,i)=>{const e=document.getElementById("lvTom"+i);if(e)e.value="";});
}
function salvarMusicaLouvor() {
  const id=document.getElementById("lvMusicaId")?.value||"";
  if(id ? !lvPodeEditarMusica() : !lvPodeCadastrarMusica()){alert(id?"Sem permissão para editar músicas.":"Sem permissão para cadastrar novas músicas.");return;}
  const nome=(document.getElementById("lvMusicaNome")?.value||"").trim();
  if(!nome){alert("Informe o nome do louvor.");return;}
  const tons={};LV_INSTRUMENTOS.forEach((i,n)=>{const v=document.getElementById("lvTom"+n)?.value;if(v)tons[i]=v;});
  const m={id:id||lvUid(),nome,artista:(document.getElementById("lvMusicaArtista")?.value||"").trim(),link:(document.getElementById("lvMusicaLink")?.value||"").trim(),tomPrincipal:document.getElementById("lvMusicaTom")?.value||"",tons,letra:(document.getElementById("lvMusicaLetra")?.value||"").trim()};
  const a=lvMusicas(),idx=a.findIndex(x=>String(x.id)===String(id));if(idx>=0)a[idx]=m;else a.push(m);
  lvSalvar(LV_CH_MUSICAS,a);telaLouvor();alert("Música salva com sucesso!");
}
function editarMusicaLouvor(id) {
  if(!lvPodeEditarMusica()) { alert("Sem permissão para editar músicas."); return; }
  const m=lvMusicas().find(x=>String(x.id)===String(id));if(!m)return;
  telaLouvor();
  document.getElementById("lvMusicaId").value=m.id;
  document.getElementById("lvMusicaNome").value=m.nome||"";
  document.getElementById("lvMusicaArtista").value=m.artista||"";
  document.getElementById("lvMusicaLink").value=m.link||"";
  document.getElementById("lvMusicaTom").value=m.tomPrincipal||"";
  document.getElementById("lvMusicaLetra").value=m.letra||"";
  LV_INSTRUMENTOS.forEach((i,n)=>{const e=document.getElementById("lvTom"+n);if(e)e.value=(m.tons||{})[i]||"";});
  document.getElementById("lvMusicaNome").scrollIntoView({behavior:"smooth",block:"center"});
}
function excluirMusicaLouvor(id) {
  if(!lvPodeEditarMusica())return;
  if(!confirm("Excluir esta música? Os repertórios já salvos serão preservados."))return;
  lvSalvar(LV_CH_MUSICAS,lvMusicas().filter(m=>String(m.id)!==String(id)));telaLouvor();
}
function filtrarMusicasLouvor() {
  const q=String(document.getElementById("lvBuscaMusica")?.value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const box=document.getElementById("lvListaMusicas");if(!box)return;
  box.innerHTML=lvMusicas().filter(m=>(m.nome+" "+(m.artista||"")).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(q)).map(m=>lvRenderMusica(m,lvPodeEditarMusica())).join("")||"<p>Nenhuma música encontrada.</p>";
}
function salvarRepertorioLouvor() {
  if(!lvPodeCriarRepertorio()){alert("Sem permissão para criar repertórios.");return;}
  const data=lvDataISO(document.getElementById("lvData")?.value);
  const ids=[...document.querySelectorAll(".lvMusicaCheck:checked")].map(e=>e.value);
  const musicas=ids.map(id=>lvMusicas().find(m=>String(m.id)===String(id))).filter(Boolean).map(m=>({id:m.id,nome:m.nome,tom:m.tomPrincipal||""}));
  if(!data){alert("Informe uma data válida.");return;}if(!musicas.length){alert("Selecione pelo menos uma música.");return;}
  const a=lvRepertorios();a.push({id:lvUid(),data,tipo:document.getElementById("lvCulto")?.value||"Evento",evento:(document.getElementById("lvNomeEvento")?.value||"").trim(),ministro:(document.getElementById("lvMinistro")?.value||"").trim(),equipe:(document.getElementById("lvEquipe")?.value||"").trim(),musicas,observacoes:(document.getElementById("lvOrdemTexto")?.value||"").trim(),criadoEm:new Date().toISOString()});
  lvSalvar(LV_CH_REPERTORIOS,a);telaLouvor();alert("Repertório salvo no histórico! Para avisar a Mídia, abra o repertório e use Enviar para Mídia.");
}
function excluirRepertorioLouvor(id) {
  if(!lvPodeCriarRepertorio())return;if(!confirm("Deseja excluir este repertório?"))return;
  lvSalvar(LV_CH_REPERTORIOS,lvRepertorios().filter(r=>String(r.id)!==String(id)));telaLouvor();
}
function lvPainelResponsavel() {
  const chave=typeof K!=="undefined"&&K.usuarios?K.usuarios:"ig_usuarios",usuarios=lvLer(chave,[]);
  if(!Array.isArray(usuarios)||!usuarios.length)return "";
  return `<details style="margin-top:18px"><summary>🔐 Definir responsável pelo Louvor</summary><p style="font-size:.84rem;margin:8px 0">Marque o usuário que poderá cadastrar, editar e excluir músicas e repertórios.</p>
    ${usuarios.map((u,i)=>`<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" style="width:auto" ${lvResponsavel(u)?"checked":""} onchange="definirResponsavelLouvor(${i},this.checked)"><span>${lvEsc(u.nome||u.usuario||u.login||("Usuário "+(i+1)))}</span></label>`).join("")}</details>`;
}
function definirResponsavelLouvor(i,ativo) {
  if(!lvAdmin()){alert("Somente o administrador pode definir o responsável.");return;}
  const chave=typeof K!=="undefined"&&K.usuarios?K.usuarios:"ig_usuarios",a=lvLer(chave,[]);
  if(!Array.isArray(a)||!a[i])return;
  a[i].responsavelLouvor=!!ativo;a[i].camposPermitidos=a[i].camposPermitidos&&typeof a[i].camposPermitidos==="object"?a[i].camposPermitidos:{};
  a[i].camposPermitidos.responsavelLouvor=!!ativo;lvSalvar(chave,a);alert(ativo?"Responsável autorizado!":"Permissão retirada.");telaLouvor();
}
function copiarLouvorZap() {
  const reps=lvRepertorios(),antigos=lvLer(lvChaveAntiga(),[]);
  if(!reps.length&&(!Array.isArray(antigos)||!antigos.length)){alert("Nenhum repertório cadastrado.");return;}
  let txt="*🎵 REPERTÓRIOS DO GRUPO DE LOUVOR*\n\n";
  reps.slice().sort((a,b)=>String(a.data).localeCompare(String(b.data))).forEach(r=>{
    txt+=`*${lvDataBR(r.data)} — ${r.tipo||""} ${r.evento||""}*\n`;
    if(r.ministro)txt+=`Ministro(a): ${r.ministro}\n`;if(r.equipe)txt+=`Equipe: ${r.equipe}\n`;
    (r.musicas||[]).forEach((m,i)=>txt+=`${i+1}. ${m.nome}${m.tom?" ("+m.tom+")":""}\n`);
    if(r.observacoes)txt+=`Observações: ${r.observacoes}\n`;txt+="\n";
  });
  if(Array.isArray(antigos))antigos.forEach(l=>{txt+=`*${lvDataBR(l.data)} — ${l.culto||"Escala antiga"}*\n`;if(l.ministro)txt+=`Ministro(a): ${l.ministro}\n`;if(l.equipe)txt+=`Equipe: ${l.equipe}\n`;if(l.musicas)txt+=`Músicas:\n${l.musicas}\n`;txt+="\n";});
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(()=>alert("Repertórios copiados! Cole no WhatsApp.")).catch(()=>prompt("Copie o texto:",txt));else prompt("Copie o texto:",txt);
}

/* Compatibilidade com os botões e dados da versão anterior */
function addLouvor() {
  if(!lvPodeCriarRepertorio()){alert("Sem permissão para salvar escala de louvor.");return;}
  const data=lvDataISO(document.getElementById("lvData")?.value),culto=document.getElementById("lvCulto")?.value||"Culto de domingo";
  const ministro=(document.getElementById("lvMinistro")?.value||"").trim(),equipe=(document.getElementById("lvEquipe")?.value||"").trim(),musicas=(document.getElementById("lvMusicas")?.value||"").trim();
  if(!data||!ministro){alert("Informe uma data válida e o Ministro(a) de Louvor.");return;}
  const a=lvLer(lvChaveAntiga(),[]);a.push({id:lvUid(),data,culto,ministro,equipe,musicas});lvSalvar(lvChaveAntiga(),a);telaLouvor();
}
function delLouvor(id) {
  if(!lvPodeCriarRepertorio())return;if(!confirm("Excluir esta escala antiga?"))return;
  lvSalvar(lvChaveAntiga(),lvLer(lvChaveAntiga(),[]).filter(x=>String(x.id)!==String(id)));telaLouvor();
}


async function enviarRepertorioParaMidia(id) {
  if(!lvPodeEnviarMidia()) { alert("Sem permissão para enviar repertório à Mídia."); return; }
  const r=lvRepertorios().find(x=>String(x.id)===String(id)); if(!r)return;
  const musicas=(r.musicas||[]).map((m,i)=>{const cadastro=lvMusicas().find(x=>String(x.id)===String(m.id))||{};return {ordem:i+1,nome:m.nome,tom:m.tom||cadastro.tomPrincipal||"",letra:cadastro.letra||"",link:lvSafeUrl(cadastro.link)||""};});
  const avisos=lvAvisosMidia();
  avisos.unshift({id:lvUid(),tipo:"repertorio",repertorioId:r.id,data:r.data,culto:r.tipo||"Culto",evento:r.evento||"",ministro:r.ministro||"",equipe:r.equipe||"",musicas,observacoes:r.observacoes||"",criadoEm:new Date().toISOString(),criadoPor:(lvUsuario()||{}).nome||(lvUsuario()||{}).usuario||"Louvor",status:"novo"});
  lvSalvar(LV_CH_AVISOS_MIDIA,avisos);
  try { if(typeof sincronizarAgoraSupabase==="function") await sincronizarAgoraSupabase(); } catch(e) { alert("Aviso salvo neste aparelho, mas a sincronização ainda está pendente: "+e.message); return; }
  alert("Repertório enviado! A equipe Mídia verá o aviso ao entrar no aplicativo.");
}
