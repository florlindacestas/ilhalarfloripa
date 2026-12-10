/**
 * Ilha Lar Floripa - Lógica da Vitrine Principal
 */

let allProperties = [];
let visibleCount = 12;
let onlyPetsFilter = false;
const PAGE_SIZE = 12;

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeImageUrl(url) {
  const s = String(url || '').trim();
  if (/^(https?:\/\/|data:image\/|assets\/images\/)/i.test(s)) return s;
  return 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800';
}

// Mapa bairro -> cidade usado apenas nas estatísticas de acesso.
const BAIRRO_CIDADE = {
  'Ingleses': 'Florianópolis', 'Canasvieiras': 'Florianópolis', 'Rio Vermelho': 'Florianópolis',
  'Jurerê Tradicional': 'Florianópolis', 'Jurerê Internacional': 'Florianópolis', 'Vargem do Bom Jesus': 'Florianópolis',
  'Ponta das Canas': 'Florianópolis', 'Cachoeira do Bom Jesus': 'Florianópolis',
  'Carianos': 'Florianópolis', 'Campeche': 'Florianópolis', 'Rio Tavares': 'Florianópolis',
  'Armação': 'Florianópolis', 'Morro das Pedras': 'Florianópolis', 'Tapera': 'Florianópolis',
  'Ribeirão da Ilha': 'Florianópolis', 'Pântano do Sul': 'Florianópolis',
  'Lagoa da Conceição': 'Florianópolis', 'Barra da Lagoa': 'Florianópolis', 'Joaquina': 'Florianópolis',
  'Centro': 'Florianópolis', 'Trindade': 'Florianópolis', 'Itacorubi': 'Florianópolis',
  'Córrego Grande': 'Florianópolis', 'Santa Mônica': 'Florianópolis', 'Pantanal': 'Florianópolis',
  'Agronômica': 'Florianópolis', 'Saco dos Limões': 'Florianópolis',
  'Coqueiros': 'Florianópolis', 'Estreito': 'Florianópolis', 'Capoeiras': 'Florianópolis',
  'Kobrasol (São José)': 'São José', 'Campinas (São José)': 'São José', 'Barreiros (São José)': 'São José',
  'Pedra Branca (Palhoça)': 'Palhoça', 'Centro (Palhoça)': 'Palhoça', 'Biguaçu': 'Biguaçu'
};

// Registra qual bairro/cidade foi filtrado (visível apenas no painel Admin).
function registrarFiltroAcesso(bairro, tipo, busca) {
  if (!window.db || !window.db.recordVisit) return;
  const selecionado = bairro && bairro !== 'todos' ? bairro : '';
  window.db.recordVisit('index', {
    event: 'filtro',
    viewNeighborhood: selecionado,
    viewCity: selecionado ? (BAIRRO_CIDADE[selecionado] || '') : '',
    rentalType: tipo,
    search: busca
  });
}

