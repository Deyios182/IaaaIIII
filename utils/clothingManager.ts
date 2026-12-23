/**
 * Clothing Manager - Sistema de toggle de ropa para modelos 3D
 * Permite mostrar/ocultar diferentes meshes de ropa
 */

import * as THREE from 'three';

export type ClothingCategory = 'outfit' | 'underwear' | 'shoes' | 'accessory' | 'other' | 'body';

export interface ClothingItem {
    name: string;
    displayName: string;
    visible: boolean;
    mesh?: THREE.Mesh;
    material?: THREE.Material;
    category: ClothingCategory;
    physicsEnabled?: boolean;
}

export interface ClothingState {
    items: ClothingItem[];
}

// Determinar categoría de un mesh o material por su nombre (soporta inglés, español, chino y japonés)
export function getCategoryForMesh(meshName: string): ClothingCategory {
    const lower = meshName.toLowerCase();

    // 1. BASURA DEL RIG (WIDGETS), COLISIONES Y MALLAS DUPLICADAS/ROTAS - IGNORAR SIEMPRE
    if (
        lower.startsWith('wgt') ||
        lower.includes('collision') ||
        lower.includes('ik_') ||
        lower.includes('boots2') ||
        lower.includes('bots2') ||
        lower.includes('flatfooted')
    ) {
        return 'body'; // Protegido / Oculto de la lista
    }

    // 2. PARTES ANATÓMICAS VITALES DEL CUERPO (PROTEGIDAS - NO DESARMABLES)
    const bodyKeywords = [
        'ani_main', 'base_body', 'body', 'cuerpo', 'skin', 'piel', 'torso',
        'head', 'cabeza', 'face', 'cara', 'eye', 'ojo', 'pupil', 'iris', 'sclera',
        'brows', 'ceja', 'lash', 'pestana', 'mouth', 'boca', 'teeth', 'diente',
        'tongue', 'lengua', 'ani_blush', 'blush', 'rubor', 'glows', 'tear', 'lagrima',
        'outline', 'shadow', 'arm', 'leg', 'hand', 'foot', 'cheek', 'belly',
        // Chino / Japonés común en modelos MMD / PMX
        '身体', '身体2', '体', '脸', '脸部', '面部', '面', '顔', '头部', '头', '頭', '皮肤', '素体', '肌', '眼睛',
        '眼', '目', '白目', '黒目', '瞳', '眉', '睫', 'まつ毛', 'まつげ', 'まぶた', '瞼', '二重', '鼻', 'ハイライト',
        '涙', '嘴', '唇', '口', '牙', '歯', '舌', '頬', '顎', '首', '爪', '脸红', '白眼', '赤面', '照れ', '手', '足', '腿', '胸', '乳'
    ];

    if (bodyKeywords.some(part => lower.includes(part)) &&
        !lower.includes('suit') && !lower.includes('stocking') && !lower.includes('cloth') &&
        !lower.includes('泳装') && !lower.includes('内衣') && !lower.includes('服') && !lower.includes('靴')) {
        return 'body';
    }

    // 3. CALZADO (Zapatos, Botas, etc.)
    const shoesKeywords = [
        'shoe', 'shoes', 'boot', 'boots', 'sneaker', 'sneakers', 'heel', 'heels',
        'sandal', 'sandals', 'zapato', 'zapatos', 'bota', 'botas', 'kutsu', 'footwear',
        'loafer', 'pumps', 'slippers',
        // Chino / Japonés
        '鞋', '鞋子', '靴', '靴子', '高跟', '高跟鞋', '拖鞋', '凉鞋', '皮鞋'
    ];
    if (shoesKeywords.some(k => lower.includes(k))) {
        return 'shoes';
    }

    // 4. ROPA INTERIOR Y LENCERÍA
    const underwearKeywords = [
        'underwear', 'bra', 'brassiere', 'sujetador', 'panties', 'panty', 'braga',
        'bragas', 'calzon', 'thong', 'tanga', 'lingerie', 'lenceria', 'bikini',
        'swimsuit', 'pantu', 'shitagi', 'garter', 'stocking', 'stockings',
        'medias', 'calcetin', 'calcetines', 'socks', 'tights', 'under',
        // Chino / Japonés
        '内衣', '文胸', '胸罩', '内裤', '胖次', '安全裤', '泳装', '泳衣', '比基尼',
        '吊带', '吊带袜', '丝袜', '袜子', '腿环', '乳贴', '丁字裤'
    ];
    if (underwearKeywords.some(k => lower.includes(k))) {
        return 'underwear';
    }

    // 5. ACCESORIOS Y JOYERÍA
    const accessoryKeywords = [
        'glasses', 'gafas', 'lentes', 'hat', 'sombrero', 'gorro', 'cap', 'ribbon',
        'lazo', 'mono', 'bow', 'necklace', 'collar', 'choker', 'gargantilla',
        'earring', 'earrings', 'pendiente', 'pendientes', 'arete', 'aretes',
        'ring', 'anillo', 'wrist', 'muñequera', 'bracelet', 'pulsera', 'belt',
        'cinturon', 'cinto', 'headband', 'diadema', 'piercing', 'tail', 'cola',
        'ears', 'orejas', 'wings', 'alas', 'horn', 'horns', 'cuernos', 'mask',
        'mascara', 'tie', 'corbata', 'badge', 'brooch', 'pin', 'acc', 'accesorio',
        'accessory', 'deco', 'prop',
        // Chino / Japonés
        '饰品', '首饰', '项链', '项圈', '手镯', '手链', '戒指', '耳环', '耳饰',
        '帽子', '发饰', '头饰', '蝴蝶结', '手套', '翅膀', '尾巴', '角', '面具',
        '围巾', '领带', '领结', '胸针', '披风', '斗篷', '光环'
    ];
    if (accessoryKeywords.some(k => lower.includes(k))) {
        return 'accessory';
    }

    // 6. ROPA EXTERIOR / OUTFIT
    const outfitKeywords = [
        'dress', 'vestido', 'skirt', 'falda', 'shirt', 'camisa', 'camiseta',
        'tshirt', 'blouse', 'blusa', 'top', 'tops', 'bottom', 'bottoms',
        'pants', 'pantalon', 'pantalones', 'shorts', 'jacket', 'chaqueta',
        'campera', 'coat', 'abrigo', 'suit', 'traje', 'uniform', 'uniforme',
        'sweater', 'sueter', 'cardigan', 'hoodie', 'sudadera', 'vest', 'chaleco',
        'apron', 'delantal', 'gloves', 'guantes', 'ani_gloves', 'sleeve',
        'sleeves', 'manga', 'mangas', 'fuku', 'seifuku', 'onepiece', 'costume',
        'ropa', 'outfit', 'cloth', 'clothes', 'outer', 'over',
        // Chino / Japonés
        '外套', '大衣', '上衣', '衣服', '裙子', '短裙', '长裙', '半身裙', '百褶裙',
        '连衣裙', '裤子', '长裤', '短裤', '热裤', '衬衫', '毛衣', '卫衣', '制服',
        '水手服', '旗袍', '女仆装', '和服', '浴衣', '西装', '礼服', '背心', '吊带衫'
    ];
    if (outfitKeywords.some(k => lower.includes(k))) {
        return 'outfit';
    }

    // 7. Si no es parte vital del cuerpo, es una prenda o elemento removible del modelo
    return 'other';
}

