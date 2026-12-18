const brandMarks = {
  forest: "/brand/francit-mark-forest.png",
  ivory: "/brand/francit-mark-ivory.png",
};

export default function BrandMark({ variant = "forest", className = "" }) {
  return (
    <img
      src={brandMarks[variant]}
      alt=""
      aria-hidden="true"
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
