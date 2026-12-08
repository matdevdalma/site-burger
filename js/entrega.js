// ==========================================================
// ENTREGA POR KM
//
// O dono preenche na planilha (aba "entrega") uma tabela:
//     km | taxa
//      1 | 5,00      ← até 1 km
//      2 | 6,00      ← até 2 km
//      …
//      8 | 13,00     ← último = raio máximo de entrega
// e, na aba "loja", a posição da loja (lat e lng: clique com o
// botão direito no Google Maps → os dois números aparecem).
//
// Do lado do cliente, descobrimos ONDE ele está de dois jeitos:
//   • CEP → ViaCEP (endereço) → OpenStreetMap (coordenadas)
//   • "Usar minha localização" → GPS do aparelho
// Com as duas coordenadas, calculamos a distância e olhamos a tabela.
//
// Tudo grátis e sem chave de API. ViaCEP e OpenStreetMap
// (Nominatim) aceitam chamadas direto do navegador.
// ==========================================================

// A distância em linha reta é sempre MENOR que o caminho de rua.
// Multiplicar por ~1,3 é uma aproximação comum para trajeto urbano.
const FATOR_RUA = 1.3;

// ---------- CONTAS (funções puras: sem tela, sem internet) ----------

// Fórmula de Haversine: distância entre dois pontos na superfície
// de uma esfera (a Terra), a partir de latitude e longitude.
function distanciaKm(a, b) {
  const R = 6371; // raio da Terra em km
  const rad = (graus) => (graus * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// distância de rua estimada, com 1 casa decimal
const distanciaRua = (a, b) => Math.round(distanciaKm(a, b) * FATOR_RUA * 10) / 10;

// Acha a 1ª faixa que cobre a distância. As faixas vêm ordenadas
// por km (planilha.js ordena). Passou da última → fora da área.
function taxaPorDistancia(km, faixas) {
  const faixa = faixas.find((f) => km <= f.km);
  return faixa ? { ok: true, taxa: faixa.taxa, km } : { ok: false, km, raio: faixas.at(-1)?.km };
}

// a loja tem coordenadas e tabela? então a entrega é por km
const entregaPorKm = (loja, faixas) =>
  Number.isFinite(loja.lat) && Number.isFinite(loja.lng) && faixas.length > 0;

// ---------- INTERNET ----------

// "01310-100" → { rua, bairro, cidade, uf }
async function buscarCep(cep) {
  const digitos = String(cep).replace(/\D/g, '');
  if (digitos.length !== 8) throw new Error('CEP precisa ter 8 números.');
  const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);
  const dados = await resposta.json();
  if (dados.erro) throw new Error('CEP não encontrado.');
  return { rua: dados.logradouro, bairro: dados.bairro, cidade: dados.localidade, uf: dados.uf, cep: digitos };
}

// Nominatim: endereço → coordenadas. Tenta do mais preciso ao mais amplo.
async function buscarCoordenadas({ rua, cidade, uf, cep }) {
  const base = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&';
  const tentativas = [
    rua && `street=${encodeURIComponent(rua)}&city=${encodeURIComponent(cidade)}&state=${encodeURIComponent(uf)}`,
    cep && `postalcode=${cep.slice(0, 5)}-${cep.slice(5)}`,
  ].filter(Boolean);

  for (const busca of tentativas) {
    const resposta = await fetch(base + busca, { headers: { 'Accept-Language': 'pt-BR' } });
    const [lugar] = await resposta.json();
    if (lugar) return { lat: Number(lugar.lat), lng: Number(lugar.lon) };
  }
  throw new Error('Não achamos esse endereço no mapa.');
}

// Nominatim ao contrário: coordenadas → rua e bairro (para preencher o formulário)
async function buscarEndereco({ lat, lng }) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=18&lat=${lat}&lon=${lng}`;
  const resposta = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' } });
  const { address = {} } = await resposta.json();
  return {
    rua: address.road || '',
    numero: address.house_number || '',
    bairro: address.suburb || address.neighbourhood || address.city_district || '',
    cep: (address.postcode || '').replace(/\D/g, ''),
  };
}

// GPS do aparelho em forma de Promise (a API original usa callbacks)
function pegarLocalizacao() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Seu navegador não tem localização.'));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (erro) => reject(new Error(erro.code === 1 ? 'Você não permitiu a localização.' : 'Não deu para achar sua localização.')),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}

if (typeof module !== 'undefined') module.exports = { distanciaKm, distanciaRua, taxaPorDistancia, entregaPorKm };