// Inicialização da página
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Inicializa DB e carrega anúncios ativos (suporta páginas SEO por bairro e ?bairro= / ?tipo=)
    await window.db.seedIfEmpty();
    const seoBairro = document.body ? document.body.dataset.seoBairro : '';
    const urlParams = new URLSearchParams(window.location.search);
    const paramBairro = urlParams.get('bairro');
    const paramTipo = urlParams.get('tipo');

    const initialFilters = {};
    if (seoBairro) {
      initialFilters.neighborhood = seoBairro;
    } else {
      if (paramBairro && document.getElementById('filtro-bairro')) {
        document.getElementById('filtro-bairro').value = paramBairro;
        initialFilters.neighborhood = paramBairro;
      }
      if (paramTipo && document.getElementById('filtro-tipo')) {
        document.getElementById('filtro-tipo').value = paramTipo;
        initialFilters.rentalType = paramTipo;
      }
    }
    await carregarImoveis(initialFilters);

    // Registra o acesso (IP não é armazenado; admin logado não é contabilizado)
    window.db.recordVisit('index');

    // Aviso discreto de privacidade LGPD
    try {
      if (localStorage.getItem('ilhalar_lgpd_notice_ok') !== 'true') {
        const banner = document.getElementById('lgpd-banner');
        if (banner) banner.style.display = 'flex';
      }
    } catch (e) {}

    // Mostra botão Gerenciar apenas se o administrador estiver logado
    if (window.db && window.db.isReady) {
      window.db.isReady.then(async (fb) => {
        if (!fb) return;
        const user = await fb.waitForAuthInit();
        if (user && (await fb.isAdminUser(user))) {
          const navAdm = document.getElementById('nav-admin-link');
          const footAdm = document.getElementById('footer-admin-link');
          if (navAdm) navAdm.style.display = 'inline-flex';
          if (footAdm) footAdm.style.display = 'inline';
        }
      });
    }

    // Ativa busca ao pressionar Enter no input
    const filtroBuscaEl = document.getElementById('filtro-busca');
    if (filtroBuscaEl) {
      filtroBuscaEl.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') aplicarFiltros();
      });
    }

    // Filtros reativos
    const filtroTipoEl = document.getElementById('filtro-tipo');
    if (filtroTipoEl) filtroTipoEl.addEventListener('change', aplicarFiltros);
    const filtroBairroEl = document.getElementById('filtro-bairro');
    if (filtroBairroEl) filtroBairroEl.addEventListener('change', aplicarFiltros);
    const filtroQuartosEl = document.getElementById('filtro-quartos');
    if (filtroQuartosEl) filtroQuartosEl.addEventListener('change', aplicarFiltros);
    const filtroPreco = document.getElementById('filtro-preco');
    if (filtroPreco) filtroPreco.addEventListener('change', aplicarFiltros);
    const filtroOrdenacao = document.getElementById('filtro-ordenacao');
    if (filtroOrdenacao) filtroOrdenacao.addEventListener('change', aplicarFiltros);

    // Abre imóvel automaticamente se vier via link compartilhado (?imovel=ID)
    try {
      const imovelId = new URLSearchParams(window.location.search).get('imovel');
      if (imovelId) {
        abrirModal(imovelId);
      }
    } catch (e) {}

  } catch (error) {
    console.error("Erro ao inicializar:", error);
  }
});

