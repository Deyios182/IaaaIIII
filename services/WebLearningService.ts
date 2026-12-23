/**
 * WebLearningService — Búsqueda Web Real + Aprendizaje de Habilidades
 *
 * BÚSQUEDA: Usa DuckDuckGo Instant Answer API (gratis, sin key).
 * La búsqueda NUNCA se ejecuta automáticamente — siempre requiere
 * confirmación explícita del usuario.
 *
 * SKILLS: Permite a Nova aprender comportamientos personalizados
 * que persisten entre sesiones en Supabase (tabla nova_skills).
 */

import { supabase, isSupabaseConfigured } from './supabaseClient';
import { isSupabaseAvailable } from './MemoryService';

// ============ TIPOS ============

export interface SearchResult {
    title: string;
    snippet: string;
    url?: string;
}

export interface WebSearchPending {
    id: string;
    query: string;
    requestedAt: number;
    confirmed: boolean | null; // null = esperando, true = confirmado, false = cancelado
}

export interface NovaSkill {
    id?: string;
    user_id?: string;
    trigger_phrase: string;  // "cuando diga X" o "modo trabajo"
    behavior: string;        // "sé más seria y reduce tu energía"
    learned_at?: string;
}

// ============ BÚSQUEDA WEB ============

/**
 * Busca en DuckDuckGo Instant Answer API.
 * Gratis, sin key, sin límite de uso estricto.
 * Devuelve un resumen conciso listo para que Nova lo lea.
 */
/**
 * Busca en internet usando múltiples motores con fallback automático.
 *
 * Motor 1: DuckDuckGo HTML (via proxy CORS-libre)   — resultados reales
 * Motor 2: DuckDuckGo Instant Answer API            — respuestas directas
 * Motor 3: OpenRouter AI (si hay API key)            — responde desde conocimiento
 *
 * Siempre devuelve algo útil para Nova.
 */
