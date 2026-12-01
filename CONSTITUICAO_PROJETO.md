# 🌴 CONSTITUIÇÃO E DIRETRIZES DO PROJETO ILHA LAR FLORIPA
> **Documento Oficial de Especificação, Premissas e Contexto Mestre**  
> *Versão:* 1.0.0  
> *Data de Criação:* 30 de Novembro de 2026  
> *Domínios Oficiais (Registrados):* `ilhalarfloripa.com` e `ilhalarfloripa.com.br`  
> *Repositório / Diretório Local:* `C:\Users\Admin\ilhalar`

---

## 📌 1. VISÃO E OBJETIVO DO PROJETO

O **Ilha Lar Floripa** é um portal web focado na divulgação e conexão direta para **locação de imóveis em Florianópolis e Região Metropolitana (São José, Palhoça, Biguaçu)**.

### Proposta de Valor:
* **Gratuidade para Anunciantes:** Qualquer proprietário ou corretor pode postar seu imóvel sem taxas iniciais abusivas.
* **Foco Regional Exclusivo:** Especializado nas particularidades litorâneas e urbanas da Grande Florianópolis.
* **Dualidade de Locação:** Suporte nativo tanto para **Aluguel Anual** (contratos residenciais de 12 a 30 meses) quanto para **Aluguel Temporada** (diárias e pacotes de verão/férias).
* **Contato Direto e Descomplicado:** Conversão imediata via **WhatsApp**, com mensagens pré-formatadas que citam o nome, endereço e valor do imóvel.

---

## ⚖️ 2. PREMISSAS INVIOLÁVEIS DO PROJETO

1. **Anúncio 100% Gratuito e Desburocratizado:** O portal é e sempre será gratuito para publicar anúncios de aluguel, sem exigir passos burocráticos desnecessários. Serviços extras (como montagem do anúncio pela equipe, acompanhamento de visitas, manutenções no imóvel e contrato de locação) podem ser oferecidos apenas como apoio opcional.
2. **Armazenamento Desacoplado em Nuvem (Firebase Auth + Cloud Firestore):** Os anúncios e cadastros são gerenciados pelo módulo `assets/js/db.js` integrado ao Firebase (`ilhalarfloripa`, região `southamerica-east1`). Todo anunciante realiza um breve cadastro gratuito (Nome, CPF privado e E-mail, ou Login com Google) antes de publicar; o CPF nunca é exibido na vitrine pública e o painel `admin.html` é oculto e restrito apenas ao Administrador autenticado.
3. **Contato Direto com o Locador:** Todo imóvel deve exibir claramente se o anunciante é *Direto com Proprietário*, *Corretor* ou *Imobiliária*, fornecendo botão com link direto `wa.me/55...`.
4. **Otimização de Mídias:** Uploads de fotos no front-end passam por compressão automática via Canvas HTML5 para não sobrecarregar o armazenamento local nem degradar a performance mobile.
5. **Identidade Visual e Logo:** O portal utiliza a identidade oficial da marca IlhaLar (verde ilha `#1a6b62`, laranja sol `#eb693c`, grafite `#0f172a`), com logomarca em `assets/images/logo-horizontal.png`, `assets/images/logo.png` e ícone `assets/images/logo-icon.png`.

---

## 🗺️ 3. ESCOPO GEOGRÁFICO NATIVO

O projeto mapeia com precisão as regiões de Florianópolis e cidades vizinhas:

* **Norte da Ilha:** Ingleses, Canasvieiras, Rio Vermelho, Jurerê Tradicional, Jurerê Internacional, Vargem do Bom Jesus, Ponta das Canas, Cachoeira do Bom Jesus.
* **Sul da Ilha:** Campeche, Carianos, Rio Tavares, Armação, Morro das Pedras, Tapera, Ribeirão da Ilha, Pântano do Sul.
* **Leste da Ilha:** Lagoa da Conceição, Barra da Lagoa, Joaquina.
* **Centro e Bacia do Itacorubi:** Centro, Trindade, Itacorubi, Córrego Grande, Santa Mônica, Pantanal, Agronômica, Saco dos Limões.
* **Continente e Região Metropolitana:** Coqueiros, Estreito, Capoeiras, Kobrasol (São José), Campinas (São José), Barreiros (São José), Pedra Branca (Palhoça), Centro (Palhoça), Biguaçu.

---

## 🧱 4. ARQUITETURA DE ARQUIVOS E CÓDIGO

