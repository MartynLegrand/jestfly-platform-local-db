import React from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import FlowResultPage from "@/components/planner/FlowResultPage";
import { createPageUrl } from "@/utils";
import { Loader2 } from "lucide-react";

export default function FlowResultPageWrapper() {
  // Get execution ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const executionId = urlParams.get('id');
  const flowId = urlParams.get('flowId');

  // Fetch execution data
  const { data: executions = [], isLoading: loadingExecution } = useQuery({
    queryKey: ['flow-execution', executionId],
    queryFn: () => base44.entities.FlowExecution.filter({ id: executionId }),
    enabled: !!executionId
  });

  // Fetch flow nodes if flowId provided
  const { data: flows = [], isLoading: loadingFlow } = useQuery({
    queryKey: ['planner-flow', flowId],
    queryFn: () => base44.entities.PlannerFlow.filter({ id: flowId }),
    enabled: !!flowId
  });

  const execution = executions[0];
  const flow = flows[0];

  const handleBack = () => {
    window.history.back();
  };

  if (loadingExecution || loadingFlow) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!execution) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-gray-400 mb-4">Execução não encontrada</p>
          <button 
            onClick={handleBack}
            className="text-primary hover:underline"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  return (
    <FlowResultPage
      executionId={executionId}
      executionData={execution}
      nodes={flow?.nodes || []}
      onBack={handleBack}
    />
  );
}