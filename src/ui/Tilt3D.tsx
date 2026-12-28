import { useRef, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react';

interface Tilt3DProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Màu nhận diện của thẻ (gradient icon, viền, bóng nền 3D). */
  c1?: string;
  c2?: string;
  /** Biên độ nghiêng tối đa (độ). */
  max?: number;
}

/**
 * Thẻ 3D nghiêng theo con trỏ chuột + vệt sáng phản chiếu.
 * Hiệu ứng tự tắt khi người dùng chọn "Phẳng" (data-fx="flat"),
 * bật prefers-reduced-motion, hoặc dùng màn hình cảm ứng.
 */
export function Tilt3D({ children, c1, c2, max = 7, className = '', style, ...rest }: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse') return;
    if (document.documentElement.getAttribute('data-fx') === 'flat') return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - py) * 2 * max).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  const vars = {
    ...(c1 ? { '--c1': c1 } : {}),
    ...(c2 ? { '--c2': c2 } : {}),
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`tbs-tilt ${className}`}
      style={vars}
      {...rest}
    >
      {children}
      <span aria-hidden className="tbs-tilt-shine" />
    </div>
  );
}
