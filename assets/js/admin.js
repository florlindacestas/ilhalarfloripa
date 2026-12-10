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
  await carregarAlertas();
  await carregarAcessos();
  carregarIpAdmin();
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
    const isAlugada = prop.status === 'alugado';
    let statusBadge = '<span style="background: var(--gray-200); color: var(--gray-600); padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;">Pausado</span>';
    if (isAtivo) {
      statusBadge = '<span style="background: var(--secondary-light); color: var(--secondary); padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;">Ativo</span>';
    } else if (isAlugada) {
      statusBadge = '<span style="background: #fee2e2; color: #b91c1c; padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;">🏷️ Alugada</span>';
    }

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
            <button class="btn btn-outline btn-sm" onclick="marcarAlugada('${prop.id}', ${isAlugada ? 'false' : 'true'})" style="${isAlugada ? 'color: #0284c7; border-color: #bae6fd;' : 'color: #b91c1c; border-color: #fecaca;'}" title="${isAlugada ? 'Remover faixa de alugada' : 'Colocar faixa de Alugada na vitrine'}">
              ${isAlugada ? '✅ Disponível' : '🏷️ Alugada'}
            </button>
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

async function carregarAlertas() {
  const tbody = document.getElementById('tabela-alertas');
  const badge = document.getElementById('badge-total-alertas');
  if (!tbody || !window.db || !window.db.getPropertyAlerts) return;

  try {
    const alerts = await window.db.getPropertyAlerts();
    if (badge) badge.innerText = alerts.length;

    if (alerts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding: 20px; text-align: center; color: var(--gray-600);">Nenhum interessado cadastrado para alertas ainda.</td></tr>';
      return;
    }

    tbody.innerHTML = alerts.map((a) => {
      const digits = String(a.whatsapp || '').replace(/\D/g, '');
      const bairroLabel = a.neighborhood && a.neighborhood !== 'todos' ? a.neighborhood : 'Qualquer Bairro';
      const tipoLabel = a.rentalType === 'anual' ? 'Aluguel Anual' : (a.rentalType === 'temporada' ? 'Temporada' : 'Anual ou Temporada');
      const dataFmt = a.createdAt ? new Date(a.createdAt).toLocaleString('pt-BR') : '-';
      const msg = encodeURIComponent(
        `Olá ${a.name || ''}! Aqui é do Ilha Lar Floripa. Vi que você cadastrou um alerta para imóveis em ${bairroLabel} (${tipoLabel}) e temos novidades para te mostrar!`
      );
      const waLink = `https://wa.me/55${digits}?text=${msg}`;

      return `
        <tr style="border-bottom: 1px solid var(--gray-200);">
          <td style="padding: 12px 16px; font-weight: 600; color: var(--dark);">${escaparHtml(a.name || '-')}</td>
          <td style="padding: 12px 16px; font-family: monospace;">${escaparHtml(a.whatsapp || '-')}</td>
          <td style="padding: 12px 16px;">${escaparHtml(bairroLabel)}</td>
          <td style="padding: 12px 16px;">${escaparHtml(tipoLabel)}</td>
          <td style="padding: 12px 16px;">${escaparHtml(dataFmt)}</td>
          <td style="padding: 12px 16px; text-align: right; white-space: nowrap;">
            <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="btn btn-success btn-sm" style="margin-right: 6px;">💬 Chamar</a>
            <button type="button" class="btn btn-outline btn-sm" style="color: #dc2626; border-color: #fca5a5;" onclick="excluirAlertaImovel('${escaparHtml(a.id)}')">🗑️ Excluir</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.warn('Erro ao carregar alertas:', err);
  }
}

async function excluirAlertaImovel(id) {
  if (!confirm('Remover este alerta de interessado?')) return;
  try {
    await window.db.deletePropertyAlert(id);
    await carregarAlertas();
  } catch (err) {
    alert('Não foi possível excluir o alerta: ' + (err.message || 'erro desconhecido.'));
  }
}

let adminCurrentIp = '';
let adminIgnoredHashes = [];

function escaparHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function descreverEventoAcesso(v) {
  if (v.event === 'imovel') return '🏠 Imóvel';
  if (v.event === 'filtro') return '🔎 Filtro';
  if (v.event === 'login') return '🔑 Login';
  return '📄 Página: ' + (v.page || 'index');
}

function mascararHashAcesso(hash) {
  const h = String(hash || '');
  return h.startsWith('sha256:') ? h.slice(0, 15) + '…' + h.slice(-4) : h;
}

async function carregarIpAdmin() {
  const ipEl = document.getElementById('admin-current-ip');
  const statusEl = document.getElementById('admin-ip-status');
  if (!ipEl) return;

  try {
    adminIgnoredHashes = (await window.db.getAnalyticsSettings()).ignoredIpHashes;
    if (!adminCurrentIp) adminCurrentIp = await window.db.getCurrentIp();

    if (!adminCurrentIp) {
      ipEl.textContent = 'não identificado';
      if (statusEl) statusEl.textContent = '';
      renderIgnoredIps();
      return;
    }

    ipEl.textContent = adminCurrentIp;
    const ignorado = adminIgnoredHashes.includes(window.db.hashIp(adminCurrentIp));
    if (statusEl) {
      statusEl.textContent = ignorado ? '✓ ignorado' : 'contando';
      statusEl.style.color = ignorado ? 'var(--secondary)' : 'var(--gray-600)';
    }
    renderIgnoredIps();
  } catch (err) {
    ipEl.textContent = 'não identificado';
    renderIgnoredIps();
  }
}

function renderIgnoredIps() {
  const el = document.getElementById('admin-ignored-ips');
  if (!el) return;
  if (!adminIgnoredHashes.length) {
    el.textContent = 'Nenhum IP ignorado.';
    return;
  }
  const currentHash = adminCurrentIp ? window.db.hashIp(adminCurrentIp) : '';
  el.innerHTML = 'IPs ignorados: ' + adminIgnoredHashes.map((h) => {
    const marcador = h === currentHash ? ' (este)' : '';
    return `<span style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid var(--gray-200);border-radius:12px;padding:2px 8px;margin:2px 4px 2px 0;font-family:monospace;font-size:11px;">${mascararHashAcesso(h)}${marcador}<button type="button" onclick="removerIpIgnorado('${h}')" title="Remover IP da lista" style="border:none;background:none;color:#dc2626;cursor:pointer;font-weight:700;font-size:14px;line-height:1;">×</button></span>`;
  }).join('');
}

async function adicionarIpIgnorado() {
  const input = document.getElementById('ignored-ip-input');
  const raw = input ? input.value.trim() : '';
  if (!raw) {
    alert('Digite o IP que deseja ignorar (ex.: 191.123.45.67).');
    return;
  }
  try {
    await window.db.addIgnoredIp(raw);
    if (input) input.value = '';
    adminIgnoredHashes = (await window.db.getAnalyticsSettings()).ignoredIpHashes;
    await carregarIpAdmin();
    await carregarAcessos();
    alert('✅ IP ignorado. Novos acessos desse IP não serão contabilizados.');
  } catch (err) {
    alert('❌ Não foi possível salvar o IP: ' + (err && err.message ? err.message : 'erro desconhecido'));
  }
}

async function ignorarMeuIpAtual() {
  try {
    if (!adminCurrentIp) adminCurrentIp = await window.db.getCurrentIp();
    if (!adminCurrentIp) {
      alert('Não foi possível identificar o IP deste dispositivo. Digite o IP manualmente no campo ao lado.');
      return;
    }
    await window.db.addIgnoredIp(adminCurrentIp);
    adminIgnoredHashes = (await window.db.getAnalyticsSettings()).ignoredIpHashes;
    await carregarIpAdmin();
    await carregarAcessos();
    alert('✅ Seu IP (' + adminCurrentIp + ') foi ignorado. Novos acessos deste dispositivo não serão contabilizados.');
  } catch (err) {
    alert('❌ Não foi possível ignorar o IP: ' + (err && err.message ? err.message : 'erro desconhecido'));
  }
}

async function removerIpIgnorado(hash) {
  if (!confirm('Remover este IP da lista de ignorados? Os acessos desse IP voltarão a ser contabilizados.')) return;
  try {
    await window.db.removeIgnoredIp(hash);
    adminIgnoredHashes = (await window.db.getAnalyticsSettings()).ignoredIpHashes;
    await carregarIpAdmin();
  } catch (err) {
    alert('❌ Não foi possível remover o IP: ' + (err && err.message ? err.message : 'erro desconhecido'));
  }
}

async function carregarAcessos() {
  const totalEl = document.getElementById('stat-acessos');
  const hojeEl = document.getElementById('stat-acessos-hoje');
  const locaisBody = document.getElementById('tabela-locais-acessos');
  const bairrosBody = document.getElementById('tabela-bairros-acessos');
  const ultimosBody = document.getElementById('tabela-ultimos-acessos');
  if (!locaisBody || !ultimosBody) return;

  try {
    const fb = await window.db.isReady;
    const currentUser = fb && fb.auth ? fb.auth.currentUser : null;
    const adminUid = currentUser ? currentUser.uid : '';
    const adminEmail = currentUser && currentUser.email ? currentUser.email.toLowerCase() : '';

    // Nunca exibe os acessos do próprio administrador (sem excluir nenhum usuário).
    const visits = (await window.db.getVisits()).filter((v) => {
      if (adminUid && v.userUid === adminUid) return false;
      if (adminEmail && String(v.userEmail || '').toLowerCase() === adminEmail) return false;
      return true;
    });

    // Totais consideram apenas visitas a páginas (imóvel/filtro/login não inflam).
    const pageViews = visits.filter((v) => !v.event || v.event === 'pagina');
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayCount = pageViews.filter((v) => (v.createdAt || '').startsWith(todayStr)).length;

    if (totalEl) totalEl.innerText = pageViews.length;
    if (hojeEl) hojeEl.innerText = `${todayCount} hoje`;

    if (visits.length === 0) {
      locaisBody.innerHTML = '<tr><td colspan="2" style="padding: 14px 6px; color: var(--gray-600);">Nenhum acesso registrado ainda.</td></tr>';
      if (bairrosBody) bairrosBody.innerHTML = '<tr><td colspan="2" style="padding: 14px 6px; color: var(--gray-600);">Nenhum imóvel/filtro acessado ainda.</td></tr>';
      ultimosBody.innerHTML = '<tr><td colspan="6" style="padding: 14px 6px; color: var(--gray-600);">Aguardando primeiros visitantes na vitrine.</td></tr>';
      return;
    }

    // Ranking de origem (cidade/estado aproximados do IP).
    const byPlace = {};
    pageViews.forEach((v) => {
      const label = `${v.city || 'Não identificada'}, ${v.region || '-'} (${v.country || 'BR'})`;
      byPlace[label] = (byPlace[label] || 0) + 1;
    });

    const ranked = Object.entries(byPlace).sort((a, b) => b[1] - a[1]);
    locaisBody.innerHTML = ranked.length
      ? ranked.map(([place, count]) => {
        const pct = Math.round((count / pageViews.length) * 100);
        return `
          <tr style="border-bottom: 1px solid var(--gray-100);">
            <td style="padding: 8px 6px; font-weight: 600; color: var(--dark);">${escaparHtml(place)}</td>
            <td style="padding: 8px 6px; text-align: right; font-weight: 700; color: var(--primary);">${count} <span style="font-weight: 400; color: var(--gray-600); font-size: 11px;">(${pct}%)</span></td>
          </tr>
        `;
      }).join('')
      : '<tr><td colspan="2" style="padding: 14px 6px; color: var(--gray-600);">Nenhum acesso registrado ainda.</td></tr>';

    // Ranking de bairros/cidades consultados (imóvel aberto ou filtro aplicado).
    const byNeighborhood = {};
    visits.forEach((v) => {
      const bairro = String(v.viewNeighborhood || '').trim();
      const cidade = String(v.viewCity || '').trim();
      if (!bairro && !cidade) return;
      const label = `${bairro || '—'}, ${cidade || '—'}`;
      byNeighborhood[label] = (byNeighborhood[label] || 0) + 1;
    });

    if (bairrosBody) {
      const rankedBairros = Object.entries(byNeighborhood).sort((a, b) => b[1] - a[1]);
      bairrosBody.innerHTML = rankedBairros.length
        ? rankedBairros.map(([label, count]) => `
            <tr style="border-bottom: 1px solid var(--gray-100);">
              <td style="padding: 8px 6px; font-weight: 600; color: var(--dark);">${escaparHtml(label)}</td>
              <td style="padding: 8px 6px; text-align: right; font-weight: 700; color: var(--primary);">${count}</td>
            </tr>
          `).join('')
        : '<tr><td colspan="2" style="padding: 14px 6px; color: var(--gray-600);">Nenhum imóvel/filtro acessado ainda.</td></tr>';
    }

    ultimosBody.innerHTML = visits.slice(0, 50).map((v) => {
      const dt = v.createdAt
        ? new Date(v.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
        : '-';
      const nome = String(v.userName || '').trim();
      const email = String(v.userEmail || '').trim();
      const usuario = nome
        ? `<span style="font-weight: 600;">${escaparHtml(nome)}</span>${email ? `<div style="font-size: 10.5px; color: var(--gray-600);">${escaparHtml(email)}</div>` : ''}`
        : (email ? escaparHtml(email) : '<span style="color: var(--gray-600);">Visitante anônimo</span>');
      const lugar = (v.viewNeighborhood || v.viewCity)
        ? escaparHtml(`${v.viewNeighborhood || '—'}, ${v.viewCity || '—'}`)
        : '<span style="color: var(--gray-600);">—</span>';
      const origem = escaparHtml(`${v.city || '-'}${v.region && v.region !== '-' ? ' / ' + v.region : ''}`);
      const devIcon = v.device === 'Celular' ? '📱 Celular' : '💻 Computador';

      return `
        <tr style="border-bottom: 1px solid var(--gray-100);">
          <td style="padding: 8px 6px; color: var(--gray-600); white-space: nowrap;">${dt}</td>
          <td style="padding: 8px 6px;">${usuario}</td>
          <td style="padding: 8px 6px; font-weight: 600;">${lugar}</td>
          <td style="padding: 8px 6px; color: var(--gray-600);">${origem}</td>
          <td style="padding: 8px 6px;">${descreverEventoAcesso(v)}</td>
          <td style="padding: 8px 6px; white-space: nowrap;">${devIcon}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.warn('Erro ao carregar acessos:', err);
  }
}

async function limparAcessos() {
  if (!confirm('Zerar todo o histórico de acessos e localizações?\n\nNenhum usuário, cadastro ou anúncio será excluído — apenas os registros de acesso ao site.')) return;
  await window.db.clearVisits();
  await carregarAcessos();
}

async function alternarStatus(id) {
  await window.db.togglePropertyStatus(id);
  await carregarTabela();
}

async function marcarAlugada(id, alugada) {
  await window.db.setPropertyStatus(id, alugada ? 'alugado' : 'ativo');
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
3. Identidade visual oficial da marca (azul oceano #1d4ed8, azul celeste #0284c7, laranja sol #eb693c, grafite #0f172a) com logomarca oficial em assets/images/logo-horizontal.png, logo.png e favicon logo-icon.png.
4. Cadastro obrigatório gratuito (Nome, CPF privado, E-mail ou Login Google) antes de publicar anúncio; o CPF fica apenas na coleção privada users e nunca é exposto na vitrine pública.
5. Painel admin.html oculto da vitrine pública e protegido via Firebase Auth + Firestore Security Rules (Google verificado, usuário interno admin ou documento na coleção admins).
6. Fotos comprimidas no navegador via Canvas HTML5 (maxWidth 900, quality 0.65), no máximo 8 por anúncio, respeitando o limite de 1 MB por documento do Firestore.
7. Conformidade LGPD: consentimento explícito, Política de Privacidade (privacidade.html), Termos de Uso (termos.html), download dos dados e exclusão de conta.
8. Estatísticas de acesso (cidade/região/dispositivo/página/imóvel/bairro) na coleção visits, sem armazenar IP. Usuário logado é identificado pelo nome/e-mail (visível só no Admin); acessos de administrador logado não contam e o próprio IP da casa pode ser ignorado (hash SHA-256 na coleção settings). Ações no controle de acessos NUNCA excluem usuários, cadastros ou anúncios.
9. Escopo geográfico nativo: Norte, Sul, Leste, Centro e Continente de Florianópolis + São José, Palhoça e Biguaçu.

ARQUITETURA ATUAL DOS ARQUIVOS:
- index.html + assets/js/app.js: vitrine pública com busca, filtros, modal, banner LGPD.
- anunciar.html + assets/js/anunciar.js: cadastro/login, postagem gratuita, compressão de fotos, capa, vídeo, edição (?edit=ID) e "Meus Anúncios".
- admin.html + assets/js/admin.js: painel privado com métricas, anúncios, usuários, acessos e backup JSON.
- privacidade.html / termos.html: documentos legais.
- assets/js/db.js: camada de dados window.db (properties, users, visits, settings, admins, seed, backup).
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