```
C:\Users\Admin\ilhalar\
│
├── CONSTITUICAO_PROJETO.md  <- Este documento de diretrizes e premissas mestres
├── README.md                <- Guia prático de inicialização rápida
├── index.html               <- Vitrine pública de imóveis com filtros por bairro e busca
├── anunciar.html            <- Página de cadastro e publicação gratuita de imóveis
├── admin.html               <- Painel de controle local, pausa/reativação e backup JSON
│
└── assets/
    ├── css/
    │   └── style.css        <- Estilização responsiva mobile-first com paleta Floripa
    ├── js/
    │   ├── db.js            <- Banco de Dados Local IndexedDB (IlhaLarFloripaDB)
    │   ├── app.js           <- Mecanismo de busca, renderização de cards e modal
    │   ├── anunciar.js      <- Validações, compressão de imagens Canvas e gravação
    │   └── admin.js         <- Gestão de status, métricas e import/export de backup
    └── images/
        └── logo.png         <- Arquivo da logomarca oficial do Ilha Lar Floripa
```

---

## 📊 5. MODELO DE DADOS DE CADA IMÓVEL (SCHEMA)

```javascript
{
  id: "ilhalar_1732981234_abc123",       // ID único alfanumérico
  title: "Apartamento Temporada no D Pietra - Praia dos Ingleses",
  rentalType: "temporada",               // "anual" | "temporada"
  price: 700,                            // Valor numérico
  period: "diaria",                      // "mes" | "diaria"
  caucao: "Sem fiador / 50% antecipado", // Condições de garantia
  incluso: "Água, Luz e IPTU inclusos",  // Taxas inclusas
  city: "Florianópolis",                 // Cidade
  region: "Norte da Ilha",               // Região geográfica
  neighborhood: "Ingleses",              // Bairro
  address: "Rua Graciliano Manoel Gomes",// Endereço / Condomínio
  bedrooms: 2,                           // Dormitórios
  bathrooms: 2,                          // Banheiros
  garageSpots: 1,                        // Vagas de garagem
  maxGuests: 6,                          // Capacidade (para temporada)
  furnished: "sim",                      // "sim" | "parcial" | "nao"
  amenities: [                           // Comodidades selecionadas
    "Ar-condicionado", "Sacada", "Churrasqueira", "Wi-Fi", "Portão Eletrônico"
  ],
  description: "Descrição detalhada do imóvel...",
  photos: ["data:image/jpeg;base64,..."],// Array de fotos comprimidas ou URLs
  advertiserName: "Nome do Anunciante",
  advertiserType: "proprietario",        // "proprietario" | "corretor" | "imobiliaria"
  advertiserPhone: "48984320989",        // Telefone numérico para WhatsApp
  status: "ativo",                       // "ativo" | "pausado"
  createdAt: "2026-11-30T18:00:00.000Z",
  updatedAt: "2026-11-30T18:00:00.000Z"
}
```

---

## 🔮 6. ROADMAP DE EVOLUÇÃO

1. **Fase 1 (Atual - Concluída):**
   * Sistema de postagem funcional.
   * Armazenamento autônomo na máquina local sem custos.
   * Vitrine com filtros por bairro e tipo.
   * Sistema de backup em arquivo `.json`.
2. **Fase 2 (Próxima - Domínio `ilhalarfloripa.com`):**
   * Registro e vinculação do domínio oficial.
   * Deploy inicial estático ou SSR (Vercel / Cloudflare / Netlify).
   * Backend com banco em nuvem (ex: Supabase PostgreSQL com storage para fotos ou Firebase).
3. **Fase 3 (Expansão):**
   * Painel com login para cada proprietário editar seus próprios anúncios.
   * Integração com contratos automáticos e vistoria de entrada/saída.

---

## 🤖 7. PROMPT MESTRE PARA OUTRAS IAs (COPIAR E COLAR)

> **Copie o texto dentro do bloco abaixo caso deseje abrir este projeto no ChatGPT, Claude, Cursor ou qualquer outro assistente:**

```markdown
Você é o desenvolvedor líder do projeto "Ilha Lar Floripa" (domínio planejado: ilhalarfloripa.com).
O projeto consiste em um portal gratuito de anúncios de aluguéis de imóveis para Florianópolis e Região Metropolitana (São José, Palhoça e Biguaçu), cobrindo aluguel anual e temporada.

Premissas centrais do projeto:
1. Anúncio 100% gratuito focado em conexão direta com proprietários e corretores via WhatsApp.
2. Atualmente a aplicação roda em HTML5 + CSS3 + Vanilla JavaScript, armazenando dados localmente nesta máquina via IndexedDB (assets/js/db.js).
3. A estrutura do projeto é:
   - index.html: Vitrine com busca por bairros de Floripa, filtros e cards com WhatsApp.
   - anunciar.html: Formulário de postagem com upload/compressão de fotos via Canvas.
   - admin.html: Painel de gestão, status ativo/pausado e exportação/importação de backups JSON.
   - assets/images/logo.png: Logomarca oficial do projeto.
4. Mantenha sempre o código limpo, modular, sem dependências externas desnecessárias, preservando a facilidade de migração futura para banco em nuvem (Supabase/PostgreSQL/Firebase).
Ao sugerir novos recursos ou alterações, respeite estritamente este contexto e as premissas descritas.
```
