export function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const imgHeight = size === 'lg' ? 'h-8' : size === 'sm' ? 'h-5' : 'h-6 sm:h-7';
  const padClass = size === 'lg' ? 'px-2.5 py-1.5 rounded-xl' : size === 'sm' ? 'px-1.5 py-1 rounded-lg' : 'px-2 py-1 rounded-xl';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-[19px]';

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none">
      <span
        className={`inline-flex items-center justify-center bg-[#7A1424] border border-[#F8951E]/40 shadow-2xs shrink-0 ${padClass}`}
      >
        <img
          src="/assets/aistudio/ibnn-01_5af6da26.png"
          alt="Ibnstore logo"
          className={`${imgHeight} w-auto object-contain block`}
        />
      </span>
      <span className={`${textSize} font-bold tracking-tight text-[#7A1424] dark:text-white`}>
        Ibn<span className="text-[#F8951E]">store</span>
      </span>
    </span>
  );
}
