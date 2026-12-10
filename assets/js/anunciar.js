/**
 * Ilha Lar Floripa - Lógica de Identificação Gratuita e Postagem de Anúncios
 */

let uploadedPhotos = [];
let currentProfile = null;
let currentIsAdmin = false;
let editingProperty = null;
const urlParams = new URLSearchParams(window.location.search);
const editPropertyId = urlParams.get('edit');

function showBoxMsg(boxId, message, isError = true) {
  const el = document.getElementById(boxId);
  if (!el) return;
  el.style.display = 'block';
  el.style.background = isError ? '#fef2f2' : '#eff6ff';
  el.style.border = isError ? '1px solid #fecaca' : '1px solid #bfdbfe';
  el.style.color = isError ? '#991b1b' : '#1e40af';
  el.textContent = message;
}

function hideBoxMsg(boxId) {
  const el = document.getElementById(boxId);
  if (el) el.style.display = 'none';
}

function traduzirErroFirebase(err) {
  const code = err && err.code ? err.code : '';
  if (code === 'auth/email-already-in-use') return 'Este e-mail já possui cadastro. Use a aba "Já tenho conta" ou entre com Google.';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') return 'E-mail ou senha incorretos.';
  if (code === 'auth/weak-password') return 'A senha precisa ter pelo menos 6 caracteres.';
  if (code === 'auth/invalid-email') return 'E-mail inválido.';
  if (code === 'auth/popup-closed-by-user') return 'Janela do Google fechada antes de concluir.';
  if (code === 'auth/unauthorized-domain') return 'Domínio ainda não autorizado nas configurações do Firebase Auth.';
  return err && err.message ? err.message : 'Erro inesperado. Tente novamente.';
}

function mascararCpfInput(input) {
  if (window.ilhalarFirebase) {
    input.value = window.ilhalarFirebase.formatarCPF(input.value);
  }
}

function alternarAbaAuth(aba) {
  hideBoxMsg('auth-msg');
  const formCad = document.getElementById('form-cadastro-rapido');
  const formLog = document.getElementById('form-login-rapido');
  const btnCad = document.getElementById('tab-btn-cadastro');
  const btnLog = document.getElementById('tab-btn-login');

  if (aba === 'login') {
    formCad.style.display = 'none';
    formLog.style.display = 'block';
    btnCad.className = 'btn btn-outline btn-sm';
    btnLog.className = 'btn btn-primary btn-sm';
  } else {
    formCad.style.display = 'block';
    formLog.style.display = 'none';
    btnCad.className = 'btn btn-primary btn-sm';
    btnLog.className = 'btn btn-outline btn-sm';
  }
}

async function entrarComGoogle() {
  hideBoxMsg('auth-msg');
  try {
    const fb = await window.db.isReady;
    const provider = new fb.GoogleAuthProvider();
    await fb.signInWithPopup(fb.auth, provider);
  } catch (err) {
    showBoxMsg('auth-msg', traduzirErroFirebase(err), true);
  }
}

async function cadastrarComEmail(e) {
  e.preventDefault();
  hideBoxMsg('auth-msg');

  const fb = await window.db.isReady;
  const fullName = document.getElementById('reg-nome').value.trim();
  const cpfRaw = document.getElementById('reg-cpf').value;
  const cpf = cpfRaw.replace(/\D/g, '');
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const senha = document.getElementById('reg-senha').value;
  const lgpdChecked = document.getElementById('reg-lgpd').checked;

  if (fullName.length < 3) {
    return showBoxMsg('auth-msg', 'Informe seu nome completo.', true);
  }
  if (!fb.validarCPF(cpf)) {
    return showBoxMsg('auth-msg', 'CPF inválido. Confira os 11 dígitos informados.', true);
  }
  if (!lgpdChecked) {
    return showBoxMsg('auth-msg', 'Você precisa aceitar a Política de Privacidade (LGPD) e os Termos de Uso.', true);
  }

  const btn = document.getElementById('btn-reg-submit');
  btn.disabled = true;
  btn.textContent = 'Criando cadastro...';

  try {
    const cred = await fb.createUserWithEmailAndPassword(fb.auth, email, senha);
    await fb.updateProfile(cred.user, { displayName: fullName });
    await window.db.saveUserProfile(cred.user.uid, {
      fullName,
      cpf,
      email,
      authProvider: 'password',
      lgpdConsent: true,
      lgpdConsentAt: new Date().toISOString()
    });
    await atualizarEstadoAutenticacao(cred.user);
  } catch (err) {
    showBoxMsg('auth-msg', traduzirErroFirebase(err), true);
    btn.disabled = false;
    btn.textContent = '✅ Criar Cadastro Gratuito e Continuar';
  }
}

