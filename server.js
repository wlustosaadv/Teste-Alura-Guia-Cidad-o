// server.js
const express = require("express");
const path = require("path");
const fs = require("fs").promises;
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "/")));

// ROTA PRINCIPAL
app.post("/api/search", async (req, res) => {
  const { query } = req.body || {};
  if (!query) return res.status(400).json({ error: "query required" });

  // Carrega base local
  const servicesRaw = await fs.readFile(path.join(__dirname, "data.json"), "utf8");
  const data = JSON.parse(servicesRaw);
  const list = Array.isArray(data.servicos) ? data.servicos : data;

  // MATCH LOCAL
  function localMatch(q) {
    const ql = q.toLowerCase();
    return list.filter((s) => {
      const hay = [
        s.Nome,
        s.Serviços,
        s["Como pode te ajudar"],
        Array.isArray(s["Palavras chave"]) ? s["Palavras chave"].join(" ") : "",
        s.Endereço,
        s["Área de atuação"],
        s["Site oficial"],
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(ql);
    });
  }

  const GEMINI_KEY = process.env.GEMINI_API_KEY;

  // ✅ SE TEM API KEY → CHAMA API DIRETA
  if (GEMINI_KEY) {
    try {
      const prompt = `
Você é um assistente do site Lista Cidadã.
Mensagem do usuário: "${query}"

Com base nos serviços abaixo, diga QUAL serviço mais provavelmente ajuda essa pessoa:

${JSON.stringify(list)}

Responda APENAS com:
"Sugestão: [nome do serviço]"
`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${GEMINI_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }],
              },
            ],
          }),
        }
      );

      const result = await response.json();

      // PECAR POR SIMPLICIDADE:
      let aiText =
      result?.candidates?.[0]?.content?.parts?.[0]?.text ||
      result?.candidates?.[0]?.content?.parts?.[0]?.content ||
      result?.candidates?.[0]?.output_text ||
      result?.text ||
      null;

      if (!aiText) {
        console.log("DEBUG RESPOSTA API:", JSON.stringify(result, null, 2));
        aiText = "Não consegui interpretar, tente outra forma.";
      }

      aiText = aiText.trim();


      return res.json({
        assistantText: aiText,
        matches: localMatch(query),
      });
    } catch (err) {
      console.error("ERRO API:", err);
    }
  }

  // ✅ SEM API → SOMENTE LOCAL
  const matches = localMatch(query);
  return res.json({
    assistantText: `Com base no que você pesquisou, foram encontrados ${matches.length} resultado(s).`,
    matches,
  });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
