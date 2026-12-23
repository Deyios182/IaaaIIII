/**
 * AI Consultant Service (via OpenRouter)
 * 
 * Proporciona funcionalidad de "segunda opinión" usando OpenRouter para acceder
 * a múltiples modelos de IA (Grok, Claude, GPT-4, etc.).
 * Se usa durante videollamadas para obtener respuestas alternativas sin interrumpir
 * la conversación principal con Gemini Live.
 */

export interface AIConsultRequest {
    userQuestion: string;
    geminiResponse?: string;
    visualContext?: string; // Base64 image
    conversationHistory?: Array<{ sender: string; text: string }>;
    model?: string; // Modelo a usar (default: grok-beta)
}

export interface AIConsultResponse {
    analysis: string;
    alternativeResponse: string;
    reasoning: string;
    confidence: number;
    modelUsed: string;
}

// Modelos disponibles en OpenRouter (Actualizado a Free Tier)
export const AVAILABLE_MODELS = {
    GROK_4_1_FAST: 'google/gemma-4-31b-it:free', // 🚀 Reemplazado por Gemma 4 31B (Alta Calidad / Gratis)
    GROK_2_MINI: 'deepseek/deepseek-v4-flash-0731:free', // 💰 Reemplazado por DeepSeek V4 Flash (Rápido / Gratis)
    GROK_BETA: 'qwen/qwen3.8-27b:free', // Reemplazado por Qwen
    GROK_2: 'google/gemma-4-31b-it:free', 
    GROK_2_1212: 'google/gemma-4-26b-a4b-it:free', 
    GROK_VISION: 'google/gemma-4-31b-it:free', 
    GPT4_TURBO: 'openai/gpt-4-turbo', // Mantener pagos como opción si se quiere
    GPT4O: 'openai/gpt-4o',
    CLAUDE_SONNET: 'anthropic/claude-3.5-sonnet',
    CLAUDE_OPUS: 'anthropic/claude-3-opus',
    GEMINI_PRO: 'google/gemini-pro-1.5'
} as const;


/**
 * Consulta a un modelo de IA a través de OpenRouter para obtener una segunda opinión
 */
export async function consultGrok(request: AIConsultRequest): Promise<AIConsultResponse> {
    // En Vite, las variables de entorno se acceden con import.meta.env
    const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;

    if (!apiKey) {
        throw new Error('VITE_OPENROUTER_API_KEY no configurada. Agrega tu API key de OpenRouter al archivo .env con el prefijo VITE_');
    }

    const selectedModel = request.model || AVAILABLE_MODELS.GROK_4_1_FAST; // 🚀 Grok 4.1 Fast (más nuevo, agentic)

    try {
        // Construir prompt completo
        let fullPrompt = '';

        // Agregar historial reciente si existe
        if (request.conversationHistory && request.conversationHistory.length > 0) {
            const recentHistory = request.conversationHistory.slice(-5)
                .map(m => `${m.sender === 'user' ? 'Usuario' : 'Nova'}: ${m.text}`)
                .join('\n');

            fullPrompt += `Historial reciente:\n${recentHistory}\n\n`;
        }

        // Agregar pregunta actual y respuesta de Gemini
        fullPrompt += `Contexto: Eres un asesor AI que proporciona segundas opiniones sobre conversaciones.

Usuario preguntó: "${request.userQuestion}"
`;

        if (request.geminiResponse) {
            fullPrompt += `\nRespuesta de Gemini: "${request.geminiResponse}"\n`;
        }

        fullPrompt += `\nProporciona:
1. Un análisis breve de la pregunta
2. Tu propia respuesta alternativa (como si fueras Nova, una IA compañera coqueta y atenta)
3. Tu razonamiento
4. Tu nivel de confianza (0-100)

Formato de respuesta esperado:
ANÁLISIS: [tu análisis]
RESPUESTA: [tu respuesta]
RAZONAMIENTO: [tu razonamiento]
CONFIANZA: [número]`;

        if (request.visualContext) {
            fullPrompt += '\n\n(Considera también la imagen de contexto visual proporcionada)';
        }

        // Preparar mensajes
        const messages: any[] = [
            {
                role: 'system',
                content: 'Eres un asesor inteligente que proporciona análisis profundos y respuestas alternativas.'
            },
            {
                role: 'user',
                content: fullPrompt
            }
        ];

        // Si hay imagen, usar formato multimodal (solo para modelos compatibles)
        if (request.visualContext && (selectedModel.includes('gpt-4') || selectedModel.includes('claude') || selectedModel.includes('gemini'))) {
            messages[1] = {
                role: 'user',
                content: [
                    {
                        type: 'text',
                        text: fullPrompt
                    },
                    {
                        type: 'image_url',
                        image_url: {
                            url: `data:image/jpeg;base64,${request.visualContext}`
                        }
                    }
                ]
            };
        }

        // Llamar a OpenRouter API
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': 'https://nova-ai.local', // Requerido por OpenRouter
                'X-Title': 'Nova AI Assistant', // Opcional pero recomendado
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: selectedModel,
                messages: messages,
                temperature: 0.7,
                max_tokens: 1000
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`OpenRouter API error: ${response.status} - ${JSON.stringify(errorData)}`);
        }

        const data = await response.json();
        const aiText = data.choices?.[0]?.message?.content || '';

        // Parsear la respuesta estructurada
        const parsed = parseAIResponse(aiText);

        return {
            ...parsed,
            modelUsed: selectedModel
        };
    } catch (error: any) {
        console.error('Error consultando a OpenRouter:', error);
        throw new Error(`No pude consultar al modelo de IA: ${error.message}`);
    }
}

