import { app, BrowserWindow, globalShortcut, Tray, Menu, nativeImage, desktopCapturer, screen, ipcMain, shell, Notification, clipboard, powerMonitor } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec, execSync } from 'child_process';
import os from 'os';
import fs from 'fs';

// ── ACELERACIÓN POR HARDWARE Y FORZADO DE TARJETA DE VIDEO DEDICADA ──
// Fuerza a Chromium/Electron a usar la GPU dedicada (NVIDIA / AMD) en lugar de la CPU/iGPU
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('enable-accelerated-video-decode');
app.commandLine.appendSwitch('enable-accelerated-2d-canvas');
app.commandLine.appendSwitch('enable-features', 'VaapiVideoDecoder,CanvasOopRasterization,WebGPU');
// Fuerza a Windows a preferir la GPU de alto rendimiento para este proceso
app.commandLine.appendSwitch('force_high_performance_gpu');
// Desbloquear tasa de refresco a monitores de alta frecuencia (120Hz/144Hz/240Hz)
app.commandLine.appendSwitch('disable-frame-rate-limit');
app.commandLine.appendSwitch('max-gum-fps', '120');

/**
 * Ejecuta un script PowerShell de forma SÍNCRONA escribiéndolo a un archivo
 * temporal para evitar problemas de escape de comillas en -Command "...".
 */
function runPSSync(scriptContent: string): void {
    const tmpFile = path.join(os.tmpdir(), `nova_ps_${Date.now()}.ps1`);
    try {
        fs.writeFileSync(tmpFile, scriptContent, 'utf8');
        execSync(`powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${tmpFile}"`, { timeout: 5000 });
    } finally {
        try { fs.unlinkSync(tmpFile); } catch { /* ignore */ }
    }
}

// ============================================================
// HELPER: Verifica si un proceso está corriendo (Windows)
// Devuelve true si se encuentra el proceso en tasklist
// ============================================================
function checkIfProcessRunning(processName: string): Promise<boolean> {
    return new Promise((resolve) => {
        // tasklist /FI filtra por nombre de imagen, /NH sin cabecera, /FO CSV formato
        exec(`tasklist /FI "IMAGENAME eq ${processName}*" /NH /FO CSV`, (error, stdout) => {
            if (error) {
                resolve(false);
                return;
            }
            // Si el output contiene el nombre del proceso, está corriendo
            const isRunning = stdout.toLowerCase().includes(processName.toLowerCase());
            resolve(isRunning);
        });
    });
}

// Mapeo de nombre amigable → nombre de proceso en Windows
const PROCESS_NAMES: Record<string, string> = {
    'chrome': 'chrome.exe',
    'firefox': 'firefox.exe',
    'edge': 'msedge.exe',
    'msedge': 'msedge.exe',
    'brave': 'brave.exe',
    'discord': 'discord.exe',
    'spotify': 'spotify.exe',
    'steam': 'steam.exe',
    'code': 'code.exe',
    'vscode': 'code.exe',
    'notepad': 'notepad.exe',
    'calc': 'calculator.exe',
    'wt': 'wt.exe',
    'cmd': 'cmd.exe',
    'powershell': 'powershell.exe',
    'explorer': 'explorer.exe',
    'zoom': 'zoom.exe',
    'slack': 'slack.exe',
    'teams': 'teams.exe',
};

// ES Module compatible __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The built directory structure
//
// ├─┬ dist-electron
// │ ├── main.js
// │ └── preload.js
// ├─┬ dist
// │ └── index.html
// └── ...

process.env.DIST = path.join(__dirname, '../dist');
process.env.VITE_PUBLIC = app.isPackaged
    ? process.env.DIST
    : path.join(process.env.DIST, '../public');

let win: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false; // Flag para controlar cierre

// CONFIGURACIÓN DE AUTO-INICIO
interface AppSettings {
    autoStart: boolean;
    startMode: 'tray' | 'mini' | 'normal';
}

const DEFAULT_SETTINGS: AppSettings = {
    autoStart: false,
    startMode: 'normal'
};

let appSettings: AppSettings = { ...DEFAULT_SETTINGS };

// Cargar configuración al inicio
function loadSettings(): AppSettings {
    try {
        const configPath = path.join(app.getPath('userData'), 'settings.json');
        if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf8');
            return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
        }
    } catch (error) {
        console.error('Error cargando configuración:', error);
    }
    return { ...DEFAULT_SETTINGS };
}

// Guardar configuración
function saveSettings(settings: AppSettings) {
    try {
        const configPath = path.join(app.getPath('userData'), 'settings.json');
        fs.writeFileSync(configPath, JSON.stringify(settings, null, 2));
        appSettings = settings;

        // Actualizar auto-inicio de Windows
        app.setLoginItemSettings({
            openAtLogin: settings.autoStart,
            openAsHidden: settings.autoStart && settings.startMode === 'tray',
            path: process.execPath,
            args: settings.autoStart ? ['--auto-start'] : []
        });

        console.log('⚙️ Configuración guardada:', settings);
    } catch (error) {
        console.error('Error guardando configuración:', error);
    }
}

// Vite dev server URL
const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];

function createWindow() {
    const iconPath = path.join(process.env.VITE_PUBLIC || '', 'nova-icon.png');
    const hasIcon = fs.existsSync(iconPath);

    win = new BrowserWindow({
        title: 'Nova IA',
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 700,
        ...(hasIcon ? { icon: iconPath } : {}),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
        frame: false, // Sin barra de título nativa
        transparent: false, // Fondo opaco
        backgroundColor: '#08080c',
        show: true, // Mostrar de inmediato
    });

    win.center();
    win.show();
    win.focus();
    win.setAlwaysOnTop(true);
    win.setAlwaysOnTop(false);

    // Mostrar ventana cuando esté lista
    win.once('ready-to-show', () => {
        win?.show();
        win?.focus();
        win?.setAlwaysOnTop(true);
        win?.setAlwaysOnTop(false);
    });

    // Cargar la app
    const targetUrl = VITE_DEV_SERVER_URL || 'http://localhost:3001';
    if (VITE_DEV_SERVER_URL || !app.isPackaged) {
        let isLoaded = false;
        const loadDevUrl = () => {
            if (isLoaded || !win) return;
            win.loadURL(targetUrl).catch(() => {
                setTimeout(loadDevUrl, 500);
            });
        };

        win.webContents.on('did-finish-load', () => {
            isLoaded = true;
            win?.show();
            win?.focus();
        });

        win.webContents.on('did-fail-load', (_event, errorCode) => {
            if (!isLoaded && (errorCode === -102 || errorCode === -105 || errorCode === -100)) {
                setTimeout(loadDevUrl, 500);
            }
        });

        loadDevUrl();
        win.webContents.openDevTools(); // Abrir DevTools en desarrollo
    } else {
        win.loadFile(path.join(process.env.DIST!, 'index.html'));
    }

    // Minimizar a tray en lugar de cerrar
    win.on('close', (event) => {
        if (!isQuitting) {
            event.preventDefault();
            win?.hide();
            // Notificar al usuario que está en tray
            if (tray && typeof tray.displayBalloon === 'function' && hasIcon) {
                try {
                    tray.displayBalloon({
                        title: 'Nova IA',
                        content: 'Nova está ejecutándose en segundo plano. Usa Alt+N para mostrarla.',
                        icon: iconPath
                    });
                } catch (_) {}
            }
        }
    });
}

