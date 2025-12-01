import React from 'react';
import ConfigurableHero from './ConfigurableHero';
import ConfigurableCardGrid from './ConfigurableCardGrid';
import ConfigurableTextBlock from './ConfigurableTextBlock';
import ConfigurableBanner from './ConfigurableBanner';
import ConfigurableCTA from './ConfigurableCTA';
import ConfigurableStats from './ConfigurableStats';

const SECTION_COMPONENTS = {
  hero: ConfigurableHero,
  card_grid: ConfigurableCardGrid,
  text_block: ConfigurableTextBlock,
  banner: ConfigurableBanner,
  cta: ConfigurableCTA,
  stats: ConfigurableStats,
};

export default function PageSectionRenderer({ 
  sections = [], 
  globalStyles = {},
  pageConfig = {} 
}) {
  if (!sections || sections.length === 0) {
    return null;
  }

  // Sort sections by order
  const sortedSections = [...sections].sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <div className="page-sections" style={globalStyles}>
      {sortedSections.map((section) => {
        if (!section.is_visible) return null;

        const SectionComponent = SECTION_COMPONENTS[section.type];
        
        if (!SectionComponent) {
          console.warn(`Unknown section type: ${section.type}`);
          return null;
        }

        return (
          <SectionComponent
            key={section.id}
            id={section.id}
            config={section.config || {}}
            globalStyles={globalStyles}
            pageConfig={pageConfig}
          />
        );
      })}
    </div>
  );
}