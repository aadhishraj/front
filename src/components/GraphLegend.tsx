interface LegendItem {
  label: string;
  color: string;
  count: number;
}

interface GraphLegendProps {
  items: LegendItem[];
  activeLabel: string | null;
  onLabelClick: (label: string | null) => void;
}

const LABEL_COLORS: Record<string, string> = {
  Person:     '#7F77DD',
  Company:    '#1D9E75',
  Concept:    '#D85A30',
  Place:      '#378ADD',
  Technology: '#BA7517',
};

export function GraphLegend({
  items,
  activeLabel,
  onLabelClick,
}: GraphLegendProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => onLabelClick(null)}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full
                    text-xs font-medium transition-colors ${
                      activeLabel === null
                        ? 'bg-gray-800 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
      >
        All
      </button>
      {items.map((item) => (
        <button
          key={item.label}
          onClick={() =>
            onLabelClick(activeLabel === item.label ? null : item.label)
          }
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full
                      text-xs font-medium transition-all ${
                        activeLabel === item.label
                          ? 'ring-2 ring-offset-1'
                          : 'opacity-80 hover:opacity-100'
                      }`}
          style={{
            backgroundColor:
              (LABEL_COLORS[item.label] ?? '#888780') + '20',
            color: LABEL_COLORS[item.label] ?? '#888780',
            ringColor: LABEL_COLORS[item.label] ?? '#888780',
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              backgroundColor: LABEL_COLORS[item.label] ?? '#888780',
            }}
          />
          {item.label}
          <span className="opacity-60">({item.count})</span>
        </button>
      ))}
    </div>
  );
}