import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  message: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="w-11 h-11 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-300 mb-3">
        <Inbox className="w-6 h-6" />
      </div>
      <p className="text-sm text-[#7f7597] font-medium">{message}</p>
    </div>
  );
}
