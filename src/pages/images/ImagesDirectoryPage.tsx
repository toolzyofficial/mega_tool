import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { ToolCard } from '../../components/common/ToolCard';
import { useAppData } from '../../contexts/AppDataContext';

export const ImagesDirectoryPage: React.FC = () => {
  const { tools } = useAppData();
  const imageTools = tools
    .filter((t) => t.enabled && t.categoryId === 'image-tools')
    .sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Image Tools Suite"
        subtitle="Compress, resize, crop, convert between JPG/PNG/WebP, and inspect image metadata locally."
        backTo="/"
        backLabel="Back to Dashboard"
        badge={`${imageTools.length} Tools`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {imageTools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </div>
  );
};
