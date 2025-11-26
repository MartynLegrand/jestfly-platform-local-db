import React from 'react';
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import { createPageUrl } from "@/utils";

/**
 * Consistent error states across the app
 */

// Full page error
export const PageError = ({ 
  title = "Something went wrong",
  message = "We encountered an error loading this page.",
  error = null,
  onRetry = null,
  showHome = true 
}) => (
  <div className="flex items-center justify-center min-h-[400px] p-6">
    <JCard className="max-w-md text-center p-8">
      <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="h-8 w-8 text-red-400" />
      </div>
      <h2 className="text-xl font-semibold text-textPrimary mb-2">{title}</h2>
      <p className="text-textSecondary mb-4">{message}</p>
      {error && (
        <p className="text-xs text-red-400 bg-red-500/10 rounded-lg p-3 mb-4 font-mono">
          {error.message || String(error)}
        </p>
      )}
      <div className="flex gap-3 justify-center">
        {onRetry && (
          <JButton onClick={onRetry}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </JButton>
        )}
        <JButton variant="ghost" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go Back
        </JButton>
        {showHome && (
          <JButton variant="outline" onClick={() => window.location.href = createPageUrl("Landing")}>
            <Home className="h-4 w-4 mr-2" />
            Home
          </JButton>
        )}
      </div>
    </JCard>
  </div>
);

// Inline error
export const InlineError = ({ message, onRetry }) => (
  <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
    <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
    <p className="text-sm text-red-400 flex-1">{message}</p>
    {onRetry && (
      <JButton variant="ghost" size="sm" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />
      </JButton>
    )}
  </div>
);

// Card error state
export const CardError = ({ message = "Failed to load", onRetry }) => (
  <JCard className="p-6 text-center">
    <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
    <p className="text-sm text-textSecondary mb-3">{message}</p>
    {onRetry && (
      <JButton variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="h-4 w-4 mr-1" />
        Retry
      </JButton>
    )}
  </JCard>
);

export default PageError;