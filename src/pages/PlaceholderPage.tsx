import { MousePointerClick, Sparkles } from 'lucide-react';

export default function PlaceholderPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-8 h-full flex flex-col items-center justify-center text-center">
      <div className="h-14 w-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
        <Sparkles className="h-7 w-7 text-slate-400" />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>
      <div className="mt-6 flex items-center gap-2 text-xs text-slate-400">
        <MousePointerClick className="h-4 w-4" />
        Mục này sẽ được xây dựng trong bước tiếp theo
      </div>
    </div>
  );
}
