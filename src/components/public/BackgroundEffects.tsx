type Props = {
  /** Renders the rotating spiral rings behind the content. */
  spiral?: boolean;
  spiralOpacity?: string;
  /** Tailwind classes for the large corner glows. */
  glows?: string[];
};

const NOISE_OVERLAY =
  "absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 dark:opacity-20 mix-blend-overlay";

export default function BackgroundEffects({
  spiral = false,
  spiralOpacity = 'opacity-5 dark:opacity-10',
  glows = [],
}: Props) {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      {spiral && (
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] ${spiralOpacity}`}>
          <div className="absolute inset-0 rounded-full border-[40px] border-t-cyan-400 border-r-blue-500 border-b-purple-600 border-l-transparent animate-spin-slow blur-[8px]" />
          <div className="absolute inset-8 rounded-full border-[30px] border-t-transparent border-r-cyan-400 border-b-blue-500 border-l-purple-600 animate-spin-reverse-slow blur-[6px]" />
          <div className="absolute inset-16 rounded-full border-[20px] border-t-purple-600 border-r-transparent border-b-cyan-400 border-l-blue-500 animate-spin-slow blur-[4px]" />
        </div>
      )}
      {glows.map(glow => (
        <div key={glow} className={glow} />
      ))}
      <div className={NOISE_OVERLAY} />
    </div>
  );
}
