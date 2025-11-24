// script.js
// Frontend behavior: carrega data.json, aplica filtros, pesquisa, e consulta endpoint /api/search
// O servidor tem fallback local; se você não usar servidor, a busca local no client já funciona.
// Recomendado: rode o server.js (Node) para ativar proxy Gemini (se desejar).

const SERVICES_JSON = 'data.json';
let services = [];
let activeFilter = 'all';

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const resultsEl = document.getElementById('results');
const assistantMessage = document.getElementById('assistantMessage');
const filterButtons = document.querySelectorAll('.filter-btn');

async function loadServices(){
  try{
    const res = await fetch(SERVICES_JSON);
    services = await res.json();
    if (Array.isArray(services.servicos)) services = services.servicos;
    renderResults(services);
  }catch(e){
    console.error('Erro carregando data.json', e);
    resultsEl.innerHTML = '<div class="card">Erro ao carregar base de dados.</div>';
  }
}

function renderResults(list){
  resultsEl.innerHTML = '';
  if(!list || list.length === 0){
    resultsEl.innerHTML = '<div class="card"><p>Nenhum resultado encontrado.</p></div>';
    return;
  }
  list.forEach(item => {
    const card = document.createElement('article');
    card.className = 'card';
    const title = document.createElement('h3');
    title.textContent = item.Nome || 'Sem nome';
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML = `<strong>Tipo:</strong> ${item.Tipo || ''} ${item["Área de atuação"] ? ` • ${item["Área de atuação"]}` : ''}`;

    const serv = document.createElement('p');
    serv.textContent = item.Serviços || '';

    const kv = document.createElement('div');
    kv.className = 'kv';
    kv.innerHTML = `
      ${item.Telefone ? `<span><strong>Telefone:</strong> ${item.Telefone}</span>` : ''}
      ${item.Whatsapp && item.Whatsapp!=='null' ? `<span><strong>Whatsapp:</strong> ${item.Whatsapp}</span>` : ''}
      ${item.Endereço ? `<span><strong>Endereço:</strong> ${item.Endereço}</span>` : ''}
      ${item["Horário de atendimento"] ? `<span><strong>Horário:</strong> ${item["Horário de atendimento"]}</span>` : ''}
    `;

    const siteLink = item["Site oficial"] ? `<a href="${item["Site oficial"]}" target="_blank" rel="noopener">Site oficial</a>` : '';

    const tags = document.createElement('div');
    tags.className = 'actions';
    if (Array.isArray(item["Palavras chave"])){
      item["Palavras chave"].slice(0,8).forEach(t => {
        const sp = document.createElement('span');
        sp.className = 'tag';
        sp.textContent = t;
        tags.appendChild(sp);
      });
    }

    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(serv);
    card.appendChild(kv);
    if(siteLink) card.appendChild(document.createElement('hr'));
    if(siteLink) {
      const s = document.createElement('div');
      s.innerHTML = siteLink;
      card.appendChild(s);
    }
    card.appendChild(tags);
    resultsEl.appendChild(card);
  });
}

// filtra pelo tipo
function applyFilter(type){
  activeFilter = type;
  filterButtons.forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.type === type ? 'true' : 'false');
  });
  let out = services;
  if(type !== 'all'){
    out = services.filter(s => {
      if(!s.Tipo) return false;
      return s.Tipo.includes(type);
    });
  }
  renderResults(out);
}

// busca local simples: procura por palavra nas chaves relevantes
function localMatch(query){
  const q = query.toLowerCase().trim();
  if(!q) return [];
  // procura por ocorrências em Nome, Serviços, Como pode te ajudar, Palavras chave, Endereço
  return services.filter(s => {
    const haystack = [
      s.Nome,
      s.Serviços,
      s["Como pode te ajudar"],
      (Array.isArray(s["Palavras chave"]) ? s["Palavras chave"].join(' ') : ''),
      s.Endereço,
      s["Área de atuação"],
      s["Site oficial"]
    ].filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

// envia consulta ao servidor para usar o Gemini (se houver). O servidor retornará:
// { assistantText: "...", matches: [...] }.
// Se o servidor não responder, usamos fallback local.
async function askServer(query){
  try{
    const resp = await fetch('/api/search', {
      method: 'POST',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ query })
    });
    if(!resp.ok) throw new Error('Server returned not ok');
    const data = await resp.json();
    return data;
  }catch(e){
    console.warn('Servidor /api/search indisponível, usando fallback local.', e);
    const matches = localMatch(query);
    const fallbackMsg = `Com base no que você pesquisou, o resultado mais relevante foi encontrado entre ${matches.length} item(ns).`;
    return { assistantText: fallbackMsg, matches };
  }
}

async function doSearch(){
  const query = searchInput.value.trim();
  if(!query){
    assistantMessage.textContent = 'Digite sua dúvida ou problema para pesquisar na base.';
    applyFilter(activeFilter); // re-render sem filtro adicional
    return;
  }
  assistantMessage.textContent = 'Aguarde — pesquisando...';
  const { assistantText, matches } = await askServer(query);
  assistantMessage.textContent = assistantText || 'Com base no que você pesquisou, o resultado mais relevante foi:';
  // aplicar filtro ativo aos matches
  let filtered = Array.isArray(matches) ? matches : [];
  if(activeFilter !== 'all'){
    filtered = filtered.filter(s => s.Tipo && s.Tipo.includes(activeFilter));
  }
  renderResults(filtered);
}

// eventos
searchBtn.addEventListener('click', doSearch);
searchInput.addEventListener('keydown', e => {
  if(e.key === 'Enter') doSearch();
});

filterButtons.forEach(b => {
  b.addEventListener('click', () => {
    applyFilter(b.dataset.type);
  });
});

// inicialização
loadServices();
applyFilter('all');