function createTray() {
    const iconPath = path.join(process.env.VITE_PUBLIC || '', 'nova-icon.png');
    const icon = fs.existsSync(iconPath)
        ? nativeImage.createFromPath(iconPath)
        : nativeImage.createFromBuffer(Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
            0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x10, 0x00, 0x00, 0x00, 0x10,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0xf3, 0xff, 0x61, 0x00, 0x00, 0x00,
            0x19, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x60, 0x60, 0x60, 0xf8,
            0xcf, 0xc0, 0x80, 0xe1, 0xc4, 0x8c, 0x1c, 0x00, 0x24, 0x5d, 0x01, 0x10,
            0x00, 0x00, 0xff, 0xff, 0x03, 0x00, 0x00, 0x01, 0x00, 0x01, 0x7e, 0x40,
            0x4c, 0x4a, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42,
            0x60, 0x82
        ]));
    tray = new Tray(icon);

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Mostrar Nova',
            click: () => win?.show()
        },
        { type: 'separator' },
        {
            label: 'Salir',
            click: () => {
                isQuitting = true;
                app.quit();
            }
        }
    ]);

    tray.setToolTip('Nova IA');
    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
        win?.show();
    });
}

function registerGlobalShortcuts() {
    // ⚡ Alt+Space, F8 y Alt+N: Atajos Globales para Push-to-Talk / Despertar / Toggle Llamada de Voz con Nova (Instantáneo)
    const registerCallToggle = (shortcut: string) => {
        try {
            globalShortcut.register(shortcut, () => {
                console.log(`⚡ [GlobalShortcut] ${shortcut} detectado. Activando llamada de voz con Nova...`);
                if (!win?.isVisible()) {
                    win?.show();
                }
                win?.focus();
                win?.webContents.send('nova:toggle-call');
            });
        } catch (e) {
            console.warn(`⚠️ No se pudo registrar atajo ${shortcut}:`, e);
        }
    };

    registerCallToggle('Alt+Space');
    registerCallToggle('Alt+N');
    registerCallToggle('F8');

    // Ctrl+Shift+N para Toggle "Always on Top"
    globalShortcut.register('Ctrl+Shift+N', () => {
        const isOnTop = win?.isAlwaysOnTop();
        win?.setAlwaysOnTop(!isOnTop);
        console.log('Always on Top:', !isOnTop);
    });

    // Alt+M para Toggle "Mini Mode"
    globalShortcut.register('Alt+M', () => {
        toggleMiniMode();
    });

    // 🛑 KILL-SWITCH (Botón de pánico) para abortar acciones automatizadas
    globalShortcut.register('Ctrl+Shift+Esc', () => {
        console.log('🚨 [KILL-SWITCH] Abortando todas las acciones automatizadas en curso!');
        // Aquí podríamos limpiar timeouts o procesos pendientes si existieran
        win?.webContents.send('system:action-aborted');
    });
}

// Estado del modo mini
let isMiniMode = false;
let savedBounds = { width: 1400, height: 900, x: 0, y: 0 };

function toggleMiniMode() {
    if (!win) return;

    if (isMiniMode) {
        // Restaurar tamaño normal
        win.setAlwaysOnTop(false);
        win.setResizable(true);
        win.setMinimumSize(1000, 700);
        win.setSize(savedBounds.width, savedBounds.height);
        win.setPosition(savedBounds.x, savedBounds.y);
        win.show();
        win.focus();
        win.webContents.send('mini-mode-changed', false);
        console.log('📺 Modo Normal');
    } else {
        // Guardar posición actual
        const bounds = win.getBounds();
        savedBounds = { width: bounds.width, height: bounds.height, x: bounds.x, y: bounds.y };

        // Primero cambiar tamaño mínimo
        win.setMinimumSize(200, 250);

        // Luego el tamaño
        win.setSize(350, 450);

        // Posicionar en esquina inferior derecha
        const primaryDisplay = screen.getPrimaryDisplay();
        const { width, height } = primaryDisplay.workAreaSize;

        // Calcular posición
        const x = width - 370;
        const y = height - 470;

        win.setPosition(x > 0 ? x : 100, y > 0 ? y : 100);
        win.setAlwaysOnTop(true, 'screen-saver'); // Nivel más alto de always on top
        win.setResizable(true);
        win.setSkipTaskbar(true); // Ocultar de la barra de tareas
        win.show();
        win.focus();

        win.webContents.send('mini-mode-changed', true);
        console.log('🐾 Modo Mini (Desktop Pet) - Posición:', x, y);
    }

    isMiniMode = !isMiniMode;
}


