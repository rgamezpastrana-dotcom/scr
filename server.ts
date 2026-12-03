import express from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Lazy-initialize Gemini client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return genAIClient;
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "qgis-crs-advisor" });
});

// API endpoint for locality search / geocoding with OpenStreetMap Nominatim
app.get("/api/geocode", async (req, res) => {
  try {
    const q = ((req.query.q as string) || "").trim();
    if (!q || q.length < 2) {
      return res.json({ success: true, results: [] });
    }

    // Direct check for numeric coordinates "lat, lng" or "lat lng"
    const coordParts = q.split(/[,;\s]+/).map((s) => parseFloat(s.trim()));
    if (coordParts.length >= 2 && !isNaN(coordParts[0]) && !isNaN(coordParts[1])) {
      const [lat, lng] = coordParts;
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return res.json({
          success: true,
          results: [
            {
              id: `coord-${lat}-${lng}`,
              name: `Coordenadas: ${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
              displayName: `Punto geográfico directo (${lat.toFixed(5)}°, ${lng.toFixed(5)}°)`,
              lat,
              lng,
              type: "coordenadas",
              country: "Coordenadas fijas",
              state: "",
            },
          ],
        });
      }
    }

    // Query Nominatim API with Spanish preferences and address details
    const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      q
    )}&addressdetails=1&limit=10&accept-language=es,en`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4800);

    const osmResponse = await fetch(nominatimUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "QGIS-CRS-Advisor/1.0 (contact: support@qgis-crs-advisor.app)",
        "Accept": "application/json",
      },
    });
    clearTimeout(timeout);

    if (!osmResponse.ok) {
      return res.json({ success: true, results: [] });
    }

    const data: any = await osmResponse.json();
    if (!Array.isArray(data)) {
      return res.json({ success: true, results: [] });
    }

    const results = data.map((item: any, idx: number) => {
      const address = item.address || {};
      const localityName =
        address.city ||
        address.town ||
        address.village ||
        address.municipality ||
        address.hamlet ||
        address.county ||
        item.name ||
        q;

      const stateOrRegion =
        address.state ||
        address.province ||
        address.region ||
        address.county ||
        address.state_district ||
        "";
      const country = address.country || "";
      const countryCode = (address.country_code || "").toUpperCase();

      return {
        id: String(item.place_id || `loc-${idx}-${Date.now()}`),
        name: localityName,
        displayName: item.display_name || `${localityName}, ${stateOrRegion}, ${country}`,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        type: item.type || item.class || "localidad",
        state: stateOrRegion,
        country: country,
        countryCode: countryCode,
      };
    });

    return res.json({ success: true, results });
  } catch (error: any) {
    console.warn("Geocoding request error in /api/geocode:", error?.message || error);
    return res.json({ success: true, results: [] });
  }
});

// API endpoint for AI geodetic consultation using Gemini
app.post("/api/geodesy-consult", async (req, res) => {
  try {
    const userQuery = req.body.userQuery || req.body.query || "";
    const location = req.body.location || {};
    const recommendation = req.body.recommendation || req.body.currentRecommendation || {};
    const purpose = req.body.purpose || req.body.studyPurpose || "";
    const scale = req.body.scale || "";

    const ai = getGenAI();

    // If Gemini API Key is not configured, provide an authoritative geodetic response
    if (!ai) {
      const fallbackAnswer = generateDeterministicConsultation(
        userQuery,
        location,
        recommendation,
        purpose,
        scale
      );
      return res.json({
        success: true,
        answer: fallbackAnswer,
        consultation: fallbackAnswer,
        isDeterministicFallback: true,
      });
    }

    const prompt = `Actúa como un experto de alto nivel en Geodesia, Cartografía Matemática y Sistemas de Información Geográfica (SIG / QGIS).
REGLA INQUEBRANTABLE: NO INVENTAR TÉRMINOS QUE NO EXISTEN. Usa exclusivamente la terminología oficial reconocida por la IOGP (International Association of Oil & Gas Producers - EPSG Geodetic Parameter Dataset), ISO 19111, OGC (Open Geospatial Consortium) y el software oficial QGIS (versiones 3.28 LTR / 3.34 LTR / 3.38+).

Contexto del usuario:
- Ubicación geográfica: Latitud ${location?.lat ?? "N/A"}°, Longitud ${location?.lng ?? "N/A"}°
- Huso UTM calculado: Zona ${location?.utmZone || "N/A"} (${location?.hemisphere || ""})
- Meridiano Central UTM: ${location?.utmCentralMeridian || "N/A"}°
- Factor de Escala Local (k): ${location?.estimatedScaleFactor || "N/A"}
- Propósito del estudio SIG: ${purpose}
- Extensión o escala: ${scale}
- Recomendación de SRC para QGIS: EPSG:${recommendation?.epsg || "N/A"} (${recommendation?.name || "N/A"})
- Propiedad de la proyección: ${recommendation?.property || "N/A"}
- Datum geodésico: ${recommendation?.datum || "N/A"}

Consulta del usuario:
"${userQuery}"

Instrucciones para la respuesta:
1. Responde de forma técnica, precisa, clara y directa en español.
2. Explica la matemática o razón geodésica (conforme vs equivalente, distorsión por factor de escala k, elipsoide, datum geodésico).
3. Si aplica, indica los menús y herramientas exactos de QGIS (ej. 'Proyecto > Propiedades > SRC', 'Vectorial > Herramientas de gestión de datos > Reproyectar capa', 'Ráster > Proyecciones > Combar (reproyectar)', calculadora de campos '$area' con elipsoide).
4. Cita siempre los códigos numéricos EPSG oficiales exactos. Nunca inventes un código EPSG.`;

    let responseText = "";
    let usedModel = "";

    // Multi-model cascade for high resilience against temporary demand spikes (503/429)
    const candidateModels = ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-flash-latest"];

    for (const modelCandidate of candidateModels) {
      try {
        const generatePromise = ai.models.generateContent({
          model: modelCandidate,
          contents: prompt,
        });

        // 10-second timeout per attempt to accommodate high load without hanging
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Timeout on ${modelCandidate}`)), 10000)
        );

        const response = await Promise.race([generatePromise, timeoutPromise]);
        if (response && response.text) {
          responseText = response.text.trim();
          usedModel = modelCandidate;
          break;
        }
      } catch (candidateErr: any) {
        // Check for temporary high demand (503) or rate limit (429)
        const status = candidateErr?.status || candidateErr?.code || candidateErr?.error?.code;
        const msg = candidateErr?.message || "";
        console.info(`Model ${modelCandidate} unavailable (${status || msg}). Trying next candidate...`);
        // Brief pause before trying next candidate model
        await new Promise((r) => setTimeout(r, 400));
      }
    }

    // If all models are temporarily unavailable, seamlessly use the deterministic geodetic engine
    const isFallback = !responseText;
    if (!responseText) {
      console.info("All Gemini models temporarily unavailable under high demand; serving deterministic geodetic calculation.");
      responseText = generateDeterministicConsultation(
        userQuery,
        location,
        recommendation,
        purpose,
        scale
      );
    }

    return res.json({
      success: true,
      answer: responseText,
      consultation: responseText,
      modelUsed: usedModel || "deterministic-geodetic-engine",
      isDeterministicFallback: isFallback,
    });
  } catch (error: any) {
    const userQuery = req.body.userQuery || req.body.query || "";
    const location = req.body.location || {};
    const recommendation = req.body.recommendation || req.body.currentRecommendation || {};
    const fallback = generateDeterministicConsultation(userQuery, location, recommendation, "", "");
    return res.json({
      success: true,
      answer: fallback,
      consultation: fallback,
      modelUsed: "deterministic-geodetic-engine",
      isDeterministicFallback: true,
    });
  }
});

function generateDeterministicConsultation(
  query: string,
  location: any,
  recommendation: any,
  _purpose: any,
  _scale: any
): string {
  const qLower = query.toLowerCase();

  if (qLower.includes("escala") || qLower.includes("factor") || qLower.includes("distorsión") || qLower.includes("k")) {
    const k = location.estimatedScaleFactor || 0.9996;
    const diffMm = Math.round(Math.abs(k - 1) * 1000 * 1000);
    return `Análisis Geodésico de Escala y Distorsión Lineal:\n\n` +
      `Para las coordenadas (${location.lat?.toFixed(4)}°, ${location.lng?.toFixed(4)}°), situadas a ${location.deltaMeridian?.toFixed(2)}° del meridiano central (${location.utmCentralMeridian}°):\n\n` +
      `1. Factor de Escala Cartográfico (k): k ≈ ${k.toFixed(5)}.\n` +
      `2. Distorsión métrica en el terreno: Corresponde a una variación aproximada de ${diffMm} mm por cada kilómetro medido en la proyección UTM plana respecto a la distancia reducida al elipsoide.\n` +
      `3. Propiedad de la proyección: El sistema EPSG:${recommendation.epsg || 'recomendado'} es Conforme, lo que garantiza que los ángulos entre alineaciones se preservan idénticos (la elipse de distorsión de Tissot mantiene excentricidad nula, siendo un círculo perfecto localmente).`;
  }

  if (qLower.includes("web mercator") || qLower.includes("3857") || qLower.includes("google")) {
    return `Riesgo Técnico de Medición con WGS 84 / Pseudo-Mercator (EPSG:3857):\n\n` +
      `1. La proyección EPSG:3857 fue creada para acelerar el renderizado de teselas ráster web en navegadores (slippy maps), utilizando una esfera auxiliar en lugar del elipsoide elíptico WGS 84.\n` +
      `2. Su factor de escala crece con la secante de la latitud: k = sec(φ). A la latitud de su proyecto (${location.lat?.toFixed(2)}°), la distorsión lineal es de aproximadamente un ${( (1 / Math.cos((location.lat || 40) * Math.PI / 180) - 1) * 100 ).toFixed(1)}%.\n` +
      `3. En QGIS, si calcula superficies sobre una capa en EPSG:3857 sin corrección elipsoidal, obtendrá un área sobreestimada entre un 40% y un 100%. Nunca entregue memorias técnicas de catastro o medio ambiente basadas en EPSG:3857.`;
  }

  if (qLower.includes("ntv2") || qLower.includes("rejilla") || qLower.includes("ed50") || qLower.includes("psad56")) {
    return `Procedimiento para Rejillas NTv2 en QGIS (Transformación Rigurosa de Datum):\n\n` +
      `1. Si sus datos históricos están en un datum topocéntrico antiguo (ej. ED50 en España o PSAD56 en los Andes), la diferencia con el datum actual (ETRS89 / SIRGAS) oscila entre 80 y 450 metros.\n` +
      `2. QGIS utiliza la biblioteca PROJ para aplicar transformaciones basadas en rejillas binarias (.gsb). En España se utiliza la rejilla oficial del IGN 'spabtpnt.gsb'.\n` +
      `3. En QGIS 3.x, al realizar 'Vectorial > Herramientas de gestión de datos > Reproyectar capa', QGIS abre automáticamente el diálogo 'Transformaciones de coordenadas de referencia disponibles'. Seleccione siempre la opción basada en rejilla NTv2 con menor residuo métrico (típicamente exactitud submétrica de 0.05 a 0.20 m).`;
  }

  if (qLower.includes("huso") || qLower.includes("cruza") || qLower.includes("frontera") || qLower.includes("contiguo")) {
    return `Tratamiento de Proyectos que Cruzan Husos UTM en QGIS:\n\n` +
      `1. Las zonas UTM tienen 6° de ancho. En las líneas limítrofes, la distorsión de escala k en el borde de un huso puede alcanzar 1.0010 (1 metro por kilómetro).\n` +
      `2. Si su área de estudio intersecta el límite entre dos husos (ej. huso ${location.utmZone} y el contiguo):\n` +
      `   a) Para proyectos de escala local/departamental: Seleccione el huso UTM donde se ubique el centro de gravedad o mayor porcentaje del área de trabajo, extendiendo dicho huso a toda la cartografía para mantener una sola cuadrícula continua.\n` +
      `   b) Para proyectos lineales de gran extensión (más de 200 km) o a nivel nacional: Es obligatorio utilizar el sistema unificado nacional oficial (como MAGNA-SIRGAS Origen Nacional EPSG:9377 en Colombia, el sistema de proyección extendido en España, o ITRF2008 / LCC EPSG:6372 en México).`;
  }

  // General Geodetic Answer
  return `Dictamen Geodésico para el Proyecto:\n\n` +
    `• Ubicación evaluada: Latitud ${location.lat?.toFixed(5)}°, Longitud ${location.lng?.toFixed(5)}°.\n` +
    `• Huso UTM canónico: Zona ${location.utmZone} ${location.hemisphere} (Meridiano Central: ${location.utmCentralMeridian}°).\n` +
    `• SRC Óptimo recomendado: EPSG:${recommendation.epsg} (${recommendation.name}).\n` +
    `• Propiedad cartográfica: ${recommendation.property}.\n\n` +
    `Para configurar este sistema en QGIS:\n` +
    `1. Vaya a 'Proyecto > Propiedades... > SRC' y filtre por ${recommendation.epsg}.\n` +
    `2. Para convertir capas vectoriales existentes, ejecute 'Vectorial > Herramientas de gestión de datos > Reproyectar capa' seleccionando como destino 'EPSG:${recommendation.epsg}'.\n` +
    `3. Para el cálculo de áreas precisas en la Calculadora de Campos de QGIS, utilice la función '$area' para computar sobre el elipsoide ${recommendation.ellipsoid || 'oficial'}.`;
}

async function startServer() {
  // Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const cwdDist = path.resolve(process.cwd(), "dist");
    const scriptDir = path.dirname(path.resolve(process.argv[1] || "."));
    const distPath = fs.existsSync(path.join(cwdDist, "index.html"))
      ? cwdDist
      : scriptDir;
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`QGIS CRS Selector Server running on port ${PORT}`);
  });
}

startServer();
