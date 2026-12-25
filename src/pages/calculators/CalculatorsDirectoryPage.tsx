import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { ToolCard } from '../../components/common/ToolCard';
import { useAppData } from '../../contexts/AppDataContext';

export const CalculatorsDirectoryPage: React.FC = () => {
  const { tools } = useAppData();

  const calculatorTools = tools
    .filter(
      (t) =>
        t.enabled &&
        (t.categoryId === 'scientific-calculators' || t.categoryId === 'unit-converters')
    )
    .sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scientific Calculators & Converters"
        subtitle="Precision health, math, statistics, physics, chemistry, and unit conversion tools with transparent formulas."
        backTo="/"
        backLabel="Back to Dashboard"
        badge={`${calculatorTools.length} Tools`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {calculatorTools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </div>
  );
};
