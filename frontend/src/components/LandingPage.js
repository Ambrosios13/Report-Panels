/**
 * LandingPage — Primeira tela do LLM Panel Builder.
 * Estética: zine punk em dark mode, versão enxuta — letras recortadas, marcador
 * ácido, carimbos e sombras duras, sem excesso de colagem.
 *
 * Mensagem central: o usuário mantém o controle dos próprios dados. A IA roda
 * no servidor que ele escolhe (OPENAI_API_BASE), e não em uma nuvem de terceiros
 * por padrão.
 *
 * Notas de segurança/privacidade:
 * - A página não carrega fontes, scripts, imagens ou trackers externos: só fontes
 *   do sistema, CSS, SVG inline e ícones já empacotados (lucide-react). Uma landing
 *   sobre privacidade que chamasse CDNs de terceiros contradiria a própria mensagem.
 * - As afirmações devem permanecer verificáveis. O texto extraído do documento
 *   É enviado ao servidor de inferência configurado em backend/.env; ele só
 *   fica "em casa" se esse servidor também for seu. Não prometa mais que isso.
 * - O backend ainda não tem autenticação e usa CORS aberto (ver README); a
 *   seção de transparência lembra disso antes de qualquer exposição pública.
 */

import React, { useCallback } from 'react';
import {
  ArrowRight, ArrowDown, FileText, Server, Cloud, Check, X, HardDrive, Code2,
  KeyRound, LayoutDashboard, Upload, Cpu, History,
} from 'lucide-react';
import './LandingPage.css';

const COMMON_WAY = [
  'Seu arquivo sobe inteiro para servidores de uma big tech',
  'Políticas de retenção e uso de dados que você não controla',
  'Assinatura, limites e regras que mudam sem aviso',
];

const OUR_WAY = [
  'A IA roda no servidor que você aponta: sua máquina ou sua rede',
  'Modelos abertos, como Qwen, servidos por vLLM ou compatível',
  'Arquivo original apagado; painéis salvos no seu disco',
];

const STEPS = [
  { icon: Upload, title: 'Envie o arquivo', text: 'PDF, DOCX, TXT, CSV, JSON ou MD.' },
  { icon: Cpu, title: 'A IA lê no seu servidor', text: 'O modelo que você configurou. Sem intermediário.' },
  { icon: LayoutDashboard, title: 'Receba o painel', text: 'Indicadores, gráficos, tabelas e narrativa.' },
];

const NUMBERS = [
  { value: '32', label: 'tipos de seção' },
  { value: '16', label: 'composições' },
  { value: '40', label: 'temas' },
  { value: '110.592', label: 'combinações' },
];

const PILLARS = [
  { icon: Server, title: 'Infra sua', text: 'Um endereço no .env define para onde o texto vai.' },
  { icon: Code2, title: 'Código aberto', text: 'Licença MIT. Leia e audite cada linha.' },
  { icon: HardDrive, title: 'No seu disco', text: 'Cada painel vira um JSON na pasta processed/.' },
  { icon: KeyRound, title: 'Sem conta', text: 'Sem cadastro, sem e-mail, sem perfil.' },
];

const TICKER = ['SEUS DADOS NÃO SÃO PRODUTO', 'IA NO SEU SERVIDOR', 'CÓDIGO ABERTO', 'SEM CADASTRO'];

/* Letras recortadas: estilo e rotação determinísticos por posição,
   para o layout não "pular" a cada render. */
