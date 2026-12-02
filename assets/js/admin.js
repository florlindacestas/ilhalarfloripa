/**
 * Ilha Lar Floripa - Lógica do Painel Administrativo Privado (Firebase Auth + Firestore)
 */

let adminInitialized = false;

function mostrarErroAdmin(msg) {
  const el = document.getElementById('admin-login-msg');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
}

async function adminEntrarComGoogle() {
  const errEl = document.getElementById('admin-login-msg');
  if (errEl) errEl.style.display = 'none';
  try {
    const fb = await window.db.isReady;
    const provider = new fb.GoogleAuthProvider();
    await fb.signInWithPopup(fb.auth, provider);
  } catch (err) {
    mostrarErroAdmin(err && err.message ? err.message : 'Falha ao autenticar com Google.');
  }
}

async function adminEntrarComSenha(e) {
  e.preventDefault();
  const errEl = document.getElementById('admin-login-msg');
  if (errEl) errEl.style.display = 'none';

  const fb = await window.db.isReady;
  let userOrEmail = document.getElementById('admin-user-input').value.trim().toLowerCase();
  const password = document.getElementById('admin-pass-input').value;

  // Mapeia o usuário "admin" para o e-mail interno do Firebase Auth
  if (userOrEmail === 'admin') {
    userOrEmail = fb.ADMIN_USERNAME_EMAIL;
  }

  const btn = document.getElementById('btn-admin-login');
  btn.disabled = true;
  btn.textContent = 'Verificando...';

  try {
    await fb.signInWithEmailAndPassword(fb.auth, userOrEmail, password);
  } catch (err) {
    mostrarErroAdmin('Usuário ou senha inválidos (ou conta ainda não cadastrada no Firebase Auth).');
    btn.disabled = false;
    btn.textContent = '🔓 Entrar no Painel Admin';
  }
}

async function adminSair() {
  const fb = await window.db.isReady;
  await fb.signOut(fb.auth);
}

async function atualizarGateAdmin(user) {
  const fb = await window.db.isReady;
  const gate = document.getElementById('admin-login-gate');
  const dash = document.getElementById('admin-dashboard');
  const loading = document.getElementById('admin-auth-loading');
  const formWrap = document.getElementById('admin-login-form-wrap');
  const deniedBox = document.getElementById('admin-denied-box');

  loading.style.display = 'none';

  if (!user) {
    gate.style.display = 'block';
    dash.style.display = 'none';
    formWrap.style.display = 'block';
    deniedBox.style.display = 'none';
    return;
  }

  const isAdmin = await fb.isAdminUser(user);
  if (!isAdmin) {
    gate.style.display = 'block';
    dash.style.display = 'none';
    formWrap.style.display = 'none';
    deniedBox.style.display = 'block';
    document.getElementById('denied-email').textContent = user.email || user.uid;
    return;
  }

  gate.style.display = 'none';
  dash.style.display = 'block';
  document.getElementById('admin-logged-email').textContent = user.email || 'admin';

  const btnConst = document.getElementById('btn-copiar-constituicao');
  if (btnConst) {
    const isOwnerMaster = user.uid === 'ilhalar_admin_principal' || (user.emailVerified && user.email && user.email.toLowerCase() === fb.ADMIN_GOOGLE_EMAIL);
    btnConst.style.display = isOwnerMaster ? 'inline-flex' : 'none';
  }

  if (!adminInitialized) {
    adminInitialized = true;
    try {
      const existing = await window.db.getProperties({ allStatus: true });
      if (existing.length === 0) {
        await window.db.seedOfficialToCloud(user.uid);
      }
    } catch (seedErr) {
      console.error('Erro ao semear imóveis iniciais:', seedErr);
    }
  }

  await carregarTabela();
  await carregarUsuarios();
  await carregarAcessos();
}

document.addEventListener('DOMContentLoaded', async () => {
  const fb = await window.db.isReady;
  if (!fb) return;
  fb.onAuthStateChanged(fb.auth, (user) => {
    atualizarGateAdmin(user);
  });
});

async function semearAnunciosOficiais() {
  const fb = await window.db.isReady;
  if (!fb || !fb.auth.currentUser) return;
  const count = await window.db.seedOfficialToCloud(fb.auth.currentUser.uid);
  if (count > 0) {
    alert(`✅ ${count} imóvel(is) inicial(is) publicado(s) no Cloud Firestore!`);
  } else {
    alert('ℹ️ Os 2 imóveis iniciais já estão publicados na nuvem.');
  }
  await carregarTabela();
}

