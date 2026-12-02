# Ilha Lar Floripa (ilhalarfloripa.com)

> **Portal gratuito de anúncios de aluguéis de imóveis em Florianópolis e Região Metropolitana.**

---

## 🌴 Sobre o Projeto
O **Ilha Lar Floripa** conecta diretamente proprietários, corretores e locatários de Florianópolis e região (Ingleses, Carianos, Campeche, Canasvieiras, Lagoa, Centro, São José, Palhoça, etc.), tanto para **Aluguel Anual** quanto para **Temporada**.

* Anúncio **100% gratuito** e contato direto via **WhatsApp**.
* Cadastro rápido (Nome, CPF privado e E-mail **ou** Login com Google).
* Conformidade com a **LGPD**: consentimento, política de privacidade, termos, download e exclusão de dados.

---

## 🚀 Arquitetura Atual (Firebase + GitHub Pages)

O projeto roda como site **estático** (HTML5 + CSS3 + JavaScript Vanilla) e persiste os dados na nuvem com **Firebase Auth + Cloud Firestore** (projeto `ilhalarfloripa`, região `southamerica-east1`), sem servidor próprio.

### Páginas
| Arquivo | Função |
|---|---|
| `index.html` | Vitrine com busca, filtros por tipo/bairro/região/quartos, cards, modal com fotos e vídeo, WhatsApp e banner LGPD |
| `anunciar.html` | Cadastro/login, publicação gratuita, edição (`?edit=ID`), **Meus Anúncios** e área LGPD do titular |
| `admin.html` | Painel privado: métricas, anúncios (editar/pausar/excluir), usuários, acessos e backup JSON |
| `privacidade.html` | Política de Privacidade (LGPD) |
| `termos.html` | Termos de Uso |

### Código
| Arquivo | Função |
|---|---|
| `assets/js/firebase-client.js` | Inicialização do Firebase (Auth + Firestore), detecção de admin e validação/formatação de CPF |
| `assets/js/db.js` | Camada `window.db`: CRUD de `properties`, perfis em `users`, visitas em `visits`, seed inicial e backup |
| `assets/js/app.js` | Vitrine: filtros, renderização dos cards, modal e consentimento LGPD |
| `assets/js/anunciar.js` | Autenticação, validações, compressão de fotos via Canvas, capa, vídeo, meus anúncios e LGPD |
| `assets/js/admin.js` | Login administrativo, tabelas, status, métricas, acessos e import/export |
| `assets/css/style.css` | Estilização responsiva mobile-first com a paleta oficial |

### Configuração e segurança
| Arquivo | Função |
|---|---|
| `firebase.json` / `.firebaserc` | Configuração do Firebase CLI e projeto padrão (`ilhalarfloripa`) |
| `firestore.rules` | Regras de segurança (CPF privado, admin restrito, validação de schema) |
| `firestore.indexes.json` | Índices do Firestore |
| `CNAME` / `.nojekyll` | Domínio `ilhalarfloripa.com` no GitHub Pages |

### Estrutura de coleções
* `properties` — anúncios públicos (status `ativo`/`pausado`).
* `users` — perfil privado com CPF, provedor de login e consentimento LGPD.
* `visits` — acessos ao site (origem aproximada, página, imóvel/bairro consultado, usuário logado). **Sem IP.**
* `settings` — IPs ignorados nas estatísticas, guardados apenas como hash SHA-256.
* `admins` — UIDs com permissão administrativa.

---

## 🔐 Acesso ao Painel Admin
1. Abra `admin.html`.
2. Entre com **Google** (`bittencourtab@gmail.com`), com o usuário interno **`admin`** (e-mail `admin@ilhalarfloripa.com`) ou com um UID cadastrado na coleção `admins`.
3. No primeiro acesso, se a nuvem estiver vazia, use **"Publicar 2 Imóveis Iniciais na Nuvem"** para semear os anúncios D'Pietra e Casa Ingleses.

---

## 🛠️ Como Rodar e Publicar

### Rodar localmente
Basta abrir `index.html` no navegador — ou servir a pasta com um servidor estático:
```bash
npx serve .
```

### Publicar
O deploy é feito pelo **GitHub Pages** a partir do branch principal do repositório `florlindacestas/ilhalarfloripa`.

> **Cache:** ao alterar `style.css` ou qualquer arquivo em `assets/js/`, troque o parâmetro de versão (`?v=...`) nas tags `<link>` e `<script>` dos HTMLs. Isso garante que os visitantes recebam a versão nova sem precisar limpar o cache.

### Atualizar regras/índices do Firestore
```bash
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

---

## 📊 Controle de Acessos (somente visualização)
No painel, o card **Acessos ao Portal** mostra a origem aproximada (cidade/estado), os bairros/cidades mais consultados e os últimos acessos — incluindo o **usuário cadastrado** que acessou, quando houver login.

* Acessos feitos por **administrador logado** não entram na contagem.
* **Ignorar meu IP atual** cadastra o IP da sua casa (guardado apenas como hash SHA-256, nunca o IP) para que os acessos desse dispositivo não sejam contabilizados.
* **Zerar Acessos** apaga somente o histórico de acessos — **nunca** usuários, cadastros ou anúncios.

---

## 📦 Backup
No painel administrativo (`admin.html`):
* **Exportar backup:** baixa todos os anúncios em um arquivo `.json`.
* **Importar backup:** restaura o arquivo, revalidando cada anúncio pelas regras do Firestore.

---

## 📱 Redes Sociais
* Instagram: [@ilhalarfloripa](https://www.instagram.com/ilhalarfloripa/)
* Facebook: [ilhalarfloripa](https://www.facebook.com/ilhalarfloripa/)

---

## 📄 Documentação Oficial
A especificação completa, premissas invioláveis e roadmap estão em **[`CONSTITUICAO_PROJETO.md`](CONSTITUICAO_PROJETO.md)**.