async function entrarComEmail(e) {
  e.preventDefault();
  hideBoxMsg('auth-msg');
  const fb = await window.db.isReady;
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const senha = document.getElementById('login-senha').value;

  const btn = document.getElementById('btn-login-submit');
  btn.disabled = true;
  btn.textContent = 'Entrando...';

  try {
    await fb.signInWithEmailAndPassword(fb.auth, email, senha);
  } catch (err) {
    showBoxMsg('auth-msg', traduzirErroFirebase(err), true);
    btn.disabled = false;
    btn.textContent = 'Entrar e Anunciar';
  }
}

async function recuperarSenha() {
  const email = document.getElementById('login-email').value.trim();
  if (!email) {
    return showBoxMsg('auth-msg', 'Digite seu e-mail no campo acima e clique em "Esqueci minha senha".', true);
  }
  try {
    const fb = await window.db.isReady;
    await fb.sendPasswordResetEmail(fb.auth, email);
    showBoxMsg('auth-msg', 'Enviamos um link de redefinição para o seu e-mail.', false);
  } catch (err) {
    showBoxMsg('auth-msg', traduzirErroFirebase(err), true);
  }
}

async function salvarPerfilGoogle(e) {
  e.preventDefault();
  hideBoxMsg('cpf-msg');
  const fb = await window.db.isReady;
  const user = fb.auth.currentUser;
  if (!user) return;

  const fullName = document.getElementById('comp-nome').value.trim();
  const cpf = document.getElementById('comp-cpf').value.replace(/\D/g, '');
  const lgpdChecked = document.getElementById('comp-lgpd').checked;

  if (fullName.length < 3) {
    return showBoxMsg('cpf-msg', 'Informe seu nome completo.', true);
  }
  if (!fb.validarCPF(cpf)) {
    return showBoxMsg('cpf-msg', 'CPF inválido. Confira os 11 dígitos.', true);
  }
  if (!lgpdChecked) {
    return showBoxMsg('cpf-msg', 'Você precisa aceitar a Política de Privacidade (LGPD) e os Termos de Uso.', true);
  }

  const btn = document.getElementById('btn-comp-submit');
  btn.disabled = true;
  btn.textContent = 'Salvando...';

  try {
    await window.db.saveUserProfile(user.uid, {
      fullName,
      cpf,
      email: user.email,
      authProvider: 'google',
      lgpdConsent: true,
      lgpdConsentAt: new Date().toISOString()
    });
    await atualizarEstadoAutenticacao(user);
  } catch (err) {
    showBoxMsg('cpf-msg', traduzirErroFirebase(err), true);
    btn.disabled = false;
    btn.textContent = '✅ Salvar e Liberar Formulário';
  }
}

async function sairContaAnunciante() {
  const fb = await window.db.isReady;
  await fb.signOut(fb.auth);
}

