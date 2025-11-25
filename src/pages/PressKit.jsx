import React from 'react';
import { Download, Image, FileText, Video, Palette, ExternalLink } from "lucide-react";
import JBadge from "@/components/ui/JBadge";
import JButton from "@/components/ui/JButton";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import { SlideUp } from "@/components/ui/FadeIn";

const assets = [
  {
    category: "Logos",
    icon: Image,
    items: [
      { name: "Primary Logo (Dark)", format: "SVG, PNG", size: "4 KB" },
      { name: "Primary Logo (Light)", format: "SVG, PNG", size: "4 KB" },
      { name: "Icon Only", format: "SVG, PNG", size: "2 KB" },
      { name: "Wordmark", format: "SVG, PNG", size: "3 KB" },
    ]
  },
  {
    category: "Brand Guidelines",
    icon: FileText,
    items: [
      { name: "Brand Guidelines PDF", format: "PDF", size: "2.4 MB" },
      { name: "Typography Guide", format: "PDF", size: "1.2 MB" },
      { name: "Usage Examples", format: "PDF", size: "3.1 MB" },
    ]
  },
  {
    category: "Media Assets",
    icon: Video,
    items: [
      { name: "Product Screenshots", format: "ZIP", size: "15 MB" },
      { name: "Promo Video (1080p)", format: "MP4", size: "45 MB" },
      { name: "Team Photos", format: "ZIP", size: "12 MB" },
    ]
  }
];

const colors = [
  { name: "Primary", hex: "#4F46E5", rgb: "79, 70, 229" },
  { name: "Background", hex: "#050509", rgb: "5, 5, 9" },
  { name: "Surface", hex: "#101018", rgb: "16, 16, 24" },
  { name: "Text Primary", hex: "#F5F5F7", rgb: "245, 245, 247" },
  { name: "Text Secondary", hex: "#A0A0AA", rgb: "160, 160, 170" },
  { name: "Success", hex: "#22C55E", rgb: "34, 197, 94" },
  { name: "Warning", hex: "#EAB308", rgb: "234, 179, 8" },
  { name: "Danger", hex: "#EF4444", rgb: "239, 68, 68" },
];

const PressKit = () => {
  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-5xl mx-auto px-6">
        {/* Header */}
        <SlideUp>
          <div className="text-center mb-16">
            <JBadge className="mb-4">
              <Download className="h-3 w-3 mr-1" />
              Press Kit
            </JBadge>
            <h1 className="text-4xl md:text-5xl font-bold text-textPrimary mb-4">
              Brand Assets
            </h1>
            <p className="text-lg text-textSecondary max-w-2xl mx-auto mb-8">
              Everything you need to feature Jestfly in your publications. 
              Download logos, guidelines, and media assets.
            </p>
            <JButton glow>
              <Download className="mr-2 h-4 w-4" />
              Download Full Press Kit
            </JButton>
          </div>
        </SlideUp>

        {/* Asset Categories */}
        <div className="space-y-8 mb-16">
          {assets.map((category, idx) => (
            <SlideUp key={category.category} delay={idx * 0.1}>
              <JCard>
                <JCardHeader className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                    <category.icon className="h-5 w-5 text-primary" />
                  </div>
                  <JCardTitle>{category.category}</JCardTitle>
                </JCardHeader>
                <div className="divide-y divide-borderSubtle">
                  {category.items.map((item) => (
                    <div 
                      key={item.name}
                      className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="font-medium text-textPrimary">{item.name}</p>
                        <p className="text-sm text-textSecondary">
                          {item.format} • {item.size}
                        </p>
                      </div>
                      <JButton variant="ghost" size="sm">
                        <Download className="h-4 w-4" />
                      </JButton>
                    </div>
                  ))}
                </div>
              </JCard>
            </SlideUp>
          ))}
        </div>

        {/* Color Palette */}
        <SlideUp>
          <JCard className="mb-16">
            <JCardHeader className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                <Palette className="h-5 w-5 text-primary" />
              </div>
              <div>
                <JCardTitle>Color Palette</JCardTitle>
                <JCardDescription>Official brand colors</JCardDescription>
              </div>
            </JCardHeader>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {colors.map((color) => (
                <div key={color.name} className="space-y-2">
                  <div 
                    className="h-20 rounded-lg border border-borderSubtle"
                    style={{ backgroundColor: color.hex }}
                  />
                  <div>
                    <p className="font-medium text-textPrimary text-sm">{color.name}</p>
                    <p className="text-xs text-textSecondary">{color.hex}</p>
                    <p className="text-xs text-textSecondary">RGB: {color.rgb}</p>
                  </div>
                </div>
              ))}
            </div>
          </JCard>
        </SlideUp>

        {/* Contact */}
        <SlideUp>
          <JCard variant="glass" className="text-center">
            <h3 className="text-xl font-semibold text-textPrimary mb-2">
              Need Something Else?
            </h3>
            <p className="text-textSecondary mb-6">
              For press inquiries, interviews, or custom assets, reach out to our team.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <JButton variant="outline">
                <ExternalLink className="mr-2 h-4 w-4" />
                Contact Press Team
              </JButton>
              <JButton variant="ghost">
                View Media Coverage
              </JButton>
            </div>
          </JCard>
        </SlideUp>
      </div>
    </div>
  );
};

export default PressKit;