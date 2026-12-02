# 🌴 CONSTITUIÇÃO E DIRETRIZES DO PROJETO ILHA LAR FLORIPA
> **Documento Oficial de Especificação, Premissas e Contexto Mestre**  
> *Versão:* 1.1.0  
> *Data de Criação:* 30 de Novembro de 2026  
> *Última Atualização:* 01 de Dezembro de 2026  
> *Domínios Oficiais (Registrados):* `ilhalarfloripa.com` e `ilhalarfloripa.com.br`  
> *Repositório:* `github.com/florlindacestas/ilhalarfloripa`  
> *Diretório Local:* `C:\Users\Admin\ilhalar`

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
2. **Armazenamento Desacoplado em Nuvem (Firebase Auth + Cloud Firestore):** Os anúncios, perfis e estatísticas são gerenciados pela camada modular `assets/js/db.js`, integrada ao projeto Firebase **`ilhalarfloripa`** (região `southamerica-east1`) através de `assets/js/firebase-client.js` (SDK modular v10 via CDN oficial). Todo anunciante realiza um breve cadastro gratuito (Nome, CPF privado e E-mail, ou Login com Google) antes de publicar.
3. **Privacidade do CPF:** O CPF é armazenado **exclusivamente** na coleção privada `users`, nunca é exibido na vitrine pública e só pode ser lido pelo próprio titular ou pelo Administrador (garantido pelas `firestore.rules`).
4. **Contato Direto com o Locador:** Todo imóvel deve exibir claramente se o anunciante é *Direto com Proprietário*, *Corretor* ou *Imobiliária*, fornecendo botão com link direto `wa.me/55...`.
5. **Otimização de Mídias:** Uploads de fotos no front-end passam por compressão automática via Canvas HTML5 (`maxWidth = 900px`, `quality = 0.65`) antes de irem para a nuvem, preservando a performance mobile.
6. **Identidade Visual e Logo:** O portal utiliza a identidade oficial da marca IlhaLar (verde ilha `#1a6b62`, laranja sol `#eb693c`, grafite `#0f172a`), com logomarca em `assets/images/logo-horizontal.png`, `assets/images/logo.png` e ícone `assets/images/logo-icon.png`.
7. **Painel Administrativo Restrito:** `admin.html` é oculto da vitrine pública e acessível apenas ao Administrador autenticado (Google verificado, usuário interno `admin` ou documento na coleção `admins`), com regras de segurança no Firestore.
8. **Conformidade com a LGPD:** Cadastro condicionado ao consentimento explícito da Política de Privacidade e dos Termos de Uso. O titular pode baixar seus dados em JSON e excluir permanentemente conta, CPF, e-mail e anúncios pela própria página `anunciar.html` (Art. 18 da LGPD).
9. **Acessos apenas como estatística:** o painel administrativo existe para **visualizar** os acessos ao site. Nunca se exclui usuário, cadastro ou anúncio a partir do controle de acessos. É permitido ocultar os acessos do próprio administrador e ignorar IPs (por hash) para que a contagem reflita apenas visitantes reais.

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
├── CONSTITUICAO_PROJETO.md   <- Este documento de diretrizes e premissas mestres
├── README.md                 <- Guia prático de inicialização e operação
├── PROMPT_PARA_OUTRA_IA.txt  <- Prompt mestre resumido para outras IAs
│
├── index.html                <- Vitrine pública: busca, filtros, cards, modal, banner LGPD
├── anunciar.html             <- Cadastro/login (e-mail ou Google), postagem/edição e "Meus Anúncios"
├── admin.html                <- Painel administrativo privado (anúncios, usuários, acessos, backup)
├── privacidade.html          <- Política de Privacidade (LGPD)
├── termos.html               <- Termos de Uso
│
├── firebase.json             <- Configuração do Firebase CLI (Firestore + Auth)
├── .firebaserc               <- Projeto padrão: ilhalarfloripa
├── firestore.rules           <- Regras de segurança do Cloud Firestore
├── firestore.indexes.json    <- Índices do Firestore
├── CNAME                     <- Domínio customizado do GitHub Pages (ilhalarfloripa.com)
├── .nojekyll                 <- Desativa o processamento Jekyll no GitHub Pages
│
├── .gemini/
│   └── rules/ilhalar-constitution.md  <- Versão resumida das diretrizes para o agente
│
└── assets/
    ├── css/
    │   └── style.css         <- Estilização responsiva mobile-first com paleta Floripa
    ├── js/
    │   ├── firebase-client.js <- Inicialização do Firebase (Auth + Firestore), admin e CPF
    │   ├── db.js             <- Camada de dados `window.db` (Firestore, seed, visitas, backup)
    │   ├── app.js            <- Vitrine: busca, filtros, renderização de cards, modal, LGPD
    │   ├── anunciar.js       <- Auth, validações, compressão Canvas, capa/vídeo, meus anúncios
    │   └── admin.js          <- Login admin, métricas, tabelas, status e backup JSON
    └── images/
        ├── logo-horizontal.png
        ├── logo.png
        ├── logo-icon.png
        └── anuncios/         <- Fotos dos imóveis iniciais (D'Pietra e Casa Ingleses)
```

### Fluxo do Anunciante
1. Acessa `anunciar.html` e cria conta gratuita (Nome, CPF, E-mail, Senha) **ou** entra com Google — neste caso, completa o CPF no primeiro acesso.
2. Aceita a Política de Privacidade e os Termos de Uso (consentimento registrado com data em `lgpdConsentAt`).
3. Preenche o imóvel, seleciona fotos (comprimidas no navegador), escolhe a capa, opcionalmente informa vídeo e publica.
4. Acompanha, edita, pausa ou exclui seus anúncios em **Meus Anúncios**.
5. Pode baixar seus dados (JSON) ou excluir a conta e todos os dados a qualquer momento.

---

## 📊 5. MODELO DE DADOS

### 5.1 Coleção `properties` (anúncio público)

```javascript
{
  id: "ilhalar_real_dpietra",            // ID único (máx. 128 caracteres)
  ownerUid: "uid_do_anunciante",         // UID do Firebase Auth (imutável)
  title: "Condomínio D'Pietra - Apartamento Temporada (2º Andar)",
  rentalType: "temporada",               // "anual" | "temporada"
  price: 700,                            // Valor numérico (>= 1)
  period: "diaria",                      // "mes" | "diaria"
  caucao: "Direto com proprietário...",  // Condições de garantia (máx. 100)
  incluso: "Pacotes especiais...",       // Taxas inclusas (máx. 200)
  city: "Florianópolis",                 // Cidade (máx. 80)
  region: "Norte da Ilha",               // Região geográfica (máx. 80)
  neighborhood: "Ingleses",              // Bairro (máx. 80)
  address: "Ingleses do Rio Vermelho",   // Endereço / Condomínio (máx. 180)
  bedrooms: 2,                           // Dormitórios (0-20)
  bathrooms: 2,                          // Banheiros (0-20)
  garageSpots: 1,                        // Vagas de garagem (0-20)
  maxGuests: 6,                          // Capacidade (0-50, temporada)
  furnished: "sim",                      // "sim" | "parcial" | "nao"
  amenities: ["Ar-condicionado", "Sacada com Churrasqueira"], // máx. 20 itens
  description: "Descrição detalhada...", // máx. 3000 caracteres
  photos: [                              // máx. 8 fotos: caminho local ou data URL base64
    "assets/images/anuncios/dpietra-1-sacada.jpg",
    "data:image/jpeg;base64,..."
  ],
  videoUrl: "https://www.youtube.com/watch?v=...", // opcional (YouTube, Vimeo, MP4 ou link)
  advertiserName: "Nome do Anunciante",
  advertiserType: "proprietario",        // "proprietario" | "corretor" | "imobiliaria"
  advertiserPhone: "48984320989",        // Somente dígitos (WhatsApp)
  status: "ativo",                       // "ativo" | "pausado"
  createdAt: "2026-12-01T09:00:00.000Z",
  updatedAt: "2026-12-01T09:00:00.000Z"
}
```

> **Atenção operacional:** as fotos são gravadas como data URL dentro do documento (limite de 8 fotos e ~200 KB por foto). O limite rígido de 1 MB por documento do Firestore deve ser respeitado — a compressão por Canvas existe justamente para isso. A migração para **Firebase Storage** (armazenando apenas URLs) é a evolução recomendada.

### 5.2 Coleção `users` (perfil privado)

```javascript
{
  uid: "uid_do_firebase_auth",
  fullName: "Nome Completo",
  cpf: "00000000000",             // somente dígitos, nunca exposto publicamente
  email: "usuario@email.com",
  authProvider: "password",        // "password" | "google"
  lgpdConsent: true,
  lgpdConsentAt: "2026-12-01T12:00:00.000Z",
  createdAt: "2026-12-01T12:00:00.000Z",
  updatedAt: "2026-12-01T12:00:00.000Z"
}
```

### 5.3 Coleção `visits` (acessos ao portal)

```javascript
{
  id: "vis_1733...",
  page: "index",                   // "index" | "anunciar" | "privacidade" | "termos"
  event: "pagina",                 // "pagina" | "imovel" | "filtro" | "login"
  city: "Florianópolis",           // origem aproximada do IP (nunca o IP em si)
  region: "Santa Catarina",
  country: "Brasil",
  device: "Celular",               // "Celular" | "Computador"
  userUid: "",                     // preenchido somente se o visitante estiver logado
  userName: "",                    // nome do usuário cadastrado (visível só no Admin)
  userEmail: "",                   // e-mail do usuário cadastrado (visível só no Admin)
  viewCity: "Florianópolis",       // cidade do imóvel/filtro acessado
  viewNeighborhood: "Ingleses",    // bairro do imóvel/filtro acessado
  propertyId: "",                  // ID do imóvel aberto (evento "imovel")
  createdAt: "2026-12-01T12:00:00.000Z"
}
```

> **Privacidade:** o endereço IP **nunca é armazenado**. A localização aproximada é obtida via `ipwho.is` (com fallback `ipapi.co`). Quando o visitante está autenticado, o acesso pode ser associado ao nome/e-mail da conta (visível apenas ao Administrador). Acessos de administrador logado **não são registrados**. Para excluir os acessos da própria casa, o Admin cadastra o IP na coleção `settings` — guarda-se apenas o hash SHA-256, nunca o IP.

### 5.4 Coleção `settings` (configuração de acessos)

```javascript
// Documento: settings/analytics
{
  ignoredIpHashes: ["sha256:9f86d081884c7d65..."], // máx. 100; leitura pública, escrita só Admin
  updatedAt: "2026-12-01T12:00:00.000Z"
}
```

> **Importante:** a exclusão de IPs/registros afeta **apenas as estatísticas de acesso**. Nenhum usuário, cadastro ou anúncio é excluído por essa função.

### 5.5 Coleção `admins`

```javascript
{ /* documento cujo ID é o UID do administrador — a mera existência concede acesso */ }
```

---

## 🔐 6. AUTENTICAÇÃO, SEGURANÇA E LGPD

### Contas Administrativas
* **Google verificado:** `bittencourtab@gmail.com`
* **Usuário interno:** login `admin` → e-mail `admin@ilhalarfloripa.com` (Firebase Auth)
* **UID mestre:** `ilhalar_admin_principal`
* **Coleção `admins`:** qualquer UID com documento nessa coleção é administrador.

### Regras do Firestore (`firestore.rules`)
* **`properties`**
  * `get`: admin ou anúncio ativo (ou o próprio dono).
  * `list`: admin, vitrine ativa, ou consulta do próprio dono (`ownerUid`).
  * `create`: usuário autenticado **com perfil completo** (`users/{uid}` com CPF válido), `ownerUid` igual ao UID, todos os campos validados por `isValidProperty`.
  * `update`: dono ou admin, com campos imutáveis preservados (`id`, `ownerUid`, `createdAt`) e schema revalidado.
  * `delete`: dono ou admin.
* **`users`**: leitura apenas do próprio titular ou admin; `list` apenas admin; CPF validado matematicamente no servidor.
* **`visits`**: criação pública validada (`isValidVisit`); leitura e exclusão apenas admin; sem `update`. Não armazena IP; identifica o usuário apenas quando autenticado. Acessos de administrador logado nunca são gravados.
* **`settings`**: leitura pública (necessária para cada visitante comparar o próprio hash de IP); escrita apenas admin, aceitando somente a lista `ignoredIpHashes` (máx. 100).
* **`admins`**: leitura apenas do próprio UID; escrita proibida pelo cliente.
* **Fallback:** qualquer outro caminho é negado (`allow read, write: if false`).

### Funcionalidades LGPD
* Banner de consentimento na vitrine e checkbox obrigatório no cadastro.
* Página `privacidade.html` (Política de Privacidade) e `termos.html` (Termos de Uso).
* Download dos próprios dados em JSON (`baixarMeusDadosLgpd`).
* Exclusão definitiva de conta, CPF, e-mail e anúncios (`excluirMinhaContaLgpd`).

---

## 🚀 7. DEPLOY E OPERAÇÃO

### Hospedagem
* **GitHub Pages** a partir do repositório `florlindacestas/ilhalarfloripa`.
* Domínio customizado via `CNAME` → `ilhalarfloripa.com` (com `.nojekyll`).
* Site 100% estático (HTML5 + CSS3 + JavaScript Vanilla + SDK Firebase via CDN).

### Comandos úteis (Firebase CLI)
```bash
firebase deploy --only firestore:rules    # publica firestore.rules
firebase deploy --only firestore:indexes  # publica índices
```

### Firebase Console (`ilhalarfloripa`)
* **Authentication:** provedores E-mail/Senha e Google habilitados.
* **Firestore:** banco na região `southamerica-east1`.
* **Primeiro acesso ao painel:** entrar em `admin.html` e, se a nuvem estiver vazia, usar **"Publicar 2 Imóveis Iniciais na Nuvem"** (semeia D'Pietra e Casa Ingleses).

### Backup
* Exportação de todos os anúncios em `.json` pelo painel administrativo.
* Importação do `.json` revalidando o schema no servidor.

---

## 🔮 8. ROADMAP DE EVOLUÇÃO

1. **Fase 1 (Concluída):**
   * Postagem gratuita com cadastro (e-mail/senha ou Google) e CPF privado.
   * Persistência em nuvem (Firebase Auth + Cloud Firestore) com regras de segurança.
   * Vitrine com filtros por bairro, região, tipo e quartos; busca textual; modal com fotos, vídeo, comodidades e WhatsApp.
   * Painel admin com status ativo/pausado, edição, exclusão, métricas, usuários, acessos e backup JSON.
   * Conformidade LGPD (consentimento, política, termos, download e exclusão de dados).
   * Deploy estático no GitHub Pages com domínio `ilhalarfloripa.com`.
2. **Fase 2 (Próxima):**
   * Migrar fotos para o **Firebase Storage** (documentos apenas com URLs).
   * Painel do proprietário com edição e histórico completos.
   * Verificação de e-mail e recuperação de senha refinada.
   * SEO (metatags dinâmicas, sitemap, Open Graph por imóvel).
3. **Fase 3 (Expansão):**
   * Contratos digitais e vistoria de entrada/saída.
   * Planos opcionais de destaque (sem ferir a gratuidade do anúncio comum).
   * Relatórios de desempenho por anúncio.

---

## 🤖 9. PROMPT MESTRE PARA OUTRAS IAs (COPIAR E COLAR)

> **Copie o texto dentro do bloco abaixo caso deseje abrir este projeto no ChatGPT, Claude, Cursor ou qualquer outro assistente:**

```markdown
Você é o desenvolvedor líder do projeto "Ilha Lar Floripa" (domínios registrados: ilhalarfloripa.com e ilhalarfloripa.com.br | repositório github.com/florlindacestas/ilhalarfloripa | diretório local C:\Users\Admin\ilhalar).

OBJETIVO DO PROJETO:
Portal web gratuito de anúncios de aluguéis de imóveis para Florianópolis e Região Metropolitana (São José, Palhoça e Biguaçu), cobrindo Aluguel Anual e Aluguel Temporada.

PREMISSAS INVIOLÁVEIS:
1. Anúncio 100% gratuito e sem burocracia, focado em contato direto com o anunciante/proprietário via WhatsApp (wa.me/55...).
2. Persistência em nuvem via Firebase Auth + Cloud Firestore (projeto ilhalarfloripa, região southamerica-east1), encapsulada em assets/js/db.js e inicializada em assets/js/firebase-client.js (SDK modular v10 via CDN).
3. Identidade visual oficial da marca (verde ilha #1a6b62, laranja sol #eb693c, grafite #0f172a) com logomarca em assets/images/logo-horizontal.png, logo.png e favicon logo-icon.png.
4. Cadastro obrigatório gratuito (Nome, CPF privado, E-mail ou Login Google) antes de publicar; o CPF fica apenas na coleção privada users e nunca aparece na vitrine.
5. Painel admin.html oculto da vitrine e protegido por Firebase Auth + Firestore Security Rules (Google verificado, usuário interno admin ou documento na coleção admins).
6. Fotos comprimidas no navegador via Canvas HTML5 (maxWidth 900, quality 0.65), no máximo 8 por anúncio, respeitando o limite de 1 MB por documento do Firestore.
7. Conformidade LGPD: consentimento explícito, Política de Privacidade (privacidade.html), Termos de Uso (termos.html), download dos dados e exclusão de conta.
8. Estatísticas de acesso (cidade/região/dispositivo/página/imóvel/bairro) na coleção visits, sem armazenar IP. Quando o visitante está logado, o nome/e-mail pode ser associado ao acesso (visível só no Admin). Acessos de administrador logado não contam e o Admin pode ignorar o próprio IP (hash SHA-256 na coleção settings).
9. Escopo geográfico nativo: Norte, Sul, Leste, Centro e Continente de Florianópolis + São José, Palhoça e Biguaçu.

ARQUITETURA DE ARQUIVOS:
- index.html + assets/js/app.js: vitrine pública com busca, filtros, modal, banner LGPD.
- anunciar.html + assets/js/anunciar.js: auth, cadastro do imóvel, compressão de fotos, capa, vídeo, edição e "Meus Anúncios".
- admin.html + assets/js/admin.js: painel privado com métricas, anúncios, usuários, acessos e backup JSON.
- privacidade.html / termos.html: documentos legais.
- assets/js/db.js: camada de dados window.db (properties, users, visits, settings, admins, seed, backup).
- assets/js/firebase-client.js: configuração Firebase, detecção de admin e validação de CPF.
- firestore.rules / firestore.indexes.json / firebase.json / .firebaserc: configuração e segurança.
- assets/css/style.css: estilização responsiva mobile-first.
- CONSTITUICAO_PROJETO.md: especificação completa e roadmap.

Mantenha o código limpo, modular, sem dependências externas desnecessárias e respeite estritamente estas premissas em qualquer nova alteração ou recurso.
```
