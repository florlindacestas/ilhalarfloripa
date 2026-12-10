/**
 * Ilha Lar Floripa - Camada de Dados na Nuvem (Cloud Firestore + Firebase Auth)
 * Mantém a mesma interface `window.db` para vitrine, postagem e painel administrativo,
 * com fallback local seguro para os 2 imóveis oficiais iniciais enquanto o admin não migra.
 */

const OFFICIAL_INITIAL_ADS = [
  {
    id: "ilhalar_real_dpietra",
    ownerUid: "seed_admin",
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
    updatedAt: "2026-12-01T09:00:00.000Z",
    photos: [
      "assets/images/anuncios/dpietra-1-sacada.jpg",
      "assets/images/anuncios/dpietra-2-fachada.jpg",
      "assets/images/anuncios/dpietra-3-quarto-casal.jpg",
      "assets/images/anuncios/dpietra-4-quarto-beliche.jpg"
    ]
  },
  {
    id: "ilhalar_real_casa_ingleses",
    ownerUid: "seed_admin",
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
    updatedAt: "2026-12-01T09:01:00.000Z",
    photos: [
      "assets/images/anuncios/casa-ingleses-1-piscina.jpg",
      "assets/images/anuncios/casa-ingleses-2-sala.jpg",
      "assets/images/anuncios/casa-ingleses-3-tv.jpg",
      "assets/images/anuncios/casa-ingleses-4-banheiro.jpg"
    ]
  }
];

// ============================================================================
// Privacidade dos acessos: nunca guardamos o IP bruto. Para ignorar um IP,
// guardamos somente o hash SHA-256 (comparável, sem expor o endereço).
// ============================================================================
function sha256Hex(input) {
  const utf8 = new TextEncoder().encode(String(input));
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

  const bitLen = utf8.length * 8;
  const total = Math.ceil((utf8.length + 9) / 64) * 64;
  const bytes = new Uint8Array(total);
  bytes.set(utf8);
  bytes[utf8.length] = 0x80;
  const view = new DataView(bytes.buffer);
  view.setUint32(total - 8, Math.floor(bitLen / 4294967296));
  view.setUint32(total - 4, bitLen >>> 0);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < total; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H = [
      (H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0,
      (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0
    ];
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}

function normalizeIp(rawIp) {
  return String(rawIp || '').trim().toLowerCase();
}

function hashIp(rawIp) {
  const ip = normalizeIp(rawIp);
  return ip ? 'sha256:' + sha256Hex(ip) : '';
}

function isValidIpFormat(rawIp) {
  const ip = normalizeIp(rawIp);
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
    return ip.split('.').every((octet) => Number(octet) <= 255);
  }
  return ip.includes(':') && /^[0-9a-f:]{2,45}$/i.test(ip);
}

function waitForFirebase(timeoutMs = 10000) {
  if (window.ilhalarFirebase) return Promise.resolve(window.ilhalarFirebase);
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (window.ilhalarFirebase) {
        clearInterval(timer);
        resolve(window.ilhalarFirebase);
      } else if (Date.now() - started > timeoutMs) {
        clearInterval(timer);
        reject(new Error("Firebase SDK não carregou a tempo."));
      }
    }, 30);
  });
}

