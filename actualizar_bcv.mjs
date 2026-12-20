import fs from "fs";
import https from "https";

function fetchBcvHtml() {
  return new Promise((resolve, reject) => {
    const req = https.get(
      "https://www.bcv.org.ve/",
      { rejectUnauthorized: false, headers: { "User-Agent": "Mozilla/5.0" } },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve(data));
      }
    );
    req.setTimeout(15000, () => req.destroy(new Error("Timeout BCV")));
    req.on("error", reject);
  });
}

function extractVal(html, id) {
  const re = new RegExp(
    `id=["' ]*${id}["' ][\\s\\S]{0,600}?<strong[^>]*>\\s*([0-9.]+,[0-9]+)\\s*<\\/strong>`,
    "i"
  );
  const m = html.match(re);
  return m && m[1] ? parseFloat(m[1].replace(/\./g, "").replace(",", ".")) : 0;
}

const html = await fetchBcvHtml();
const usd = extractVal(html, "dolar");
const eur = extractVal(html, "euro");
const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const fechaMatch = plain.match(
  /Fecha\s+Valor[:\s]+([A-Za-záéíóúÁÉÍÓÚñÑ]+,\s*\d{1,2}\s+[A-Za-záéíóúÁÉÍÓÚñÑ]+\s+\d{4})/i
);

if (usd <= 100 || eur <= 100) {
  console.error("❌ No se pudieron leer las tasas desde bcv.org.ve");
  process.exit(1);
}

const payload = {
  usd,
  eur,
  fechaValor: fechaMatch && fechaMatch[1] ? fechaMatch[1].trim() : "",
  updatedAt: new Date().toISOString(),
  source: "bcv.org.ve (directo)",
};

fs.writeFileSync("bcv.json", JSON.stringify(payload, null, 2));
console.log("✅ Tasas guardadas en bcv.json:", payload);