// Carrega imóveis do Firestore/cache e aplica ordenação + paginação
async function carregarImoveis(filtros = {}) {
  const grid = document.getElementById('grid-imoveis');
  const contador = document.getElementById('contador-resultados');
  const emptyState = document.getElementById('empty-state');
  const loadMoreWrap = document.getElementById('load-more-wrap');

  allProperties = await window.db.getProperties(filtros);

  const ordenacaoEl = document.getElementById('filtro-ordenacao');
  const ordenacao = ordenacaoEl ? ordenacaoEl.value : 'recentes';
  if (ordenacao === 'menor-preco') {
    allProperties.sort((a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0));
  } else if (ordenacao === 'maior-preco') {
    allProperties.sort((a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0));
  }

  visibleCount = PAGE_SIZE;
  contador.innerText = `${allProperties.length} ${allProperties.length === 1 ? 'imóvel disponível' : 'imóveis disponíveis'} em Florianópolis e Região`;

  if (allProperties.length === 0) {
    grid.innerHTML = '';
    emptyState.style.display = 'block';
    if (loadMoreWrap) loadMoreWrap.style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';
  renderizarPaginaAtual();
}

function renderizarPaginaAtual() {
  const grid = document.getElementById('grid-imoveis');
  const loadMoreWrap = document.getElementById('load-more-wrap');
  const visiveis = allProperties.slice(0, visibleCount);
  grid.innerHTML = visiveis.map(prop => renderCard(prop)).join('');
  if (loadMoreWrap) {
    loadMoreWrap.style.display = allProperties.length > visibleCount ? 'block' : 'none';
  }
}

function carregarMaisImoveis() {
  visibleCount += PAGE_SIZE;
  renderizarPaginaAtual();
}

// Renderiza o card individual de cada imóvel
function renderCard(prop) {
  const fotoPrincipal = safeImageUrl((prop.photos && prop.photos.length > 0) ? prop.photos[0] : '');
  const isTemporada = prop.rentalType === 'temporada';
  const badgeClass = isTemporada ? 'badge-temporada' : 'badge-anual';
  const badgeText = isTemporada ? 'Temporada' : 'Aluguel Anual';
  const periodText = isTemporada ? '/diária' : '/mês';
  const safeId = escapeHtml(prop.id);
  const safeTitle = escapeHtml(prop.title);
  const safeNeighborhood = escapeHtml(prop.neighborhood);
  const safeCity = escapeHtml(prop.city);
  const phoneDigits = String(prop.advertiserPhone || '').replace(/\D/g, '');

  // Mensagem pré-formatada para o WhatsApp
  const msgWhatsApp = encodeURIComponent(
    `Olá! Vi o anúncio no Ilha Lar Floripa: "${prop.title}" (${prop.neighborhood}, ${prop.city}) no valor de R$ ${prop.price}${periodText}. Ainda está disponível? Gostaria de mais informações!`
  );
  const linkWhatsApp = `https://wa.me/55${phoneDigits}?text=${msgWhatsApp}`;

  // Amenities resumidas
  const amenitiesPills = (prop.amenities || []).slice(0, 3).map(a => `<span class="amenity-pill">${escapeHtml(a)}</span>`).join('');

  const isAlugada = prop.status === 'alugado';

  return `
    <div class="property-card${isAlugada ? ' is-rented' : ''}">
      <div class="card-image-wrap" onclick="abrirModal('${safeId}')" style="cursor: pointer;">
        <img src="${fotoPrincipal}" alt="${safeTitle}" class="card-image" loading="lazy">
        ${isAlugada ? '<div class="rented-ribbon">ALUGADA</div>' : ''}
        <span class="card-badge-type ${badgeClass}">${badgeText}</span>
        <span class="card-badge-direct">${prop.videoUrl ? '🎬 Com Vídeo • ' : ''}Direto c/ ${prop.advertiserType === 'proprietario' ? 'Proprietário' : 'Anunciante'}</span>
        <div class="card-price-tag">
          R$ ${parseFloat(prop.price).toLocaleString('pt-BR')} <span>${periodText}</span>
        </div>
      </div>

      <div class="card-body">
        <div class="card-location">
          📍 ${safeNeighborhood}, ${safeCity}
        </div>
        <h4 class="card-title" onclick="abrirModal('${safeId}')" style="cursor: pointer;">
          ${safeTitle}
        </h4>

        <div class="card-features">
          <div class="card-feature-item" title="Dormitórios">
            🛏️ <strong>${parseInt(prop.bedrooms, 10) || 0}</strong> ${prop.bedrooms === 1 ? 'quarto' : 'quartos'}
          </div>
          <div class="card-feature-item" title="Banheiros">
            🚿 <strong>${parseInt(prop.bathrooms, 10) || 0}</strong> ${prop.bathrooms === 1 ? 'banheiro' : 'banheiros'}
          </div>
          <div class="card-feature-item" title="Vagas">
            🚗 <strong>${parseInt(prop.garageSpots, 10) || 0}</strong> ${prop.garageSpots === 1 ? 'vaga' : 'vagas'}
          </div>
          ${isTemporada ? `
            <div class="card-feature-item" title="Máx. Hóspedes">
              👥 <strong>${parseInt(prop.maxGuests, 10) || 1}</strong> pessoas
            </div>
          ` : ''}
        </div>

        <div class="card-amenities">
          ${amenitiesPills}
        </div>

        <div class="card-footer">
          <button type="button" class="btn btn-outline btn-sm" onclick="abrirModal('${safeId}')" style="flex: 1;">
            Ver Detalhes
          </button>
          ${isAlugada
            ? '<span class="btn btn-sm" style="background: #fee2e2; color: #991b1b; cursor: default;">🏷️ Alugada</span>'
            : `<a href="${linkWhatsApp}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp" title="Falar no WhatsApp"><span>💬 WhatsApp</span></a>`}
        </div>
      </div>
    </div>
  `;
}

// Aplica filtros combinados da barra de pesquisa
function aplicarFiltros() {
  const busca = document.getElementById('filtro-busca').value;
  const tipo = document.getElementById('filtro-tipo').value;
  const bairro = document.getElementById('filtro-bairro').value;
  const quartos = document.getElementById('filtro-quartos').value;
  const precoEl = document.getElementById('filtro-preco');
  const maxPrice = precoEl ? precoEl.value : '0';

  carregarImoveis({
    search: busca,
    rentalType: tipo,
    neighborhood: bairro,
    bedrooms: quartos,
    maxPrice,
    acceptsPets: onlyPetsFilter
  });

  registrarFiltroAcesso(bairro, tipo, busca);
}

// Chips de filtro rápido
function aplicarFiltroRapido(btn, modo, valor) {
  document.querySelectorAll('.quick-chip').forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');

  document.getElementById('filtro-busca').value = '';
  document.getElementById('filtro-tipo').value = modo === 'tipo' ? valor : 'todos';
  document.getElementById('filtro-bairro').value = modo === 'bairro' ? valor : 'todos';
  document.getElementById('filtro-quartos').value = '0';
  const precoEl = document.getElementById('filtro-preco');
  if (precoEl) precoEl.value = '0';
  onlyPetsFilter = modo === 'pet';

  aplicarFiltros();
}

// Limpa filtros
function limparFiltros() {
  document.getElementById('filtro-busca').value = '';
  document.getElementById('filtro-tipo').value = 'todos';
  document.getElementById('filtro-bairro').value = 'todos';
  document.getElementById('filtro-quartos').value = '0';
  const precoEl = document.getElementById('filtro-preco');
  if (precoEl) precoEl.value = '0';
  const ordEl = document.getElementById('filtro-ordenacao');
  if (ordEl) ordEl.value = 'recentes';
  onlyPetsFilter = false;

  document.querySelectorAll('.quick-chip').forEach(c => {
    c.classList.toggle('active', c.dataset.quick === 'todos');
  });

  carregarImoveis();
}

// Envia alerta de interesse em imóveis (WhatsApp + LGPD)
async function enviarAlertaImovel(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-enviar-alerta');
  const feedback = document.getElementById('alerta-feedback');
  const nome = document.getElementById('alerta-nome').value.trim();
  const whatsapp = document.getElementById('alerta-whatsapp').value.replace(/\D/g, '');
  const bairro = document.getElementById('alerta-bairro').value;
  const tipo = document.getElementById('alerta-tipo').value;
  const lgpd = document.getElementById('alerta-lgpd').checked;

  if (whatsapp.length < 10) {
    alert('Informe um número de WhatsApp válido com DDD.');
    return;
  }
  if (!lgpd) {
    alert('É necessário concordar com a Política de Privacidade (LGPD).');
    return;
  }

  btn.disabled = true;
  const textoOrig = btn.innerHTML;
  btn.innerHTML = 'Salvando...';

  try {
    await window.db.savePropertyAlert({
      name: nome,
      whatsapp,
      neighborhood: bairro,
      rentalType: tipo,
      lgpdConsent: true
    });
    document.getElementById('form-alerta-imovel').reset();
    feedback.style.display = 'block';
    feedback.innerText = '✅ Alerta cadastrado! Quando surgir um imóvel compatível, nossa equipe avisará no seu WhatsApp.';
  } catch (err) {
    console.error('Erro ao salvar alerta:', err);
    alert('Não foi possível cadastrar o alerta agora. Tente novamente em instantes.');
  } finally {
    btn.disabled = false;
    btn.innerHTML = textoOrig;
  }
}

// Abre modal de detalhes completos do imóvel
async function abrirModal(id) {
  const prop = await window.db.getPropertyById(id);
  if (!prop) return;

  // Registra qual imóvel/bairro/cidade foi visualizado (somente Admin vê).
  window.db.recordVisit('index', {
    event: 'imovel',
    propertyId: prop.id,
    viewCity: prop.city,
    viewNeighborhood: prop.neighborhood
  });

  const modal = document.getElementById('modal-detalhes');
  const modalTitulo = document.getElementById('modal-titulo');
  const modalCorpo = document.getElementById('modal-corpo');

  modalTitulo.innerText = prop.title;

  try {
    history.replaceState(null, '', `?imovel=${encodeURIComponent(prop.id)}`);
  } catch (e) {}

  const isTemporada = prop.rentalType === 'temporada';
  const periodText = isTemporada ? '/diária' : '/mês';
  const phoneDigits = String(prop.advertiserPhone || '').replace(/\D/g, '');
  const shareUrl = `${window.location.origin}${window.location.pathname}?imovel=${encodeURIComponent(prop.id)}`;
  const msgWhatsApp = encodeURIComponent(
    `Olá! Vi o anúncio no Ilha Lar Floripa: "${prop.title}" (${prop.neighborhood}, ${prop.city}) no valor de R$ ${prop.price}${periodText}. Link: ${shareUrl} — Gostaria de agendar uma visita/saber mais!`
  );
  const linkWhatsApp = `https://wa.me/55${phoneDigits}?text=${msgWhatsApp}`;

  // Galeria de fotos
  const fotosHtml = (prop.photos || []).map((f, i) => `
    <div style="height: 220px; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
      <img src="${safeImageUrl(f)}" alt="Foto ${i+1}" loading="lazy" style="width: 100%; height: 100%; object-fit: cover;">
    </div>
  `).join('');

  // Comodidades
  const comodidadesHtml = (prop.amenities || []).map(a => `
    <span class="amenity-pill" style="font-size: 13px; padding: 6px 12px; background: var(--primary-light); color: var(--primary-hover);">✓ ${escapeHtml(a)}</span>
  `).join('');

  const videoHtml = prop.videoUrl && window.renderVideoHtml ? window.renderVideoHtml(prop.videoUrl) : '';

  modalCorpo.innerHTML = `
    ${prop.status === 'alugado' ? `
      <div style="background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 12px 16px; border-radius: 10px; font-weight: 700; font-size: 14px; margin-bottom: 16px; text-align: center;">
        🏷️ IMÓVEL ALUGADO — Este imóvel já foi locado pelo portal!
      </div>
    ` : ''}
    <!-- Galeria de Fotos -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin-bottom: 20px;">
      ${fotosHtml}
    </div>

    ${videoHtml ? `
      <div style="margin-bottom: 20px;">
        <h5 style="font-size: 14px; font-weight: 700; margin-bottom: 10px; color: #1e293b;">🎬 Vídeo do Imóvel:</h5>
        ${videoHtml}
      </div>
    ` : ''}

    <!-- Preço e Localização -->
    <div style="background: #f8fafc; padding: 18px; border-radius: 10px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
      <div>
        <span style="font-size: 13px; color: #64748b; text-transform: uppercase; font-weight: 700;">${isTemporada ? 'Aluguel Temporada' : 'Aluguel Anual'}</span>
        <div style="font-size: 26px; font-weight: 800; color: var(--primary);">
          R$ ${parseFloat(prop.price).toLocaleString('pt-BR')} <span style="font-size: 14px; font-weight: 400; color: #64748b;">${periodText}</span>
        </div>
        ${prop.caucao ? `<div style="font-size: 12px; color: #475569; margin-top: 4px;"><strong>Garantia/Caução:</strong> ${escapeHtml(prop.caucao)}</div>` : ''}
        ${prop.incluso ? `<div style="font-size: 12px; color: #0284c7; margin-top: 2px;"><strong>Incluso:</strong> ${escapeHtml(prop.incluso)}</div>` : ''}
      </div>
      <div style="text-align: right;">
        <div style="font-weight: 700; color: #1e293b; font-size: 15px;">📍 ${escapeHtml(prop.neighborhood)}, ${escapeHtml(prop.city)}</div>
        <div style="font-size: 13px; color: #64748b;">${escapeHtml(prop.region)}</div>
        ${prop.address ? `<div style="font-size: 12px; color: #94a3b8; margin-top: 4px;">${escapeHtml(prop.address)}</div>` : ''}
      </div>
    </div>

    <!-- Estrutura do Imóvel -->
    <div style="display: flex; gap: 20px; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap;">
      <div>🛏️ <strong>${parseInt(prop.bedrooms, 10) || 0}</strong> Dormitórios</div>
      <div>🚿 <strong>${parseInt(prop.bathrooms, 10) || 0}</strong> Banheiros</div>
      <div>🚗 <strong>${parseInt(prop.garageSpots, 10) || 0}</strong> Vagas de Garagem</div>
      ${isTemporada ? `<div>👥 <strong>${parseInt(prop.maxGuests, 10) || 1}</strong> Hóspedes Máximo</div>` : ''}
      <div>🛋️ Mobília: <strong>${prop.furnished === 'sim' ? 'Totalmente Mobiliado' : (prop.furnished === 'parcial' ? 'Semimobiliado' : 'Sem Mobília')}</strong></div>
    </div>

    <!-- Comodidades -->
    ${prop.amenities && prop.amenities.length > 0 ? `
      <div style="margin-bottom: 20px;">
        <h5 style="font-size: 14px; font-weight: 700; margin-bottom: 10px; color: #1e293b;">Diferenciais do Imóvel:</h5>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${comodidadesHtml}
        </div>
      </div>
    ` : ''}

    <!-- Descrição -->
    <div style="margin-bottom: 24px;">
      <h5 style="font-size: 14px; font-weight: 700; margin-bottom: 8px; color: #1e293b;">Sobre o Imóvel:</h5>
      <p style="font-size: 14px; color: #334155; white-space: pre-line; line-height: 1.6;">
        ${escapeHtml(prop.description || 'Nenhuma descrição detalhada informada.')}
      </p>
    </div>

    <!-- Contato com o Anunciante -->
    <div style="background: var(--primary-light); padding: 20px; border-radius: 10px; border: 1px solid #bfdbfe; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
      <div>
        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: var(--primary);">Contato do Anunciante</div>
        <div style="font-size: 18px; font-weight: 800; color: #0f172a;">${escapeHtml(prop.advertiserName)} (${prop.advertiserType === 'proprietario' ? 'Direto com Proprietário' : 'Anunciante'})</div>
        <div style="font-size: 14px; color: #475569;">WhatsApp: ${escapeHtml(prop.advertiserPhone)}</div>
      </div>
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <button type="button" class="btn btn-outline" onclick="copiarLinkImovel('${escapeHtml(prop.id)}', this)" style="background: white;">
          🔗 Copiar Link
        </button>
        <a href="${linkWhatsApp}" target="_blank" rel="noopener noreferrer" class="btn btn-success" style="padding: 12px 24px; font-size: 15px;">
          💬 Conversar Agora no WhatsApp
        </a>
      </div>
    </div>
  `;

  modal.classList.add('active');
}

function copiarLinkImovel(id, btn) {
  const url = `${window.location.origin}${window.location.pathname}?imovel=${encodeURIComponent(id)}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      if (btn) {
        const orig = btn.innerHTML;
        btn.innerHTML = '✅ Link copiado!';
        setTimeout(() => { btn.innerHTML = orig; }, 2200);
      }
    }).catch(() => window.prompt('Copie o link do imóvel:', url));
  } else {
    window.prompt('Copie o link do imóvel:', url);
  }
}

// Fecha modal
function fecharModal(e) {
  const modal = document.getElementById('modal-detalhes');
  modal.classList.remove('active');
  try {
    if (window.location.search.includes('imovel=')) {
      history.replaceState(null, '', window.location.pathname);
    }
  } catch (err) {}
}

function aceitarAvisoLgpd() {
  try { localStorage.setItem('ilhalar_lgpd_notice_ok', 'true'); } catch (e) {}
  const banner = document.getElementById('lgpd-banner');
  if (banner) banner.style.display = 'none';
}
