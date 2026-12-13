function telaRestrita() {
  if (typeof telaUsuarios === "function") {
    telaUsuarios();
    return;
  }
  const c = document.getElementById("conteudo");
  if (c && typeof blocoGerenciarUsuarios === "function") {
    c.innerHTML = blocoGerenciarUsuarios();
  }
}

function fazerLoginRestrito(usuarioInputId = "loginUsuarioInput", senhaInputId = "loginSenhaInput") {
  const userEl = document.getElementById(usuarioInputId);
  const passEl = document.getElementById(senhaInputId);
  if (userEl && document.getElementById("loginUsuarioInput") !== userEl) {
    const targetUser = document.getElementById("loginUsuarioInput");
    if (targetUser) targetUser.value = userEl.value;
  }
  if (passEl && document.getElementById("loginSenhaInput") !== passEl) {
    const targetPass = document.getElementById("loginSenhaInput");
    if (targetPass) targetPass.value = passEl.value;
  }
  if (typeof entrarComUsuario === "function") {
    entrarComUsuario();
  }
}

Object.assign(window, {
  telaRestrita,
  fazerLoginRestrito
});
