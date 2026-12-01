/**
 * Ilha Lar Floripa - Lógica de Postagem de Anúncios
 */

let uploadedPhotos = [];

// Ajusta tipo de periodicidade e rótulo de preço com base no tipo de aluguel
function ajustarTipoLocacao() {
  const rentalType = document.getElementById('rentalType').value;
  const period = document.getElementById('period');
  const labelPreco = document.getElementById('label-preco');

  if (rentalType === 'temporada') {
    period.value = 'diaria';
    labelPreco.innerText = 'Valor da Diária (R$) *';
  } else {
    period.value = 'mes';
    labelPreco.innerText = 'Valor do Aluguel Mensal (R$) *';
  }
}

// Ajusta regiões sugeridas dependendo da cidade
function ajustarRegioes() {
  const city = document.getElementById('city').value;
  const region = document.getElementById('region');

  if (city !== 'Florianópolis') {
    region.value = 'Região Metropolitana';
  } else {
    if (region.value === 'Região Metropolitana') {
      region.value = 'Norte da Ilha';
    }
  }
}

// Máscara simples de telefone
function mascararTelefone(input) {
  let v = input.value.replace(/\D/g, "");
  if (v.length > 11) v = v.substring(0, 11);
  if (v.length > 6) {
    input.value = `(${v.substring(0, 2)}) ${v.substring(2, 7)}-${v.substring(7)}`;
  } else if (v.length > 2) {
    input.value = `(${v.substring(0, 2)}) ${v.substring(2)}`;
  } else {
    input.value = v;
  }
}

// Compressão de imagens usando Canvas para otimizar o armazenamento local
function compressImage(file, maxWidth = 1200, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (e) => reject(e);
    };
    reader.onerror = (e) => reject(e);
  });
}

// Manipula seleção de fotos
async function handleFotoUpload(event) {
  const files = Array.from(event.target.files);
  if (!files.length) return;

  for (const file of files) {
    try {
      const compressedDataUrl = await compressImage(file);
      uploadedPhotos.push(compressedDataUrl);
    } catch (err) {
      console.error("Erro ao comprimir imagem:", err);
    }
  }

  renderizarPreviewFotos();
  event.target.value = '';
}

// Renderiza a grade de pré-visualização de fotos com botão de remoção
function renderizarPreviewFotos() {
  const container = document.getElementById('photo-preview-grid');
  container.innerHTML = '';

  uploadedPhotos.forEach((photoUrl, idx) => {
    const div = document.createElement('div');
    div.className = 'preview-item';
    div.innerHTML = `
      <img src="${photoUrl}" alt="Foto ${idx + 1}">
      <button type="button" class="preview-remove" onclick="removerFoto(${idx})" title="Remover foto">&times;</button>
    `;
    container.appendChild(div);
  });
}

// Remove foto da lista
function removerFoto(index) {
  uploadedPhotos.splice(index, 1);
  renderizarPreviewFotos();
}

// Salva o anúncio no IndexedDB ao enviar o formulário
document.getElementById('form-anuncio').addEventListener('submit', async function(e) {
  e.preventDefault();

  const btnSubmit = document.getElementById('btn-submit');
  btnSubmit.disabled = true;
  btnSubmit.innerText = 'Salvando anúncio na máquina...';

  try {
    // Coletar comodidades marcadas
    const amenities = [];
    document.querySelectorAll('input[name="amenity"]:checked').forEach(cb => {
      amenities.push(cb.value);
    });

    // Se nenhuma foto foi enviada, colocar uma foto padrão da Ilha
    const photosToSave = uploadedPhotos.length > 0 ? uploadedPhotos : [
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80"
    ];

    const novoAnuncio = {
      title: document.getElementById('title').value.trim(),
      rentalType: document.getElementById('rentalType').value,
      price: parseFloat(document.getElementById('price').value),
      period: document.getElementById('period').value,
      caucao: document.getElementById('caucao').value.trim(),
      incluso: document.getElementById('incluso').value.trim(),
      city: document.getElementById('city').value,
      region: document.getElementById('region').value,
      neighborhood: document.getElementById('neighborhood').value.trim(),
      address: document.getElementById('address').value.trim(),
      bedrooms: parseInt(document.getElementById('bedrooms').value) || 1,
      bathrooms: parseInt(document.getElementById('bathrooms').value) || 1,
      garageSpots: parseInt(document.getElementById('garageSpots').value) || 0,
      maxGuests: parseInt(document.getElementById('maxGuests').value) || 1,
      furnished: document.getElementById('furnished').value,
      amenities: amenities,
      description: document.getElementById('description').value.trim(),
      photos: photosToSave,
      advertiserName: document.getElementById('advertiserName').value.trim(),
      advertiserType: document.getElementById('advertiserType').value,
      advertiserPhone: document.getElementById('advertiserPhone').value.replace(/\D/g, ""),
      status: "ativo"
    };

    // Salvar no IndexedDB local
    await window.db.saveProperty(novoAnuncio);

    alert("🎉 Parabéns! Seu anúncio foi publicado com sucesso e armazenado com segurança nesta máquina!");
    window.location.href = "index.html";

  } catch (error) {
    console.error("Erro ao salvar anúncio:", error);
    alert("Ocorreu um erro ao salvar o anúncio localmente. Verifique o console.");
    btnSubmit.disabled = false;
    btnSubmit.innerText = '🚀 Publicar Anúncio Gratuitamente';
  }
});
