// Pixel-art image from public/textures. Decorative unless alt is given.
export default function Pixel({ name, size = 32, height, alt = "", className = "" }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 16px sprites must scale without resampling
    <img src={`/textures/${name}.png`} width={size} height={height ?? size} alt={alt} className={`pixel ${className}`} draggable={false} />
  );
}
