import { useState, useEffect, useLayoutEffect, useRef, cloneElement, isValidElement } from 'react';
import type { FC, ReactElement, ReactNode, FocusEvent, KeyboardEvent, MouseEvent as ReactMouseEvent, CSSProperties } from 'react';
import { createPortal } from 'react-dom';

type Placement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipRow {
  icon?: ReactNode;
  text: ReactNode;
}

interface TooltipProps {
  label?: ReactNode;
  rows?: TooltipRow[];
  placement?: Placement;
  children: ReactElement;
  delay?: number;
  showOnFocus?: boolean;
}

const DEFAULT_DELAY = 400;
const VIEWPORT_MARGIN = 8;
const GAP = 8;

const BORDER = 'var(--cl-tooltip-border)';
const SURFACE = 'var(--cl-tooltip-bg)';

function clamp(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.max(min, Math.min(value, max));
}

function labelText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(labelText).filter(Boolean).join(' ');
  if (isValidElement(node)) {
    const props = node.props as { className?: string; children?: ReactNode };
    if (typeof props.className === 'string' && props.className.includes('tooltip-shortcut')) return '';
    return labelText(props.children);
  }
  return '';
}

/** CyberGems-style tooltip (ported from CyberNotes). Clones the child without wrapping layout. */
const Tooltip: FC<TooltipProps> = ({ label, rows, placement = 'bottom', delay = DEFAULT_DELAY, showOnFocus = true, children }) => {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; arrow: CSSProperties } | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useLayoutEffect(() => {
    if (!anchor || !cardRef.current) {
      setPos(null);
      return;
    }
    const card = cardRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cx = anchor.left + anchor.width / 2;
    const cy = anchor.top + anchor.height / 2;
    let left = 0;
    let top = 0;
    let arrow: CSSProperties = {};

    if (placement === 'top' || placement === 'bottom') {
      left = clamp(cx - card.width / 2, VIEWPORT_MARGIN, vw - card.width - VIEWPORT_MARGIN);
      top = placement === 'bottom' ? anchor.bottom + GAP : anchor.top - GAP - card.height;
      const ax = clamp(cx - left, 12, card.width - 12);
      arrow = placement === 'bottom'
        ? { top: -4, left: ax, marginLeft: -4, borderTop: `1px solid ${BORDER}`, borderLeft: `1px solid ${BORDER}` }
        : { bottom: -4, left: ax, marginLeft: -4, borderBottom: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}` };
    } else {
      top = clamp(cy - card.height / 2, VIEWPORT_MARGIN, vh - card.height - VIEWPORT_MARGIN);
      left = placement === 'right' ? anchor.right + GAP : anchor.left - GAP - card.width;
      const ay = clamp(cy - top, 12, card.height - 12);
      arrow = placement === 'right'
        ? { left: -4, top: ay, marginTop: -4, borderBottom: `1px solid ${BORDER}`, borderLeft: `1px solid ${BORDER}` }
        : { right: -4, top: ay, marginTop: -4, borderTop: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}` };
    }
    setPos({ left, top, arrow });
  }, [anchor, placement]);

  useEffect(() => {
    const hide = () => {
      clearTimer();
      setAnchor(null);
    };
    window.addEventListener('scroll', hide, true);
    window.addEventListener('wheel', hide, true);
    window.addEventListener('contextmenu', hide, true);
    window.addEventListener('pointerdown', hide, true);
    window.addEventListener('mousedown', hide, true);
    window.addEventListener('cyber-hide-tooltips', hide, true);
    return () => {
      clearTimer();
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('wheel', hide, true);
      window.removeEventListener('contextmenu', hide, true);
      window.removeEventListener('pointerdown', hide, true);
      window.removeEventListener('mousedown', hide, true);
      window.removeEventListener('cyber-hide-tooltips', hide, true);
    };
  }, []);

  const rowList = Array.isArray(rows) ? rows.filter(row => row && row.text) : [];
  const hasContent = Boolean(label) || rowList.length > 0;

  useEffect(() => {
    if (!hasContent) {
      clearTimer();
      setAnchor(null);
    }
  }, [hasContent]);

  if (!isValidElement(children)) return children;
  const child = children as ReactElement<any>;

  const canShow = () => hasContent && document.body.getAttribute('data-tooltips-enabled') !== 'false'
    && document.body.getAttribute('data-context-menu-active') !== 'true';

  const schedule = (target: HTMLElement) => {
    const rect = target.getBoundingClientRect();
    if (delay <= 0) {
      setAnchor(rect);
    } else {
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setAnchor(rect);
      }, delay);
    }
  };

  const show = (e: ReactMouseEvent<HTMLElement>) => {
    child.props.onMouseEnter?.(e);
    clearTimer();
    if (e.buttons !== 0) {
      setAnchor(null);
      return;
    }
    if (canShow()) schedule(e.currentTarget);
  };

  const mouseMoveShow = (e: ReactMouseEvent<HTMLElement>) => {
    child.props.onMouseMove?.(e);
    if (e.buttons !== 0) {
      clearTimer();
      setAnchor(null);
      return;
    }
    if (!anchor && !timerRef.current && canShow()) schedule(e.currentTarget);
  };

  const hide = (e: ReactMouseEvent<HTMLElement>) => {
    child.props.onMouseLeave?.(e);
    clearTimer();
    setAnchor(null);
  };
  const downHide = (e: ReactMouseEvent<HTMLElement>) => {
    child.props.onMouseDown?.(e);
    child.props.onPointerDown?.(e);
    clearTimer();
    setAnchor(null);
  };
  const clickHide = (e: ReactMouseEvent<HTMLElement>) => {
    child.props.onClick?.(e);
    clearTimer();
    setAnchor(null);
  };
  const contextMenuHide = (e: ReactMouseEvent<HTMLElement>) => {
    child.props.onContextMenu?.(e);
    clearTimer();
    setAnchor(null);
  };

  const childProps = child.props as {
    children?: ReactNode;
    role?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    title?: string;
  };
  const isButtonControl = child.type === 'button' || childProps.role === 'button';
  const isIconOnlyButton = isButtonControl && !childProps['aria-label'] && !childProps['aria-labelledby']
    && !childProps.title && !labelText(childProps.children);
  const accessibleLabel = label ?? rowList.map(row => row.text);
  const accessibleName = isIconOnlyButton ? labelText(accessibleLabel).trim() : '';

  const cloned = cloneElement(child, {
    ...(accessibleName ? { 'aria-label': accessibleName } : {}),
    onMouseEnter: show,
    onMouseMove: mouseMoveShow,
    onMouseLeave: hide,
    onMouseDown: downHide,
    onPointerDown: downHide,
    onClick: clickHide,
    onContextMenu: contextMenuHide,
    ...(showOnFocus && {
      onFocus: (event: FocusEvent<HTMLElement>) => {
        child.props.onFocus?.(event);
        if (event.currentTarget.matches(':focus-visible') && canShow()) {
          clearTimer();
          schedule(event.currentTarget);
        }
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        child.props.onBlur?.(event);
        clearTimer();
        setAnchor(null);
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        child.props.onKeyDown?.(event);
        if (event.key === 'Escape' && (anchor || timerRef.current)) {
          event.preventDefault();
          event.stopPropagation();
          clearTimer();
          setAnchor(null);
        }
      },
    }),
  });

  return (
    <>
      {cloned}
      {anchor && hasContent && createPortal(
        <div style={{
          position: 'fixed',
          left: pos ? pos.left : -9999,
          top: pos ? pos.top : -9999,
          zIndex: 90,
          pointerEvents: 'none',
          visibility: pos ? 'visible' : 'hidden',
        }}>
          <div
            ref={cardRef}
            style={{
              position: 'relative',
              background: SURFACE,
              backdropFilter: 'blur(10px)',
              border: `1px solid ${BORDER}`,
              boxShadow: 'var(--cl-tooltip-shadow)',
              borderRadius: 8,
              padding: '6px 10px',
              color: 'var(--cl-tooltip-text)',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
              whiteSpace: rowList.length > 0 ? 'normal' : 'nowrap',
              display: 'flex',
              flexDirection: 'column',
              alignItems: rowList.length > 0 ? 'flex-start' : 'center',
              gap: rowList.length > 0 ? 4 : 3,
              maxWidth: rowList.length > 0 ? 300 : undefined,
              textAlign: rowList.length > 0 ? 'left' : undefined,
              animation: 'tooltipPop 0.14s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            {rowList.length > 0 ? (
              <>
                {label && <span style={{ alignSelf: 'center' }}>{label}</span>}
                {rowList.map((row, index) => (
                  <span
                    key={index}
                    data-tooltip-row="true"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      whiteSpace: 'normal',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {row.icon && (
                      <span
                        aria-hidden="true"
                        style={{ width: 14, height: 14, flex: '0 0 14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        {row.icon}
                      </span>
                    )}
                    <span style={{ minWidth: 0 }}>{row.text}</span>
                  </span>
                ))}
              </>
            ) : label}

            <div style={{
              position: 'absolute',
              width: 8,
              height: 8,
              background: SURFACE,
              transform: 'rotate(45deg)',
              ...(pos?.arrow || {}),
            }} />
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default Tooltip;
