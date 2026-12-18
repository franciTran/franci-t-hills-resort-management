import useScrollReveal from "../hooks/useScrollReveal";

/**
 * <Reveal> wraps any section/element and fades+slides it in
 * once it scrolls into the viewport.
 *
 * Props:
 *   delay   - optional ms delay before the animation starts (for stagger effects)
 *   as      - element tag to render (default "div")
 *   className - extra classes merged onto the wrapper
 */
export default function Reveal({ children, delay = 0, as: Tag = "div", className = "" }) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: isVisible ? `${delay}ms` : "0ms" }}
      className={`transition-all duration-1000 ease-out ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-16"
      } ${className}`}
    >
      {children}
    </Tag>
  );
}