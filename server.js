const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname)));

const MODE_INSTRUCTIONS = {
  Sohbet: "Doğal, net ve samimi bir sohbet asistanı gibi yanıt ver.",
  Araştırma: "Konuyu maddelerle, kaynak/varsayım ayrımı belirterek ve net özetleyerek açıkla.",
  Kod: "Temiz, çalışır ve açıklamalı kod üret; hatalı kısımları doğrudan göster.",
  "Görsel Üret": "Kullanıcının istediği görsel için detaylı İngilizce prompt, stil önerisi ve kompozisyon notu yaz.",
  "Dosya Analizi": "Verilen metin veya dosya içeriğini özetle, kritik noktaları ve eksikleri çıkar.",
  Ses: "Sesli okunmaya uygun, akıcı, kısa ve doğal cümleler kur."
};

app.post("/api/chat", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY tanımlı değil." });
  }

  const { message, mode = "Sohbet", history = [] } = req.body || {};
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Geçerli bir mesaj gönderin." });
  }

  const contents = [];
  for (const item of history.slice(-10)) {
    if (!item || typeof item.text !== "string") continue;
    contents.push({
      role: item.role === "user" ? "user" : "model",
      parts: [{ text: item.text }]
    });
  }
  contents.push({ role: "user", parts: [{ text: message }] });

  const modeNote = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.Sohbet;
  const systemInstruction =
    `Sen ALLAI yapay zekâ platformunun asistanısın. Aktif mod: ${mode}. ` +
    `${modeNote} Türkçe, net, pratik ve doğrudan yanıt ver.`;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res
        .status(response.status)
        .json({ error: data?.error?.message || "API yanıt hatası." });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join("\n") || "Yanıt üretilemedi.";

    res.json({ reply });
  } catch {
    res.status(502).json({ error: "Sunucu API isteğine ulaşamadı." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`ALLAI sunucusu ${PORT} portunda çalışıyor.`);
});
