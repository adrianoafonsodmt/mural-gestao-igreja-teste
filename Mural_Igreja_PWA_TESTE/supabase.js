/* Integração Supabase - Mural e Gestão da Igreja.
 * A chave publishable é pública por projeto. Nunca colocar service_role/secret no APK.
 * Os módulos usam chaves locais ig_* e são sincronizados na tabela dados_igreja.
 */
const SUPABASE_URL = 'https://zqyayaitltjywxklxera.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_hDJ-QjN22Di_F8jSONCh5w_GkLHUakt';
const SUPABASE_EMAIL_DOMAIN = 'usuarios.igreja.invalid';
let supabaseClient = null;
let supabasePerfilAtual = null;
let supabaseSyncAtivo = false;
let supabaseCarregando = false;
let supabaseGravando = false;
const supabasePendentes = new Map();
const SUPABASE_CHAVES_PRIVADAS = new Set(['ig_usuario_logado','ig_usuarios','ig_sessao_deslogada']);

function iniciarClienteSupabase() {
  if (supabaseClient) return supabaseClient;
  if (!window.supabase || !window.supabase.createClient) throw new Error('Não foi possível carregar a biblioteca do Supabase. Confira a conexão com a internet.');
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  return supabaseClient;
}

function emailInternoDoUsuario(nome) {
  const login = String(nome || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(login)) throw new Error('O usuário deve ter de 3 a 40 caracteres: letras, números, ponto, hífen ou sublinhado.');
  return `${login}@${SUPABASE_EMAIL_DOMAIN}`;
}

async function carregarPerfilSupabase(userId) {
  const { data, error } = await iniciarClienteSupabase().from('perfis_igreja')
    .select('usuario,nome,perfil,nivel_acesso,permissoes,ativo').eq('user_id', userId).single();
  if (error || !data || data.ativo === false) throw new Error('A conta não possui perfil autorizado ou está desativada.');
  supabasePerfilAtual = data;
  return data;
}

function montarUsuarioSupabase(userId, perfil, fallback = '') {
  return {
    id: userId, usuario: perfil.usuario || fallback,
    nome: perfil.nome || perfil.usuario || fallback,
    perfil: perfil.perfil || 'Usuário',
    nivelAcesso: perfil.nivel_acesso || perfil.perfil || 'Usuário',
    camposPermitidos: perfil.permissoes || {}
  };
}

async function autenticarSupabase(nome, senha) {
  const client = iniciarClienteSupabase();
  const { data, error } = await client.auth.signInWithPassword({ email: emailInternoDoUsuario(nome), password: senha });
  if (error || !data.user) throw new Error('Usuário ou senha inválidos.');
  try {
    const perfil = await carregarPerfilSupabase(data.user.id);
    const usuario = montarUsuarioSupabase(data.user.id, perfil, nome);
    if (typeof salvar === 'function') salvar(K.usuario, usuario);
    window._sessaoEncerradaManualmente = false;
    try { localStorage.removeItem('ig_sessao_deslogada'); } catch (_) {}
    await baixarDadosIgreja();
    supabaseSyncAtivo = true;
    return usuario;
  } catch (e) {
    await client.auth.signOut();
    throw e;
  }
}

async function baixarDadosIgreja() {
  const client = iniciarClienteSupabase();
  const { data, error } = await client.from('dados_igreja').select('chave,dados');
  if (error) throw new Error('Não foi possível baixar os dados da igreja: ' + error.message);
  supabaseCarregando = true;
  try {
    (data || []).forEach(row => {
      if (!row.chave || SUPABASE_CHAVES_PRIVADAS.has(row.chave)) return;
      const valor = row.dados;
      localStorage.setItem(row.chave, JSON.stringify(valor));
      if (typeof MEMORIA !== 'undefined') MEMORIA[row.chave] = valor;
    });
  } finally { supabaseCarregando = false; }
}

function agendarSincronizacao(chave, valor) {
  chave = String(chave);
  if (!supabaseSyncAtivo || supabaseCarregando || SUPABASE_CHAVES_PRIVADAS.has(chave)) return;
  // Uma fila por chave evita que uma gravação rápida cancele outra chave.
  supabasePendentes.set(chave, valor);
  clearTimeout(window._supabaseTimerFila);
  window._supabaseTimerFila = setTimeout(() => processarFilaSupabase(), 500);
}

async function processarFilaSupabase() {
  if (supabaseGravando || !supabaseSyncAtivo || !navigator.onLine) return;
  supabaseGravando = true;
  const client = iniciarClienteSupabase();
  try {
    while (supabasePendentes.size && supabaseSyncAtivo && navigator.onLine) {
      const [chave, valor] = supabasePendentes.entries().next().value;
      supabasePendentes.delete(chave);
      const { error } = await client.from('dados_igreja').upsert({
        chave, dados: valor, atualizado_em: new Date().toISOString()
      }, { onConflict: 'chave' });
      if (error) {
        // Recoloca a chave para nova tentativa; não descarta os dados.
        supabasePendentes.set(chave, valor);
        console.error('Falha ao sincronizar ' + chave + ':', error.message);
        break;
      }
    }
  } finally {
    supabaseGravando = false;
    if (supabasePendentes.size && supabaseSyncAtivo && navigator.onLine) {
      clearTimeout(window._supabaseTimerFila);
      window._supabaseTimerFila = setTimeout(() => processarFilaSupabase(), 4000);
    }
  }
}

async function sincronizarAgoraSupabase() {
  await processarFilaSupabase();
  if (supabasePendentes.size) throw new Error('Ainda existem dados aguardando sincronização. Confira a conexão e as permissões do banco.');
}

async function restaurarSessaoSupabase() {
  try {
    const client = iniciarClienteSupabase();
    const { data: { session } } = await client.auth.getSession();
    if (!session) return false;
    const perfil = await carregarPerfilSupabase(session.user.id);
    const usuario = montarUsuarioSupabase(session.user.id, perfil);
    if (typeof salvar === 'function') salvar(K.usuario, usuario);
    await baixarDadosIgreja();
    supabaseSyncAtivo = true;
    return true;
  } catch (e) {
    console.error('Não foi possível restaurar a sessão Supabase:', e);
    return false;
  }
}

async function sairSupabase() {
  await sincronizarAgoraSupabase().catch(e => console.error('Pendências ao sair:', e));
  supabaseSyncAtivo = false;
  if (supabaseClient) await supabaseClient.auth.signOut();
  supabasePerfilAtual = null;
}

window.addEventListener('online', async () => {
  if (!supabaseSyncAtivo) return;
  try { await baixarDadosIgreja(); await processarFilaSupabase(); }
  catch (e) { console.error('Falha ao retomar sincronização:', e); }
});
window.addEventListener('beforeunload', () => {
  // Última tentativa; a fila permanece local até a próxima sessão se a rede falhar.
  if (supabasePendentes.size && supabaseSyncAtivo) processarFilaSupabase();
});
