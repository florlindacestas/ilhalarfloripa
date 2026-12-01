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
    status: property.status === "pausado" ? "pausado" : "ativo",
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
        const q = fb.query(fb.collection(fb.firestore, "properties"), fb.where("status", "==", "ativo"));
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
      list = list.filter((item) => item.status === "ativo");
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

  // Registra acesso anônimo por sessão (apenas cidade/estado aproximados, sem salvar IP — LGPD)
  async recordVisit(pageName = "index") {
    try {
      if (sessionStorage.getItem("ilhalar_visit_logged") === "1") return;
      sessionStorage.setItem("ilhalar_visit_logged", "1");
    } catch (e) {}

    const allowedPages = ["index", "anunciar", "privacidade", "termos"];
    const page = allowedPages.includes(pageName) ? pageName : "index";
    const device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || "") ? "Celular" : "Computador";

    let city = "Não identificada";
    let region = "-";
    let country = "Brasil";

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
      d && d.success !== false && d.city ? { city: d.city, region: d.region || "-", country: d.country || "Brasil" } : null
    );
    const geo = geo1 || (await fetchGeo("https://ipapi.co/json/", (d) =>
      d && d.city ? { city: d.city, region: d.region || "-", country: d.country_name || "Brasil" } : null
    ));

    if (geo) {
      city = String(geo.city || "Não identificada").slice(0, 80);
      region = String(geo.region || "-").slice(0, 80);
      country = String(geo.country || "Brasil").slice(0, 60);
    }

    try {
      const fb = await waitForFirebase();
      const id = "vis_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
      await fb.setDoc(fb.doc(fb.firestore, "visits", id), {
        id,
        page,
        city,
        region,
        country,
        device,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      console.warn("Não foi possível registrar estatística de acesso:", err);
    }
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
}

window.db = new IlhaLarStorage();