async function carregarTabela() {
  const tbody = document.getElementById('tabela-anuncios');
  const all = await window.db.getProperties({ allStatus: true });

  const ativos = all.filter((p) => p.status === 'ativo').length;
  const temporadas = all.filter((p) => p.rentalType === 'temporada').length;
  const anuais = all.filter((p) => p.rentalType === 'anual').length;

  document.getElementById('stat-total').innerText = all.length;
  document.getElementById('stat-ativos').innerText = ativos;
  document.getElementById('stat-temporada').innerText = temporadas;
  document.getElementById('stat-anual').innerText = anuais;

  if (all.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="padding: 30px; text-align: center; color: var(--gray-600);">
          Nenhum anúncio salvo na nuvem ainda. Clique em "Publicar 2 Imóveis Iniciais na Nuvem" ou <a href="anunciar.html" style="color: var(--primary); font-weight: 600;">cadastre um novo anúncio</a>.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = all.map((prop) => {
    const isAtivo = prop.status === 'ativo';
    const statusBadge = isAtivo
      ? '<span style="background: var(--secondary-light); color: var(--secondary); padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;">Ativo</span>'
      : '<span style="background: var(--gray-200); color: var(--gray-600); padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;">Pausado</span>';

    const foto = prop.photos && prop.photos.length > 0 ? prop.photos[0] : 'assets/images/logo.png';

    return `
      <tr style="border-bottom: 1px solid var(--gray-200);">
        <td style="padding: 12px 16px; display: flex; align-items: center; gap: 10px;">
          <img src="${foto}" style="width: 44px; height: 44px; object-fit: cover; border-radius: 6px;" alt="">
          <div>
            <strong style="color: var(--dark); font-size: 13px;">${prop.title}</strong>
            <div style="font-size: 11px; color: var(--gray-600);">ID: ${prop.id}</div>
          </div>
        </td>
        <td style="padding: 12px 16px;">
          <span style="font-weight: 600; text-transform: capitalize;">${prop.rentalType}</span>
        </td>
        <td style="padding: 12px 16px;">
          <div>${prop.neighborhood}</div>
          <div style="font-size: 11px; color: var(--gray-600);">${prop.city}</div>
        </td>
        <td style="padding: 12px 16px; font-weight: 700; color: var(--primary);">
          R$ ${parseFloat(prop.price).toLocaleString('pt-BR')} <span style="font-size: 10px; font-weight: normal; color: var(--gray-600);">${prop.period === 'diaria' ? '/dia' : '/mês'}</span>
        </td>
        <td style="padding: 12px 16px;">
          <div>${prop.advertiserName}</div>
          <div style="font-size: 11px; color: var(--gray-600);">${prop.advertiserPhone}</div>
        </td>
        <td style="padding: 12px 16px;">
          ${statusBadge}
        </td>
        <td style="padding: 12px 16px; text-align: right;">
          <div style="display: inline-flex; gap: 6px;">
            <a href="anunciar.html?edit=${encodeURIComponent(prop.id)}" class="btn btn-outline btn-sm" title="Editar dados, valor ou fotos deste anúncio">
              ✏️ Editar
            </a>
            <button class="btn btn-outline btn-sm" onclick="alternarStatus('${prop.id}')" title="${isAtivo ? 'Pausar anúncio na vitrine' : 'Ativar anúncio'}">
              ${isAtivo ? '⏸️ Pausar' : '▶️ Ativar'}
            </button>
            <button class="btn btn-outline btn-sm" style="color: #dc2626; border-color: #fca5a5;" onclick="excluirAnuncio('${prop.id}')" title="Excluir permanentemente">
              🗑️ Excluir
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function carregarUsuarios() {
  const tbody = document.getElementById('tabela-usuarios');
  const statEl = document.getElementById('stat-usuarios');
  if (!tbody) return;

  try {
    const fb = await window.db.isReady;
    const users = await window.db.listUsers();
    if (statEl) statEl.innerText = users.length;

    if (users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="padding: 20px; text-align: center; color: var(--gray-600);">Nenhum anunciante cadastrado ainda.</td></tr>';
      return;
    }

    tbody.innerHTML = users.map((u) => {
      const cpfFmt = fb.formatarCPF(u.cpf || '');
      const dataFmt = u.createdAt ? new Date(u.createdAt).toLocaleDateString('pt-BR') : '-';
      const metodo = u.authProvider === 'google' ? '🔵 Google' : '📧 E-mail/Senha';
      return `
        <tr style="border-bottom: 1px solid var(--gray-200);">
          <td style="padding: 12px 16px; font-weight: 600; color: var(--dark);">${u.fullName || '-'}</td>
          <td style="padding: 12px 16px; font-family: monospace;">${cpfFmt || '-'}</td>
          <td style="padding: 12px 16px;">${u.email || '-'}</td>
          <td style="padding: 12px 16px;">${metodo}</td>
          <td style="padding: 12px 16px;">${dataFmt}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.warn('Erro ao listar anunciantes:', err);
  }
}

async function carregarAcessos() {
  const totalEl = document.getElementById('stat-acessos');
  const hojeEl = document.getElementById('stat-acessos-hoje');
  const locaisBody = document.getElementById('tabela-locais-acessos');
  const ultimosBody = document.getElementById('tabela-ultimos-acessos');
  if (!locaisBody || !ultimosBody) return;

  try {
    const visits = await window.db.getVisits();
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayCount = visits.filter((v) => (v.createdAt || '').startsWith(todayStr)).length;

    if (totalEl) totalEl.innerText = visits.length;
    if (hojeEl) hojeEl.innerText = `${todayCount} hoje`;

    if (visits.length === 0) {
      locaisBody.innerHTML = '<tr><td colspan="2" style="padding: 14px 6px; color: var(--gray-600);">Nenhum acesso registrado ainda.</td></tr>';
      ultimosBody.innerHTML = '<tr><td colspan="4" style="padding: 14px 6px; color: var(--gray-600);">Aguardando primeiros visitantes na vitrine.</td></tr>';
      return;
    }

    const byPlace = {};
    visits.forEach((v) => {
      const label = `${v.city || 'Não identificada'}, ${v.region || '-'} (${v.country || 'BR'})`;
      byPlace[label] = (byPlace[label] || 0) + 1;
    });

    const ranked = Object.entries(byPlace).sort((a, b) => b[1] - a[1]);
    locaisBody.innerHTML = ranked.map(([place, count]) => {
      const pct = Math.round((count / visits.length) * 100);
      return `
        <tr style="border-bottom: 1px solid var(--gray-100);">
          <td style="padding: 8px 6px; font-weight: 600; color: var(--dark);">${place}</td>
          <td style="padding: 8px 6px; text-align: right; font-weight: 700; color: var(--primary);">${count} <span style="font-weight: 400; color: var(--gray-600); font-size: 11px;">(${pct}%)</span></td>
        </tr>
      `;
    }).join('');

    ultimosBody.innerHTML = visits.slice(0, 30).map((v) => {
      const dt = v.createdAt ? new Date(v.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-';
      const loc = `${v.city || '-'}${v.region && v.region !== '-' ? '/' + v.region : ''}`;
      const devIcon = v.device === 'Celular' ? '📱 Celular' : '💻 Computador';
      return `
        <tr style="border-bottom: 1px solid var(--gray-100);">
          <td style="padding: 8px 6px; color: var(--gray-600); white-space: nowrap;">${dt}</td>
          <td style="padding: 8px 6px; font-weight: 600;">${loc}</td>
          <td style="padding: 8px 6px;">${v.page || 'index'}</td>
          <td style="padding: 8px 6px;">${devIcon}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.warn('Erro ao carregar acessos:', err);
  }
}

async function limparAcessos() {
  if (!confirm('Deseja zerar todo o histórico de acessos e localizações?')) return;
  await window.db.clearVisits();
  await carregarAcessos();
}

async function alternarStatus(id) {
  await window.db.togglePropertyStatus(id);
  await carregarTabela();
}

async function excluirAnuncio(id) {
  if (confirm('Tem certeza que deseja excluir este anúncio permanentemente da nuvem?')) {
    await window.db.deleteProperty(id);
    await carregarTabela();
  }
}

async function exportarBackup() {
  await window.db.exportData();
}

async function importarBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const total = await window.db.importData(e.target.result);
      alert(`✅ Sucesso! ${total} anúncio(s) importado(s) para a nuvem.`);
      await carregarTabela();
    } catch (err) {
      alert('❌ Erro ao importar: verifique o formato JSON e as regras de validação.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// Copia a Constituição e Premissas do Projeto para colar em qualquer outra IA
const CONSTITUICAO_PROMPT_TEXT = `Você é o desenvolvedor líder do projeto "Ilha Lar Floripa" (domínios registrados: ilhalarfloripa.com e ilhalarfloripa.com.br | repositório github.com/florlindacestas/ilhalarfloripa | diretório local: C:\\Users\\Admin\\ilhalar).

OBJETIVO DO PROJETO:
Portal web gratuito de anúncios de aluguéis de imóveis para Florianópolis e Região Metropolitana (São José, Palhoça e Biguaçu), cobrindo Aluguel Anual e Aluguel Temporada.

PREMISSAS INVIOLÁVEIS:
1. Anúncio 100% gratuito e sem burocracia, focado em contato direto com o anunciante/proprietário via WhatsApp (wa.me/55...).
2. Persistência em nuvem via Firebase Auth + Cloud Firestore (projeto ilhalarfloripa, região southamerica-east1), através da camada modular assets/js/db.js e assets/js/firebase-client.js (SDK modular v10 via CDN).
3. Identidade visual oficial da marca (verde ilha #1a6b62, laranja sol #eb693c, grafite #0f172a) com logomarca oficial em assets/images/logo-horizontal.png, logo.png e favicon logo-icon.png.
4. Cadastro obrigatório gratuito (Nome, CPF privado, E-mail ou Login Google) antes de publicar anúncio; o CPF fica apenas na coleção privada users e nunca é exposto na vitrine pública.
5. Painel admin.html oculto da vitrine pública e protegido via Firebase Auth + Firestore Security Rules (Google verificado, usuário interno admin ou documento na coleção admins).
6. Fotos comprimidas no navegador via Canvas HTML5 (maxWidth 900, quality 0.65), no máximo 8 por anúncio, respeitando o limite de 1 MB por documento do Firestore.
7. Conformidade LGPD: consentimento explícito, Política de Privacidade (privacidade.html), Termos de Uso (termos.html), download dos dados e exclusão de conta.
8. Estatísticas anônimas de acesso (cidade/região/dispositivo/página) na coleção visits, sem armazenar IP.
9. Escopo geográfico nativo: Norte, Sul, Leste, Centro e Continente de Florianópolis + São José, Palhoça e Biguaçu.

ARQUITETURA ATUAL DOS ARQUIVOS:
- index.html + assets/js/app.js: vitrine pública com busca, filtros, modal, banner LGPD.
- anunciar.html + assets/js/anunciar.js: cadastro/login, postagem gratuita, compressão de fotos, capa, vídeo, edição (?edit=ID) e "Meus Anúncios".
- admin.html + assets/js/admin.js: painel privado com métricas, anúncios, usuários, acessos e backup JSON.
- privacidade.html / termos.html: documentos legais.
- assets/js/db.js: camada de dados window.db (properties, users, visits, admins, seed, backup).
- assets/js/firebase-client.js: configuração Firebase, detecção de admin e validação de CPF.
- firestore.rules / firestore.indexes.json / firebase.json / .firebaserc: configuração e segurança.
- assets/css/style.css: estilização responsiva mobile-first.
- CONSTITUICAO_PROJETO.md: especificação completa e roadmap.

Mantenha o código limpo, modular e respeite estritamente estas premissas em qualquer nova alteração ou recurso.`;

async function copiarConstituicaoIA() {
  const btn = document.getElementById('btn-copiar-constituicao');
  try {
    await navigator.clipboard.writeText(CONSTITUICAO_PROMPT_TEXT);
    const originalText = btn.innerText;
    btn.innerText = '✅ Copiado para a área de transferência!';
    setTimeout(() => { btn.innerText = originalText; }, 2500);
  } catch (err) {
    const textarea = document.createElement('textarea');
    textarea.value = CONSTITUICAO_PROMPT_TEXT;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    alert('✅ Constituição copiada! Agora é só colar (Ctrl+V) na outra IA.');
  }
}
