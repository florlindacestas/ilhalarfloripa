/**
 * Ilha Lar Floripa - Lógica da Vitrine Principal
 */

let allProperties = [];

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
    // Inicializa DB e carrega anúncios ativos
    await window.db.seedIfEmpty();
    await carregarImoveis();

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
    document.getElementById('filtro-busca').addEventListener('keyup', (e) => {
      if (e.key === 'Enter') aplicarFiltros();
    });

    // Filtros reativos
    document.getElementById('filtro-tipo').addEventListener('change', aplicarFiltros);
    document.getElementById('filtro-bairro').addEventListener('change', aplicarFiltros);
    document.getElementById('filtro-quartos').addEventListener('change', aplicarFiltros);

  } catch (error) {
    console.error("Erro ao inicializar:", error);
  }
});

// Carrega imóveis do IndexedDB
async function carregarImoveis(filtros = {}) {
  const grid = document.getElementById('grid-imoveis');
  const contador = document.getElementById('contador-resultados');
  const emptyState = document.getElementById('empty-state');

  allProperties = await window.db.getProperties(filtros);

  contador.innerText = `${allProperties.length} ${allProperties.length === 1 ? 'imóvel disponível' : 'imóveis disponíveis'} em Florianópolis e Região`;

  if (allProperties.length === 0) {
    grid.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';
  grid.innerHTML = allProperties.map(prop => renderCard(prop)).join('');
}

// Renderiza o card individual de cada imóvel
function renderCard(prop) {
  const fotoPrincipal = (prop.photos && prop.photos.length > 0) ? prop.photos[0] : 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800';
  const isTemporada = prop.rentalType === 'temporada';
  const badgeClass = isTemporada ? 'badge-temporada' : 'badge-anual';
  const badgeText = isTemporada ? 'Temporada' : 'Aluguel Anual';
  const periodText = isTemporada ? '/diária' : '/mês';

  // Mensagem pré-formatada para o WhatsApp
  const msgWhatsApp = encodeURIComponent(
    `Olá! Vi o anúncio no Ilha Lar Floripa: "${prop.title}" (${prop.neighborhood}, ${prop.city}) no valor de R$ ${prop.price}${periodText}. Ainda está disponível? Gostaria de mais informações!`
  );
  const linkWhatsApp = `https://wa.me/55${prop.advertiserPhone}?text=${msgWhatsApp}`;

  // Amenities resumidas
  const amenitiesPills = (prop.amenities || []).slice(0, 3).map(a => `<span class="amenity-pill">${a}</span>`).join('');

  return `
    <div class="property-card">
      <div class="card-image-wrap" onclick="abrirModal('${prop.id}')" style="cursor: pointer;">
        <img src="${fotoPrincipal}" alt="${prop.title}" class="card-image" loading="lazy">
        <span class="card-badge-type ${badgeClass}">${badgeText}</span>
        <span class="card-badge-direct">${prop.videoUrl ? '🎬 Com Vídeo • ' : ''}Direto c/ ${prop.advertiserType === 'proprietario' ? 'Proprietário' : 'Anunciante'}</span>
        <div class="card-price-tag">
          R$ ${parseFloat(prop.price).toLocaleString('pt-BR')} <span>${periodText}</span>
        </div>
      </div>

      <div class="card-body">
        <div class="card-location">
          📍 ${prop.neighborhood}, ${prop.city}
        </div>
        <h4 class="card-title" onclick="abrirModal('${prop.id}')" style="cursor: pointer;">
          ${prop.title}
        </h4>

        <div class="card-features">
          <div class="card-feature-item" title="Dormitórios">
            🛏️ <strong>${prop.bedrooms}</strong> ${prop.bedrooms === 1 ? 'quarto' : 'quartos'}
          </div>
          <div class="card-feature-item" title="Banheiros">
            🚿 <strong>${prop.bathrooms}</strong> ${prop.bathrooms === 1 ? 'banheiro' : 'banheiros'}
          </div>
          <div class="card-feature-item" title="Vagas">
            🚗 <strong>${prop.garageSpots}</strong> ${prop.garageSpots === 1 ? 'vaga' : 'vagas'}
          </div>
          ${isTemporada ? `
            <div class="card-feature-item" title="Máx. Hóspedes">
              👥 <strong>${prop.maxGuests}</strong> pessoas
            </div>
          ` : ''}
        </div>

        <div class="card-amenities">
          ${amenitiesPills}
        </div>

        <div class="card-footer">
          <button type="button" class="btn btn-outline btn-sm" onclick="abrirModal('${prop.id}')" style="flex: 1;">
            Ver Detalhes
          </button>
          <a href="${linkWhatsApp}" target="_blank" class="btn-whatsapp" title="Falar no WhatsApp">
            <span>💬 WhatsApp</span>
          </a>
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

  carregarImoveis({
    search: busca,
    rentalType: tipo,
    neighborhood: bairro,
    bedrooms: quartos
  });

  registrarFiltroAcesso(bairro, tipo, busca);
}

// Limpa filtros
function limparFiltros() {
  document.getElementById('filtro-busca').value = '';
  document.getElementById('filtro-tipo').value = 'todos';
  document.getElementById('filtro-bairro').value = 'todos';
  document.getElementById('filtro-quartos').value = '0';
  carregarImoveis();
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

  const isTemporada = prop.rentalType === 'temporada';
  const periodText = isTemporada ? '/diária' : '/mês';
  const msgWhatsApp = encodeURIComponent(
    `Olá! Vi o anúncio no Ilha Lar Floripa: "${prop.title}" (${prop.neighborhood}, ${prop.city}) no valor de R$ ${prop.price}${periodText}. Gostaria de agendar uma visita/saber mais!`
  );
  const linkWhatsApp = `https://wa.me/55${prop.advertiserPhone}?text=${msgWhatsApp}`;

  // Galeria de fotos
  const fotosHtml = (prop.photos || []).map((f, i) => `
    <div style="height: 220px; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
      <img src="${f}" alt="Foto ${i+1}" style="width: 100%; height: 100%; object-fit: cover;">
    </div>
  `).join('');

  // Comodidades
  const comodidadesHtml = (prop.amenities || []).map(a => `
    <span class="amenity-pill" style="font-size: 13px; padding: 6px 12px; background: var(--primary-light); color: var(--primary-hover);">✓ ${a}</span>
  `).join('');

  const videoHtml = prop.videoUrl && window.renderVideoHtml ? window.renderVideoHtml(prop.videoUrl) : '';

  modalCorpo.innerHTML = `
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
        ${prop.caucao ? `<div style="font-size: 12px; color: #475569; margin-top: 4px;"><strong>Garantia/Caução:</strong> ${prop.caucao}</div>` : ''}
        ${prop.incluso ? `<div style="font-size: 12px; color: #059669; margin-top: 2px;"><strong>Incluso:</strong> ${prop.incluso}</div>` : ''}
      </div>
      <div style="text-align: right;">
        <div style="font-weight: 700; color: #1e293b; font-size: 15px;">📍 ${prop.neighborhood}, ${prop.city}</div>
        <div style="font-size: 13px; color: #64748b;">${prop.region}</div>
        ${prop.address ? `<div style="font-size: 12px; color: #94a3b8; margin-top: 4px;">${prop.address}</div>` : ''}
      </div>
    </div>

    <!-- Estrutura do Imóvel -->
    <div style="display: flex; gap: 20px; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap;">
      <div>🛏️ <strong>${prop.bedrooms}</strong> Dormitórios</div>
      <div>🚿 <strong>${prop.bathrooms}</strong> Banheiros</div>
      <div>🚗 <strong>${prop.garageSpots}</strong> Vagas de Garagem</div>
      ${isTemporada ? `<div>👥 <strong>${prop.maxGuests}</strong> Hóspedes Máximo</div>` : ''}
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
        ${prop.description || 'Nenhuma descrição detalhada informada.'}
      </p>
    </div>

    <!-- Contato com o Anunciante -->
    <div style="background: var(--primary-light); padding: 20px; border-radius: 10px; border: 1px solid #b7dfd7; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
      <div>
        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: var(--primary);">Contato do Anunciante</div>
        <div style="font-size: 18px; font-weight: 800; color: #0f172a;">${prop.advertiserName} (${prop.advertiserType === 'proprietario' ? 'Direto com Proprietário' : 'Anunciante'})</div>
        <div style="font-size: 14px; color: #475569;">WhatsApp: ${prop.advertiserPhone}</div>
      </div>
      <div>
        <a href="${linkWhatsApp}" target="_blank" class="btn btn-success" style="padding: 12px 24px; font-size: 15px;">
          💬 Conversar Agora no WhatsApp
        </a>
      </div>
    </div>
  `;

  modal.classList.add('active');
}

// Fecha modal
function fecharModal(e) {
  const modal = document.getElementById('modal-detalhes');
  modal.classList.remove('active');
}

function aceitarAvisoLgpd() {
  try { localStorage.setItem('ilhalar_lgpd_notice_ok', 'true'); } catch (e) {}
  const banner = document.getElementById('lgpd-banner');
  if (banner) banner.style.display = 'none';
}
