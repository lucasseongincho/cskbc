"use client";
/* eslint-disable @next/next/no-img-element -- slides are cover-fitted into fixed source boxes */

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import type { SlideNode } from "./types";

type Dir = 1 | -1;

/**
 * Recreates the supersized 3.2.7 slideshow used by the source:
 * transition 1 = cross-fade, 6 = horizontal carousel. Auto-advances every `interval` ms.
 */
export function Slideshow({ node }: { node: SlideNode }) {
  const count = node.images.length;
  const [state, setState] = useState<{ cur: number; prev: number | null; dir: Dir }>({ cur: 0, prev: null, dir: 1 });
  const [animating, setAnimating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const carousel = node.transition === 6;

  const go = useCallback(
    (next: number, dir: Dir) => {
      if (count < 2) return;
      setState((s) => (next === s.cur ? s : { cur: ((next % count) + count) % count, prev: s.cur, dir }));
      setAnimating(false);
      requestAnimationFrame(() => requestAnimationFrame(() => setAnimating(true)));
    },
    [count],
  );

  useEffect(() => {
    if (count < 2) return;
    timer.current = setTimeout(() => go(state.cur + 1, 1), node.interval);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state.cur, count, go, node.interval]);

  const ms = `${node.speed}ms`;

  return (
    <div className="awd-slide" style={{ width: node.w ?? undefined, height: node.h ?? undefined }} aria-roledescription="carousel">
      {node.images.map((src, i) => {
        const isCur = i === state.cur;
        const isPrev = i === state.prev;
        let style: CSSProperties = { opacity: 0, zIndex: 0 };
        if (carousel) {
          if (isCur) {
            style = {
              opacity: 1,
              zIndex: 2,
              transform: state.prev === null || animating ? "translateX(0)" : `translateX(${state.dir * 100}%)`,
              transition: animating ? `transform ${ms} ease-in-out` : "none",
            };
          } else if (isPrev) {
            style = {
              opacity: 1,
              zIndex: 1,
              transform: animating ? `translateX(${-state.dir * 100}%)` : "translateX(0)",
              transition: animating ? `transform ${ms} ease-in-out` : "none",
            };
          }
        } else if (isCur) {
          style = {
            opacity: state.prev === null || animating ? 1 : 0,
            zIndex: 2,
            transition: animating ? `opacity ${ms} ease` : "none",
          };
        } else if (isPrev) {
          style = { opacity: 1, zIndex: 1 };
        }
        return (
          <img
            key={src}
            src={src}
            alt=""
            className="awd-slide-img"
            style={style}
            loading="lazy"
            aria-hidden={!isCur}
          />
        );
      })}
      {node.arrows && count > 1 ? (
        <>
          <button type="button" className="awd-slide-arrow prev" aria-label="이전 슬라이드" onClick={() => go(state.cur - 1, -1)} />
          <button type="button" className="awd-slide-arrow next" aria-label="다음 슬라이드" onClick={() => go(state.cur + 1, 1)} />
        </>
      ) : null}
      {node.dotsTop !== undefined && count > 1 ? (
        <ul className="awd-slide-dots" style={{ top: node.dotsTop }}>
          {node.images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                aria-label={`슬라이드 ${i + 1}`}
                aria-current={i === state.cur}
                onClick={() => go(i, i > state.cur ? 1 : -1)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