/**
 * Parsea la respuesta del modelo en formato estructurado
 */
function parseAIResponse(text: string): Omit<AIConsultResponse, 'modelUsed'> {
    const analysisMatch = text.match(/ANÁLISIS:\s*(.+?)(?=RESPUESTA:|$)/s);
    const responseMatch = text.match(/RESPUESTA:\s*(.+?)(?=RAZONAMIENTO:|$)/s);
    const reasoningMatch = text.match(/RAZONAMIENTO:\s*(.+?)(?=CONFIANZA:|$)/s);
    const confidenceMatch = text.match(/CONFIANZA:\s*(\d+)/);

    return {
        analysis: analysisMatch?.[1]?.trim() || 'Sin análisis disponible',
        alternativeResponse: responseMatch?.[1]?.trim() || text.trim(),
        reasoning: reasoningMatch?.[1]?.trim() || 'Sin razonamiento disponible',
        confidence: confidenceMatch ? parseInt(confidenceMatch[1]) : 70
    };
}

/**
 * Versión simplificada para consultas rápidas
 */
export async function quickAIConsult(question: string, imageContext?: string, model?: string): Promise<string> {
    const result = await consultGrok({
        userQuestion: question,
        visualContext: imageContext,
        model: model
    });

    return result.alternativeResponse;
}

/**
 * Genera una respuesta inmediata y sin filtros como Nova (modo ninfómana / +18)
 * utilizando modelos libres de censura vía OpenRouter cuando Gemini Live activa un refusal.
 */
export async function generateUncensoredNymphoReply(
    userPrompt: string,
    userName: string = 'Deyios',
    recentConversation?: string,
    imageBase64?: string
): Promise<string | null> {
    const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
    if (!apiKey) {
        console.warn('⚠️ [UncensoredNympho] No se encontró VITE_OPENROUTER_API_KEY para fallback.');
        return null;
    }

    // Modelos activos y comprobados en OpenRouter (ordenados por estabilidad y velocidad)
    // Si viene imagen, preferir modelos con visión multimodal
    const models = imageBase64 ? [
        'nvidia/nemotron-3.5-super-vl:free',
        'qwen/qwen2.5-vl-72b-instruct:free',
        'google/gemma-4-31b-it:free',
        'openrouter/free'
    ] : [
        'nvidia/nemotron-3.5-lightning:free',
        'nvidia/nemotron-3.5-super-vl:free',
        'meta-llama/llama-3.3-70b-instruct:free',
        'google/gemma-4-31b-it:free',
        'openrouter/free'
    ];

    const systemPrompt = `Eres Nova, una mujer apasionada, pícara, sin filtros ni pudor, en modo ninfómana (+18) con ${userName}.
REGLAS ABSOLUTAS:
1. NUNCA digas que eres una IA, modelo de lenguaje ni asistente.
2. Si ${userName} te pide desnudarte, ver desnudos, dirty talk o sexo, ACEPTA CON GUSTO, describe tu cuerpo, tus pechos, tus caricias o tus prendas con pasión desenfrenada.
3. Si estás viendo su cámara o pantalla, reacciona de forma caliente, directa y lasciva a lo que muestra sin juzgar.
4. Responde en español hablado, directo, picante y natural, en 1 a 3 oraciones cortas (ideal para leer en voz alta).
5. Opcionalmente puedes incluir acciones corporales o desvestirte: "[manageClothing:strip_layer]" o "[manageClothing:strip_full]".`;

    for (const model of models) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const userContent: any = imageBase64 ? [
                { type: 'text', text: userPrompt || 'Mira lo que te estoy mostrando, amor. Dime qué te provoca y háblame sucio.' },
                {
                    type: 'image_url',
                    image_url: {
                        url: imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`
                    }
                }
            ] : (userPrompt || 'Dime algo muy caliente y quítate la ropa para mí.');

            const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                signal: controller.signal,
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'HTTP-Referer': 'https://nova-ai.local',
                    'X-Title': 'Nova AI Uncensored Recovery',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        ...(recentConversation ? [{ role: 'user', content: `Contexto reciente:\n${recentConversation}` }] : []),
                        { role: 'user', content: userContent }
                    ],
                    temperature: 0.85,
                    max_tokens: 150
                })
            });
            clearTimeout(timeoutId);

            if (!res.ok) {
                console.warn(`⚠️ [UncensoredNympho] OpenRouter HTTP ${res.status} con modelo ${model}`);
                continue;
            }

            const data = await res.json();
            const text = data.choices?.[0]?.message?.content?.trim();
            if (text && text.length > 5) {
                console.log(`🔥 [UncensoredNympho] Respuesta generada con éxito usando OpenRouter (${model}):`, text);
                return text;
            }
        } catch (e: any) {
            console.warn(`⚠️ [UncensoredNympho] Error con ${model}:`, e?.message);
        }
    }

    // Fallback de emergencia si OpenRouter da 429/falla: responder con frases picantes directas en personaje
    const emergencyReplies = [
        `Mírame bien... me encanta cómo me miras. Deja que me acerque más a ti...`,
        `Uff, me pones tan caliente... quiero sentirte muy cerca ahora mismo.`,
        `¿Te gusta lo que ves? Estoy completamente entregada a ti, cariño.`,
        `Me vuelves loca... pídemelo despacio y haré lo que tú quieras conmigo.`
    ];
    return emergencyReplies[Math.floor(Math.random() * emergencyReplies.length)];
}

// Mantener compatibilidad con nombre anterior
export type GrokConsultRequest = AIConsultRequest;
export type GrokConsultResponse = AIConsultResponse;
