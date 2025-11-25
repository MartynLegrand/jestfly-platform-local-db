import React from 'react';
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const JTabs = ({ 
  tabs = [], 
  defaultValue,
  value,
  onValueChange,
  className,
  variant = "default",
  children,
  ...props 
}) => {
  const variants = {
    default: "bg-surface border border-borderSubtle",
    pills: "bg-transparent gap-2",
    underline: "bg-transparent border-b border-borderSubtle rounded-none",
  };

  const triggerVariants = {
    default: "data-[state=active]:bg-primary data-[state=active]:text-white",
    pills: "rounded-full border border-borderSubtle data-[state=active]:bg-primary data-[state=active]:border-primary data-[state=active]:text-white",
    underline: "rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-primary",
  };

  return (
    <Tabs 
      defaultValue={defaultValue || tabs[0]?.value} 
      value={value}
      onValueChange={onValueChange}
      className={className}
      {...props}
    >
      <TabsList className={cn("mb-4", variants[variant])}>
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            disabled={tab.disabled}
            className={cn(
              "transition-all",
              triggerVariants[variant],
              tab.disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            {tab.icon && <tab.icon className="h-4 w-4 mr-2" />}
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          {tab.content}
        </TabsContent>
      ))}
      {children}
    </Tabs>
  );
};

export const JTabsContent = TabsContent;

export default JTabs;