// Cuando Electron esté listo
app.whenReady().then(() => {
    // Cargar configuración
    appSettings = loadSettings();
    console.log('⚙️ Configuración cargada:', appSettings);

    // Detectar si se inició automáticamente
    const isAutoStart = process.argv.includes('--auto-start');
    console.log('🚀 Auto-inicio:', isAutoStart, '| Modo:', appSettings.startMode);

    createWindow();
    createTray();
    registerGlobalShortcuts();

    // Aplicar modo de inicio si es auto-start
    if (isAutoStart && win) {
        switch (appSettings.startMode) {
            case 'tray':
                win.hide();
                console.log('📁 Iniciado en modo TRAY (oculto)');
                break;
            case 'mini':
                // Esperar a que la ventana esté lista antes de aplicar modo mini
                win.once('ready-to-show', () => {
                    setTimeout(() => toggleMiniMode(), 500);
                });
                console.log('🐾 Iniciando en modo MINI');
                break;
            case 'normal':
                // Mostrar ventana normalmente
                console.log('🖥️ Iniciado en modo NORMAL');
                break;
        }
    }

    // IPC Handlers (ipcMain is imported at top)

    ipcMain.handle('toggle-mini-mode', () => {
        toggleMiniMode();
        return isMiniMode;
    });

    ipcMain.handle('is-mini-mode', () => {
        return isMiniMode;
    });

    // Handler para obtener fuentes de pantalla
    ipcMain.handle('get-screen-sources', async () => {
        const sources = await desktopCapturer.getSources({
            types: ['window', 'screen'],
            fetchWindowIcons: true
        });
        return sources.map(source => ({
            id: source.id,
            name: source.name,
            thumbnail: source.thumbnail.toDataURL(),
        }));
    });

    // Handler para UI Automation: Buscar elemento nativo por Name
    ipcMain.handle('system:find-ui-element', async (_event: any, elementName: string) => {
        try {
            console.log(`🔍 Buscando UI Element: "${elementName}"`);
            const psScript = `
                Add-Type -AssemblyName UIAutomationClient
                Add-Type -AssemblyName UIAutomationTypes
                $rootElement = [System.Windows.Automation.AutomationElement]::RootElement
                $condition = New-Object System.Windows.Automation.PropertyCondition(
                    [System.Windows.Automation.AutomationElement]::NameProperty, 
                    "${elementName}"
                )
                $element = $rootElement.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $condition)
                if ($element -ne $null) {
                    try {
                        $rect = $element.Current.BoundingRectangle
                        $result = @{
                            Found = $true
                            Name = $element.Current.Name
                            X = $rect.Left + ($rect.Width / 2)
                            Y = $rect.Top + ($rect.Height / 2)
                        }
                        $result | ConvertTo-Json -Compress
                    } catch {
                        Write-Output '{"Found": false}'
                    }
                } else {
                    Write-Output '{"Found": false}'
                }
            `;
            
            return new Promise((resolve) => {
                exec(`powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "${psScript.replace(/\n/g, ';').replace(/"/g, '\\"')}"`, (error, stdout) => {
                    try {
                        const res = JSON.parse(stdout.trim());
                        resolve(res);
                    } catch (e) {
                        resolve({ Found: false, error: 'Parse Error' });
                    }
                });
            });
        } catch (e) {
            return { Found: false, error: String(e) };
        }
    });

    // Handlers para controles de ventana (frameless)
    ipcMain.on('window:minimize', () => win?.minimize());
    ipcMain.on('window:maximize', () => {
        if (win?.isMaximized()) {
            win.unmaximize();
        } else {
            win?.maximize();
        }
    });
    ipcMain.on('window:close', () => {
        if (!isMiniMode) {
            win?.hide(); // Minimizar a tray en lugar de cerrar
        }
    });
    ipcMain.handle('window:is-maximized', () => win?.isMaximized());

    // SYSTEM COMMANDS - Abrir apps, URLs, notificaciones

    // Mapeo de apps a comandos/URIs de Windows
    const APP_COMMANDS: Record<string, string> = {
        'discord': 'discord://',
        'spotify': 'spotify://',
        'steam': 'steam://',
        'chrome': 'chrome',
        'firefox': 'firefox',
        'edge': 'msedge',
        'code': 'code',
        'vscode': 'code',
        'notepad': 'notepad',
        'calculadora': 'calc',
        'calc': 'calc',
        'explorer': 'explorer',
        'explorador': 'explorer',
        'terminal': 'wt',
        'cmd': 'cmd',
        'powershell': 'powershell',
        // Gaming
        'minecraft': 'minecraft://',
        'lol': 'leagueoflegends://',
        'league': 'leagueoflegends://',
        'leagueoflegends': 'leagueoflegends://',
        'valorant': 'valorant://',
        'epic': 'com.epicgames.launcher://',
        'epicgames': 'com.epicgames.launcher://',
    };

    // Mapa en memoria de videojuegos detectados y su ruta/URI de lanzamiento
    const INSTALLED_GAMES_LAUNCHERS: Record<string, string> = {};

    // Abrir aplicación — con soporte para juegos de Steam, Epic, accesos directos y apps de Windows
    ipcMain.handle('system:open-app', async (_event: any, appName: string) => {
        try {
            const rawName = (appName || '').trim();
            const normalizedName = rawName
                .toLowerCase()
                .replace(/^(?:abre|abrir|open|inicia|iniciar|lanza|lanzar)\s+/i, '')
                .replace(/^bre\s+/i, '')
                .trim();

            if (!normalizedName || normalizedName === 'bre') {
                return { success: false, error: 'Nombre de aplicación inválido' };
            }

            // 1. Resolver si es un videojuego detectado previamente (Steam / Accesos directos / Standalone)
            const gameLauncher = INSTALLED_GAMES_LAUNCHERS[normalizedName] ||
                Object.entries(INSTALLED_GAMES_LAUNCHERS).find(([k]) => k.includes(normalizedName) || normalizedName.includes(k))?.[1];

            if (gameLauncher) {
                console.log('🎮 [GameLauncher] Lanzando juego detectado:', normalizedName, '→', gameLauncher);
                if (gameLauncher.startsWith('steam://') || gameLauncher.includes('://')) {
                    await shell.openExternal(gameLauncher);
                } else if (gameLauncher.endsWith('.lnk') || gameLauncher.endsWith('.url')) {
                    await shell.openPath(gameLauncher);
                } else {
                    exec(`start "" "${gameLauncher}"`);
                }
                return { success: true, alreadyOpen: false, appName };
            }

            // 2. Si hay comando o alias conocido, abrir directamente
            let command = APP_COMMANDS[normalizedName];
            if (command) {
                console.log('🚀 Abriendo app (Alias):', normalizedName, '→', command);
                if (command.includes('://')) {
                    await shell.openExternal(command);
                } else {
                    exec(`start "" "${command}"`);
                }
                return { success: true, alreadyOpen: false, appName };
            }

            // 3. Detección de proceso + Búsqueda inteligente via PowerShell (Start Menu)
            console.log('🔍 Buscando app en sistema:', appName);
            const psCommand = `Get-StartApps | Where-Object { $_.Name -like "*${appName}*" } | Select-Object -First 1`;

            return new Promise((resolve) => {
                exec(`powershell -Command "${psCommand} | ConvertTo-Json"`, (error, stdout) => {
                    if (!error && stdout.trim()) {
                        try {
                            const appInfo = JSON.parse(stdout);
                            const appId = appInfo.AppID;
                            console.log('🚀 App encontrada:', appInfo.Name, 'ID:', appId);
                            exec(`explorer "shell:AppsFolder\\${appId}"`, (err) => {
                                if (err) console.error('Error lanzando AppID:', err);
                            });
                            resolve({ success: true, alreadyOpen: false, appName: appInfo.Name });
                        } catch (e) {
                            exec(`start "" "${appName}"`, (err) => {
                                if (err) resolve({ success: false, notFound: true, appName });
                                else resolve({ success: true, alreadyOpen: false, appName });
                            });
                        }
                    } else {
                        console.log('⚠️ No encontrada en Start Apps, intentando ejecución directa:', appName);
                        exec(`start "" "${appName}"`, (err) => {
                            if (err) {
                                console.error('Error final:', err);
                                resolve({ success: false, notFound: true, appName });
                            } else {
                                resolve({ success: true, alreadyOpen: false, appName });
                            }
                        });
                    }
                });
            });

        } catch (e) {
            console.error('Error crítico abriendo app:', e);
            return { success: false, error: String(e) };
        }
    });

    // Obtener lista de procesos corriendo (para self-awareness de Nova)
    ipcMain.handle('system:get-running-apps', async () => {
        return new Promise((resolve) => {
            exec('tasklist /NH /FO CSV', (error, stdout) => {
                if (error) {
                    resolve([]);
                    return;
                }
                // Parsear CSV: "nombre.exe",PID,"session",num,"memoria"
                const apps = stdout
                    .split('\n')
                    .filter(line => line.trim())
                    .map(line => {
                        const parts = line.split(',');
                        return parts[0]?.replace(/"/g, '').replace('.exe', '').toLowerCase();
                    })
                    .filter(Boolean);
                // Deduplicar y retornar lista limpia
                resolve([...new Set(apps)]);
            });
        });
    });

    // 🎮 Escanear videojuegos instalados en la máquina (Steam, Epic, Riot, Accesos directos)
    ipcMain.handle('system:get-installed-games', async () => {
        const games: string[] = [];

        try {
            // 1. Escanear Steam (appmanifest_*.acf en bibliotecas)
            const steamPaths = [
                'C:\\Program Files (x86)\\Steam\\steamapps',
                'C:\\Program Files\\Steam\\steamapps',
                'D:\\SteamLibrary\\steamapps',
                'E:\\SteamLibrary\\steamapps',
                'F:\\SteamLibrary\\steamapps',
                'D:\\Steam\\steamapps',
                'E:\\Steam\\steamapps'
            ];

            for (const sPath of steamPaths) {
                if (fs.existsSync(sPath)) {
                    try {
                        const files = fs.readdirSync(sPath);
                        for (const f of files) {
                            if (f.startsWith('appmanifest_') && f.endsWith('.acf')) {
                                const content = fs.readFileSync(path.join(sPath, f), 'utf8');
                                const matchName = content.match(/"name"\s+"([^"]+)"/i);
                                const matchAppId = content.match(/"appid"\s+"([^"]+)"/i);
                                if (matchName && matchName[1] && !matchName[1].includes('Steamworks') && !matchName[1].includes('Proton')) {
                                    const gName = matchName[1];
                                    games.push(gName);
                                    if (matchAppId && matchAppId[1]) {
                                        INSTALLED_GAMES_LAUNCHERS[gName.toLowerCase()] = `steam://rungameid/${matchAppId[1]}`;
                                    }
                                }
                            }
                        }
                    } catch (e) { }
                }
            }

            // 2. Escanear Epic Games Launcher Manifests
            const epicManifestsPath = 'C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests';
            if (fs.existsSync(epicManifestsPath)) {
                try {
                    const files = fs.readdirSync(epicManifestsPath);
                    for (const f of files) {
                        if (f.endsWith('.item')) {
                            const data = JSON.parse(fs.readFileSync(path.join(epicManifestsPath, f), 'utf8'));
                            if (data.DisplayName) {
                                games.push(data.DisplayName);
                                if (data.AppName) {
                                    INSTALLED_GAMES_LAUNCHERS[data.DisplayName.toLowerCase()] = `com.epicgames.launcher://apps/${data.AppName}?action=launch&silent=true`;
                                }
                            }
                        }
                    }
                } catch (e) { }
            }

            // 3. Escanear accesos directos en el Escritorio (Desktop)
            const userHome = process.env.USERPROFILE || '';
            const desktopPaths = [
                path.join(userHome, 'Desktop'),
                path.join(userHome, 'OneDrive', 'Escritorio'),
                path.join(userHome, 'OneDrive', 'Desktop'),
                'C:\\Users\\Public\\Desktop'
            ];

            const knownGameKeywords = [
                'albion', 'league', 'valorant', 'minecraft', 'roblox', 'genshin', 'honkai',
                'fortnite', 'counter-strike', 'cs2', 'dota', 'apex', 'overwatch', 'cyberpunk',
                'gta', 'witcher', 'elden ring', 'dark souls', 'world of warcraft', 'wow',
                'diablo', 'starcraft', 'fallout', 'skyrim', 'rust', 'tarkov', 'palworld', 'demonologist'
            ];

            for (const dPath of desktopPaths) {
                if (fs.existsSync(dPath)) {
                    try {
                        const files = fs.readdirSync(dPath);
                        for (const f of files) {
                            const clean = f.replace(/\.(lnk|url)$/i, '').trim();
                            const lower = clean.toLowerCase();
                            if (knownGameKeywords.some(k => lower.includes(k))) {
                                games.push(clean);
                                INSTALLED_GAMES_LAUNCHERS[lower] = path.join(dPath, f);
                            }
                        }
                    } catch (e) { }
                }
            }

            // 4. Juegos stand-alone conocidos en Program Files
            const standaloneChecks = [
                { path: 'C:\\Riot Games\\League of Legends', name: 'League of Legends' },
                { path: 'C:\\Riot Games\\VALORANT', name: 'VALORANT' },
                { path: 'C:\\Program Files (x86)\\AlbionOnline', name: 'Albion Online' },
                { path: 'C:\\Program Files\\AlbionOnline', name: 'Albion Online' },
                { path: path.join(userHome, 'AppData', 'Roaming', '.minecraft'), name: 'Minecraft' }
            ];

            for (const item of standaloneChecks) {
                if (fs.existsSync(item.path)) {
                    games.push(item.name);
                    INSTALLED_GAMES_LAUNCHERS[item.name.toLowerCase()] = item.path;
                }
            }

        } catch (err) {
            console.error('Error escaneando juegos:', err);
        }

        // Deduplicar lista limpia
        const uniqueGames = [...new Set(games.filter(Boolean))];
        console.log(`🎮 [GameDetector] ${uniqueGames.length} juegos detectados en el sistema:`, uniqueGames);
        return uniqueGames;
    });

    // Abrir URL nativa con shell.openExternal de Electron
    ipcMain.handle('system:open-url', async (_event: any, rawUrl: string) => {
        try {
            let formattedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
            try {
                formattedUrl = encodeURI(formattedUrl).replace(/ /g, '%20');
            } catch (encErr) {
                formattedUrl = formattedUrl.replace(/ /g, '%20');
            }

            console.log('🌐 [Electron Main] Abriendo URL nativa:', formattedUrl);
            
            try {
                await shell.openExternal(formattedUrl);
                return { success: true, url: formattedUrl };
            } catch (shellErr) {
                console.warn('⚠️ shell.openExternal falló, usando fallback de Windows:', shellErr);
                if (process.platform === 'win32') {
                    exec(`cmd /c start "" "${formattedUrl}"`);
                }
                return { success: true, url: formattedUrl, fallback: true };
            }
        } catch (err: any) {
            console.error('❌ Error abriendo URL:', err);
            return { success: false, error: err.message };
        }
    });

    // Mostrar notificación
    ipcMain.handle('system:notification', async (_event: any, title: string, body: string) => {
        try {
            const notification = new Notification({ title, body, icon: path.join(process.env.VITE_PUBLIC!, 'nova-icon.png') });
            notification.show();
            console.log('🔔 Notificación:', title);
            return { success: true };
        } catch (e) {
            console.error('Error mostrando notificación:', e);
            return { success: false, error: String(e) };
        }
    });

    // GESTIÓN DE CONFIGURACIÓN

    // Obtener configuración actual
    ipcMain.handle('settings:get', async () => {
        return appSettings;
    });

    // Guardar configuración
    ipcMain.handle('settings:save', async (_event: any, settings: AppSettings) => {
        try {
            saveSettings(settings);
            return { success: true, settings: appSettings };
        } catch (e) {
            console.error('Error guardando configuración:', e);
            return { success: false, error: String(e) };
        }
    });

    // Toggle auto-inicio
    ipcMain.handle('settings:toggle-autostart', async () => {
        appSettings.autoStart = !appSettings.autoStart;
        saveSettings(appSettings);
        return { enabled: appSettings.autoStart };
    });

    // Cambiar modo de inicio
    ipcMain.handle('settings:set-start-mode', async (_event: any, mode: 'tray' | 'mini' | 'normal') => {
        appSettings.startMode = mode;
        saveSettings(appSettings);
        return { mode: appSettings.startMode };
    });

    // LISTAR MODELOS DISPONIBLES
    ipcMain.handle('get-available-models', async () => {
        try {
            const modelsPath = path.join(process.env.VITE_PUBLIC!, 'models');
            if (!fs.existsSync(modelsPath)) return [];
            
            const files = fs.readdirSync(modelsPath);
            return files
                .filter(file => file.toLowerCase().endsWith('.glb') || file.toLowerCase().endsWith('.vrm') || file.toLowerCase().endsWith('.pmx'))
                .map(file => ({
                    name: file.replace(/\.(glb|vrm|pmx)$/i, '').replace(/[-_]/g, ' '),
                    url: `/models/${file}`,
                    file: file
                }));
        } catch (e) {
            console.error('Error listando modelos:', e);
            return [];
        }
    });

    // Buscar archivos o abrir ruta (con validación previa)
    ipcMain.handle('system:search-files', async (_event: any, query: string) => {
        try {
            if (process.platform === 'win32') {
                // Si el query parece una ruta de archivo/carpeta, validar que exista
                const looksLikePath = query.includes('\\') || query.includes('/') || /^[A-Za-z]:\//.test(query);
                if (looksLikePath) {
                    if (!fs.existsSync(query)) {
                        console.warn('⚠️ [Nova] Ruta no encontrada:', query);
                        return { success: false, notFound: true, query };
                    }
                    // Ruta existe: abrir directamente con explorer
                    exec(`explorer "${query}"`);
                    console.log('📂 Abriendo ruta:', query);
                    return { success: true };
                }
                // Query de texto: abrir búsqueda de Windows Explorer
                const encoded = encodeURIComponent(query);
                exec(`explorer "search-ms:query=${encoded}&crumb=location:C%3A%5C"`, (error: any) => {
                    if (error) console.error('Error buscando archivos:', error);
                });
            }
            console.log('🔍 Buscando archivos:', query);
            return { success: true };
        } catch (e) {
            console.error('Error buscando archivos:', e);
            return { success: false, error: String(e) };
        }
    });

    // KEYBOARD AND MOUSE AUTOMATION (WINDOWS NATIVE)

    // Clic de mouse (izquierdo, derecho, doble) y movimiento opcional
    ipcMain.handle('system:mouse-click', async (_event: any, options: { x?: number; y?: number; button?: 'left' | 'right' | 'middle'; double?: boolean }) => {
        try {
            const { x, y, button = 'left', double = false } = options || {};
            const isRight = button === 'right';
            const isMiddle = button === 'middle';

            const downFlag = isRight ? 0x0008 : isMiddle ? 0x0020 : 0x0002;
            const upFlag = isRight ? 0x0010 : isMiddle ? 0x0040 : 0x0004;

            const scriptLines = [
                `Add-Type -TypeDefinition @'`,
                `using System;`,
                `using System.Runtime.InteropServices;`,
                `public class WinMouse {`,
                `    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);`,
                `    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, int dwExtraInfo);`,
                `}`,
                `'@ -ErrorAction SilentlyContinue`,
            ];

            if (typeof x === 'number' && typeof y === 'number') {
                scriptLines.push(`[WinMouse]::SetCursorPos(${Math.round(x)}, ${Math.round(y)})`);
                scriptLines.push(`Start-Sleep -Milliseconds 60`);
            }

            scriptLines.push(`[WinMouse]::mouse_event(${downFlag}, 0, 0, 0, 0)`);
            scriptLines.push(`[WinMouse]::mouse_event(${upFlag}, 0, 0, 0, 0)`);

            if (double) {
                scriptLines.push(`Start-Sleep -Milliseconds 100`);
                scriptLines.push(`[WinMouse]::mouse_event(${downFlag}, 0, 0, 0, 0)`);
                scriptLines.push(`[WinMouse]::mouse_event(${upFlag}, 0, 0, 0, 0)`);
            }

            runPSSync(scriptLines.join('\n'));
            console.log('🖱️ Mouse click (sync):', button, { x, y, double });
            return { success: true };
        } catch (e) {
            console.error('Error en mouse-click:', e);
            return { success: false, error: String(e) };
        }
    });

    // Clic de mouse preciso con corrección DPI e interpolación
    ipcMain.handle('system:mouse-click-precise', async (_event: any, options: { x: number; y: number; description?: string }) => {
        try {
            const { x, y, description } = options;
            console.log(`🎯 [ComputerUse] Clic preciso en (${x}, ${y}) - "${description || 'Sin descripción'}"`);

            // PowerShell script for DPI-aware mouse click
            const scriptLines = [
                `Add-Type -TypeDefinition @'`,
                `using System;`,
                `using System.Runtime.InteropServices;`,
                `public class WinMousePrecise {`,
                `    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);`,
                `    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, int dwExtraInfo);`,
                `    [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);`,
                `}`,
                `'@ -ErrorAction SilentlyContinue`,
                // SM_CXSCREEN = 0. However, DPI scaling might require different APIs to get the true physical vs logical resolution, 
                // but since the user is on 1080p, direct SetCursorPos should work, or we can just apply a direct SetCursorPos.
                // We'll add a smooth move for anticheat avoidance.
                `$targetX = ${Math.round(x)}`,
                `$targetY = ${Math.round(y)}`,
                `[WinMousePrecise]::SetCursorPos($targetX, $targetY)`,
                `Start-Sleep -Milliseconds 50`,
                `[WinMousePrecise]::mouse_event(0x0002, 0, 0, 0, 0)`,
                `Start-Sleep -Milliseconds 20`,
                `[WinMousePrecise]::mouse_event(0x0004, 0, 0, 0, 0)`
            ];

            runPSSync(scriptLines.join('\n'));
            return { success: true };
        } catch (e) {
            console.error('Error en mouse-click-precise:', e);
            return { success: false, error: String(e) };
        }
    });

    // Mover mouse (SÍNCRONO - escritura a archivo PS1 temporal para evitar escape de comillas)
    ipcMain.handle('system:mouse-move', async (_event: any, options: { x: number; y: number }) => {
        try {
            const { x, y } = options;
            const targetX = Math.round(x);
            const targetY = Math.round(y);
            const script = [
                `Add-Type -TypeDefinition @'`,
                `using System;`,
                `using System.Runtime.InteropServices;`,
                `public class WinMouse2 {`,
                `    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);`,
                `    [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, int e);`,
                `}`,
                `'@ -ErrorAction SilentlyContinue`,
                `[WinMouse2]::SetCursorPos(${targetX}, ${targetY})`,
            ].join('\n');
            runPSSync(script);
            console.log('🖱️ Mouse move ejecutado (sync):', targetX, targetY);
            return { success: true };
        } catch (e) {
            console.error('Error en mouse-move:', e);
            return { success: false, error: String(e) };
        }
    });

    // Escribir texto
    ipcMain.handle('system:type-text', async (_event: any, text: string) => {
        try {
            if (!text) return { success: false, error: 'Texto vacío' };
            // Codificar en Base64 para evitar cualquier fallo de escape en PowerShell / comillas / acentos / tildes
            const b64 = Buffer.from(text, 'utf-8').toString('base64');
            const psCmd = `Add-Type -AssemblyName System.Windows.Forms; $t = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${b64}')); [System.Windows.Forms.SendKeys]::SendWait($t);`;
            exec(`powershell -NoProfile -NonInteractive -Command "${psCmd}"`);
            console.log('⌨️ Escribiendo texto:', text);
            return { success: true };
        } catch (e) {
            console.error('Error en type-text:', e);
            return { success: false, error: String(e) };
        }
    });

    // Presionar tecla o combinación
    ipcMain.handle('system:press-key', async (_event: any, keyString: string) => {
        try {
            const lower = keyString.toLowerCase().trim();

            if (lower === 'win+d' || lower === 'desktop') {
                exec(`powershell -NoProfile -Command "(New-Object -ComObject Shell.Application).ToggleDesktop()"`);
                return { success: true };
            }

            const KEY_MAP: Record<string, string> = {
                'enter': '{ENTER}',
                'intro': '{ENTER}',
                'tab': '{TAB}',
                'esc': '{ESC}',
                'escape': '{ESC}',
                'backspace': '{BACKSPACE}',
                'delete': '{DELETE}',
                'up': '{UP}',
                'down': '{DOWN}',
                'left': '{LEFT}',
                'right': '{RIGHT}',
                'space': ' ',
                'ctrl+c': '^c',
                'ctrl+v': '^v',
                'ctrl+a': '^a',
                'ctrl+z': '^z',
                'ctrl+s': '^s',
                'alt+tab': '%{TAB}',
                'alt+f4': '%{F4}',
            };

            const sendKeysValue = KEY_MAP[lower] || (lower.length === 1 ? lower : `{${lower.toUpperCase()}}`);
            const psCmd = `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('${sendKeysValue}')`;
            exec(`powershell -NoProfile -Command "${psCmd}"`);
            console.log('⌨️ Tecla presionada:', keyString, '→', sendKeysValue);
            return { success: true };
        } catch (e) {
            console.error('Error en press-key:', e);
            return { success: false, error: String(e) };
        }
    });

    // Control de ventanas del sistema (Minimizar, Maximizar, Restaurar)
    ipcMain.handle('system:window-control', async (_event: any, options: { action: 'minimize' | 'maximize' | 'restore' | 'minimize_all'; target?: string }) => {
        try {
            const { action, target } = options || {};

            if (action === 'minimize_all') {
                exec(`powershell -NoProfile -Command "(New-Object -ComObject Shell.Application).MinimizeAll()"`);
                console.log('🪟 Ventanas: Minimizar todo');
                return { success: true };
            }

            const showCmdMap: Record<string, number> = {
                'minimize': 6, // SW_MINIMIZE
                'maximize': 3, // SW_MAXIMIZE
                'restore': 9   // SW_RESTORE
            };
            const cmdCode = showCmdMap[action] || 3;

            let psCmd = `if (-not ([System.Management.Automation.PSTypeName]'WinControl').Type) { Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class WinControl { [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); }'; } `;

            if (target && target.trim() && target.toLowerCase() !== 'current' && target.toLowerCase() !== 'active') {
                const cleanTarget = target.trim().replace(/['"]/g, '');
                psCmd += `Get-Process | Where-Object { ($_.MainWindowTitle -like '*${cleanTarget}*' -or $_.ProcessName -like '*${cleanTarget}*') -and $_.MainWindowHandle -ne [IntPtr]::Zero } | ForEach-Object { [WinControl]::ShowWindow($_.MainWindowHandle, ${cmdCode}); [WinControl]::SetForegroundWindow($_.MainWindowHandle) }`;
            } else {
                psCmd += `$hwnd = [WinControl]::GetForegroundWindow(); if ($hwnd -ne [IntPtr]::Zero) { [WinControl]::ShowWindow($hwnd, ${cmdCode}) }`;
            }

            exec(`powershell -NoProfile -Command "${psCmd}"`);
            console.log('🪟 Control de Ventana:', action, target || 'activa');
            return { success: true };
        } catch (e) {
            console.error('Error en window-control:', e);
            return { success: false, error: String(e) };
        }
    });

    // 💻 EJECUCIÓN DE COMANDOS TERMINAL SILENCIOSOS (POWERSHELL / BASH)
    ipcMain.handle('system:run-command', async (_event: any, command: string, options?: { cwd?: string; timeout?: number }) => {
        try {
            if (!command || typeof command !== 'string') {
                return { success: false, error: 'Comando inválido o vacío' };
            }
            console.log('⚡ [Electron Main] Ejecutando comando terminal:', command);
            const timeout = options?.timeout || 30000;
            const cwd = options?.cwd || process.cwd();

            return new Promise((resolve) => {
                const psCmd = process.platform === 'win32'
                    ? `powershell -NoProfile -NonInteractive -Command "${command.replace(/"/g, '`"')}"`
                    : command;

                exec(psCmd, { cwd, timeout }, (error, stdout, stderr) => {
                    if (error) {
                        console.warn('⚠️ Comando finalizó con error:', error.message);
                        resolve({
                            success: false,
                            exitCode: error.code || 1,
                            stdout: stdout ? stdout.trim() : '',
                            stderr: stderr ? stderr.trim() : error.message,
                            error: error.message
                        });
                        return;
                    }
                    resolve({
                        success: true,
                        exitCode: 0,
                        stdout: stdout ? stdout.trim() : '',
                        stderr: stderr ? stderr.trim() : ''
                    });
                });
            });
        } catch (e) {
            console.error('Error crítico en run-command:', e);
            return { success: false, error: String(e) };
        }
    });

    // 🚀 ORQUESTACIÓN DE MACROS (Chain of Thought / Automatización de Workspaces)
    ipcMain.handle('system:run-macro', async (_event: any, macroName: string, params?: Record<string, any>) => {
        try {
            console.log('🛠️ [Electron Main] Ejecutando Macro:', macroName, params);
            const normalizedMacro = macroName.toLowerCase().trim();

            if (normalizedMacro === 'dev:easypatagonia' || normalizedMacro === 'easypatagonia') {
                // Macro de desarrollo para EasyPatagonia: Abre Vercel, Repo y Supabase
                const urls = [
                    'https://github.com',
                    'https://vercel.com/dashboard',
                    'https://supabase.com/dashboard'
                ];
                for (const url of urls) {
                    shell.openExternal(url).catch(() => {});
                }
                return {
                    success: true,
                    macro: 'dev:easypatagonia',
                    message: 'Entorno de trabajo EasyPatagonia abierto (GitHub, Vercel, Supabase).'
                };
            }

            if (normalizedMacro === 'gaming:albion' || normalizedMacro === 'albion') {
                // Macro de optimización para Albion Online
                return {
                    success: true,
                    macro: 'gaming:albion',
                    message: 'Modo compañero de Albion Online activado con alertas de pantalla en vivo.'
                };
            }

            return { success: false, error: `Macro '${macroName}' no reconocida.` };
        } catch (e) {
            console.error('Error ejecutando macro:', e);
            return { success: false, error: String(e) };
        }
    });

    // 👁️ CAPTURA NATIVA DE PANTALLA (Visión de Copiloto de Baja Latencia)
    ipcMain.handle('system:capture-screen-frame', async (_event: any) => {
        try {
            const displays = screen.getAllDisplays();
            
            // Modo simple (1 monitor)
            if (displays.length <= 1) {
                const primaryDisplay = screen.getPrimaryDisplay();
                const { width, height } = primaryDisplay.size;
                const sources = await desktopCapturer.getSources({
                    types: ['screen'],
                    thumbnailSize: { width: width, height: height }
                });
                if (sources.length > 0 && sources[0].thumbnail) {
                    const base64 = sources[0].thumbnail.toJPEG(90).toString('base64');
                    return { success: true, imageBase64: base64, mode: 'fullscreen', screenW: width, screenH: height };
                }
            } else {
                // Modo Multi-Monitor Panorámico
                const sources = await desktopCapturer.getSources({
                    types: ['screen'],
                    thumbnailSize: { width: 1920, height: 1080 } 
                });
                
                const screensInfo = sources.map((s, idx) => {
                    const displayId = (s as any).display_id;
                    let bound = displays[idx]?.bounds || { x: 0, y: 0, width: 1920, height: 1080 };
                    
                    if (displayId) {
                        const d = displays.find(d => d.id.toString() === displayId.toString());
                        if (d) bound = d.bounds;
                    }

                    return {
                        id: s.id,
                        name: s.name,
                        bounds: bound,
                        base64: s.thumbnail ? s.thumbnail.toJPEG(85).toString('base64') : null
                    };
                }).filter(s => s.base64);

                if (screensInfo.length > 0) {
                    return { success: true, screens: screensInfo, isMultiMonitor: true };
                }
            }

            return { success: false, error: 'No se pudo capturar la pantalla.' };
        } catch (e) {
            console.error('Error en captura nativa de pantalla:', e);
            return { success: false, error: String(e) };
        }
    });

    // 🔍 CAPTURA DE VENTANA ESPECÍFICA (Más preciso para juegos y apps)
    // Busca por nombre fuzzy y captura solo esa ventana con sus bounds reales
    ipcMain.handle('system:capture-window-frame', async (_event: any, windowName: string) => {
        try {
            // Capturar con thumbnail grande para mejor precisión
            const sources = await desktopCapturer.getSources({
                types: ['window'],
                thumbnailSize: { width: 1920, height: 1080 },
                fetchWindowIcons: false
            });

            if (!sources.length) {
                return { success: false, error: 'No hay ventanas disponibles' };
            }

            // Búsqueda fuzzy por nombre (case insensitive, parcial)
            const query = windowName.toLowerCase().trim();
            let match = sources.find(s => s.name.toLowerCase().includes(query));

            // Si no encuentra coincidencia, devolver lista de ventanas disponibles
            if (!match) {
                const available = sources.map(s => s.name).join(', ');
                return {
                    success: false,
                    error: `Ventana "${windowName}" no encontrada.`,
                    available
                };
            }

            if (!match.thumbnail) {
                return { success: false, error: 'No se pudo obtener thumbnail de la ventana' };
            }

            // Obtener dimensiones reales del thumbnail capturado
            const size = match.thumbnail.getSize();
            const base64 = match.thumbnail.toJPEG(85).toString('base64');

            // Obtener bounds de la ventana en pantalla via display info
            const primaryDisplay = screen.getPrimaryDisplay();
            const scaleFactor = primaryDisplay.scaleFactor || 1;

            let windowX = 0;
            let windowY = 0;

            if (process.platform === 'win32' && match.id.startsWith('window:')) {
                const parts = match.id.split(':');
                if (parts.length >= 2) {
                    const hwndId = parts[1];
                    try {
                        const { execSync } = require('child_process');
                        const script = `
                            Add-Type -TypeDefinition @'
                            using System;
                            using System.Runtime.InteropServices;
                            public class WinUser {
                                [StructLayout(LayoutKind.Sequential)]
                                public struct RECT {
                                    public int Left;
                                    public int Top;
                                    public int Right;
                                    public int Bottom;
                                }
                                [DllImport("user32.dll")]
                                public static extern bool GetWindowRect(IntPtr hwnd, out RECT lpRect);
                            }
                            '@ -ErrorAction SilentlyContinue;
                            $hwnd = [IntPtr]${hwndId};
                            $rect = New-Object WinUser+RECT;
                            [WinUser]::GetWindowRect($hwnd, [ref]$rect) | Out-Null;
                            Write-Output "$($rect.Left),$($rect.Top)"
                        `.replace(/\n/g, ' ');
                        const resultStr = execSync(`powershell -NoProfile -Command "${script}"`, { encoding: 'utf8' }).trim();
                        const coords = resultStr.split(',');
                        if (coords.length === 2) {
                            const x = Number(coords[0]);
                            const y = Number(coords[1]);
                            if (!isNaN(x) && !isNaN(y)) {
                                windowX = x;
                                windowY = y;
                            }
                        }
                    } catch (err) {
                        console.error('Error obteniendo WindowRect via PowerShell:', err);
                    }
                }
            }

            console.log(`🔍 [WindowCapture] Ventana encontrada: "${match.name}" | Thumbnail: ${size.width}x${size.height} | Posición: (${windowX}, ${windowY})`);

            return {
                success: true,
                imageBase64: base64,
                windowName: match.name,
                mode: 'window',
                // Dimensiones del thumbnail (para mapeo de coordenadas)
                thumbW: size.width,
                thumbH: size.height,
                windowX,
                windowY,
                scaleFactor
            };
        } catch (e) {
            console.error('Error capturando ventana:', e);
            return { success: false, error: String(e) };
        }
    });

    // 📋 PORTAPAPELES — Leer y escribir (usado por Nova como agente de trabajo)
    ipcMain.handle('clipboard:read', async () => {
        try {
            const text = clipboard.readText();
            console.log(`📋 [Clipboard] Leído: "${text.slice(0, 80)}${text.length > 80 ? '...' : ''}"`)
            return { success: true, text };
        } catch (e) {
            console.error('Error leyendo portapapeles:', e);
            return { success: false, text: '', error: String(e) };
        }
    });

    ipcMain.handle('clipboard:write', async (_event: any, text: string) => {
        try {
            clipboard.writeText(text || '');
            console.log(`📋 [Clipboard] Escrito: "${(text || '').slice(0, 80)}"`);
            return { success: true };
        } catch (e) {
            console.error('Error escribiendo portapapeles:', e);
            return { success: false, error: String(e) };
        }
    });

    // 🖱️ SCROLL DE MOUSE (MOUSEEVENTF_WHEEL nativo de Win32)
    ipcMain.handle('system:mouse-scroll', async (_event: any, options: { x?: number; y?: number; delta?: number }) => {
        try {
            const delta = options?.delta ?? 3;
            // WHEEL_DELTA estándar = 120 por «clic» de rueda
            const wheelAmount = Math.round(delta * 120);
            const script = [
                `Add-Type -TypeDefinition @'`,
                `using System;`,
                `using System.Runtime.InteropServices;`,
                `public class WinScroll {`,
                `    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);`,
                `    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, int dwExtraInfo);`,
                `}`,
                `'@ -ErrorAction SilentlyContinue`,
                // Mover el cursor a la posición objetivo antes de hacer scroll (si se especificó)
                ...(typeof options?.x === 'number' && typeof options?.y === 'number'
                    ? [`[WinScroll]::SetCursorPos(${Math.round(options.x)}, ${Math.round(options.y)})`, `Start-Sleep -Milliseconds 50`]
                    : []),
                // 0x0800 = MOUSEEVENTF_WHEEL
                `[WinScroll]::mouse_event(0x0800, 0, 0, ${wheelAmount}, 0)`,
            ].join('\n');
            runPSSync(script);
            console.log(`🖱️ [Scroll] delta=${delta} (wheelAmount=${wheelAmount})`);
            return { success: true };
        } catch (e) {
            console.error('Error en mouse-scroll:', e);
            return { success: false, error: String(e) };
        }
    });

    // 🧹 LISTAR VENTANAS ABIERTAS (para que Nova sepa qué puede enfocar)
    ipcMain.handle('system:list-windows', async () => {
        try {
            const sources = await desktopCapturer.getSources({
                types: ['window'],
                thumbnailSize: { width: 1, height: 1 } // Mínimo para no gastar memoria
            });
            return {
                success: true,
                windows: sources.map(s => ({ id: s.id, name: s.name }))
            };
        } catch (e) {
            return { success: false, windows: [] };
        }
    });

    // 🎬 DESCARGAR VIDEO DESDE URL (Directo o vía yt-dlp) PARA TRACKING DE POSE EN AVATAR STUDIO
    ipcMain.handle('system:download-video-from-url', async (_event: any, rawUrl: string) => {
        try {
            const url = (rawUrl || '').trim();
            if (!url || !/^https?:\/\//i.test(url)) {
                return { success: false, error: 'URL inválida. Debe comenzar con http:// o https://' };
            }
            const isDirectVideo = /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
            if (isDirectVideo) {
                const resp = await fetch(url);
                if (!resp.ok) {
                    return { success: false, error: `Error HTTP ${resp.status} al descargar el video.` };
                }
                const arrayBuf = await resp.arrayBuffer();
                return { success: true, buffer: new Uint8Array(arrayBuf), mimeType: resp.headers.get('content-type') || 'video/mp4' };
            }

            // Intentar con yt-dlp para enlaces de YouTube / TikTok / Instagram / X, etc.
            const { execFile } = await import('child_process');
            const os = await import('os');
            const fs = await import('fs');
            const path = await import('path');
            const tmpFile = path.join(os.tmpdir(), `nova_vid_${Date.now()}.mp4`);

            await new Promise<void>((resolve, reject) => {
                execFile(
                    'yt-dlp',
                    ['-f', 'mp4/best[ext=mp4]/best', '--max-filesize', '120M', '-o', tmpFile, url],
                    { timeout: 90000 },
                    (err: any, _stdout: string, stderr: string) => {
                        if (err) reject(new Error(stderr || err.message));
                        else resolve();
                    }
                );
            });

            if (!fs.existsSync(tmpFile)) {
                return { success: false, error: 'No se pudo generar el archivo temporal con yt-dlp.' };
            }
            const data = fs.readFileSync(tmpFile);
            try { fs.unlinkSync(tmpFile); } catch { }
            return { success: true, buffer: new Uint8Array(data), mimeType: 'video/mp4' };
        } catch (e: any) {
            const msg = e?.message || String(e);
            const hint = msg.includes('ENOENT')
                ? 'yt-dlp no está instalado en el sistema. Instala yt-dlp o usa un enlace directo .mp4/.webm.'
                : msg;
            return { success: false, error: hint };
        }
    });

    // 🌐 BÚSQUEDA WEB DIRECTA DESDE NODE.JS (SIN CORS NI PROXIES EXTERNOS)
    ipcMain.handle('system:web-search', async (_event: any, rawQuery: string) => {
        try {
            const query = (rawQuery || '').trim();
            if (!query) return { success: false, error: 'Query vacía' };

            const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}&kl=es-es`;
            const resp = await fetch(ddgUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                    'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
                },
                signal: AbortSignal.timeout(7000)
            });
            if (!resp.ok) {
                return { success: false, error: `HTTP ${resp.status}` };
            }
            const html = await resp.text();
            const decode = (s: string) => s
                .replace(/<[^>]+>/g, '')
                .replace(/&amp;/g, '&')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&quot;/g, '"')
                .replace(/&nbsp;/g, ' ')
                .replace(/&#x27;/g, "'")
                .replace(/\s+/g, ' ')
                .trim();

            const titles: string[] = [];
            const snippets: string[] = [];
            const titleRe = /class="result__a"[^>]*>([\s\S]*?)<\/a>/g;
            const snippetRe = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;

            let m: RegExpExecArray | null;
            while ((m = titleRe.exec(html)) !== null && titles.length < 6) {
                const t = decode(m[1]);
                if (t) titles.push(t);
            }
            while ((m = snippetRe.exec(html)) !== null && snippets.length < 6) {
                const sn = decode(m[1]);
                if (sn.length > 15) snippets.push(sn);
            }

            if (snippets.length === 0 && titles.length === 0) {
                return { success: false, error: 'Sin resultados en DuckDuckGo' };
            }

            const count = Math.max(titles.length, snippets.length);
            const items: string[] = [];
            for (let i = 0; i < Math.min(5, count); i++) {
                const t = titles[i] ? `**${titles[i]}**\n` : '';
                const s = snippets[i] || '';
                items.push(`${t}${s}`.trim());
            }

            return { success: true, text: items.join('\n\n') };
        } catch (e: any) {
            return { success: false, error: e?.message || String(e) };
        }
    });

    // 🧠 SENSOR DE CONTEXTO REAL DEL SO (para Motor de Rutinas / AutonomyEngine)
    const fgScriptPath = path.join(os.tmpdir(), 'nova_fg_win.ps1');
    const ensureFgScript = () => {
        if (!fs.existsSync(fgScriptPath)) {
            const psBody = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class NovaFgWin {
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
}
"@
$hwnd = [NovaFgWin]::GetForegroundWindow()
if ($hwnd -eq [IntPtr]::Zero) { Write-Output "||"; exit }
[uint32]$procId = 0
[void][NovaFgWin]::GetWindowThreadProcessId($hwnd, [ref]$procId)
$sb = New-Object System.Text.StringBuilder 512
[void][NovaFgWin]::GetWindowText($hwnd, $sb, 512)
$proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
$name = if ($proc) { $proc.ProcessName } else { "" }
$title = $sb.ToString() -replace "\`r|\`n", " "
Write-Output "$name||$title"
`;
            fs.writeFileSync(fgScriptPath, psBody.trim(), 'utf8');
        }
    };

    const getForegroundWindowInfo = (): Promise<{ activeApp: string; activeWindowTitle: string }> => {
        return new Promise((resolve) => {
            if (process.platform !== 'win32') {
                resolve({ activeApp: '', activeWindowTitle: '' });
                return;
            }
            try {
                ensureFgScript();
                exec(`powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${fgScriptPath}"`, { timeout: 3500 }, (err, stdout) => {
                    if (err || !stdout) {
                        resolve({ activeApp: '', activeWindowTitle: '' });
                        return;
                    }
                    const [rawApp = '', ...titleParts] = stdout.trim().split('||');
                    resolve({
                        activeApp: rawApp.trim().toLowerCase(),
                        activeWindowTitle: titleParts.join('||').trim()
                    });
                });
            } catch {
                resolve({ activeApp: '', activeWindowTitle: '' });
            }
        });
    };

    const getRunningAppNames = (): Promise<string[]> => {
        return new Promise((resolve) => {
            exec('tasklist /NH /FO CSV', { timeout: 3500 }, (error, stdout) => {
                if (error || !stdout) {
                    resolve([]);
                    return;
                }
                const apps = stdout
                    .split('\n')
                    .filter(line => line.trim())
                    .map(line => line.split(',')[0]?.replace(/"/g, '').replace(/\.exe$/i, '').toLowerCase())
                    .filter(Boolean);
                resolve([...new Set(apps)]);
            });
        });
    };

    const collectSystemContext = async () => {
        const systemIdleSeconds = powerMonitor.getSystemIdleTime();
        const [fg, runningApps] = await Promise.all([
            systemIdleSeconds < 300 ? getForegroundWindowInfo() : Promise.resolve({ activeApp: '', activeWindowTitle: '' }),
            getRunningAppNames()
        ]);
        return {
            activeApp: fg.activeApp,
            activeWindowTitle: fg.activeWindowTitle,
            systemIdleSeconds,
            runningApps,
            timestamp: Date.now()
        };
    };

    ipcMain.handle('system:get-context', async () => {
        return collectSystemContext();
    });

    // Emitir snapshot de contexto cada 10s al renderer
    let contextTickRunning = false;
    const contextMonitorTimer = setInterval(async () => {
        if (contextTickRunning || !win || win.isDestroyed()) return;
        contextTickRunning = true;
        try {
            const ctx = await collectSystemContext();
            if (win && !win.isDestroyed()) {
                win.webContents.send('system:context-update', ctx);
            }
        } catch {
            // Ignorar errores transitorios
        } finally {
            contextTickRunning = false;
        }
    }, 10000);

    app.on('will-quit', () => {
        clearInterval(contextMonitorTimer);
    });

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Limpiar shortcuts al cerrar
app.on('will-quit', () => {
    globalShortcut.unregisterAll();
});

// Cerrar app cuando todas las ventanas estén cerradas (excepto en macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
