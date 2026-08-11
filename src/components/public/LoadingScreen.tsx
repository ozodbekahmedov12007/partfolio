export default function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#030712] flex items-center justify-center text-cyan-600 dark:text-cyan-400 font-mono transition-colors duration-300">
      <span className="animate-pulse">{label}</span>
    </div>
  );
}