async function atualizarEstadoAutenticacao(user) {
  const fb = await window.db.isReady;
  const authGate = document.getElementById('auth-gate-section');
  const loading = document.getElementById('auth-loading');
  const loginBox = document.getElementById('auth-login-box');
  const compBox = document.getElementById('auth-complete-cpf-box');
  const userBar = document.getElementById('user-identified-bar');
  const formAnuncio = document.getElementById('form-anuncio');
  const myAdsSection = document.getElementById('my-ads-section');

  loading.style.display = 'none';

  // Exibe link Admin apenas para o administrador logado
  const navAdm = document.getElementById('nav-admin-link');
  const footAdm = document.getElementById('footer-admin-link');
  const isAdmin = user ? await fb.isAdminUser(user) : false;
  currentIsAdmin = isAdmin;

  // Registra o login do usuário nas estatísticas (admin nunca é contabilizado).
  if (user && !isAdmin && window.db && window.db.recordVisit) {
    window.db.recordVisit('anunciar', { event: 'login', user });
  }
  if (navAdm) navAdm.style.display = isAdmin ? 'inline-flex' : 'none';
  if (footAdm) footAdm.style.display = isAdmin ? 'inline' : 'none';

  if (!user) {
    currentProfile = null;
    authGate.style.display = 'block';
    loginBox.style.display = 'block';
    compBox.style.display = 'none';
    userBar.style.display = 'none';
    formAnuncio.style.display = 'none';
    myAdsSection.style.display = 'none';
    return;
  }

  const profile = await window.db.getUserProfile(user.uid);
  if (!profile && !(isAdmin && editPropertyId)) {
    currentProfile = null;
    authGate.style.display = 'block';
    loginBox.style.display = 'none';
    compBox.style.display = 'block';
    userBar.style.display = 'none';
    formAnuncio.style.display = 'none';
    myAdsSection.style.display = 'none';
    document.getElementById('comp-nome').value = user.displayName || '';
    document.getElementById('comp-email').value = user.email || '';
    return;
  }

  currentProfile = profile;
  authGate.style.display = 'none';
  userBar.style.display = 'flex';
  formAnuncio.style.display = 'block';
  myAdsSection.style.display = profile ? 'block' : 'none';

  document.getElementById('ident-nome').textContent = profile ? profile.fullName : 'Administrador';
  document.getElementById('ident-email').textContent = profile ? profile.email : (user.email || 'admin');

  const lgpdSummary = document.getElementById('lgpd-user-summary');
  if (lgpdSummary && profile) {
    const cpfDig = (profile.cpf || '').replace(/\D/g, '');
    const cpfMasc = cpfDig.length === 11 ? `***.***.${cpfDig.slice(6, 9)}-${cpfDig.slice(9)}` : 'informado';
    const dataConsent = profile.lgpdConsentAt ? new Date(profile.lgpdConsentAt).toLocaleString('pt-BR') : 'registrado';
    lgpdSummary.innerHTML = `Titular: <strong>${profile.fullName}</strong> • CPF: <code>${cpfMasc}</code> (privado) • E-mail: <strong>${profile.email}</strong><br>Consentimento LGPD registrado em: ${dataConsent}.`;
  }

  if (editPropertyId && (!editingProperty || editingProperty.id !== editPropertyId)) {
    await carregarAnuncioParaEdicao(editPropertyId, user.uid, isAdmin);
  } else {
    const advInput = document.getElementById('advertiserName');
    if (advInput && !advInput.value.trim() && profile) {
      advInput.value = profile.fullName;
    }
  }

  if (profile) {
    await carregarMeusAnuncios(user.uid);
  }
}

async function carregarAnuncioParaEdicao(propId, uid, isAdmin) {
  const prop = await window.db.getPropertyById(propId);
  if (!prop) {
    alert('Anúncio não encontrado para edição.');
    return;
  }
  if (!isAdmin && prop.ownerUid !== uid) {
    alert('Você não tem permissão para editar este anúncio.');
    window.location.href = 'anunciar.html';
    return;
  }

  editingProperty = prop;
  const heading = document.querySelector('.post-form-container h2');
  if (heading) heading.textContent = '✏️ Editar Anúncio de Aluguel';
  const btnSubmit = document.getElementById('btn-submit');
  if (btnSubmit) btnSubmit.textContent = '💾 Salvar Alterações do Anúncio';

  document.getElementById('rentalType').value = prop.rentalType || 'temporada';
  ajustarTipoLocacao();
  document.getElementById('price').value = prop.price || '';
  document.getElementById('period').value = prop.period || 'diaria';
  document.getElementById('caucao').value = prop.caucao || '';
  document.getElementById('incluso').value = prop.incluso || '';
  document.getElementById('city').value = prop.city || 'Florianópolis';
  document.getElementById('region').value = prop.region || 'Norte da Ilha';
  document.getElementById('neighborhood').value = prop.neighborhood || '';
  document.getElementById('address').value = prop.address || '';
  document.getElementById('title').value = prop.title || '';
  document.getElementById('bedrooms').value = prop.bedrooms ?? 1;
  document.getElementById('bathrooms').value = prop.bathrooms ?? 1;
  document.getElementById('garageSpots').value = prop.garageSpots ?? 0;
  document.getElementById('maxGuests').value = prop.maxGuests ?? 1;
  document.getElementById('furnished').value = prop.furnished || 'sim';
  document.getElementById('description').value = prop.description || '';
  const videoEl = document.getElementById('videoUrl');
  if (videoEl) {
    videoEl.value = prop.videoUrl || '';
    atualizarPreviewVideo();
  }
  document.getElementById('advertiserName').value = prop.advertiserName || '';
  document.getElementById('advertiserType').value = prop.advertiserType || 'proprietario';

  const phoneInput = document.getElementById('advertiserPhone');
  phoneInput.value = prop.advertiserPhone || '';
  mascararTelefone(phoneInput);

  // Marca comodidades existentes e preserva comodidades personalizadas
  const amenitiesSet = new Set(Array.isArray(prop.amenities) ? prop.amenities : []);
  const selector = document.querySelector('.amenities-selector');
  document.querySelectorAll('input[name="amenity"]').forEach((cb) => {
    if (amenitiesSet.has(cb.value)) {
      cb.checked = true;
      amenitiesSet.delete(cb.value);
    } else {
      cb.checked = false;
    }
  });
  amenitiesSet.forEach((customVal) => {
    if (!selector) return;
    const lbl = document.createElement('label');
    lbl.className = 'checkbox-label';
    lbl.innerHTML = `<input type="checkbox" name="amenity" checked> `;
    lbl.querySelector('input').value = customVal;
    lbl.appendChild(document.createTextNode(customVal));
    selector.appendChild(lbl);
  });

  uploadedPhotos = Array.isArray(prop.photos) ? [...prop.photos] : [];
  renderizarPreviewFotos();
}

