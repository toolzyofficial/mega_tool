import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { ToolCard } from '../../components/common/ToolCard';
import { useAppData } from '../../contexts/AppDataContext';

export const PdfDirectoryPage: React.FC = () => {
  const { tools } = useAppData();
  const pdfTools = tools
    .filter((t) => t.enabled && t.categoryId === 'pdf-tools')
    .sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <PageHeader
        title="PDF Tools Suite"
        subtitle="Merge, split, compress, rotate, watermark, number pages, and convert PDFs privately in your browser."
        backTo="/"
        backLabel="Back to Dashboard"
        badge={`${pdfTools.length} Tools`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {pdfTools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </div>
  );
};