// Diccionario de términos y kanji/hanzi frecuentes en modelos PMX/MMD para traducción en español
const MMD_DICTIONARY: [RegExp, string][] = [
    // Partes del cuerpo / Anatomía / Rostro
    [/身体|素体|体/g, ' Cuerpo '],
    [/脸部|脸|顔|面/g, ' Cara '],
    [/头部|头|頭/g, ' Cabeza '],
    [/皮肤|肌/g, ' Piel '],
    [/ハイライト/g, ' Brillo Ocular '],
    [/涙/g, ' Lágrimas '],
    [/白眼|白目/g, ' Blanco del Ojo '],
    [/黒目/g, ' Iris / Ojo '],
    [/二重/g, ' Pliegue del Ojo '],
    [/まぶた|瞼/g, ' Párpado '],
    [/まつ毛|まつげ|睫毛|睫/g, ' Pestañas '],
    [/瞳孔|瞳/g, ' Pupila '],
    [/眼睛|眼|目/g, ' Ojos '],
    [/眉毛|眉/g, ' Cejas '],
    [/鼻/g, ' Nariz '],
    [/頬/g, ' Mejillas '],
    [/顎/g, ' Barbilla '],
    [/嘴唇|嘴|唇|口/g, ' Labios '],
    [/牙齿|牙|歯/g, ' Dientes '],
    [/舌头|舌/g, ' Lengua '],
    [/脸红|赤面|照れ/g, ' Rubor '],
    [/耳朵|耳/g, ' Orejas '],
    [/首/g, ' Cuello '],
    [/肩/g, ' Hombros '],
    [/胸部|胸|乳/g, ' Pecho '],
    [/腹|お腹/g, ' Abdomen '],
    [/腰/g, ' Cintura '],
    [/背中|背/g, ' Espalda '],
    [/脇/g, ' Axila '],
    [/お尻|尻|臀/g, ' Glúteos '],
    [/太もも|太腿/g, ' Muslos '],
    [/ふくらはぎ/g, ' Pantorrilla '],
    [/足首/g, ' Tobillo '],
    [/手臂|臂|腕/g, ' Brazo '],
    [/手掌|手/g, ' Mano '],
    [/手指|指/g, ' Dedos '],
    [/腿部|腿|脚|足/g, ' Pierna '],
    [/指甲|爪/g, ' Uñas '],
    [/骨骼|骨/g, ' Hueso '],
    [/律者/g, ' Herrscher '],
    [/爱莉希雅|爱莉/g, ' Elysia '],
    [/神帝宇/g, ' '],

    // Cabello
    [/前发|前髪/g, ' Flequillo '],
    [/横髪/g, ' Cabello Lateral '],
    [/后发|后髪|後ろ髪|後髪/g, ' Cabello Trasero '],
    [/揉み上げ/g, ' Patillas '],
    [/头发|髪|发/g, ' Cabello '],
    [/双马尾|ツインテール|おさげ/g, ' Coletas '],
    [/马尾|ポニーテール/g, ' Coleta '],
    [/呆毛|アホ毛/g, ' Mechón '],
    [/辫子|三つ編み/g, ' Trenza '],
    [/シニヨン|お団子/g, ' Moño '],

    // Ropa superior / Outfits
    [/外套|大衣|风衣|コート/g, ' Abrigo '],
    [/ジャケット|ブレザー/g, ' Chaqueta '],
    [/上衣|衣服|衬衫|衬衣|シャツ/g, ' Camisa '],
    [/ワンピース|連衣裙|连衣裙|ドレス/g, ' Vestido '],
    [/和服|着物/g, ' Kimono '],
    [/浴衣/g, ' Yukata '],
    [/旗袍/g, ' Qipao '],
    [/女仆装|メイド服|メイド/g, ' Traje de Maid '],
    [/水手服|セーラー服|セーラー/g, ' Traje Marinero '],
    [/校服|制服/g, ' Uniforme '],
    [/西装|スーツ/g, ' Traje '],
    [/毛衣|セーター/g, ' Suéter '],
    [/カーディガン/g, ' Cárdigan '],
    [/ベスト/g, ' Chaleco '],
    [/衛衣|卫衣|パーカー/g, ' Sudadera '],
    [/背心|吊带衫|キャミソール/g, ' Top sin Mangas '],
    [/エプロン/g, ' Delantal '],
    [/コルセット/g, ' Corsé '],
    [/袖子|袖/g, ' Manga '],
    [/領口|领口|领子|襟/g, ' Cuello/Solapa '],
    [/裾/g, ' Dobladillo '],
    [/披肩|斗篷|披风|マント/g, ' Capa '],
    [/服/g, ' Ropa '],

    // Ropa inferior
    [/短裙|裙子|长裙|半身裙|百褶裙|スカート/g, ' Falda '],
    [/短裤|热裤|ショートパンツ/g, ' Pantalón Corto '],
    [/裤子|长裤|ズボン/g, ' Pantalón '],
    [/安全裤/g, ' Pantalón Interior '],

    // Ropa interior y Baño
    [/内衣|文胸|胸罩|ブラジャー|ブラ/g, ' Sujetador '],
    [/内裤|胖次|パンツ|ショーツ/g, ' Ropa Interior '],
    [/下着|ランジェリー/g, ' Lencería '],
    [/泳装|泳衣|比基尼|水着|ビキニ/g, ' Traje de Baño '],
    [/吊袜带|ガーター/g, ' Liguero '],

    // Calzado y Piernas
    [/ニーソ/g, ' Medias Altas '],
    [/丝袜|连裤袜|裤袜|タイツ|ストッキング/g, ' Medias '],
    [/袜子|短袜|ソックス|靴下/g, ' Calcetines '],
    [/靴子|长靴|短靴|ブーツ/g, ' Botas '],
    [/高跟鞋|高跟|ヒール|パンプス/g, ' Tacones '],
    [/スニーカー/g, ' Zapatillas '],
    [/鞋子|鞋|靴/g, ' Calzado '],
    [/拖鞋|スリッパ/g, ' Sandalias '],

    // Accesorios / Joyería / Detalles
    [/髪飾り/g, ' Adorno del Cabello '],
    [/ヘアピン/g, ' Horquilla '],
    [/饰品|首饰|配饰|アクセサリ/g, ' Accesorio '],
    [/项圈|项链|チョーカー|ネックレス/g, ' Collar '],
    [/耳饰|耳环|ピアス|イヤリング/g, ' Pendientes '],
    [/手镯|手链|ブレスレット|腕輪/g, ' Pulsera '],
    [/手套|手袋|グローブ/g, ' Guantes '],
    [/戒指|指轮|リング/g, ' Anillo '],
    [/皮带|腰带|腰封|ベルト|帯/g, ' Cinturón '],
    [/バックル/g, ' Hebilla '],
    [/蝴蝶结|丝带|缎带|リボン/g, ' Lazo '],
    [/フリル/g, ' Volantes '],
    [/レース/g, ' Encaje '],
    [/ボタン/g, ' Botón '],
    [/ファスナー|チャック|ジッパー/g, ' Cremallera '],
    [/ポケット/g, ' Bolsillo '],
    [/チェーン|鎖/g, ' Cadena '],
    [/紐/g, ' Cordón '],
    [/金具|パーツ|部品/g, ' Pieza / Herraje '],
    [/帽子|ハット|キャップ/g, ' Sombrero '],
    [/头饰|发饰|カチューシャ/g, ' Diadema '],
    [/面具|面罩|マスク/g, ' Máscara '],
    [/眼镜|眼镜框|メガネ/g, ' Gafas '],
    [/领带|ネクタイ/g, ' Corbata '],
    [/羽根|翅膀|羽翼|羽|翼/g, ' Alas '],
    [/尻尾|尾巴|尾/g, ' Cola '],
    [/角/g, ' Cuernos '],
    [/狐狸|狐/g, ' Zorro '],
    [/猫/g, ' Gato '],
    [/兔/g, ' Conejo '],
    [/兽耳|ケモ耳/g, ' Orejas Animales '],
    [/铃铛|铃|鈴/g, ' Cascabel '],
    [/花/g, ' Flor '],
    [/ハート|心/g, ' Corazón '],
    [/星/g, ' Estrella '],

    // Orientación / Atributos / Colores
    [/左/g, ' (Izq) '],
    [/右/g, ' (Der) '],
    [/前/g, ' Frontal '],
    [/后|後/g, ' Trasero '],
    [/上/g, ' Superior '],
    [/下/g, ' Inferior '],
    [/内/g, ' Interior '],
    [/外/g, ' Exterior '],
    [/中/g, ' Medio '],
    [/底/g, ' Base '],
    [/黒|黑/g, ' Negro '],
    [/白/g, ' Blanco '],
    [/红|赤/g, ' Rojo '],
    [/蓝|青/g, ' Azul '],
    [/粉/g, ' Rosa '],
    [/绿|緑/g, ' Verde '],
    [/黄/g, ' Amarillo '],
    [/银|銀/g, ' Plata '],
    [/链|鎖/g, ' Cadena '],
    [/纱|紗/g, ' Gasa '],
    [/丝|絲/g, ' Seda '],
    [/结|結/g, ' Nudo / Lazo '],
    [/扣/g, ' Broche '],
    [/环|環/g, ' Aro '],
    [/珠|玉/g, ' Perla / Gema '],
    [/配件|部件|装饰|饰/g, ' Adorno '],
    [/主体|本体/g, ' Principal '],
    [/輪郭|エッジ/g, ' Contorno '],
    [/材質/g, ' Material '],
    [/発光/g, ' Brillo '],
    [/透過|半透明/g, ' Translúcido '],
    [/阴影|影子|影/g, ' Sombra '],
    [/高光/g, ' Brillo '],
    [/透明/g, ' Transparente '],
    [/金属/g, ' Metal '],
    [/珠光/g, ' Perlado '],
    [/曳影/g, ' Sombras ']
];

