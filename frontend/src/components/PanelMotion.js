/**
 * Camada de movimento dos painéis. Só CSS e APIs do navegador, sem bibliotecas
 * ou recursos externos. O texto do documento entra sempre como texto React (sem HTML).
 */
import React, { useEffect, useRef, useState } from 'react';
import './PanelMotion.css';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Sem navegador ou sem observador, o conteúdo já nasce visível e com o valor final.
const noObserver = () => typeof window === 'undefined' || !window.IntersectionObserver;

function useSeen(margin) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(noObserver);
  useEffect(() => {
    if (seen) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); observer.disconnect(); }
    }, { threshold: 0, rootMargin: `0px 0px -${margin}px 0px` });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [seen, margin]);
  return [ref, seen];
}

/* children é remontado ao entrar na tela, para os gráficos animarem quando são vistos. */
export function MotionSection({ children, index, ...props }) {
  const [ref, seen] = useSeen(60);
  const spotlight = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - box.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - box.top}px`);
  };
  return (
    <section {...props} ref={ref} data-seen={seen} data-fx={index % 4} onPointerMove={spotlight}>
      <React.Fragment key={seen ? 'on' : 'off'}>{children}</React.Fragment>
    </section>
  );
}

/* Anima o primeiro número do texto e termina exatamente no valor original. */
export function CountUp({ text }) {
  const source = String(text);
  const match = source.match(/^([^\d]*)(\d+(?:[.,]\d+)?)([^\d]*)$/);
  const [ref, seen] = useSeen(0);
  const [progress, setProgress] = useState(() => (noObserver() ? 1 : 0));
  useEffect(() => {
    if (!seen || noObserver()) return undefined;
    if (reducedMotion()) { setProgress(1); return undefined; }
    let frame;
    let start;
    const tick = (now) => {
      start = start ?? now;
      const t = Math.min(1, (now - start) / 1400);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, source]);

  if (!match) return <span ref={ref}>{source}</span>;
  const [, prefix, number, suffix] = match;
  const separator = number.includes(',') ? ',' : '.';
  const decimals = number.split(/[.,]/)[1]?.length || 0;
  const current = (Number(number.replace(',', '.')) * progress).toFixed(decimals).replace('.', separator);
  return <span ref={ref}>{progress >= 1 ? source : `${prefix}${current}${suffix}`}</span>;
}

export function KineticTitle({ text }) {
  return (
    <h1 aria-label={text}>
      {text.split(' ').map((word, i) => (
        <React.Fragment key={i}>
          <span className="motion-word" aria-hidden="true" style={{ animationDelay: `${120 + i * 90}ms` }}>{word}</span>{' '}
        </React.Fragment>
      ))}
    </h1>
  );
}

export function Marquee({ items }) {
  if (!items.length) return null;
  const loop = Array.from({ length: Math.ceil(8 / items.length) }, () => items).flat();
  return (
    <div className="motion-marquee" aria-hidden="true">
      <div>{[...loop, ...loop].map((item, i) => <span key={i}>{item}<b>✦</b></span>)}</div>
    </div>
  );
}

/* Primeira frase em destaque; o restante só aparece se o leitor pedir. */
export function PunchText({ text }) {
  const [open, setOpen] = useState(false);
  const value = text.trim();
  const first = value.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] || value;
  const rest = value.slice(first.length).trim();
  return (
    <div className="motion-punch">
      <p className="motion-punch-lead">{first}</p>
      {rest && <>
        <p className={`motion-punch-rest${open ? ' is-open' : ''}`}>{rest}</p>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Recolher' : 'Ler mais'}</button>
      </>}
    </div>
  );
}
