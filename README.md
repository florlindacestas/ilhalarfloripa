# Ilha Lar Floripa (ilhalarfloripa.com)

> **Portal gratuito de anúncios de aluguéis de imóveis em Florianópolis e Região Metropolitana.**

---

## 🌴 Sobre o Projeto
O **Ilha Lar Floripa** foi criado para conectar diretamente proprietários e locatários de Florianópolis e região (Ingleses, Carianos, Campeche, Canasvieiras, Lagoa, Centro, São José, Palhoça, etc.), tanto para **Aluguel Anual** quanto para **Temporada**.

---

## 🚀 Estrutura Atual (Armazenamento na Máquina)

O projeto está totalmente configurado para rodar e armazenar os dados **direto nesta máquina**, sem depender de servidores pagos de início:

1. **`index.html` (Vitrine Principal):**
   - Catálogo de imóveis com fotos em alta qualidade.
   - Filtros por Tipo de Locação (Anual / Temporada), Bairro de Floripa e Região, e quantidade de quartos.
   - Busca textual instantânea.
   - Botão direto para contato no **WhatsApp** com mensagem pré-formatada citando o imóvel.
   - Modal com fotos ampliadas, regras, comodidades e detalhes completos.

2. **`anunciar.html` (Postagem / Cadastro de Imóveis Gratuito):**
   - Formulário completo para postagem de aluguel anual ou temporada.
   - Upload de múltiplas fotos com compressão automática em Canvas (não sobrecarrega a memória nem o disco).
   - Seleção de comodidades (ar-condicionado, sacada com churrasqueira, piscina, pet friendly, Wi-Fi, portão eletrônico, etc.).
   - Gravação instantânea no banco de dados local.

3. **`admin.html` (Gerenciamento e Backup):**
   - Painel para listar todos os imóveis armazenados.
   - Pausar ou Ativar anúncios na vitrine (ideal para quando o imóvel for alugado).
   - Excluir anúncios.
   - **Backup e Restauração em 1-Clique:** Exporta todos os anúncios e fotos para um arquivo `.json` de backup e permite restaurar a qualquer momento.

4. **`assets/js/db.js` (Camada de Armazenamento Local):**
   - Utiliza a tecnologia **IndexedDB** do navegador, suportando grande volume de dados e fotos sem o limite de 5MB do LocalStorage comum.
   - Desenvolvido de forma modular: quando você registrar o domínio **`ilhalarfloripa.com`**, a camada pode ser conectada a uma API remota ou Firebase/Supabase trocando apenas a conexão.

---

## 🖼️ Onde Colocar a sua Logo
Você informou que já possui a logo da **Ilha Lar Floripa**. Para exibi-la no cabeçalho do site:
1. Copie o seu arquivo de imagem para a pasta:  
   👉 `C:\Users\Admin\ilhalar\assets\images\`
2. Renomeie o arquivo para:  
   👉 **`logo.png`**  
   *(Se for `.jpg`, pode renomear para `logo.jpg` ou substituir a extensão).*

*Caso a logo ainda não esteja na pasta, o site exibe automaticamente um ícone praiano estilizado com o nome do portal como alternativa visual.*

---

## 🌐 Como Acessar Agora na sua Máquina
Basta dar um duplo clique em qualquer um dos arquivos HTML ou abrir no navegador:
* Vitrine Principal: [`file:///C:/Users/Admin/ilhalar/index.html`](file:///C:/Users/Admin/ilhalar/index.html)
* Postar Anúncio: [`file:///C:/Users/Admin/ilhalar/anunciar.html`](file:///C:/Users/Admin/ilhalar/anunciar.html)
* Painel de Gerenciamento / Backup: [`file:///C:/Users/Admin/ilhalar/admin.html`](file:///C:/Users/Admin/ilhalar/admin.html)