function normalizePropertyPayload(property, currentUid) {
  const now = new Date().toISOString();
  const id = property.id || ("ilhalar_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8));
  const furnishedAllowed = ["sim", "parcial", "nao", "mobiliado", "semimobiliado", "sem_mobilia"];
  const furnishedVal = furnishedAllowed.includes(property.furnished) ? property.furnished : "sim";
  const advTypeAllowed = ["proprietario", "corretor", "imobiliaria"];
  const advType = advTypeAllowed.includes(property.advertiserType) ? property.advertiserType : "proprietario";
  const rentalType = property.rentalType === "anual" ? "anual" : "temporada";
  const period = property.period === "mes" ? "mes" : "diaria";

  const rawVideo = String(property.videoUrl || "").trim().slice(0, 500);
  const videoUrl = /^https?:\/\/.+/i.test(rawVideo) ? rawVideo : "";

  return {
    id: String(id).slice(0, 128),
    ownerUid: String(property.ownerUid || currentUid || "admin").slice(0, 128),
    title: String(property.title || "Imóvel em Florianópolis").trim().slice(0, 140),
    rentalType,
    price: Math.max(1, Number(property.price) || 1),
    period,
    caucao: String(property.caucao || "").trim().slice(0, 100),
    incluso: String(property.incluso || "").trim().slice(0, 200),
    city: String(property.city || "Florianópolis").trim().slice(0, 80),
    region: String(property.region || "Norte da Ilha").trim().slice(0, 80),
    neighborhood: String(property.neighborhood || "Centro").trim().slice(0, 80),
    address: String(property.address || "").trim().slice(0, 180),
    bedrooms: Math.min(20, Math.max(0, parseInt(property.bedrooms, 10) || 0)),
    bathrooms: Math.min(20, Math.max(0, parseInt(property.bathrooms, 10) || 0)),
    garageSpots: Math.min(20, Math.max(0, parseInt(property.garageSpots, 10) || 0)),
    maxGuests: Math.min(50, Math.max(0, parseInt(property.maxGuests, 10) || 0)),
    furnished: furnishedVal,
    amenities: (Array.isArray(property.amenities) ? property.amenities : [])
      .map((a) => String(a).trim().slice(0, 60))
      .filter((a) => a.length > 0)
      .slice(0, 20),
    description: String(property.description || "").trim().slice(0, 3000),
    photos: (Array.isArray(property.photos) ? property.photos : [])
      .map((p) => String(p).trim())
      .filter((p) => p.length > 0 && p.length <= 200000)
      .slice(0, 8),
    videoUrl,
    advertiserName: String(property.advertiserName || "Anunciante").trim().slice(0, 100),
    advertiserType: advType,
    advertiserPhone: String(property.advertiserPhone || "48984320989").replace(/\D/g, "").slice(0, 25) || "48984320989",
    status: ["ativo", "pausado", "alugado"].includes(property.status) ? property.status : "ativo",
    createdAt: String(property.createdAt || now).slice(0, 50),
    updatedAt: now.slice(0, 50)
  };
}

// Helper compartilhado para renderizar player/link seguro de vídeo (YouTube, Vimeo, MP4 ou link externo)
window.renderVideoHtml = function (rawUrl) {
  const url = String(rawUrl || "").trim();
  if (!/^https?:\/\/.+/i.test(url)) return "";

  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/);
  if (ytMatch) {
    return `<div style="position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; border-radius: 10px; background: #000;"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  if (vimeoMatch) {
    return `<div style="position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; border-radius: 10px; background: #000;"><iframe src="https://player.vimeo.com/video/${vimeoMatch[1]}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;" allowfullscreen></iframe></div>`;
  }

  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) {
    return `<video controls playsinline preload="metadata" style="width: 100%; max-height: 360px; border-radius: 10px; background: #000;" src="${url.replace(/"/g, '&quot;')}"></video>`;
  }

  return `<a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="display: inline-flex; align-items: center; gap: 8px;">▶️ Assistir Vídeo do Imóvel (Abrir Link)</a>`;
};

class IlhaLarStorage {
  constructor() {
    this.isReady = waitForFirebase().catch((e) => {
      console.warn("Firebase indisponível no carregamento:", e);
      return null;
    });
  }

  async seedIfEmpty() {
    // Na vitrine pública, o fallback já garante exibição caso a nuvem ainda esteja vazia.
    await this.isReady;
    return true;
  }

  async seedOfficialToCloud(adminUid) {
    const fb = await waitForFirebase();
    const existing = await this.getProperties({ allStatus: true });
    const existingIds = new Set(existing.map((p) => p.id));
    let count = 0;
    for (const item of OFFICIAL_INITIAL_ADS) {
      if (!existingIds.has(item.id)) {
        const payload = normalizePropertyPayload({ ...item, ownerUid: adminUid }, adminUid);
        await fb.setDoc(fb.doc(fb.firestore, "properties", item.id), payload);
        count++;
      }
    }
    return count;
  }

