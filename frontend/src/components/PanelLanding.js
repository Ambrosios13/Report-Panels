import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight, Aperture } from 'lucide-react';
import { SITE_FAMILIES } from '../panelModel';
import './PanelSites.css';

const text = value => typeof value === 'string' || typeof value === 'number' ? String(value) : '';

function SectionIndex({ sections, numbered = false }) {
  return <ol className="site-index">{sections.slice(0, 3).map((section, index) =>
    <li key={section.id}><a href={`#${section.id}`}>{numbered && <b>{String(index + 1).padStart(2, '0')}</b>}<span>{text(section.title) || 'Explorar seção'}</span><ArrowUpRight size={16} /></a></li>
  )}</ol>;
}

function artSeed(panels, family) {
  const source = `${family}|${panels.title || ''}|${(panels.landing?.topics || []).join('|')}`;
  return [...source].reduce((hash, char) => ((hash * 31) + char.charCodeAt(0)) >>> 0, 2166136261);
}

function seeded(seed) {
  let value = seed || 1;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function polygonPoints(cx, cy, radius, sides, rotation = 0, scale = 1) {
  return Array.from({ length: sides }, (_, index) => {
    const angle = rotation + (Math.PI * 2 * index) / sides;
    const wobble = 0.72 + (((index * 17) % 23) / 100);
    return `${(cx + Math.cos(angle) * radius * wobble).toFixed(1)},${(cy + Math.sin(angle) * radius * wobble * scale).toFixed(1)}`;
  }).join(' ');
}

function GenerativeArtwork({ panels, family }) {
  const random = seeded(artSeed(panels, family));
  const variant = Math.floor(random() * 9);
  const rotation = random() * Math.PI;
  const accent = random() > .5;
  const rings = 2 + Math.floor(random() * 4);
  const spokes = 5 + Math.floor(random() * 8);
  const points = Array.from({ length: 7 }, () => ({
    x: 40 + random() * 320,
    y: 35 + random() * 290,
    r: 2 + random() * 8,
  }));
  const ringElements = Array.from({ length: rings }, (_, index) => (
    <circle key={`ring-${index}`} className="geo-ring" cx="200" cy="180" r={42 + index * (22 + random() * 18)} />
  ));
  const spokeElements = Array.from({ length: spokes }, (_, index) => {
    const angle = rotation + (Math.PI * 2 * index) / spokes;
    const length = 95 + random() * 105;
    return <line key={`spoke-${index}`} className="geo-spoke" x1="200" y1="180" x2={(200 + Math.cos(angle) * length).toFixed(1)} y2={(180 + Math.sin(angle) * length).toFixed(1)} />;
  });
  const polygon = polygonPoints(200, 180, 115 + random() * 35, 5 + variant % 5, rotation, .65 + random() * .7);
  const secondary = polygonPoints(200, 180, 72 + random() * 25, 3 + (variant % 4), -rotation, .7 + random() * .5);
  return <svg className={`generative-art geo-variant-${variant}`} viewBox="0 0 400 360" fill="none" aria-hidden="true">
    {variant % 3 === 0 && ringElements}
    {variant % 2 === 0 && spokeElements}
    {variant % 3 === 1 && <path className="geo-grid" d="M40 80H360M40 140H360M40 200H360M40 260H360M80 35V325M145 35V325M210 35V325M275 35V325M340 35V325" />}
    {variant % 4 === 2 && <path className="geo-wave" d="M20 210 C75 90 125 90 180 210 S285 330 380 150" />}
    <polygon className="geo-plane" points={polygon} />
    {(variant % 2 === 1 || accent) && <polygon className="geo-secondary" points={secondary} />}
    <circle className="geo-core" cx={variant % 2 ? 200 : 188} cy={variant % 2 ? 180 : 174} r={16 + random() * 25} />
    {points.map((point, index) => <circle key={`point-${index}`} className={index % 2 ? 'geo-point geo-point-secondary' : 'geo-point'} cx={point.x.toFixed(1)} cy={point.y.toFixed(1)} r={point.r.toFixed(1)} />)}
  </svg>;
}

function TopicArtwork({ panels, sections, family }) {
  const topics = (Array.isArray(panels.landing?.topics) && panels.landing.topics.length
    ? panels.landing.topics : sections.map(section => section.title)).map(text).filter(Boolean).slice(0, 3);
  return <div className={`site-artwork artwork-${family}`} aria-label="Temas em destaque">
    <GenerativeArtwork panels={panels} family={family} />
    <div className="site-art-topics">{topics.map((topic, index) => <span key={index} title={topic}>{topic}</span>)}</div>
  </div>;
}

export default function PanelLanding({ panels, sections, document, family, editing }) {
  const ref = useRef(null);
  useEffect(() => {
    const landing = ref.current;
    const preview = editing ? landing.closest('.panel-editor-preview') : null;
    const resize = () => {
      // Use the editor viewport when embedded, and the available browser viewport otherwise.
      const embedded = preview && window.getComputedStyle(preview).overflowY === 'auto';
      const available = embedded ? preview.clientHeight
        : window.innerHeight - (landing.getBoundingClientRect().top + window.scrollY);
      landing.style.setProperty('--landing-height', `${Math.max(160, available)}px`);
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (preview) observer?.observe(preview);
    window.addEventListener('resize', resize);
    return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
  }, [editing]);

  const heading = <div className="site-heading"><span className="site-kicker">{text(panels.landing?.eyebrow) || SITE_FAMILIES[family].label}</span>
    <h1 title={text(panels.landing?.headline || panels.title)}>{text(panels.landing?.headline || panels.title)}</h1>
    <p className="site-lead">{text(panels.landing?.teaser) || 'O que este documento revela? Explore as evidências e descubra o que merece atenção.'}</p>
    <a className="site-cta" href="#panel-analysis">Descobrir a análise <ArrowDown size={18} /></a>
  </div>;
  const artwork = <TopicArtwork panels={panels} sections={sections} family={family} />;
  let composition;
  switch (family) {
    case 'journal': composition = <><div className="site-masthead">EM PERSPECTIVA <span>UMA HISTÓRIA NOS DADOS</span></div><div className="site-newspaper">{heading}{artwork}</div></>; break;
    case 'atlas': composition = <><div className="site-observatory">{heading}<div className="site-instrument">{artwork}</div></div><div className="site-coordinate" aria-hidden="true">DADOS → CONTEXTO → DECISÕES</div></>; break;
    case 'prism': composition = <div className="site-mosaic-cover">{heading}<div className="site-tile tile-note">{artwork}</div><div className="site-tile tile-index"><SectionIndex sections={sections} numbered /></div><div className="site-tile tile-symbol" aria-hidden="true"><Aperture /></div></div>; break;
    case 'chapters': composition = <div className="site-journey-cover">{artwork}{heading}</div>; break;
    case 'gallery': composition = <div className="site-exhibition"><div className="site-exhibit-frame">{artwork}</div>{heading}</div>; break;
    case 'focus': composition = <div className="site-poster"><span className="site-poster-orbit" aria-hidden="true" />{heading}{artwork}</div>; break;
    case 'ledger': composition = <div className="site-dossier"><div className="site-dossier-tab">DOCUMENTO / ANÁLISE</div>{heading}<div className="site-dossier-index">{artwork}</div><div className="site-dossier-stamp">{String(sections.length).padStart(2, '0')} SEÇÕES</div></div>; break;
    default: composition = <div className="site-briefing">{heading}{artwork}</div>;
  }
  return <header ref={ref} className={`site-landing site-landing-${family}`} aria-label="Apresentação do painel">
    <div className="site-brand"><span><Aperture size={18} /> {SITE_FAMILIES[family].label}</span><span title={document?.name}>{document?.name || 'Análise documental'}</span></div>
    <div className="site-cover">{composition}</div>
    <div className="site-landing-footer"><span>Baseado no documento original</span><a href="#panel-analysis">Ver análise <ArrowDown size={14} /></a></div>
  </header>;
}
