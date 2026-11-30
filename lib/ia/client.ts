import "server-only";

/**
 * Appel d'une IA gratuite via l'interface « OpenAI-compatible » (chat/completions),
 * que proposent Groq, Mistral, OpenRouter, Google Gemini, etc.
 *
 * Variables (côté serveur uniquement) :
 *   LLM_API_KEY  la clé gratuite du fournisseur (sans elle : analyse simple, sans IA)
 *   LLM_API_URL  adresse du fournisseur (défaut : Groq https://api.groq.com/openai/v1)
 *   LLM_MODEL    nom du modèle (facultatif : on choisit un bon modèle disponible tout seul)
 */

const URL_PAR_DEFAUT = "https://api.groq.com/openai/v1";

export const iaConfiguree = () => Boolean(process.env.LLM_API_KEY?.trim());
const base = () => (process.env.LLM_API_URL?.trim() || URL_PAR_DEFAUT).replace(/\/+$/, "");
const entetes = () => ({ authorization: `Bearer ${process.env.LLM_API_KEY!.trim()}`, "content-type": "application/json" });

export class ErreurIA extends Error {
  constructor(message: string, readonly code: "cle" | "limite" | "modele" | "reseau" | "reponse") { super(message); }
}

/** Les modèles qu'on préfère, du plus au moins capable pour une analyse nuancée en français. */
const PREFERES = [/llama-?3\.3.*70b/i, /gpt-oss-?120b/i, /llama-?4/i, /mistral-large/i, /gemini.*flash/i, /70b/i, /gpt-oss-?20b/i, /8b/i];
const A_EXCLURE = /whisper|guard|tts|embed|vision-preview|orpheus|safeguard|moderation|prompt-guard/i;

let modeleChoisi: string | null = null;

async function choisirModele(): Promise<string> {
  const impose = process.env.LLM_MODEL?.trim();
  if (impose) return impose;
  if (modeleChoisi) return modeleChoisi;
  try {
    const rep = await fetch(`${base()}/models`, { headers: entetes(), signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (rep.ok) {
      const json = (await rep.json()) as { data?: { id: string }[] };
      const ids = (json.data ?? []).map((m) => m.id).filter((id) => !A_EXCLURE.test(id));
      for (const motif of PREFERES) {
        const trouve = ids.find((id) => motif.test(id));
        if (trouve) return (modeleChoisi = trouve);
      }
      if (ids[0]) return (modeleChoisi = ids[0]);
    }
  } catch { /* on retombe sur le modèle par défaut */ }
  return "llama-3.3-70b-versatile";
}

/** Demande une réponse JSON à l'IA. Lève une ErreurIA lisible si ça ne marche pas. */
export async function demanderJSON(systeme: string, utilisateur: string, options: { maxTokens?: number } = {}): Promise<{ json: unknown; modele: string }> {
  if (!iaConfiguree()) throw new ErreurIA("Aucune clé IA configurée.", "cle");
  const modele = await choisirModele();
  let rep: Response;
  try {
    rep = await fetch(`${base()}/chat/completions`, {
      method: "POST",
      headers: entetes(),
      body: JSON.stringify({
        model: modele, temperature: options.maxTokens && options.maxTokens > 700 ? 0.4 : 0, max_tokens: options.maxTokens ?? 700,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: systeme }, { role: "user", content: utilisateur }],
      }),
      signal: AbortSignal.timeout(40_000),
      cache: "no-store",
    });
  } catch {
    throw new ErreurIA("L'IA ne répond pas (réseau).", "reseau");
  }
  if (rep.status === 401 || rep.status === 403) throw new ErreurIA("La clé IA est refusée. Vérifie LLM_API_KEY.", "cle");
  if (rep.status === 429) throw new ErreurIA("Limite gratuite de l'IA atteinte. Ça repart tout seul plus tard.", "limite");
  if (rep.status === 404 || rep.status === 400) {
    const txt = await rep.text().catch(() => "");
    throw new ErreurIA(`Modèle ou adresse IA introuvable (${modele}). ${txt.slice(0, 120)}`, "modele");
  }
  if (!rep.ok) throw new ErreurIA(`L'IA a répondu ${rep.status}.`, "reseau");

  const corps = (await rep.json()) as { choices?: { message?: { content?: string } }[] };
  const brut = corps.choices?.[0]?.message?.content ?? "";
  const nettoye = brut.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    return { json: JSON.parse(nettoye), modele };
  } catch {
    const m = /\{[\s\S]*\}/.exec(nettoye);
    if (m) { try { return { json: JSON.parse(m[0]), modele }; } catch { /* tombe plus bas */ } }
    throw new ErreurIA("L'IA a répondu dans un format inattendu.", "reponse");
  }
}
