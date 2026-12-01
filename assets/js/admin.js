/**
 * Ilha Lar Floripa - Lógica do Painel de Gerenciamento e Backup
 */

document.addEventListener('DOMContentLoaded', async () => {
  await window.db.seedIfEmpty();
  await carregarTabela();
});

// Carrega os anúncios na tabela do painel
async function carregarTabela() {
  const tbody = document.getElementById('tabela-anuncios');
  const all = await window.db.getProperties({ allStatus: true });

  // Atualiza métricas
  const ativos = all.filter(p => p.status === 'ativo').length;
  const temporadas = all.filter(p => p.rentalType === 'temporada').length;
  const anuais = all.filter(p => p.rentalType === 'anual').length;

  document.getElementById('stat-total').innerText = all.length;
  document.getElementById('stat-ativos').innerText = ativos;
  document.getElementById('stat-temporada').innerText = temporadas;
  document.getElementById('stat-anual').innerText = anuais;

  if (all.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="padding: 30px; text-align: center; color: var(--gray-600);">
          Nenhum anúncio armazenado nesta máquina. <a href="anunciar.html" style="color: var(--primary); font-weight: 600;">Clique aqui para cadastrar o primeiro!</a>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = all.map(prop => {
    const isAtivo = prop.status === 'ativo';
    const statusBadge = isAtivo 
      ? '<span style="background: var(--secondary-light); color: var(--secondary); padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;">Ativo</span>'
      : '<span style="background: var(--gray-200); color: var(--gray-600); padding: 3px 8px; border-radius: 12px; font-weight: 700; font-size: 11px;">Pausado</span>';

    const foto = (prop.photos && prop.photos.length > 0) ? prop.photos[0] : 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800';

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
            <button class="btn btn-outline btn-sm" onclick="alternarStatus('${prop.id}')" title="${isAtivo ? 'Pausar anúncio na vitrine' : 'Ativar anúncio'}">
              ${isAtivo ? '⏸️ Pausar' : '▶️ Ativar'}
            </button>
            <button class="btn btn-outline btn-sm" style="color: #dc2626; border-color: #fca5a5;" onclick="excluirAnuncio('${prop.id}')" title="Excluir permanentemente da máquina">
              🗑️ Excluir
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Alterna status do imóvel (Ativo / Pausado)
async function alternarStatus(id) {
  await window.db.togglePropertyStatus(id);
  await carregarTabela();
}

// Exclui anúncio com confirmação
async function excluirAnuncio(id) {
  if (confirm("Tem certeza que deseja excluir este anúncio desta máquina permanentemente?")) {
    await window.db.deleteProperty(id);
    await carregarTabela();
  }
}

// Exporta arquivo JSON de backup
async function exportarBackup() {
  await window.db.exportData();
}

// Importa arquivo JSON de backup
async function importarBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const total = await window.db.importData(e.target.result);
      alert(`✅ Sucesso! ${total} anúncio(s) foram importados e restaurados nesta máquina.`);
      await carregarTabela();
    } catch (err) {
      alert("❌ Erro ao importar: o arquivo selecionado não contém um formato JSON válido.");
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// Copia a Constituição e Premissas do Projeto para colar em qualquer outra IA
const CONSTITUICAO_PROMPT_TEXT = `Você é o desenvolvedor líder do projeto "Ilha Lar Floripa" (domínios registrados: ilhalarfloripa.com e ilhalarfloripa.com.br | diretório local: C:\\Users\\Admin\\ilhalar).

OBJETIVO DO PROJETO:
Portal web gratuito de anúncios de aluguéis de imóveis para Florianópolis e Região Metropolitana (São José, Palhoça e Biguaçu), cobrindo Aluguel Anual e Aluguel Temporada.

PREMISSAS INVIOLÁVEIS:
1. Anúncio 100% gratuito e sem burocracia, focado em contato direto com o anunciante/proprietário via WhatsApp (wa.me/55...).
2. Armazenamento imediato nesta máquina local via IndexedDB (assets/js/db.js - banco IlhaLarFloripaDB), sem exigir servidor pago inicialmente. A camada db.js é modular para futura migração para nuvem (Supabase/Firebase/API REST) quando o domínio ilhalarfloripa.com for ativado.
3. Identidade visual oficial da marca (verde ilha #1a6b62, laranja sol #eb693c, grafite #0f172a) com logomarca oficial em assets/images/logo-horizontal.png, logo.png e favicon logo-icon.png.
4. Upload de múltiplas fotos com compressão automática via Canvas HTML5 antes de salvar localmente.
5. Escopo geográfico nativo: Norte, Sul, Leste, Centro e Continente de Florianópolis + São José, Palhoça e Biguaçu.

ARQUITETURA ATUAL DOS ARQUIVOS:
- index.html + assets/js/app.js: Vitrine pública com busca, filtros por bairro/tipo/quartos, modal de detalhes e botão direto do WhatsApp.
- anunciar.html + assets/js/anunciar.js: Formulário completo de postagem gratuita e compressão de fotos.
- admin.html + assets/js/admin.js: Painel local para pausar/ativar anúncios, excluir e exportar/importar backup em JSON.
- assets/js/db.js: Camada de persistência IndexedDB (campos: id, title, rentalType, price, period, caucao, incluso, city, region, neighborhood, address, bedrooms, bathrooms, garageSpots, maxGuests, furnished, amenities, description, photos, advertiserName, advertiserType, advertiserPhone, status, createdAt, updatedAt).
- assets/css/style.css: Estilização responsiva mobile-first.
- CONSTITUICAO_PROJETO.md: Especificação completa e roadmap.

Mantenha o código limpo, modular, sem dependências externas desnecessárias e respeite estritamente estas premissas em qualquer nova alteração ou recurso.`;

async function copiarConstituicaoIA() {
  const btn = document.getElementById('btn-copiar-constituicao');
  try {
    await navigator.clipboard.writeText(CONSTITUICAO_PROMPT_TEXT);
    const originalText = btn.innerText;
    btn.innerText = '✅ Copiado para a área de transferência!';
    setTimeout(() => { btn.innerText = originalText; }, 2500);
  } catch (err) {
    // Fallback se clipboard API não estiver disponível em file://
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
