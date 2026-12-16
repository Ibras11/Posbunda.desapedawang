






export default function Loading() {
  return (
    <div className='flex h-[60vh] w-full flex-col items-center justify-center gap-3'>
      <div className='h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600'></div>
      <p className='text-sm font-medium text-slate-500 animate-pulse'>
        Memuat konten...
      </p>
    </div>
  );
}
