# GUIA DO CIDADÃO TERESINENSE

Site single-page que apresenta uma base de conhecimento com serviços públicos essenciais de Teresina, permitindo busca por texto, filtros por categoria e integração (opcional) com um modelo LLM (ex.: Gemini) via proxy.

## Estrutura
- `index.html` — página principal
- `style.css` — estilos
- `script.js` — lógica de cliente (carrega `services.json`, filtros, pesquisa)
- `services.json` — base de dados com serviços (fornecida)
- `server.js` — servidor Node/Express (rota de proxy `/api/search` e fallback local)
- `.env` — variável `GEMINI_API_KEY` (adicionar sua chave)
  
## Funcionalidades
- Busca por texto (campo no topo — "Escreva seu problema/situação/dúvida").
- Filtros por tipo (Educação e Emprego, Transporte e Mobilidade, Serviços Essênciais, Justiça e Cidadania, Assistencia Social, Segurança, Saúde Pública).
- Exibição de resultados com dados principais (telefone, whatsapp, endereço, horário, tags).
- Integração preparada para LLM (via `server.js`): se você colocar `GEMINI_API_KEY` real, adapte o bloco comentado em `server.js` para chamar o endpoint do seu provedor Gemini.
- Fallback local: enquanto não houver chave/integração configurada, o servidor faz *matching* local por palavras-chave e responde normalmente.

## Como rodar localmente (modo recomendado)
1. Clone/copiar a pasta do projeto.
2. Instale dependências:
   ```bash
   npm init -y
   npm install express dotenv node-fetch@2