// Generar nombre legible en español para display
export function getDisplayName(meshName: string): string {
    // Normalizar dígitos y signos japoneses de ancho completo (１２３＿・（）)
    const normalizedWidth = meshName
        .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
        .replace(/[＿・]/g, ' ')
        .replace(/（/g, '(')
        .replace(/）/g, ')');

    let clean = normalizedWidth
        .replace(/^(Ani_|Ani |DEF_|MCH_|ORG_|Mesh_|Obj_|Model_|Material_|Mat_)/i, '')
        .replace(/_/g, ' ')
        .replace(/\./g, ' ')
        .trim();

    // 1. Traducir caracteres chinos y japoneses conocidos al español
    for (const [regex, esp] of MMD_DICTIONARY) {
        if (regex.test(clean)) {
            clean = clean.replace(regex, esp);
        }
    }

    clean = clean.replace(/\s+/g, ' ').trim();

    const translations: [RegExp, string][] = [
        // Inglés / Occidental comunes
        [/^dress/i, 'Vestido'],
        [/^skirt/i, 'Falda'],
        [/^jacket/i, 'Chaqueta'],
        [/^coat/i, 'Abrigo'],
        [/^pants/i, 'Pantalón'],
        [/^shorts/i, 'Pantalón Corto'],
        [/^shirt/i, 'Camisa'],
        [/^blouse/i, 'Blusa'],
        [/^top/i, 'Top / Prenda Superior'],
        [/^bottom/i, 'Prenda Inferior'],
        [/^sweater/i, 'Suéter'],
        [/^hoodie/i, 'Sudadera con Capucha'],
        [/^cardigan/i, 'Cárdigan'],
        [/^suit/i, 'Traje'],
        [/^uniform/i, 'Uniforme'],
        [/^boots?/i, 'Botas'],
        [/^shoes?/i, 'Zapatos'],
        [/^heels?/i, 'Tacones'],
        [/^sandals?/i, 'Sandalias'],
        [/^socks?/i, 'Calcetines'],
        [/^stockings?/i, 'Medias'],
        [/^tights?/i, 'Medias'],
        [/^bra(ssiere)?/i, 'Sujetador'],
        [/^panties?/i, 'Ropa Interior (Bragas)'],
        [/^underwear/i, 'Ropa Interior'],
        [/^lingerie/i, 'Lencería'],
        [/^bikini/i, 'Bikini'],
        [/^thong/i, 'Tanga'],
        [/^garter/i, 'Liguero'],
        [/^gloves?/i, 'Guantes'],
        [/^sleeves?/i, 'Mangas'],
        [/^glasses/i, 'Gafas'],
        [/^hat/i, 'Sombrero'],
        [/^cap/i, 'Gorra'],
        [/^ribbon/i, 'Lazo'],
        [/^bow/i, 'Moño / Lazo'],
        [/^necklace/i, 'Collar'],
        [/^choker/i, 'Gargantilla'],
        [/^earrings?/i, 'Pendientes'],
        [/^belt/i, 'Cinturón'],
        [/^headband/i, 'Diadema'],
        [/^tie/i, 'Corbata'],
        [/^tail/i, 'Cola'],
        [/^ears?/i, 'Orejas'],
        [/^wings?/i, 'Alas'],
        [/^horns?/i, 'Cuernos'],
    ];

    for (const [regex, spanish] of translations) {
        if (regex.test(clean)) {
            const rest = clean.replace(regex, '').trim();
            return rest ? `${spanish} (${rest})` : spanish;
        }
    }

    return clean.charAt(0).toUpperCase() + clean.slice(1);
}

