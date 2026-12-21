export default function GlobalLoading() {
  return (
    <div className="w-full min-h-[60vh] flex items-center justify-center bg-[#FAF8F5]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-[#8C5338] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-medium text-[#786C64]">Loading...</span>
      </div>
    </div>
  );
}
