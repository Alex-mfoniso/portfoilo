/**
 * ALEXOS — Interactive Desktop Workspace Engine
 * Engineer: Alexander Mfoniso | Software Engineer
 */

(function () {
  'use strict';

  // --- State ---
  let highestZ = 100;
  let activeWindow = null;
  let soundEnabled = true;

  // --- Sound Synthesizer (Web Audio API for zero external audio assets) ---
  const audioCtx = window.AudioContext || window.webkitAudioContext ? new (window.AudioContext || window.webkitAudioContext)() : null;

  function playTone(freq, type = 'sine', duration = 0.05, gainValue = 0.04) {
    if (!soundEnabled || !audioCtx) return;
    try {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainValue, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      // Audio not permitted or not supported
    }
  }

  function playClickSound() { playTone(880, 'sine', 0.04, 0.03); }
  function playOpenSound() { playTone(540, 'triangle', 0.08, 0.05); }
  function playCloseSound() { playTone(320, 'sine', 0.06, 0.04); }
  function playKeySound() { playTone(1200, 'square', 0.02, 0.015); }

  // --- System Clock ---
  function updateClock() {
    const clockEl = document.getElementById('system-clock');
    if (!clockEl) return;
    const now = new Date();
    const options = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    };
    clockEl.textContent = now.toLocaleDateString('en-US', options).replace(/,/g, '');
  }
  setInterval(updateClock, 1000);
  updateClock();

  // --- Theme Toggle ---
  const themeToggle = document.getElementById('theme-toggle');
  const themes = ['theme-crimson', 'theme-matrix', 'theme-cyberpunk'];
  let currentThemeIdx = 0;

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      playClickSound();
      document.body.classList.remove(themes[currentThemeIdx]);
      currentThemeIdx = (currentThemeIdx + 1) % themes.length;
      document.body.classList.add(themes[currentThemeIdx]);
    });
  }

  // --- Sound Toggle ---
  const soundToggle = document.getElementById('sound-toggle');
  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundToggle.querySelector('.icon').textContent = soundEnabled ? '🔊' : '🔇';
      if (soundEnabled) playClickSound();
    });
  }

  // --- Logo Menu Dropdown ---
  const osMenuTrigger = document.getElementById('os-menu-trigger');
  if (osMenuTrigger) {
    osMenuTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      playClickSound();
      osMenuTrigger.classList.toggle('is-active');
    });

    document.addEventListener('click', () => {
      osMenuTrigger.classList.remove('is-active');
    });
  }

  // --- Window Manager Core ---
  const windows = document.querySelectorAll('.os-window');
  const dockItems = document.querySelectorAll('.dock-item[data-app]');
  const currentAppLabel = document.getElementById('current-app-name');

  function bringToFront(win) {
    if (!win) return;
    highestZ += 1;
    win.style.zIndex = highestZ;

    windows.forEach(w => w.classList.remove('is-active'));
    win.classList.add('is-active');
    activeWindow = win;

    const appName = win.getAttribute('data-app-name') || 'Application';
    if (currentAppLabel) {
      currentAppLabel.textContent = appName;
    }
  }

  function updateDockDots() {
    dockItems.forEach(item => {
      const appId = item.getAttribute('data-app');
      const win = document.getElementById(appId);
      if (win && win.classList.contains('is-open')) {
        item.classList.add('is-running');
      } else {
        item.classList.remove('is-running');
      }
    });
  }

  function openApp(appId) {
    const win = document.getElementById(appId);
    if (!win) return;

    if (!win.classList.contains('is-open') || win.classList.contains('is-minimized')) {
      playOpenSound();
      win.classList.remove('is-minimized');
      win.classList.add('is-open');
    }

    bringToFront(win);
    updateDockDots();

    // Auto-focus terminal input if terminal is opened
    if (appId === 'win-terminal') {
      const termInput = document.getElementById('terminal-input');
      if (termInput) setTimeout(() => termInput.focus(), 100);
    }
  }

  function closeApp(appId) {
    const win = document.getElementById(appId);
    if (!win) return;
    playCloseSound();
    win.classList.remove('is-open', 'is-maximized', 'is-active');
    updateDockDots();

    // Reset active label
    const remainingOpen = Array.from(windows).filter(w => w.classList.contains('is-open') && !w.classList.contains('is-minimized'));
    if (remainingOpen.length > 0) {
      bringToFront(remainingOpen[remainingOpen.length - 1]);
    } else if (currentAppLabel) {
      currentAppLabel.textContent = 'Finder';
    }
  }

  function minimizeApp(appId) {
    const win = document.getElementById(appId);
    if (!win) return;
    playClickSound();
    win.classList.add('is-minimized');
    win.classList.remove('is-active');

    const remainingOpen = Array.from(windows).filter(w => w.classList.contains('is-open') && !w.classList.contains('is-minimized'));
    if (remainingOpen.length > 0) {
      bringToFront(remainingOpen[remainingOpen.length - 1]);
    } else if (currentAppLabel) {
      currentAppLabel.textContent = 'Finder';
    }
  }

  function toggleMaximizeApp(appId) {
    const win = document.getElementById(appId);
    if (!win) return;
    playClickSound();
    win.classList.toggle('is-maximized');
    bringToFront(win);
  }

  // --- Attach Window Controls & Window Dragging ---
  windows.forEach(win => {
    const appId = win.id;

    // Bring to front on click
    win.addEventListener('mousedown', () => bringToFront(win));
    win.addEventListener('touchstart', () => bringToFront(win), { passive: true });

    // Buttons
    const closeBtn = win.querySelector('.win-btn--close');
    const minBtn = win.querySelector('.win-btn--minimize');
    const maxBtn = win.querySelector('.win-btn--maximize');

    if (closeBtn) closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeApp(appId); });
    if (minBtn) minBtn.addEventListener('click', (e) => { e.stopPropagation(); minimizeApp(appId); });
    if (maxBtn) maxBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleMaximizeApp(appId); });

    // Dragging Logic
    const header = win.querySelector('.window-header');
    if (!header) return;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;

    function onPointerDown(clientX, clientY, target) {
      if (target.closest('.window-controls') || target.closest('button')) return;
      if (win.classList.contains('is-maximized')) return;

      isDragging = true;
      startX = clientX;
      startY = clientY;
      initialLeft = win.offsetLeft;
      initialTop = win.offsetTop;
      bringToFront(win);
    }

    function onPointerMove(clientX, clientY) {
      if (!isDragging) return;
      const dx = clientX - startX;
      const dy = clientY - startY;

      let newLeft = initialLeft + dx;
      let newTop = initialTop + dy;

      // Constrain within desktop bounds
      const minTop = 38; // menu bar height
      const maxLeft = window.innerWidth - 80;
      const maxTop = window.innerHeight - 80;

      newTop = Math.max(minTop, Math.min(newTop, maxTop));
      newLeft = Math.max(-win.offsetWidth + 80, Math.min(newLeft, maxLeft));

      win.style.left = `${newLeft}px`;
      win.style.top = `${newTop}px`;
    }

    function onPointerUp() {
      isDragging = false;
    }

    // Mouse events
    header.addEventListener('mousedown', (e) => onPointerDown(e.clientX, e.clientY, e.target));
    window.addEventListener('mousemove', (e) => onPointerMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', onPointerUp);

    // Touch events for mobile/tablet drag
    header.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        onPointerDown(e.touches[0].clientX, e.touches[0].clientY, e.target);
      }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (isDragging && e.touches.length === 1) {
        onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener('touchend', onPointerUp);
  });

  // --- Dock & Desktop Icon Listeners ---
  dockItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const appId = item.getAttribute('data-app');
      openApp(appId);
    });
  });

  const desktopIcons = document.querySelectorAll('.desktop-icon[data-app]');
  desktopIcons.forEach(icon => {
    icon.addEventListener('click', () => {
      const appId = icon.getAttribute('data-app');
      openApp(appId);
    });
    icon.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const appId = icon.getAttribute('data-app');
        openApp(appId);
      }
    });
  });

  // Menu bar quick action buttons
  document.querySelectorAll('[data-action="open-app"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      if (target) openApp(target);
    });
  });

  document.querySelectorAll('[data-action="download-cv"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = './Alexander Mfoniso cv.pdf';
      a.download = 'Alexander-Mfoniso-CV.pdf';
      a.click();
    });
  });

  // Tile/Cascade Windows
  const resetWinBtn = document.querySelector('[data-action="reset-windows"]');
  if (resetWinBtn) {
    resetWinBtn.addEventListener('click', () => {
      playClickSound();
      openApp('win-about');
      openApp('win-projects');
      const winAbout = document.getElementById('win-about');
      const winProj = document.getElementById('win-projects');
      if (winAbout) {
        winAbout.classList.remove('is-maximized');
        winAbout.style.top = '60px';
        winAbout.style.left = '40px';
      }
      if (winProj) {
        winProj.classList.remove('is-maximized');
        winProj.style.top = '90px';
        winProj.style.left = '160px';
        bringToFront(winProj);
      }
    });
  }

  // --- Finder Project Category Filter ---
  const filterBtns = document.querySelectorAll('.sidebar-item[data-filter]');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      playClickSound();
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');
      projectCards.forEach(card => {
        const categories = card.getAttribute('data-category') || '';
        if (filter === 'all' || categories.includes(filter)) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // --- Copy Email Button ---
  const copyEmailBtn = document.getElementById('copy-email-btn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      const email = copyEmailBtn.getAttribute('data-email') || 'alexandermfoniso18@gmail.com';
      navigator.clipboard.writeText(email).then(() => {
        playClickSound();
        const orig = copyEmailBtn.textContent;
        copyEmailBtn.textContent = 'Copied! ✓';
        copyEmailBtn.classList.add('btn--primary');
        setTimeout(() => {
          copyEmailBtn.textContent = orig;
          copyEmailBtn.classList.remove('btn--primary');
        }, 2000);
      });
    });
  }

  // =========================================================================
  // INTERACTIVE TERMINAL EMULATOR
  // =========================================================================
  const termInput = document.getElementById('terminal-input');
  const termOutput = document.getElementById('terminal-output');
  const termBody = document.getElementById('terminal-body');

  const commandHistory = [];
  let historyIdx = -1;

  const terminalCommands = {
    help: () => [
      'Available Commands:',
      '  <span class="term-cmd">about</span>          - Overview of Alexander Mfoniso',
      '  <span class="term-cmd">projects</span>       - List all engineering projects & links',
      '  <span class="term-cmd">skills</span>         - View technical languages & tools',
      '  <span class="term-cmd">experience</span>     - View professional timeline (E-Byte Africa, Digital Fortress)',
      '  <span class="term-cmd">npx vite-forge</span> - Run open-source scaffolding CLI demo',
      '  <span class="term-cmd">cat ricarut.md</span> - View Ricarut architecture summary',
      '  <span class="term-cmd">contact</span>        - Display direct email, phone, and GitHub',
      '  <span class="term-cmd">theme &lt;name&gt;</span>   - Switch theme (crimson, matrix, cyberpunk)',
      '  <span class="term-cmd">clear</span>          - Clear terminal output',
      '  <span class="term-cmd">date</span>           - Print current system date & time'
    ],
    whoami: () => [
      'Alexander Mfoniso — Software Engineer',
      'Location: Lagos, Nigeria | Remote Worldwide',
      'Focus: Web Applications, Developer Tools, Financial Infrastructure, API Integration'
    ],
    about: () => [
      'Software Engineer with practical experience designing, building, and deploying reliable',
      'web applications, developer tools, and digital solutions. Proficient in JavaScript, TypeScript,',
      'React, Python, and Java, with hands-on expertise spanning RESTful API integration, scalable',
      'frontend and backend architectures, relational and NoSQL databases, and automated testing',
      'with Playwright and JUnit.'
    ],
    projects: () => [
      'Featured Engineering Projects:',
      '  1. <strong>Ricarut</strong>        - Financial API Infrastructure [Demo: ricarut.vercel.app]',
      '  2. <strong>Gemini Coder</strong>   - AI VS Code Extension [github.com/Alex-mfoniso/gemini-vscode]',
      '  3. <strong>Vite-Forge</strong>     - React + Tailwind Scaffolding CLI [npm: vite-forge]',
      '  4. <strong>Alex Stories</strong>   - Full-Stack Publishing Platform [alex-stories.vercel.app]',
      '  5. <strong>Trading Bot</strong>    - Python / MetaTrader 5 Algo System [github.com/Alex-mfoniso/Trading-bot]',
      '  6. <strong>Prescripto</strong>     - Healthcare Booking Application [alex-prescripto.vercel.app]',
      '  7. <strong>Nexpal</strong>         - Financial Technology Guidance [newnexpal.netlify.app]',
      '  8. <strong>CFAM</strong>           - Church Events & Sermon Media Platform [cfam.vercel.app]',
      '',
      'Type <span class="term-cmd">cat ricarut.md</span> or open Finder to explore details.'
    ],
    skills: () => [
      'Technical Skills Matrix:',
      '  Languages:      JavaScript (ES6+), TypeScript, Python, Java, SQL',
      '  Frontend:       React, React Native, Tailwind CSS, Vite, HTML5, CSS3',
      '  Backend & APIs: Node.js, Spring Boot, RESTful APIs, HMAC Webhooks',
      '  Databases:      PostgreSQL, MySQL, MongoDB',
      '  Testing:        Playwright (E2E), JUnit, Automated Testing',
      '  Tools:          Git, GitHub, Docker, VS Code, npm, Postman'
    ],
    experience: () => [
      'Work Experience:',
      '  • <strong>Frontend Engineer</strong> | E-Byte Africa (Jan 2026 – Present)',
      '    - Production React & TypeScript application features and responsive UI architecture.',
      '    - RESTful API integration, asynchronous state, and Playwright E2E automation.',
      '  • <strong>Software Instructor</strong> | Digital Fortress (Sep 2026 – Present)',
      '    - Teaching programming fundamentals, data structures, algorithms, and practical code reviews.'
    ],
    contact: () => [
      'Contact Information:',
      '  Email:   alexandermfoniso18@gmail.com',
      '  Phone:   +234 911 356 2352 / +234 913 562 1172',
      '  GitHub:  https://github.com/Alex-mfoniso',
      '  Live:    https://alexander-mfoniso.vercel.app'
    ],
    date: () => [new Date().toString()],
    'cat ricarut.md': () => [
      '# Ricarut Financial Infrastructure Platform',
      'Unified Developer API for Account Management, Transfers & Ledgers.',
      '------------------------------------------------------------------',
      'Architecture:',
      '  • Modular Node.js / TypeScript microservices with Express',
      '  • Double-entry multi-currency ledger with idempotency support',
      '  • Signature-verified HMAC webhooks for event-driven synchronization',
      '  • Zero-risk interactive developer sandbox simulator',
      'Live Platform: https://ricarut.vercel.app/',
      'Repository:    https://github.com/Alex-mfoniso/FlexBank'
    ]
  };

  function appendTermLine(content, className = '') {
    if (!termOutput) return;
    const p = document.createElement('p');
    p.className = `term-line ${className}`;
    p.innerHTML = content;
    termOutput.appendChild(p);
    if (termBody) termBody.scrollTop = termBody.scrollHeight;
  }

  function runViteForgeSimulator() {
    appendTermLine('<span class="term-success">⚡ Running Vite-Forge CLI Scaffolder v2.0.0...</span>');
    let step = 0;
    const steps = [
      '✔ Resolving project dependencies (React 19, Vite, Tailwind CSS)...',
      '✔ Generating modular directory structure (/src, /components, /hooks)...',
      '✔ Configuring tailwind.config.js and vite.config.ts...',
      '✔ Writing starter component boilerplate and theme providers...',
      '<span class="term-success">✨ Successfully initialized project in 1.4s! Ready for development.</span>'
    ];

    const interval = setInterval(() => {
      if (step < steps.length) {
        appendTermLine(`  ${steps[step]}`);
        playKeySound();
        step++;
      } else {
        clearInterval(interval);
      }
    }, 350);
  }

  function handleTerminalCommand(raw) {
    const cmd = raw.trim();
    if (!cmd) return;

    commandHistory.push(cmd);
    historyIdx = commandHistory.length;

    appendTermLine(`<span class="term-prompt">alex@mfoniso:~$</span> ${cmd}`);
    playKeySound();

    const lower = cmd.toLowerCase();

    if (lower === 'clear') {
      termOutput.innerHTML = '';
      return;
    }

    if (lower === 'npx vite-forge' || lower === 'vite-forge') {
      runViteForgeSimulator();
      return;
    }

    if (lower.startsWith('theme ')) {
      const t = lower.split(' ')[1];
      if (['crimson', 'matrix', 'cyberpunk'].includes(t)) {
        document.body.className = `theme-${t}`;
        appendTermLine(`<span class="term-success">Theme updated to theme-${t}</span>`);
      } else {
        appendTermLine('<span class="term-error">Unknown theme. Choose: crimson, matrix, cyberpunk</span>');
      }
      return;
    }

    if (terminalCommands[lower]) {
      const lines = terminalCommands[lower]();
      lines.forEach(l => appendTermLine(l));
    } else {
      appendTermLine(`<span class="term-error">command not found: ${cmd}</span>. Type <span class="term-cmd">help</span> for valid commands.`);
    }
  }

  if (termInput) {
    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = termInput.value;
        termInput.value = '';
        handleTerminalCommand(val);
      } else if (e.key === 'ArrowUp') {
        if (historyIdx > 0) {
          historyIdx--;
          termInput.value = commandHistory[historyIdx] || '';
        }
      } else if (e.key === 'ArrowDown') {
        if (historyIdx < commandHistory.length - 1) {
          historyIdx++;
          termInput.value = commandHistory[historyIdx] || '';
        } else {
          historyIdx = commandHistory.length;
          termInput.value = '';
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const current = termInput.value.trim().toLowerCase();
        const matches = Object.keys(terminalCommands).filter(c => c.startsWith(current));
        if (matches.length === 1) {
          termInput.value = matches[0];
        }
      } else {
        playKeySound();
      }
    });
  }

  // =========================================================================
  // CODE STUDIO (VS CODE STYLE VIEWER)
  // =========================================================================
  const codeFiles = {
    'ricarut-server': {
      title: 'server.ts',
      ext: 'TS',
      type: 'TypeScript',
      code: `import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { idempotencyMiddleware } from './middleware/idempotency';
import { accountRouter } from './modules/accounts/routes';
import { transferRouter } from './modules/transfers/routes';
import { webhookRouter } from './modules/webhooks/routes';

const app = express();

// Security and idempotency guards for financial operations
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ verify: (req: any, _res, buf) => { req.rawBody = buf; } }));

// Enforce idempotency header on mutation operations
app.use('/v1/transfers', idempotencyMiddleware);

// Core financial endpoints
app.use('/v1/accounts', accountRouter);
app.use('/v1/transfers', transferRouter);
app.use('/v1/webhooks', webhookRouter);

// Global exception handling
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error('[API Exception]', err.message);
  res.status(500).json({ status: 'error', code: 'INTERNAL_ERROR' });
});

export default app;`
    },
    'ricarut-ledger': {
      title: 'ledger.ts',
      ext: 'TS',
      type: 'TypeScript',
      code: `export interface LedgerEntry {
  id: string;
  accountId: string;
  amount: bigint;
  currency: 'NGN' | 'USD' | 'EUR';
  direction: 'CREDIT' | 'DEBIT';
  reference: string;
  createdAt: Date;
}

export class LedgerEngine {
  /**
   * Enforces double-entry balance before committing ledger mutations
   */
  public async postTransaction(
    debitAccount: string,
    creditAccount: string,
    amount: bigint,
    currency: 'NGN' | 'USD' | 'EUR',
    reference: string
  ): Promise<boolean> {
    if (amount <= 0n) throw new Error('Transaction amount must be positive');

    // Atomic database transaction ensuring debit == credit balance
    return await prisma.$transaction(async (tx) => {
      await tx.entry.create({
        data: { accountId: debitAccount, amount, direction: 'DEBIT', reference }
      });
      await tx.entry.create({
        data: { accountId: creditAccount, amount, direction: 'CREDIT', reference }
      });
      return true;
    });
  }
}`
    },
    'ricarut-webhooks': {
      title: 'webhooks.ts',
      ext: 'TS',
      type: 'TypeScript',
      code: `import crypto from 'crypto';

export function verifyWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  // Constant-time comparison to prevent timing attacks
  return crypto.timingSafeEqual(
    Buffer.from(signatureHeader, 'utf8'),
    Buffer.from(expectedSignature, 'utf8')
  );
}`
    },
    'gemini-extension': {
      title: 'extension.ts',
      ext: 'TS',
      type: 'TypeScript',
      code: `import * as vscode from 'vscode';
import { GoogleGenerativeAI } from '@google/generative-ai';

export function activate(context: vscode.ExtensionContext) {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

  const disposable = vscode.commands.registerCommand('geminiCoder.inlineAssist', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;

    const selection = editor.selection;
    const selectedText = editor.document.getText(selection);

    vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Gemini reasoning...' }, async () => {
      const result = await model.generateContent(\`Refactor and optimize:\\n\${selectedText}\`);
      const response = await result.response;
      editor.edit(editBuilder => editBuilder.replace(selection, response.text()));
    });
  });

  context.subscriptions.push(disposable);
}`
    },
    'viteforge-cli': {
      title: 'scaffold.js',
      ext: 'JS',
      type: 'JavaScript',
      code: `#!/usr/bin/env node
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function scaffold(projectName) {
  const targetDir = path.resolve(process.cwd(), projectName);
  const templateDir = path.resolve(__dirname, '../templates/react-vite-tailwind');

  console.log(\`⚡ Initializing React project: \${projectName}\`);
  await fs.copy(templateDir, targetDir);

  // Customize package.json dynamically
  const pkgPath = path.join(targetDir, 'package.json');
  const pkg = await fs.readJson(pkgPath);
  pkg.name = projectName;
  await fs.writeJson(pkgPath, pkg, { spaces: 2 });

  console.log('✔ Scaffolding complete! Run cd ' + projectName + ' && npm run dev');
}`
    },
    'trading-strategy': {
      title: 'strategy.py',
      ext: 'PY',
      type: 'Python',
      code: `import MetaTrader5 as mt5
import pandas as pd
import numpy as np

class XAUUSDStrategy:
    def __init__(self, symbol="XAUUSD", fast_ema=20, slow_ema=50, atr_period=14):
        self.symbol = symbol
        self.fast_ema = fast_ema
        self.slow_ema = slow_ema
        self.atr_period = atr_period

    def calculate_indicators(self, rates_frame: pd.DataFrame) -> pd.DataFrame:
        rates_frame['fast_ema'] = rates_frame['close'].ewm(span=self.fast_ema).mean()
        rates_frame['slow_ema'] = rates_frame['close'].ewm(span=self.slow_ema).mean()
        
        # Average True Range (ATR) for risk-adjusted stop-loss calculation
        tr = np.maximum(
            rates_frame['high'] - rates_frame['low'],
            np.maximum(
                abs(rates_frame['high'] - rates_frame['close'].shift(1)),
                abs(rates_frame['low'] - rates_frame['close'].shift(1))
            )
        )
        rates_frame['atr'] = tr.rolling(self.atr_period).mean()
        return rates_frame`
    }
  };

  const codeDisplay = document.getElementById('code-display');
  const codeLineNums = document.getElementById('code-line-numbers');
  const codeActiveTabTitle = document.getElementById('active-tab-title');
  const codeWindowTitle = document.getElementById('code-window-title');
  const codeFileItems = document.querySelectorAll('.file-item[data-file]');

  function highlightSyntax(raw) {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\/\/.*/g, '<span class="syn-cm">$&</span>')
      .replace(/#.*/g, '<span class="syn-cm">$&</span>')
      .replace(/\/\*[\s\S]*?\*\//g, '<span class="syn-cm">$&</span>')
      .replace(/'[^']*'/g, '<span class="syn-str">$&</span>')
      .replace(/"[^"]*"/g, '<span class="syn-str">$&</span>')
      .replace(/`[^`]*`/g, '<span class="syn-str">$&</span>')
      .replace(/\b(import|export|from|const|let|var|function|return|if|else|async|await|class|interface|type|public|private|def|class|self)\b/g, '<span class="syn-kw">$&</span>')
      .replace(/\b(string|number|boolean|bigint|void|Response|Request|NextFunction|DataFrame|Promise)\b/g, '<span class="syn-type">$&</span>');
  }

  function loadCodeFile(fileKey) {
    const data = codeFiles[fileKey];
    if (!data || !codeDisplay) return;

    if (codeActiveTabTitle) codeActiveTabTitle.textContent = data.title;
    if (codeWindowTitle) codeWindowTitle.textContent = `Code Studio — ${data.title}`;

    const lines = data.code.split('\n');
    if (codeLineNums) {
      codeLineNums.innerHTML = lines.map((_, i) => i + 1).join('<br>');
    }
    codeDisplay.innerHTML = highlightSyntax(data.code);

    codeFileItems.forEach(item => {
      if (item.getAttribute('data-file') === fileKey) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  }

  codeFileItems.forEach(item => {
    item.addEventListener('click', () => {
      playClickSound();
      const fileKey = item.getAttribute('data-file');
      loadCodeFile(fileKey);
    });
  });

  // Default load
  loadCodeFile('ricarut-server');

  // Initialize dock running dots
  updateDockDots();

})();