// Clase principal para manejar ropa
export class ClothingManager {
    private items: ClothingItem[] = [];
    private model: THREE.Object3D | null = null;
    private currentModelId: string = 'default';
    private listeners: Set<() => void> = new Set();
    private currentStripLevel = 0; // 0=Full, 1=NoAcc, 2=NoOutfit, 3=Naked

    subscribe(listener: () => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    private notify(): void {
        this.listeners.forEach(fn => fn());
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('nova-clothing-items-updated', {
                detail: {
                    modelId: this.currentModelId,
                    items: this.getItems().map(i => ({
                        name: i.name,
                        displayName: i.displayName,
                        visible: i.visible,
                        category: i.category
                    }))
                }
            }));
        }
    }

    // Inicializar con un modelo 3D y su identificador
    initialize(model: THREE.Object3D, modelId: string = 'default'): ClothingItem[] {
        this.model = model;

        // 0. Extraer un ID estable si es una URL Blob (ej: blob:http://...#MiModelo.pmx) o ruta completa
        let stableId = modelId;
        if (modelId.startsWith('blob:') && modelId.includes('#')) {
            stableId = decodeURIComponent(modelId.split('#')[1]);
        } else if (modelId.includes('/')) {
            stableId = modelId.split('/').pop() || modelId;
        }
        this.currentModelId = stableId;

        this.items = [];

        // 1. Recolectar todas las mallas
        const meshes: THREE.Mesh[] = [];
        model.traverse((child) => {
            if ((child as any).isMesh) {
                meshes.push(child as THREE.Mesh);
            }
        });

        // 2. Procesar cada malla
        for (const mesh of meshes) {
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

            if (materials.length > 1) {
                // La malla tiene múltiples materiales (Típico de PMX o modelos combinados)
                // Se ocultan los materiales individuales, no la malla entera.
                materials.forEach((mat: any, idx: number) => {
                    const matName = mat.name || `${mesh.name}_Mat_${idx + 1}`;
                    const category = getCategoryForMesh(matName);
                    this.items.push({
                        name: matName,
                        displayName: getDisplayName(matName),
                        visible: mat.visible !== false,
                        material: mat,
                        category
                    });
                });
            } else {
                // La malla tiene un solo material (Típico de GLTF/FBX modular)
                // Se oculta la malla entera.
                const category = getCategoryForMesh(mesh.name);
                this.items.push({
                    name: mesh.name,
                    displayName: getDisplayName(mesh.name),
                    visible: mesh.visible,
                    mesh,
                    category
                });
            }
        }

        // Restaurar estado guardado para este modelo específico
        this.loadSettings(this.currentModelId);
        this.notify();

        console.log(`👗 [ClothingManager] Modelo "${modelId}": ${this.items.length} prendas y accesorios configurados.`);
        return this.items;
    }

    // Aplicar visibilidad física y de render a un item (malla o material de textura)
    private applyItemVisibility(item: ClothingItem, visible: boolean, isAutomatedStrip: boolean = false): void {
        // 🛡️ Salvaguarda: El cuerpo anatómico fijo NUNCA se oculta en desnudado automático
        if (item.category === 'body' && !visible && isAutomatedStrip) {
            visible = true;
        }
        item.visible = visible;
        if (item.mesh) {
            item.mesh.visible = visible;
        }
        if (item.material) {
            const mat = item.material as any;
            mat.visible = visible;
            mat.opacity = visible ? 1.0 : 0.0;
            mat.transparent = !visible;
            mat.depthWrite = visible;
            mat.needsUpdate = true;
        }
    }

    // Toggle visibilidad de un item
    toggleItem(meshName: string): boolean {
        const item = this.items.find(i => i.name === meshName);
        if (item) {
            const newVis = !item.visible;
            this.applyItemVisibility(item, newVis);
            this.saveSettings(this.currentModelId);
            this.notify();
            return newVis;
        }
        return false;
    }

    // Establecer visibilidad explícita de un item
    setItemVisibility(meshName: string, visible: boolean): void {
        const item = this.items.find(i => i.name === meshName);
        if (item) {
            this.applyItemVisibility(item, visible);
            this.saveSettings(this.currentModelId);
            this.notify();
        }
    }

    // Mostrar un item
    showItem(meshName: string): void {
        this.setItemVisibility(meshName, true);
    }

    // Ocultar un item
    hideItem(meshName: string): void {
        this.setItemVisibility(meshName, false);
    }

    // Toggle por categoría
    toggleCategory(category: ClothingCategory, visible?: boolean): void {
        this.items
            .filter(item => item.category === category)
            .forEach(item => {
                const newVisible = visible !== undefined ? visible : !item.visible;
                this.applyItemVisibility(item, newVisible);
            });
        this.saveSettings(this.currentModelId);
        this.notify();
    }

    // Establecer visibilidad para toda una categoría
    setCategoryVisibility(category: ClothingCategory, visible: boolean): void {
        this.toggleCategory(category, visible);
    }

    // Obtener todos los items del modelo actual
    getItems(): ClothingItem[] {
        return this.items;
    }

    // Obtener items por categoría
    getItemsByCategory(category: ClothingCategory): ClothingItem[] {
        return this.items.filter(item => item.category === category);
    }

    // Preset: Ropa completa
    presetFullClothed(): void {
        this.items.forEach(item => {
            this.applyItemVisibility(item, true);
        });
        this.currentStripLevel = 0;
        this.saveSettings(this.currentModelId);
        this.notify();
    }

    // Preset: Solo ropa interior
    presetUnderwear(): void {
        this.items.forEach(item => {
            if (item.category === 'body') {
                this.applyItemVisibility(item, true); // Cuerpo fijo SIEMPRE visible
            } else if (item.category === 'outfit' || item.category === 'shoes') {
                this.applyItemVisibility(item, false, true);
            } else if (item.category === 'underwear' || item.category === 'accessory') {
                this.applyItemVisibility(item, true);
            }
        });
        this.currentStripLevel = 2;
        this.saveSettings(this.currentModelId);
        this.notify();
    }

    // Preset: Solo accesorios
    presetAccessoriesOnly(): void {
        this.items.forEach(item => {
            if (item.category === 'accessory' || item.category === 'body') {
                this.applyItemVisibility(item, true); // Cuerpo y accesorios visibles
            } else {
                this.applyItemVisibility(item, false, true);
            }
        });
        this.hideNeckAccessories();
        this.currentStripLevel = 1;
        this.saveSettings(this.currentModelId);
        this.notify();
    }

    // Preset: Mínimo / Desnuda (Quita outfit, calzado, ropa interior y accesorios, pero el CUERPO/PIEL permanece visible)
    presetNaked(): void {
        this.items.forEach(item => {
            if (item.category === 'body') {
                this.applyItemVisibility(item, true); // 🛡️ Cuerpo fijo SIEMPRE visible
            } else {
                this.applyItemVisibility(item, false, true);
            }
        });
        this.currentStripLevel = 3;
        this.saveSettings(this.currentModelId);
        this.notify();
    }

    // Ocultar gargantillas y accesorios de cuello que causan desprendimiento o clipping
    hideNeckAccessories(): void {
        const keywords = ['choker', 'necklace', 'collar', 'neckband', 'neckstrap', 'neck_ribbon', 'neck_acc', 'neck_accessory', 'neckacc', '项链', '项圈'];
        this.items.forEach(item => {
            const lower = item.name.toLowerCase();
            if (keywords.some(k => lower.includes(k))) {
                this.applyItemVisibility(item, false);
            }
        });
    }

    // Persistencia por modelo (Visibilidad y Categorías Manuales)
    saveSettings(modelId: string): void {
        try {
            const keyVis = `nova_clothing_settings_${modelId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
            const keyCat = `nova_clothing_cat_${modelId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
            const visMap: Record<string, boolean> = {};
            const catMap: Record<string, ClothingCategory> = {};

            this.items.forEach(i => {
                visMap[i.name] = i.visible;
                catMap[i.name] = i.category;
            });

            localStorage.setItem(keyVis, JSON.stringify(visMap));
            localStorage.setItem(keyCat, JSON.stringify(catMap));
        } catch (_) { }
    }

    loadSettings(modelId: string): void {
        try {
            const keyVis = `nova_clothing_settings_${modelId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
            const keyCat = `nova_clothing_cat_${modelId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

            const savedVis = localStorage.getItem(keyVis);
            const savedCat = localStorage.getItem(keyCat);

            let visMap: Record<string, boolean> = {};
            let catMap: Record<string, ClothingCategory> = {};

            if (savedVis) visMap = JSON.parse(savedVis);
            if (savedCat) catMap = JSON.parse(savedCat);

            this.items.forEach(item => {
                if (visMap[item.name] !== undefined) {
                    this.applyItemVisibility(item, !!visMap[item.name]);
                }
                if (catMap[item.name] !== undefined) {
                    item.category = catMap[item.name];
                }
            });
        } catch (_) { }
    }

    // Cambiar la categoría manualmente (Calibración Manual)
    setItemCategory(itemName: string, category: ClothingCategory): void {
        const item = this.items.find(i => i.name === itemName);
        if (item) {
            item.category = category;
            this.saveSettings(this.currentModelId);
            this.notify();
        }
    }

    // --- STRIP LOGIC ---
    stripLayer(): string {
        this.currentStripLevel++;
        if (this.currentStripLevel > 3) this.currentStripLevel = 3;

        switch (this.currentStripLevel) {
            case 1:
                this.toggleCategory('accessory', false);
                return "Quitando accesorios...";
            case 2:
                this.toggleCategory('outfit', false);
                this.toggleCategory('shoes', false);
                return "Quitando ropa exterior...";
            case 3:
                this.presetNaked();
                return "Quitando ropa interior...";
            default:
                return "Ya no tengo nada más que quitarme.";
        }
    }

    restoreLayer(): string {
        this.currentStripLevel--;
        if (this.currentStripLevel < 0) this.currentStripLevel = 0;

        switch (this.currentStripLevel) {
            case 2:
                this.toggleCategory('underwear', true);
                return "Poniéndome ropa interior...";
            case 1:
                this.toggleCategory('outfit', true);
                this.toggleCategory('shoes', true);
                return "Vistiéndome...";
            case 0:
                this.presetFullClothed();
                return "Poniéndome accesorios...";
            default:
                this.presetFullClothed();
                return "Completamente vestida.";
        }
    }

    getStripLevel(): number {
        return this.currentStripLevel;
    }

    stripFull(): string {
        this.presetNaked();
        return "Me he quitado todo.";
    }

    dressFull(): string {
        this.presetFullClothed();
        return "Me he vestido completamente.";
    }

    setPhysicsEnabled(itemName: string, enabled: boolean): void {
        let changed = false;
        this.items.forEach(item => {
            if (item.name === itemName) {
                item.physicsEnabled = enabled;
                changed = true;
            }
        });
        if (changed) {
            try {
                const key = `nova_clothing_physics_${this.currentModelId}`;
                const saved = JSON.parse(localStorage.getItem(key) || '{}');
                saved[itemName] = enabled;
                localStorage.setItem(key, JSON.stringify(saved));
            } catch (_) { }
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('nova-clothing-physics-toggle', { detail: { itemName, enabled } }));
            }
            this.notify();
        }
    }

    toggleItemByQuery(query: string, visible?: boolean): string {
        const cleanQ = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
        if (!cleanQ) return 'No especificaste qué prenda o accesorio.';
        const matches = this.items.filter(item => {
            if (item.category === 'body') return false;
            const dName = item.displayName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const rName = item.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            return dName.includes(cleanQ) || rName.includes(cleanQ) || cleanQ.includes(dName);
        });
        if (matches.length === 0) {
            return `No encontré "${query}" en mi ropa o accesorios actuales.`;
        }
        const targetVis = visible !== undefined ? visible : !matches[0].visible;
        matches.forEach(m => this.applyItemVisibility(m, targetVis, false));
        this.saveSettings((this as any).currentModelName || 'default');
        this.notify();
        const names = [...new Set(matches.map(m => m.displayName))].join(', ');
        return targetVis ? `Me he puesto: ${names}.` : `Me he quitado: ${names}.`;
    }

    applyPreset(preset: 'dressed' | 'underwear' | 'accessories' | 'nude'): void {
        switch (preset) {
            case 'dressed':
                this.presetFullClothed();
                break;
            case 'underwear':
                this.presetUnderwear();
                break;
            case 'accessories':
                this.presetAccessoriesOnly();
                break;
            case 'nude':
                this.presetNaked();
                break;
        }
    }
}

// Singleton instance para uso global
let clothingManagerInstance: ClothingManager | null = null;

export function getClothingManager(): ClothingManager {
    if (!clothingManagerInstance) {
        clothingManagerInstance = new ClothingManager();
    }
    return clothingManagerInstance;
}

export function resetClothingManager(): void {
    clothingManagerInstance = null;
}
