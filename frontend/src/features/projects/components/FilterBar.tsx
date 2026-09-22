interface FilterBarProps {
  categories: string[];
  activeCategory: string;
  onSelect: (category: string) => void;
}

export const FilterBar = ({ categories, activeCategory, onSelect }: FilterBarProps) => {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => onSelect(category)}
          className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
            activeCategory === category
              ? 'border-[#D4A63F] bg-[#FFF8E8] text-[#1E2A47] shadow-sm'
              : 'border-slate-200 bg-white text-slate-600 hover:border-[#D4A63F] hover:text-[#1E2A47]'
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
};
