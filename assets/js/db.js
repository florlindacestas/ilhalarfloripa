/**
 * Ilha Lar Floripa - Camada de Armazenamento Local (IndexedDB)
 * Armazena anúncios e fotos diretamente na máquina local, com suporte a backup e exportação.
 */

const DB_NAME = 'IlhaLarFloripaDB';
const DB_VERSION = 1;
const STORE_NAME = 'properties';

class IlhaLarStorage {
  constructor() {
    this.db = null;
    this.isReady = this.initDB();
  }

  // Inicializa o banco de dados IndexedDB
  initDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('rentalType', 'rentalType', { unique: false });
          store.createIndex('neighborhood', 'neighborhood', { unique: false });
          store.createIndex('city', 'city', { unique: false });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('Erro ao abrir o IndexedDB:', event.target.error);
        reject(event.target.error);
      };
    });
  }

  async getDB() {
    if (!this.db) {
      await this.isReady;
    }
    return this.db;
  }

  // Salva ou atualiza um imóvel
  async saveProperty(property) {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      if (!property.id) {
        property.id = 'ilhalar_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
        property.createdAt = new Date().toISOString();
      }
      property.updatedAt = new Date().toISOString();
      if (!property.status) property.status = 'ativo';

      const request = store.put(property);
      request.onsuccess = () => resolve(property);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  // Busca todos os imóveis com filtros opcionais
  async getProperties(filters = {}) {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        let list = request.result || [];

        // Filtro por status (padrão: somente ativos, a não ser que allStatus seja true)
        if (!filters.allStatus) {
          list = list.filter(item => item.status === 'ativo');
        }

        // Filtro por tipo de locação (anual, temporada, todos)
        if (filters.rentalType && filters.rentalType !== 'todos') {
          list = list.filter(item => item.rentalType === filters.rentalType);
        }

        // Filtro por Cidade
        if (filters.city && filters.city !== 'todas') {
          list = list.filter(item => item.city === filters.city);
        }

        // Filtro por Bairro
        if (filters.neighborhood && filters.neighborhood !== 'todos') {
          list = list.filter(item => item.neighborhood.toLowerCase() === filters.neighborhood.toLowerCase());
        }

        // Filtro por Região de Floripa
        if (filters.region && filters.region !== 'todas') {
          list = list.filter(item => item.region === filters.region);
        }

        // Filtro por Dormitórios mínimos
        if (filters.bedrooms && parseInt(filters.bedrooms) > 0) {
          list = list.filter(item => parseInt(item.bedrooms) >= parseInt(filters.bedrooms));
        }

        // Filtro por Preço Máximo
        if (filters.maxPrice && parseFloat(filters.maxPrice) > 0) {
          list = list.filter(item => parseFloat(item.price) <= parseFloat(filters.maxPrice));
        }

        // Filtro por busca textual (título, descrição, bairro, rua)
        if (filters.search && filters.search.trim() !== '') {
          const q = filters.search.trim().toLowerCase();
          list = list.filter(item => 
            (item.title && item.title.toLowerCase().includes(q)) ||
            (item.neighborhood && item.neighborhood.toLowerCase().includes(q)) ||
            (item.description && item.description.toLowerCase().includes(q)) ||
            (item.address && item.address.toLowerCase().includes(q))
          );
        }

        // Ordenar do mais recente para o mais antigo
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        resolve(list);
      };

      request.onerror = (e) => reject(e.target.error);
    });
  }

  // Busca um imóvel específico pelo ID
  async getPropertyById(id) {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  // Deleta um imóvel
  async deleteProperty(id) {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve(true);
      request.onerror = (e) => reject(e.target.error);
    });
  }

  // Alterna o status entre 'ativo' e 'pausado'
  async togglePropertyStatus(id) {
    const prop = await this.getPropertyById(id);
    if (!prop) return null;
    prop.status = prop.status === 'ativo' ? 'pausado' : 'ativo';
    return await this.saveProperty(prop);
  }

  // Exporta todos os anúncios salvos localmente em formato JSON para backup
  async exportData() {
    const properties = await this.getProperties({ allStatus: true });
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(properties, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadAnchor.setAttribute("download", `backup_ilhalarfloripa_${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  // Importa dados a partir de um arquivo JSON
  async importData(jsonContent) {
    try {
      const items = JSON.parse(jsonContent);
      if (!Array.isArray(items)) throw new Error("O arquivo importado não é uma lista válida de anúncios.");
      for (const item of items) {
        await this.saveProperty(item);
      }
      return items.length;
    } catch (err) {
      console.error("Erro na importação de dados:", err);
      throw err;
    }
  }

  // Popula com os 2 anúncios oficiais reais (substituindo eventuais demos antigos)
  async seedIfEmpty() {
    const all = await this.getProperties({ allStatus: true });
    let alreadyMigrated = false;
    try { alreadyMigrated = localStorage.getItem('ilhalar_official_ads_v1') === 'true'; } catch (e) {}

    const hasOldDemo = all.some(p => (p.photos || []).some(u => typeof u === 'string' && u.includes('unsplash.com')));

    if (all.length > 0 && alreadyMigrated && !hasOldDemo) return;

    // Remove placeholders antigos do Unsplash caso existam
    for (const item of all) {
      if ((item.photos || []).some(u => typeof u === 'string' && u.includes('unsplash.com'))) {
        await this.deleteProperty(item.id);
      }
    }

    const oficial1 = {
      id: "ilhalar_real_dpietra",
      title: "Condomínio D'Pietra - Apartamento Temporada (2º Andar)",
      rentalType: "temporada",
      price: 700,
      period: "diaria",
      caucao: "Direto com proprietário • 100% sem intermediários",
      incluso: "Pacotes especiais para feriados e estadias longas",
      city: "Florianópolis",
      region: "Norte da Ilha",
      neighborhood: "Ingleses",
      address: "Ingleses do Rio Vermelho • Florianópolis/SC",
      bedrooms: 2,
      bathrooms: 2,
      garageSpots: 1,
      maxGuests: 6,
      furnished: "sim",
      amenities: [
        "2 Ares-condicionados",
        "Sacada com Churrasqueira",
        "Garagem Eletrônica",
        "2 Camas de Casal + 1 Beliche",
        "2º Andar",
        "Mobiliado Completo"
      ],
      description: "Aluguel de temporada direto com o proprietário (100% sem intermediários) no Condomínio D'Pietra, nos Ingleses do Rio Vermelho. Apartamento no 2º andar para até 6 pessoas, equipado com 2 camas de casal + 1 beliche, 2 ares-condicionados, 2 banheiros, sacada privativa com churrasqueira e garagem eletrônica. Pacotes especiais para feriados e estadias longas!",
      advertiserName: "Proprietário (Ilha Lar)",
      advertiserPhone: "48984320989",
      advertiserType: "proprietario",
      status: "ativo",
      createdAt: "2026-12-01T09:00:00.000Z",
      photos: [
        "assets/images/anuncios/dpietra-1-sacada.jpg",
        "assets/images/anuncios/dpietra-2-fachada.jpg",
        "assets/images/anuncios/dpietra-3-quarto-casal.jpg",
        "assets/images/anuncios/dpietra-4-quarto-beliche.jpg"
      ]
    };

    const oficial2 = {
      id: "ilhalar_real_casa_ingleses",
      title: "Casa em Ingleses com Piscina e Churrasqueira",
      rentalType: "temporada",
      price: 1200,
      period: "diaria",
      caucao: "Direto com proprietário",
      incluso: "Piscina e área de churrasqueira privativas",
      city: "Florianópolis",
      region: "Norte da Ilha",
      neighborhood: "Ingleses",
      address: "Servidão Antônio dos Santos Lisboa, 320 - Ingleses",
      bedrooms: 2,
      bathrooms: 1,
      garageSpots: 1,
      maxGuests: 6,
      furnished: "sim",
      amenities: [
        "Piscina",
        "Churrasqueira",
        "Mobiliado Completo",
        "Direto com Proprietário"
      ],
      description: "Aluguel de temporada direto com o proprietário na Praia dos Ingleses, Florianópolis/SC (Servidão Antônio dos Santos Lisboa, 320). Casa ampla e moderna para até 6 pessoas, com 2 quartos, sala aconchegante com painel de TV em LED, banheiro com box e área externa com piscina iluminada e churrasqueira. Diária R$ 1.200 por noite.",
      advertiserName: "Proprietário (Ilha Lar)",
      advertiserPhone: "48984320989",
      advertiserType: "proprietario",
      status: "ativo",
      createdAt: "2026-12-01T09:01:00.000Z",
      photos: [
        "assets/images/anuncios/casa-ingleses-1-piscina.jpg",
        "assets/images/anuncios/casa-ingleses-2-sala.jpg",
        "assets/images/anuncios/casa-ingleses-3-tv.jpg",
        "assets/images/anuncios/casa-ingleses-4-banheiro.jpg"
      ]
    };

    await this.saveProperty(oficial1);
    await this.saveProperty(oficial2);
    try { localStorage.setItem('ilhalar_official_ads_v1', 'true'); } catch (e) {}
  }
}

// Instância global para ser utilizada em toda a aplicação
window.db = new IlhaLarStorage();
