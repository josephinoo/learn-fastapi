interface ProgressBarProps {
  completedCount: number;
  totalCount: number;
}

export default function ProgressBar({ completedCount, totalCount }: ProgressBarProps) {
  if (totalCount === 0) return null;
  
  const percentage = Math.round((completedCount / totalCount) * 100);
  
  return (
    <div className="flex items-center gap-4 w-64">
      <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
        <div 
          className="h-full bg-blue-500 transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-xs text-gray-400 font-medium whitespace-nowrap">
        {completedCount} / {totalCount} ({percentage}%)
      </span>
    </div>
  );
}