async function baixarMeusDadosLgpd() {
  const fb = await window.db.isReady;
  if (!fb || !fb.auth.currentUser || !currentProfile) return;
  const myAds = await window.db.getProperties({ ownerUid: fb.auth.currentUser.uid, allStatus: true });
  const exportObj = {
    exportadoEm: new Date().toISOString(),
    titular: currentProfile,
    anuncios: myAds.filter((p) => p.ownerUid === fb.auth.currentUser.uid)
  };
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportObj, null, 2));
  const a = document.createElement('a');
  a.setAttribute('href', dataStr);
  a.setAttribute('download', `meus_dados_lgpd_ilhalar_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function excluirMinhaContaLgpd() {
  if (!confirm('Atenção (LGPD Art. 18): Isso excluirá permanentemente sua conta, seu CPF, seu e-mail e TODOS os seus anúncios publicados no portal. Deseja continuar?')) {
    return;
  }
  try {
    await window.db.deleteMyAccountAndData();
    alert('✅ Sua conta, seus dados pessoais e seus anúncios foram excluídos permanentemente.');
    window.location.href = 'index.html';
  } catch (err) {
    if (err && err.code === 'auth/requires-recent-login') {
      alert('Por segurança, saia e faça login novamente agora antes de confirmar a exclusão definitiva da conta.');
    } else {
      alert('Erro ao excluir dados: ' + (err && err.message ? err.message : 'tente novamente.'));
    }
  }
}

async function carregarMeusAnuncios(uid) {
  const listEl = document.getElementById('my-ads-list');
  if (!listEl) return;
  const myAds = await window.db.getProperties({ ownerUid: uid, allStatus: true });
  const filtered = myAds.filter((p) => p.ownerUid === uid);

  if (filtered.length === 0) {
    listEl.innerHTML = '<p style="font-size: 13px; color: var(--gray-600);">Você ainda não publicou nenhum imóvel com esta conta.</p>';
    return;
  }

  listEl.innerHTML = filtered.map((prop) => {
    const isAtivo = prop.status === 'ativo';
    return `
      <div style="background: #f8fafc; border: 1px solid var(--gray-200); border-radius: 10px; padding: 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
        <div>
          <strong style="font-size: 14px; color: var(--dark);">${prop.title}</strong>
          <div style="font-size: 12px; color: var(--gray-600); margin-top: 2px;">
            ${prop.neighborhood}, ${prop.city} • R$ ${parseFloat(prop.price).toLocaleString('pt-BR')} •
            <strong style="color: ${isAtivo ? '#0284c7' : '#64748b'};">${isAtivo ? 'Ativo' : 'Pausado'}</strong>
          </div>
        </div>
        <div style="display: flex; gap: 8px;">
          <a href="anunciar.html?edit=${encodeURIComponent(prop.id)}" class="btn btn-outline btn-sm">✏️ Editar</a>
          <button type="button" class="btn btn-outline btn-sm" onclick="alternarMeuAnuncio('${prop.id}')">${isAtivo ? '⏸️ Pausar' : '▶️ Ativar'}</button>
          <button type="button" class="btn btn-outline btn-sm" style="color: #dc2626; border-color: #fca5a5;" onclick="excluirMeuAnuncio('${prop.id}')">🗑️ Excluir</button>
        </div>
      </div>
    `;
  }).join('');
}

async function alternarMeuAnuncio(id) {
  await window.db.togglePropertyStatus(id);
  const fb = await window.db.isReady;
  if (fb.auth.currentUser) await carregarMeusAnuncios(fb.auth.currentUser.uid);
}

async function excluirMeuAnuncio(id) {
  if (!confirm('Deseja excluir este anúncio permanentemente?')) return;
  await window.db.deleteProperty(id);
  const fb = await window.db.isReady;
  if (fb.auth.currentUser) await carregarMeusAnuncios(fb.auth.currentUser.uid);
}

document.addEventListener('DOMContentLoaded', async () => {
  if (window.db && window.db.recordVisit) {
    window.db.recordVisit('anunciar');
  }
  const fb = await window.db.isReady;
  if (!fb) return;
  fb.onAuthStateChanged(fb.auth, (user) => {
    atualizarEstadoAutenticacao(user);
  });
});

// Ajusta tipo de periodicidade e rótulo de preço com base no tipo de aluguel
function ajustarTipoLocacao() {
  const rentalType = document.getElementById('rentalType').value;
  const period = document.getElementById('period');
  const labelPreco = document.getElementById('label-preco');

  if (rentalType === 'temporada') {
    period.value = 'diaria';
    labelPreco.innerText = 'Valor da Diária (R$) *';
  } else {
    period.value = 'mes';
    labelPreco.innerText = 'Valor do Aluguel Mensal (R$) *';
  }
}

function ajustarRegioes() {
  const city = document.getElementById('city').value;
  const region = document.getElementById('region');

  if (city !== 'Florianópolis') {
    region.value = 'Região Metropolitana';
  } else if (region.value === 'Região Metropolitana') {
    region.value = 'Norte da Ilha';
  }
}

function mascararTelefone(input) {
  let v = input.value.replace(/\D/g, '');
  if (v.length > 11) v = v.substring(0, 11);
  if (v.length > 6) {
    input.value = `(${v.substring(0, 2)}) ${v.substring(2, 7)}-${v.substring(7)}`;
  } else if (v.length > 2) {
    input.value = `(${v.substring(0, 2)}) ${v.substring(2)}`;
  } else {
    input.value = v;
  }
}

// Compressão inteligente de imagens para caber com folga no limite de documento do Firestore
function compressImage(file, maxWidth = 900, quality = 0.65) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const render = (wLimit, q) => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > wLimit) {
            height = Math.round((height * wLimit) / width);
            width = wLimit;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          return canvas.toDataURL('image/jpeg', q);
        };

        let out = render(maxWidth, quality);
        if (out.length > 180000) out = render(700, 0.5);
        if (out.length > 180000) out = render(540, 0.42);
        resolve(out);
      };
      img.onerror = (e) => reject(e);
    };
    reader.onerror = (e) => reject(e);
  });
}

async function handleFotoUpload(event) {
  const files = Array.from(event.target.files);
  if (!files.length) return;

  const vagas = 6 - uploadedPhotos.length;
  if (vagas <= 0) {
    alert('Você já atingiu o limite máximo de 6 fotos por anúncio.');
    event.target.value = '';
    return;
  }

  for (const file of files.slice(0, vagas)) {
    try {
      const compressedDataUrl = await compressImage(file);
      uploadedPhotos.push(compressedDataUrl);
    } catch (err) {
      console.error('Erro ao comprimir imagem:', err);
    }
  }

  if (files.length > vagas) {
    alert('Limite máximo de 6 fotos por anúncio. As 6 primeiras foram mantidas.');
  }

  renderizarPreviewFotos();
  event.target.value = '';
}

function renderizarPreviewFotos() {
  const container = document.getElementById('photo-preview-grid');
  container.innerHTML = '';

  uploadedPhotos.forEach((photoUrl, idx) => {
    const isCover = idx === 0;
    const div = document.createElement('div');
    div.className = 'preview-item' + (isCover ? ' is-cover' : '');
    div.innerHTML = `
      <img src="${photoUrl}" alt="Foto ${idx + 1}">
      ${isCover
        ? '<span class="preview-cover-badge">⭐ CAPA</span>'
        : `<button type="button" class="preview-set-cover" onclick="definirFotoCapa(${idx})">Definir Capa</button>`}
      <button type="button" class="preview-remove" onclick="removerFoto(${idx})" title="Remover foto">&times;</button>
    `;
    container.appendChild(div);
  });
}

function definirFotoCapa(index) {
  if (index <= 0 || index >= uploadedPhotos.length) return;
  const [chosen] = uploadedPhotos.splice(index, 1);
  uploadedPhotos.unshift(chosen);
  renderizarPreviewFotos();
}

function atualizarPreviewVideo() {
  const input = document.getElementById('videoUrl');
  const box = document.getElementById('video-preview-box');
  if (!input || !box) return;
  const url = input.value.trim();
  if (!url) {
    box.innerHTML = '';
    return;
  }
  if (!/^https?:\/\/.+/i.test(url)) {
    box.innerHTML = '<small style="color: #dc2626;">Informe um link completo começando com https:// ou http://</small>';
    return;
  }
  box.innerHTML = window.renderVideoHtml ? window.renderVideoHtml(url) : '';
}

function removerFoto(index) {
  uploadedPhotos.splice(index, 1);
  renderizarPreviewFotos();
}

document.getElementById('form-anuncio').addEventListener('submit', async function (e) {
  e.preventDefault();

  const fb = await window.db.isReady;
  if (!fb || !fb.auth.currentUser || (!currentProfile && !(currentIsAdmin && editingProperty))) {
    alert('Por favor, conclua sua identificação (Nome, CPF e E-mail ou Google) antes de publicar.');
    return;
  }

  const btnSubmit = document.getElementById('btn-submit');
  btnSubmit.disabled = true;
  btnSubmit.innerText = editingProperty ? 'Salvando alterações...' : 'Publicando anúncio online...';

  try {
    const amenities = [];
    document.querySelectorAll('input[name="amenity"]:checked').forEach((cb) => {
      amenities.push(cb.value);
    });

    const photosToSave = uploadedPhotos.length > 0 ? uploadedPhotos : ['assets/images/logo.png'];

    const novoAnuncio = {
      ...(editingProperty ? {
        id: editingProperty.id,
        ownerUid: editingProperty.ownerUid,
        createdAt: editingProperty.createdAt,
        status: editingProperty.status
      } : {
        ownerUid: fb.auth.currentUser.uid,
        status: 'ativo'
      }),
      title: document.getElementById('title').value.trim(),
      rentalType: document.getElementById('rentalType').value,
      price: parseFloat(document.getElementById('price').value),
      period: document.getElementById('period').value,
      caucao: document.getElementById('caucao').value.trim(),
      incluso: document.getElementById('incluso').value.trim(),
      city: document.getElementById('city').value,
      region: document.getElementById('region').value,
      neighborhood: document.getElementById('neighborhood').value.trim(),
      address: document.getElementById('address').value.trim(),
      bedrooms: parseInt(document.getElementById('bedrooms').value, 10) || 1,
      bathrooms: parseInt(document.getElementById('bathrooms').value, 10) || 1,
      garageSpots: parseInt(document.getElementById('garageSpots').value, 10) || 0,
      maxGuests: parseInt(document.getElementById('maxGuests').value, 10) || 1,
      furnished: document.getElementById('furnished').value,
      amenities,
      acceptsPets: amenities.some((a) => String(a).toLowerCase().includes('pet')),
      description: document.getElementById('description').value.trim(),
      photos: photosToSave,
      videoUrl: document.getElementById('videoUrl') ? document.getElementById('videoUrl').value.trim() : '',
      advertiserName: document.getElementById('advertiserName').value.trim(),
      advertiserType: document.getElementById('advertiserType').value,
      advertiserPhone: document.getElementById('advertiserPhone').value.replace(/\D/g, '')
    };

    await window.db.saveProperty(novoAnuncio);

    if (editingProperty) {
      alert('✅ Alterações salvas com sucesso!');
      window.location.href = currentIsAdmin ? 'admin.html' : 'anunciar.html';
    } else {
      alert('🎉 Parabéns! Seu anúncio gratuito foi publicado online e já está visível para todos!');
      window.location.href = 'index.html';
    }
  } catch (error) {
    console.error('Erro ao salvar anúncio:', error);
    alert('Não foi possível salvar o anúncio: ' + (error.message || 'verifique os campos e tente novamente.'));
    btnSubmit.disabled = false;
    btnSubmit.innerText = editingProperty ? '💾 Salvar Alterações do Anúncio' : '🚀 Publicar Anúncio Gratuitamente';
  }
});
