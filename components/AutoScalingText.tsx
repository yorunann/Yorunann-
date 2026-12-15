import React, { useState, useRef, useLayoutEffect } from 'react';

interface AutoScalingTextProps {
  text: string;
  content?: React.ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
  style?: React.CSSProperties;
}

export const AutoScalingText: React.FC<AutoScalingTextProps> = ({ text, content, className, align = 'left', style }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const updateScale = () => {
      if (containerRef.current && textRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        const textWidth = textRef.current.scrollWidth;
        
        if (textWidth > containerWidth && containerWidth > 0) {
          setScale(containerWidth / textWidth);
        } else {
          setScale(1);
        }
      }
    };

    updateScale();
    const rafId = requestAnimationFrame(updateScale);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(() => {
        updateScale();
      });
      ro.observe(containerRef.current);
    }

    let isActive = true;
    const handleFontsLoaded = () => {
      if (isActive) {
        updateScale();
      }
    };

    const fontSet = typeof document !== 'undefined' ? document.fonts : undefined;
    if (fontSet) {
      fontSet.ready.then(handleFontsLoaded);
      if (typeof fontSet.addEventListener === 'function') {
        fontSet.addEventListener('loadingdone', handleFontsLoaded);
      }
    }

    window.addEventListener('resize', updateScale);
    return () => {
      isActive = false;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      if (fontSet && typeof fontSet.removeEventListener === 'function') {
        fontSet.removeEventListener('loadingdone', handleFontsLoaded);
      }
      window.removeEventListener('resize', updateScale);
    };
  }, [text, content, className, style?.fontSize]);

  const origin = align === 'left' ? 'left' : align === 'right' ? 'right' : 'center';
  const justify = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';

  return (
    <div ref={containerRef} className={`overflow-hidden flex items-center ${justify} ${className}`} style={{ width: '100%', ...style }}>
      <span 
        ref={textRef} 
        className="whitespace-nowrap inline-block py-0.5 leading-normal"
        style={{ 
          transform: `scale(${scale})`,
          transformOrigin: origin,
          transition: 'transform 0.2s ease-out'
        }}
      >
        {content !== undefined ? content : text}
      </span>
    </div>
  );
};