  async getUserProfile(uid) {
    if (!uid) return null;
    const fb = await waitForFirebase();
    const snap = await fb.getDoc(fb.doc(fb.firestore, "users", uid));
    return snap.exists() ? snap.data() : null;
  }

  async saveUserProfile(uid, profileData) {
    const fb = await waitForFirebase();
    const ref = fb.doc(fb.firestore, "users", uid);
    const existingSnap = await fb.getDoc(ref);
    const now = new Date().toISOString();
    const existing = existingSnap.exists() ? existingSnap.data() : null;

    const payload = {
      uid,
      fullName: String(profileData.fullName || "").trim().slice(0, 120),
      cpf: String(profileData.cpf || "").replace(/\D/g, "").slice(0, 11),
      email: String(profileData.email || "").trim().toLowerCase().slice(0, 150),
      authProvider: profileData.authProvider === "google" ? "google" : "password",
      lgpdConsent: profileData.lgpdConsent === true,
      lgpdConsentAt: existing && existing.lgpdConsentAt ? existing.lgpdConsentAt : (profileData.lgpdConsentAt || now),
      createdAt: existing && existing.createdAt ? existing.createdAt : now,
      updatedAt: now
    };

    await fb.setDoc(ref, payload);
    return payload;
  }

  async deleteMyAccountAndData() {
    const fb = await waitForFirebase();
    const user = fb.auth.currentUser;
    if (!user) throw new Error("Nenhum usuário autenticado.");

    // 1. Excluir todos os anúncios pertencentes ao usuário
    const myAds = await this.getProperties({ ownerUid: user.uid, allStatus: true });
    for (const ad of myAds) {
      if (ad.ownerUid === user.uid) {
        await fb.deleteDoc(fb.doc(fb.firestore, "properties", ad.id));
      }
    }

    // 2. Excluir perfil privado (CPF, nome, email)
    await fb.deleteDoc(fb.doc(fb.firestore, "users", user.uid));

    // 3. Excluir conta do Firebase Auth
    await fb.deleteUser(user);
    return true;
  }

  async listUsers() {
    const fb = await waitForFirebase();
    const snap = await fb.getDocs(fb.collection(fb.firestore, "users"));
    const users = [];
    snap.forEach((docSnap) => users.push(docSnap.data()));
    users.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return users;
  }

  async saveProperty(property) {
    const fb = await waitForFirebase();
    await fb.waitForAuthInit();
    const user = fb.auth.currentUser;
    if (!user) throw new Error("É necessário estar autenticado para salvar o anúncio.");

    const payload = normalizePropertyPayload(property, user.uid);
    const ref = fb.doc(fb.firestore, "properties", payload.id);
    await fb.setDoc(ref, payload);
    return payload;
  }

