export default function ProductLoading() {
  return (
    <div className="w-full bg-[#FAF8F5] min-h-screen py-4 sm:py-6 animate-pulse">
      <div className="max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Breadcrumbs skeleton */}
        <div className="h-4 w-48 bg-[#E8E2DA] rounded-full mb-4" />

        {/* Main PDP Card Skeleton */}
        <div className="bg-white rounded-2xl border border-[#E8E2DA] p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Left Gallery Skeleton */}
            <div className="lg:col-span-5 w-full space-y-4">
              <div className="w-full aspect-square rounded-2xl bg-[#F3EFEA]" />
              <div className="grid grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="aspect-square rounded-xl bg-[#F3EFEA]" />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="h-12 rounded-xl bg-[#EFEAE4]" />
                <div className="h-12 rounded-xl bg-[#E8E2DA]" />
              </div>
            </div>

            {/* Right Purchase Panel Skeleton */}
            <div className="lg:col-span-7 w-full space-y-5">
              <div className="h-4 w-28 bg-[#EFEAE4] rounded-full" />
              <div className="h-8 w-3/4 bg-[#E8E2DA] rounded-lg" />
              <div className="h-5 w-40 bg-[#EFEAE4] rounded-full" />
              <div className="h-10 w-48 bg-[#E8E2DA] rounded-lg" />
              <div className="border-t border-[#E8E2DA] pt-5 space-y-3">
                <div className="h-4 w-24 bg-[#EFEAE4] rounded-full" />
                <div className="flex gap-2.5">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-10 w-20 rounded-xl bg-[#F3EFEA]" />
                  ))}
                </div>
              </div>
              <div className="border-t border-[#E8E2DA] pt-5 space-y-2.5">
                <div className="h-4 w-full bg-[#F3EFEA] rounded" />
                <div className="h-4 w-5/6 bg-[#F3EFEA] rounded" />
                <div className="h-4 w-2/3 bg-[#F3EFEA] rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