export async function searchDuckDuckGo(query: string): Promise<string> {
    console.log('🔍 [WebSearch] Buscando:', query);

    // ─── Motor 0: Clima directo sin CORS (wttr.in) ───
    if (/\b(clima|tiempo|lluvia|lloviendo|llovi[oó]|temperatura|pron[oó]stico)\b/i.test(query)) {
        try {
            const loc = query
                .replace(/\b(clima|actual|tiempo|lluvia|lloviendo|llovi[oó]|temperatura|pron[oó]stico|en|de|el|la|hoy|ahora)\b/gi, '')
                .trim() || 'Santiago Chile';
            const res = await fetch(`https://wttr.in/${encodeURIComponent(loc)}?format=3&lang=es`, { signal: AbortSignal.timeout(3000) });
            if (res.ok) {
                const txt = (await res.text()).trim();
                if (txt && !txt.includes('Unknown location')) {
                    console.log(`✅ [WebSearch] Clima wttr.in: ${txt}`);
                    return `Clima actual (${loc}): ${txt}`;
                }
            }
        } catch (e: any) {
            console.warn('[WebSearch] wttr.in falló:', e.message);
        }
    }

    // ─── Motor 1: Electron IPC directo a DuckDuckGo (SIN CORS ni proxies caídos) ───
    try {
        const electronApi = (window as any).electronAPI;
        if (electronApi?.webSearch) {
            const res = await electronApi.webSearch(query);
            if (res?.success && res?.text) {
                console.log('✅ [WebSearch] Electron DuckDuckGo directo exitoso');
                return `Resultados web para "${query}":\n\n${res.text}`;
            }
            if (res?.error) {
                console.warn('[WebSearch] Electron DuckDuckGo sin resultados:', res.error);
            }
        }
    } catch (e: any) {
        console.warn('[WebSearch] Electron IPC falló:', e.message);
    }

    // ─── Motor 1.5: Gemini Google Search Grounding (búsqueda en Google en tiempo real) ───
    try {
        const { generateGeminiContent } = await import('../geminiService');
        const grounded = await generateGeminiContent(
            `Busca en internet información actualizada y responde de forma concisa y precisa en español (máximo 220 palabras) sobre: "${query}"`,
            { enableGoogleSearch: true, temperature: 0.2, maxOutputTokens: 450 }
        );
        if (grounded && grounded.trim().length > 20) {
            console.log('✅ [WebSearch] Gemini Google Search Grounding exitoso');
            return `Resultados web (Google) para "${query}":\n\n${grounded.trim()}`;
        }
    } catch (e: any) {
        console.warn('[WebSearch] Gemini Google Search falló:', e.message);
    }

    // ─── Motor 2: DuckDuckGo HTML via allorigins proxy (solo si no estamos en Electron) ───
    try {
        const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}&kl=es-es`;
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(ddgUrl)}`;

        const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(5000) });
        if (res.ok) {
            const json = await res.json();
            const html: string = json?.contents || '';

            const snippets: string[] = [];
            const titleRe = /class="result__a"[^>]*>([^<]+)<\/a>/g;
            const snippetRe = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;

            const titles: string[] = [];
            let m: RegExpExecArray | null;
            while ((m = titleRe.exec(html)) !== null && titles.length < 5) {
                titles.push(m[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#x27;/g,"'").trim());
            }
            while ((m = snippetRe.exec(html)) !== null && snippets.length < 5) {
                const snip = m[1]
                    .replace(/<[^>]+>/g, '')
                    .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/&#x27;/g,"'")
                    .trim();
                if (snip.length > 20) snippets.push(snip);
            }

            if (snippets.length > 0) {
                const results = snippets.slice(0, 4).map((s, i) => `${titles[i] ? `**${titles[i]}**\n` : ''}${s}`).join('\n\n');
                console.log(`✅ [WebSearch] DuckDuckGo HTML: ${snippets.length} resultados`);
                return `Resultados web para "${query}":\n\n${results}`;
            }
        }
    } catch (e: any) {
        console.warn('[WebSearch] DDG HTML falló:', e.message);
    }

    // ─── Motor 2.5: Wikipedia ES API (respaldo enciclopédico CORS nativo) ───
    try {
        const wikiUrl = `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json&origin=*&srlimit=3`;
        const res = await fetch(wikiUrl, { signal: AbortSignal.timeout(3500) });
        if (res.ok) {
            const data = await res.json();
            const hits = data?.query?.search || [];
            if (hits.length > 0) {
                const results = hits.map((h: any) => {
                    const clean = String(h.snippet || '').replace(/<[^>]+>/g, '').trim();
                    return `**${h.title}**\n${clean}`;
                }).join('\n\n');
                console.log(`✅ [WebSearch] Wikipedia ES: ${hits.length} resultados`);
                return `Resultados para "${query}":\n\n${results}`;
            }
        }
    } catch (e: any) {
        console.warn('[WebSearch] Wikipedia ES falló:', e.message);
    }

    // ─── Motor 2: DuckDuckGo Instant Answer via allorigins proxy (CORS-safe) ───
    try {
        const ddgApiUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
        const proxyUrl2 = `https://api.allorigins.win/get?url=${encodeURIComponent(ddgApiUrl)}`;
        const res = await fetch(proxyUrl2, { signal: AbortSignal.timeout(2000) });
        if (res.ok) {
            const json = await res.json();
            const data = JSON.parse(json?.contents || '{}');
            const parts: string[] = [];
            if (data.AbstractText?.trim()) parts.push(data.AbstractText);
            if (data.Answer?.trim()) parts.push(data.Answer);
            if (data.Definition?.trim() && !parts.length) parts.push(data.Definition);
            if (!parts.length && data.RelatedTopics?.length > 0) {
                const topics = data.RelatedTopics.filter((t: any) => t.Text).slice(0, 3).map((t: any) => `• ${t.Text}`);
                if (topics.length > 0) parts.push(...topics);
            }
            if (parts.length > 0) {
                console.log(`✅ [WebSearch] DDG Instant (proxied): respuesta directa`);
                return parts.join('\n');
            }
        }
    } catch (e: any) {
        console.warn('[WebSearch] DDG Instant proxied falló:', e.message);
    }

    // ─── Motor 3: OpenRouter AI fallback (responde desde su conocimiento) ───
    const openRouterKey = (import.meta as any).env?.VITE_OPENROUTER_API_KEY;
    if (openRouterKey) {
        // Modelos gratuitos actualizados y activos en OpenRouter
        const FREE_MODELS_FAST = [
            'google/gemma-4-26b-a4b-it:free',           // Google Gemma 4 26B
            'google/gemma-4-31b-it:free',               // Google Gemma 4 31B
            'nvidia/nemotron-3.5-lightning:free',        // NVIDIA Nemotron 3.5 Lightning
            'liquid/lfm-3-1.7b:free'                    // LiquidAI LFM3 1.7B
        ];

        console.log('[WebSearch] Usando OpenRouter como fallback para:', query);
        for (const model of FREE_MODELS_FAST) {
            try {
                const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${openRouterKey}`,
                        'HTTP-Referer': 'https://nova-ai.local',
                        'X-Title': 'Nova AI Search',
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model,
                        messages: [{
                            role: 'user',
                            content: `Responde esta búsqueda en español de forma concisa y útil (máximo 200 palabras). Si es algo reciente y no tienes datos, indícalo claramente pero da todo lo que sepas:\n\n"${query}"`
                        }],
                        temperature: 0.3,
                        max_tokens: 300
                    }),
                    signal: AbortSignal.timeout(3500)
                });
                if (res.status === 429) {
                    console.warn(`[WebSearch] OpenRouter ${model} → 429 (rate limit), saltando al siguiente`);
                    await new Promise(r => setTimeout(r, 500));
                    continue;
                }
                if (res.ok) {
                    const data = await res.json();
                    const answer = data.choices?.[0]?.message?.content?.trim();
                    if (answer && answer.length > 20) {
                        console.log(`✅ [WebSearch] OpenRouter respondió con ${model} (${answer.length} chars)`);
                        return `[IA] ${answer}`;
                    }
                } else {
                    console.warn(`[WebSearch] OpenRouter ${model} → ${res.status}`);
                }
            } catch (e: any) {
                console.warn(`[WebSearch] OpenRouter ${model} falló:`, e.message);
            }
        }
    }

    return `Busqué "${query}" pero no pude obtener resultados en este momento. Intenta con términos diferentes o verifica tu conexión a internet.`;
}


// ============ GESTIÓN DE BÚSQUEDAS PENDIENTES ============

// Estado en memoria de búsquedas esperando confirmación
let pendingSearches: Map<string, WebSearchPending> = new Map();

/**
 * Registra una intención de búsqueda pendiente de confirmación.
 * Devuelve el ID de la búsqueda para que la UI lo muestre.
 */
export function requestWebSearch(query: string): WebSearchPending {
    const pending: WebSearchPending = {
        id: `search_${Date.now()}`,
        query,
        requestedAt: Date.now(),
        confirmed: null,
    };
    pendingSearches.set(pending.id, pending);
    console.log(`🔍 [WebLearning] Búsqueda pendiente registrada: "${query}" (id: ${pending.id})`);
    return pending;
}

/**
 * Confirma o cancela una búsqueda pendiente.
 * Si se confirma, ejecuta la búsqueda y devuelve el resultado.
 * Si se cancela, devuelve null.
 */
export async function resolveWebSearch(
    searchId: string,
    confirmed: boolean
): Promise<string | null> {
    const pending = pendingSearches.get(searchId);
    if (!pending) {
        console.warn('⚠️ [WebLearning] ID de búsqueda no encontrado:', searchId);
        return null;
    }

    pendingSearches.delete(searchId);

    if (!confirmed) {
        console.log('🚫 [WebLearning] Búsqueda cancelada por el usuario:', pending.query);
        return null;
    }

    // Ejecutar búsqueda real
    return await searchDuckDuckGo(pending.query);
}

/**
 * Obtiene todas las búsquedas pendientes de confirmación.
 * Usado por la UI del Dashboard para mostrar los chips de confirmación.
 */
export function getPendingSearches(): WebSearchPending[] {
    return Array.from(pendingSearches.values());
}

// ============ SKILLS (HABILIDADES APRENDIDAS) ============

/**
 * Guarda una nueva habilidad que Nova aprendió del usuario en Supabase.
 */
export async function learnSkill(
    triggerPhrase: string,
    behavior: string
): Promise<NovaSkill | null> {
    if (!isSupabaseConfigured()) {
        console.warn('⚠️ [WebLearning] Supabase no configurado — skill no guardado');
        return null;
    }

    try {
        const { data: { user } } = await supabase.auth.getUser();
        const userId = user?.id || '11111111-1111-1111-1111-111111111111';

        const { data, error } = await supabase
            .from('nova_skills')
            .insert({
                user_id: userId,
                trigger_phrase: triggerPhrase.trim(),
                behavior: behavior.trim(),
            })
            .select()
            .single();

        if (error) {
            console.error('❌ [WebLearning] Error guardando skill:', error);
            return null;
        }

        console.log(`✅ [WebLearning] Habilidad aprendida: "${triggerPhrase}" → "${behavior}"`);
        return data;
    } catch (err: any) {
        console.error('❌ [WebLearning] Excepción en learnSkill:', err.message);
        return null;
    }
}

/**
 * Obtiene todas las habilidades aprendidas del usuario desde Supabase.
 */
export async function getLearnedSkills(): Promise<NovaSkill[]> {
    if (!isSupabaseConfigured() || !isSupabaseAvailable()) return [];

    try {
        const { data: { user } } = await supabase.auth.getUser();
        const userId = user?.id || '11111111-1111-1111-1111-111111111111';

        const { data, error } = await supabase
            .from('nova_skills')
            .select('*')
            .eq('user_id', userId)
            .order('learned_at', { ascending: false });

        if (error) {
            console.error('❌ [WebLearning] Error cargando skills:', error);
            return [];
        }

        return data || [];
    } catch (err: any) {
        console.error('❌ [WebLearning] Excepción en getLearnedSkills:', err.message);
        return [];
    }
}

/**
 * Construye el bloque de habilidades aprendidas para inyectar en el system prompt.
 */
export function buildSkillsBlock(skills: NovaSkill[], userName: string = 'el usuario'): string {
    if (!skills || skills.length === 0) return '';

    const lines: string[] = [];
    lines.push(`\nHABILIDADES PERSONALIZADAS QUE APRENDISTE DE ${userName.toUpperCase()}:`);
    lines.push('(Aplica estas reglas automáticamente cuando detectes el trigger)');

    skills.forEach(skill => {
        lines.push(`  • Cuando "${skill.trigger_phrase}" → ${skill.behavior}`);
    });

    lines.push('');
    lines.push('Si el usuario te enseña algo nuevo, usa la herramienta "learnSkill" para guardarlo.');
    lines.push('Confirma con: "Listo, lo aprendí. [resumen de lo aprendido]"');

    return lines.join('\n');
}

/**
 * SQL para crear la tabla nova_skills en Supabase.
 * Ejecutar una sola vez desde el panel de Supabase SQL Editor.
 *
 * CREATE TABLE nova_skills (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   user_id UUID NOT NULL,
 *   trigger_phrase TEXT NOT NULL,
 *   behavior TEXT NOT NULL,
 *   learned_at TIMESTAMPTZ DEFAULT now()
 * );
 * ALTER TABLE nova_skills ENABLE ROW LEVEL SECURITY;
 * CREATE POLICY "Users own their skills" ON nova_skills
 *   FOR ALL USING (auth.uid() = user_id);
 */

export default {
    searchDuckDuckGo,
    requestWebSearch,
    resolveWebSearch,
    getPendingSearches,
    learnSkill,
    getLearnedSkills,
    buildSkillsBlock,
};