  async getProperties(filters = {}) {
    let list = [];
    try {
      const fb = await waitForFirebase();
      let snap;
      if (filters.allStatus) {
        snap = await fb.getDocs(fb.collection(fb.firestore, "properties"));
      } else if (filters.ownerUid) {
        const q = fb.query(fb.collection(fb.firestore, "properties"), fb.where("ownerUid", "==", filters.ownerUid));
        snap = await fb.getDocs(q);
      } else {
        const q = fb.query(fb.collection(fb.firestore, "properties"), fb.where("status", "in", ["ativo", "alugado"]));
        snap = await fb.getDocs(q);
      }
      snap.forEach((docSnap) => list.push(docSnap.data()));
    } catch (err) {
      console.warn("Falha ao consultar Firestore; usando vitrine inicial local:", err);
      list = [];
    }

    // Se a nuvem ainda não tiver nenhum anúncio publicado (antes do admin semear), mostra os 2 reais iniciais
    if (!filters.allStatus && !filters.ownerUid && list.length === 0) {
      list = OFFICIAL_INITIAL_ADS.map((item) => ({ ...item }));
    }

    if (!filters.allStatus && !filters.ownerUid) {
      list = list.filter((item) => item.status === "ativo" || item.status === "alugado");
    }
    if (filters.rentalType && filters.rentalType !== "todos") {
      list = list.filter((item) => item.rentalType === filters.rentalType);
    }
    if (filters.city && filters.city !== "todas") {
      list = list.filter((item) => item.city === filters.city);
    }
    if (filters.neighborhood && filters.neighborhood !== "todos") {
      list = list.filter((item) => (item.neighborhood || "").toLowerCase() === filters.neighborhood.toLowerCase());
    }
    if (filters.region && filters.region !== "todas") {
      list = list.filter((item) => item.region === filters.region);
    }
    if (filters.bedrooms && parseInt(filters.bedrooms, 10) > 0) {
      list = list.filter((item) => parseInt(item.bedrooms, 10) >= parseInt(filters.bedrooms, 10));
    }
    if (filters.maxPrice && parseFloat(filters.maxPrice) > 0) {
      list = list.filter((item) => parseFloat(item.price) <= parseFloat(filters.maxPrice));
    }
    if (filters.acceptsPets) {
      list = list.filter(
        (item) =>
          item.acceptsPets === true ||
          (Array.isArray(item.amenities) && item.amenities.some((a) => String(a).toLowerCase().includes("pet")))
      );
    }
    if (filters.search && filters.search.trim() !== "") {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          (item.title && item.title.toLowerCase().includes(q)) ||
          (item.neighborhood && item.neighborhood.toLowerCase().includes(q)) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.address && item.address.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return list;
  }

  async getPropertyById(id) {
    try {
      const fb = await waitForFirebase();
      const snap = await fb.getDoc(fb.doc(fb.firestore, "properties", id));
      if (snap.exists()) return snap.data();
    } catch (err) {
      console.warn("Erro ao buscar imóvel no Firestore:", err);
    }
    return OFFICIAL_INITIAL_ADS.find((p) => p.id === id) || null;
  }

  async deleteProperty(id) {
    const fb = await waitForFirebase();
    await fb.deleteDoc(fb.doc(fb.firestore, "properties", id));
    return true;
  }

  async togglePropertyStatus(id) {
    const fb = await waitForFirebase();
    const prop = await this.getPropertyById(id);
    if (!prop) return null;
    const nextStatus = prop.status === "ativo" ? "pausado" : "ativo";
    await fb.updateDoc(fb.doc(fb.firestore, "properties", id), {
      status: nextStatus,
      updatedAt: new Date().toISOString()
    });
    return { ...prop, status: nextStatus };
  }

  async setPropertyStatus(id, status) {
    const allowed = ["ativo", "pausado", "alugado"];
    const nextStatus = allowed.includes(status) ? status : "ativo";
    const fb = await waitForFirebase();
    await fb.updateDoc(fb.doc(fb.firestore, "properties", id), {
      status: nextStatus,
      updatedAt: new Date().toISOString()
    });
    return nextStatus;
  }

  async exportData() {
    const properties = await this.getProperties({ allStatus: true });
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(properties, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadAnchor.setAttribute("download", `backup_ilhalarfloripa_${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  async importData(jsonContent) {
    const items = JSON.parse(jsonContent);
    if (!Array.isArray(items)) throw new Error("O arquivo importado não é uma lista válida de anúncios.");
    for (const item of items) {
      await this.saveProperty(item);
    }
    return items.length;
  }

  // Registra um acesso ao site (página, imóvel, filtro ou login).
  // Privacidade: NUNCA armazena o IP bruto; se o admin cadastrar um IP
  // para não contar, guardamos/compomos apenas o hash SHA-256.
  // Segurança: acessos de administrador logado não são registrados.
  async recordVisit(pageName = "index", options = {}) {
    const allowedPages = ["index", "anunciar", "privacidade", "termos"];
    const allowedEvents = ["pagina", "imovel", "filtro", "login"];
    const page = allowedPages.includes(pageName) ? pageName : "index";
    const event = allowedEvents.includes(options.event) ? options.event : "pagina";

    try {
      const fb = await waitForFirebase();
      const user = options.user !== undefined ? options.user : (fb.auth.currentUser || (await fb.waitForAuthInit()));

      // O administrador nunca aparece na lista de acessos.
      if (user && (await fb.isAdminUser(user))) return { recorded: false, reason: "admin" };

      const gateKey =
        event === "pagina" ? "ilhalar_visit_" + page
          : event === "login" ? "ilhalar_login_" + (user ? user.uid : "anon")
            : event === "imovel" ? "ilhalar_prop_" + (options.propertyId || "x")
              : "ilhalar_filtro_" + [options.viewNeighborhood, options.rentalType, options.search]
                .map((v) => String(v || "")).join("|");

      if (!options.force) {
        try {
          if (sessionStorage.getItem(gateKey) === "1") return { recorded: false, reason: "session" };
          sessionStorage.setItem(gateKey, "1");
        } catch (e) {}
      }

      const device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || "") ? "Celular" : "Computador";

      let city = "Não identificada";
      let region = "-";
      let country = "Brasil";
      let ip = "";

      const fetchGeo = async (url, mapFn) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3200);
        try {
          const res = await fetch(url, { signal: ctrl.signal });
          if (!res.ok) return null;
          const json = await res.json();
          return mapFn(json);
        } catch (e) {
          return null;
        } finally {
          clearTimeout(timer);
        }
      };

      const geo1 = await fetchGeo("https://ipwho.is/", (d) =>
        d && d.success !== false
          ? { ip: d.ip || "", city: d.city || "Não identificada", region: d.region || "-", country: d.country || "Brasil" }
          : null
      );
      const geo = geo1 || (await fetchGeo("https://ipapi.co/json/", (d) =>
        d && d.ip
          ? { ip: d.ip, city: d.city || "Não identificada", region: d.region || "-", country: d.country_name || "Brasil" }
          : null
      ));

      if (geo) {
        ip = normalizeIp(geo.ip);
        city = String(geo.city || "Não identificada").slice(0, 80);
        region = String(geo.region || "-").slice(0, 80);
        country = String(geo.country || "Brasil").slice(0, 60);
      }

      // IP cadastrado pelo administrador como "não contar" (comparação por hash).
      if (ip) {
        const settings = await this.getAnalyticsSettings();
        if (settings.ignoredIpHashes.includes(hashIp(ip))) return { recorded: false, reason: "ignored-ip" };
      }

      let userName = "";
      let userEmail = "";
      if (user) {
        userEmail = String(user.email || "").trim().toLowerCase().slice(0, 150);
        userName = String(user.displayName || "").trim().slice(0, 120);
        if (!userName) {
          try {
            const profile = await this.getUserProfile(user.uid);
            if (profile && profile.fullName) userName = String(profile.fullName).trim().slice(0, 120);
          } catch (e) {}
        }
        if (!userName) userName = (userEmail.split("@")[0] || "Usuário cadastrado").slice(0, 120);
      }

      const id = "vis_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
      await fb.setDoc(fb.doc(fb.firestore, "visits", id), {
        id,
        page,
        event,
        city,
        region,
        country,
        device,
        userUid: user ? String(user.uid).slice(0, 128) : "",
        userName,
        userEmail,
        viewCity: String(options.viewCity || "").trim().slice(0, 80),
        viewNeighborhood: String(options.viewNeighborhood || "").trim().slice(0, 80),
        propertyId: String(options.propertyId || "").trim().slice(0, 128),
        createdAt: new Date().toISOString()
      });
      return { recorded: true };
    } catch (err) {
      console.warn("Não foi possível registrar estatística de acesso:", err);
      return { recorded: false, reason: "error" };
    }
  }

  // Configurações de acessos (doc público de leitura, escrita apenas pelo Admin).
  async getAnalyticsSettings() {
    const defaults = { ignoredIpHashes: [] };
    try {
      const fb = await waitForFirebase();
      const snap = await fb.getDoc(fb.doc(fb.firestore, "settings", "analytics"));
      if (!snap.exists()) return defaults;
      const data = snap.data() || {};
      return {
        ignoredIpHashes: Array.isArray(data.ignoredIpHashes)
          ? data.ignoredIpHashes.filter((h) => typeof h === "string" && /^sha256:[0-9a-f]{64}$/.test(h))
          : []
      };
    } catch (err) {
      console.warn("Não foi possível ler as configurações de acessos:", err);
      return defaults;
    }
  }

  async saveIgnoredIpHashes(hashes) {
    const fb = await waitForFirebase();
    if (!fb.auth.currentUser) throw new Error("É necessário estar logado como administrador.");
    await fb.setDoc(
      fb.doc(fb.firestore, "settings", "analytics"),
      { ignoredIpHashes: (hashes || []).slice(0, 100), updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return true;
  }

  async addIgnoredIp(rawIp) {
    if (!isValidIpFormat(rawIp)) throw new Error("Informe um IP válido (ex.: 191.123.45.67).");
    const hash = hashIp(rawIp);
    const settings = await this.getAnalyticsSettings();
    if (!settings.ignoredIpHashes.includes(hash)) {
      await this.saveIgnoredIpHashes([...settings.ignoredIpHashes, hash]);
    }
    return hash;
  }

  async removeIgnoredIp(hash) {
    const settings = await this.getAnalyticsSettings();
    await this.saveIgnoredIpHashes(settings.ignoredIpHashes.filter((h) => h !== hash));
    return true;
  }

  hashIp(rawIp) {
    return hashIp(rawIp);
  }

  // Consulta o IP atual apenas para exibição no painel (não é salvo).
  async getCurrentIp() {
    const fetchIp = async (url, pick) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3200);
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) return "";
        const json = await res.json();
        return normalizeIp(pick(json));
      } catch (e) {
        return "";
      } finally {
        clearTimeout(timer);
      }
    };
    return (await fetchIp("https://ipwho.is/", (d) => (d && d.success !== false ? d.ip : "")))
      || (await fetchIp("https://ipapi.co/json/", (d) => (d && d.ip ? d.ip : "")))
      || "";
  }

  async getVisits() {
    const fb = await waitForFirebase();
    const snap = await fb.getDocs(fb.collection(fb.firestore, "visits"));
    const list = [];
    snap.forEach((docSnap) => list.push(docSnap.data()));
    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return list;
  }

  async clearVisits() {
    const fb = await waitForFirebase();
    const snap = await fb.getDocs(fb.collection(fb.firestore, "visits"));
    for (const docSnap of snap.docs) {
      await fb.deleteDoc(fb.doc(fb.firestore, "visits", docSnap.id));
    }
    return true;
  }

  // Alertas de imóveis (captação de interessados via WhatsApp com consentimento LGPD)
  async savePropertyAlert(alertData) {
    const fb = await waitForFirebase();
    const id = "alert_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    const payload = {
      id,
      name: String(alertData.name || "").trim().slice(0, 100),
      whatsapp: String(alertData.whatsapp || "").replace(/\D/g, "").slice(0, 25),
      neighborhood: String(alertData.neighborhood || "todos").trim().slice(0, 80),
      rentalType: ["todos", "anual", "temporada"].includes(alertData.rentalType) ? alertData.rentalType : "todos",
      lgpdConsent: alertData.lgpdConsent === true,
      createdAt: new Date().toISOString()
    };
    await fb.setDoc(fb.doc(fb.firestore, "property_alerts", id), payload);
    return payload;
  }

  async getPropertyAlerts() {
    const fb = await waitForFirebase();
    const snap = await fb.getDocs(fb.collection(fb.firestore, "property_alerts"));
    const list = [];
    snap.forEach((docSnap) => list.push(docSnap.data()));
    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return list;
  }

  async deletePropertyAlert(id) {
    const fb = await waitForFirebase();
    await fb.deleteDoc(fb.doc(fb.firestore, "property_alerts", id));
    return true;
  }
}

window.db = new IlhaLarStorage();
