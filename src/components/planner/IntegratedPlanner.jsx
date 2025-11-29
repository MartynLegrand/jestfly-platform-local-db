import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import ProjectSelector from './ProjectSelector';
import PlannerWorkspace from './PlannerWorkspace';

export default function IntegratedPlanner({ artistId }) {
  const queryClient = useQueryClient();
  const [selectedFlow, setSelectedFlow] = useState(null);

  // Fetch flows
  const { data: flows = [], isLoading } = useQuery({
    queryKey: ['planner-flows', artistId],
    queryFn: () => base44.entities.PlannerFlow.list('-updated_date', 100),
  });

  // Create flow mutation
  const createFlowMutation = useMutation({
    mutationFn: ({ title, description }) => base44.entities.PlannerFlow.create({
      title,
      description,
      artist_id: artistId,
      nodes: [],
      edges: [],
      shapes: [],
      status: 'draft'
    }),
    onSuccess: (newFlow) => {
      queryClient.invalidateQueries(['planner-flows']);
      setSelectedFlow(newFlow);
      toast.success('Projeto criado!');
    },
  });

  // Delete flow mutation
  const deleteFlowMutation = useMutation({
    mutationFn: (id) => base44.entities.PlannerFlow.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['planner-flows']);
      toast.success('Projeto excluído!');
    },
  });

  const handleCreateFlow = (title, description) => {
    createFlowMutation.mutate({ title, description });
  };

  const handleDeleteFlow = (id) => {
    if (confirm('Tem certeza que deseja excluir este projeto?')) {
      deleteFlowMutation.mutate(id);
    }
  };

  const handleBack = () => {
    setSelectedFlow(null);
  };

  // Show workspace if flow selected
  if (selectedFlow) {
    return (
      <PlannerWorkspace
        flow={selectedFlow}
        onBack={handleBack}
        artistId={artistId}
      />
    );
  }

  // Show project selector
  return (
    <ProjectSelector
      flows={flows}
      isLoading={isLoading}
      onSelectFlow={setSelectedFlow}
      onCreateFlow={handleCreateFlow}
      onDeleteFlow={handleDeleteFlow}
    />
  );
}