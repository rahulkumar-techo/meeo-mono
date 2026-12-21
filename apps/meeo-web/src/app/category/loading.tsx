export default function CategoryLoading() {
  return (
    <div className="w-full min-h-screen bg-[#FAF8F5] animate-pulse">
      <div className="border-b border-[#E8E2DA] py-3">
        <div className="max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="h-5 w-56 bg-[#E8E2DA] rounded-full" />
        </div>
      </div>
      <div className="max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-10 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="hidden lg:block lg:col-span-3 h-96 bg-white rounded-2xl border border-[#E8E2DA]" />
          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-[#E8E2DA] overflow-hidden">
                <div className="aspect-square bg-[#F3EFEA]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-20 bg-[#EFEAE4] rounded-full" />
                  <div className="h-4 w-3/4 bg-[#E8E2DA] rounded" />
                  <div className="h-5 w-24 bg-[#EFEAE4] rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