const CUT_ROT = [-4, 3, -2, 4, -3, 2, -4, 3, -1, 2];
function Ransom({ text }) {
  let n = 0;
  return (
    <span className="zn-ransom" aria-hidden="true">
      {text.split(' ').map((word, wi) => (
        <span key={wi} className="zn-ransom-word">
          {word.split('').map((ch) => {
            const i = n++;
            return (
              <span
                key={i}
                className={`zn-cut zn-cut-${(i * 3 + 1) % 4}`}
                style={{ transform: `rotate(${CUT_ROT[i % CUT_ROT.length]}deg)` }}
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

export default function LandingPage({ onStart, onOpenHistory }) {
  const scrollTo = useCallback((id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const tickerItems = [...TICKER, ...TICKER, ...TICKER];

  return (
    <div className="zn">
      <div className="zn-grain" aria-hidden="true" />

      {/* ─── Navegação ───────────────────────────────────────────────── */}
      <nav className="zn-nav" aria-label="Navegação principal">
        <div className="zn-wrap zn-nav-inner">
          <div className="zn-brand">
            <span className="zn-brand-mark">LLM</span>
            <span className="zn-brand-name">Panel_Builder</span>
          </div>
          <div className="zn-nav-links">
            <button type="button" onClick={() => scrollTo('zn-controle')}>controle</button>
            <button type="button" onClick={() => scrollTo('zn-como')}>como funciona</button>
            <button type="button" onClick={() => scrollTo('zn-transparencia')}>transparência</button>
          </div>
          <div className="zn-nav-actions">
            <button type="button" className="zn-btn zn-btn-ghost zn-btn-sm" onClick={onOpenHistory}>
              <History size={14} /> histórico
            </button>
            <button type="button" className="zn-btn zn-btn-acid zn-btn-sm" onClick={onStart}>
              abrir o app <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </nav>

      {/* ─── Hero ────────────────────────────────────────────────────── */}
      <header className="zn-hero">
        <div className="zn-wrap zn-hero-grid">
          <div className="zn-hero-copy">
            <span className="zn-kicker">// ia faça-você-mesmo</span>

            <h1 aria-label="Seus dados. Sua máquina. Suas regras.">
              <span className="zn-h-line"><Ransom text="SEUS DADOS." /></span>
              <span className="zn-h-line zn-h-block" aria-hidden="true">SUA MÁQUINA.</span>
              <span className="zn-h-line zn-h-block" aria-hidden="true">
                <span className="zn-marker">SUAS REGRAS.</span>
              </span>
            </h1>

            <p className="zn-lead">
              Transforme relatórios, planilhas e PDFs em painéis e páginas visuais com IA,
              sem entregar seus arquivos para empresas gigantes. A IA roda onde{' '}
              <strong>você</strong> decide.
            </p>

            <div className="zn-cta-row">
              <button type="button" className="zn-btn zn-btn-acid zn-btn-lg" onClick={onStart}>
                criar meu primeiro painel <ArrowRight size={18} />
              </button>
              <button type="button" className="zn-btn zn-btn-ghost zn-btn-lg" onClick={() => scrollTo('zn-como')}>
                como funciona?
              </button>
            </div>
          </div>

          {/* Fluxo: documento → seu servidor → painel; nuvem de terceiros riscada */}
          <div className="zn-flow" aria-label="Seu documento vai para o seu servidor, e não para a nuvem de terceiros">
            <div className="zn-cloud" aria-hidden="true">
              <Cloud size={20} />
              <s>nuvem de terceiros</s>
            </div>

            <div className="zn-card">
              <FileText size={22} />
              <div>
                <strong>relatorio-q3.pdf</strong>
                <span>confidencial</span>
              </div>
            </div>

            <ArrowDown className="zn-flow-arrow" size={22} aria-hidden="true" />

            <div className="zn-card zn-card-server">
              <Server size={22} />
              <div>
                <strong>SEU SERVIDOR</strong>
                <span>qwen · vllm · local</span>
              </div>
            </div>

            <ArrowDown className="zn-flow-arrow" size={22} aria-hidden="true" />

            <div className="zn-xerox" aria-hidden="true">
              <div className="zn-xerox-kpis">
                <div><b>+24%</b><i>receita</i></div>
                <div><b>1,2M</b><i>clientes</i></div>
                <div><b>87</b><i>nps</i></div>
              </div>
              <div className="zn-xerox-bars">
                {[38, 55, 46, 70, 62, 84, 76].map((h, i) => (
                  <span key={i} style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ─── Faixa rolante ───────────────────────────────────────────── */}
      <div className="zn-ticker" aria-hidden="true">
        <div className="zn-ticker-track">
          {tickerItems.map((t, i) => (
            <span key={i}>{t} <b>✸</b></span>
          ))}
        </div>
      </div>

      {/* ─── Controle: comparação ────────────────────────────────────── */}
      <section id="zn-controle" className="zn-section">
        <div className="zn-wrap">
          <div className="zn-section-head">
            <span className="zn-kicker">// o controle volta pras suas mãos</span>
            <h2>
              Quantas vezes hoje você enviou um arquivo para{' '}
              <span className="zn-marker">alguém que não conhece?</span>
            </h2>
          </div>

          <div className="zn-compare">
            <div className="zn-note zn-note-bad">
              <div className="zn-stamp zn-stamp-red">O JEITO DE SEMPRE</div>
              <ul>
                {COMMON_WAY.map((t) => (
                  <li key={t}><X size={18} strokeWidth={3} className="zn-ico-bad" /><s>{t}</s></li>
                ))}
              </ul>
            </div>
            <div className="zn-note zn-note-good">
              <div className="zn-stamp zn-stamp-acid">COM O PANEL BUILDER</div>
              <ul>
                {OUR_WAY.map((t) => (
                  <li key={t}><Check size={18} strokeWidth={3} className="zn-ico-good" />{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Como funciona ───────────────────────────────────────────── */}
      <section id="zn-como" className="zn-section">
        <div className="zn-wrap">
          <div className="zn-section-head">
            <span className="zn-kicker">// como funciona</span>
            <h2>Do arquivo ao painel em 3 passos</h2>
          </div>
          <ol className="zn-steps">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="zn-step">
                <span className="zn-step-num">0{i + 1}</span>
                <Icon size={22} className="zn-step-icon" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>

          <div className="zn-numbers">
            {NUMBERS.map(({ value, label }) => (
              <div key={label} className="zn-number">
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="zn-pillars">
            {PILLARS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="zn-pillar">
                <Icon size={18} className="zn-pillar-icon" />
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Transparência ───────────────────────────────────────────── */}
      <section id="zn-transparencia" className="zn-section">
        <div className="zn-wrap">
          <div className="zn-memo">
            <span className="zn-kicker">// transparência, sem letra miúda</span>
            <h2>Uma promessa que você pode conferir</h2>
            <p>
              O texto extraído do documento vai <strong>somente</strong> para o servidor de inferência
              definido em <code>OPENAI_API_BASE</code>, no arquivo <code>backend/.env</code>. Se esse
              servidor é seu, os dados ficam com você.
            </p>
            <p className="zn-memo-warn">
              <b>⚠</b> Vai abrir o app para fora da sua rede? Configure autenticação, restrinja o CORS
              e limite o tamanho dos uploads antes.
            </p>
          </div>
        </div>
      </section>

      {/* ─── CTA final ───────────────────────────────────────────────── */}
      <section className="zn-final">
        <div className="zn-wrap zn-final-inner">
          <h2>
            Pare de pedir <span className="zn-marker">permissão</span> pra usar IA nos seus próprios dados.
          </h2>
          <button type="button" className="zn-btn zn-btn-acid zn-btn-lg" onClick={onStart}>
            começar agora <ArrowRight size={18} />
          </button>
        </div>
      </section>

      <footer className="zn-footer">
        <div className="zn-wrap zn-footer-inner">
          <span>LLM Panel Builder · MIT</span>
          <span>sem cookies de rastreamento · sem analytics · sem conta</span>
        </div>
      </footer>
    </div>
  );
}
