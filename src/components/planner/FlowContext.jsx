import React, { createContext, useContext, useState, useCallback } from 'react';

// Flow execution context - manages data passing between nodes
const FlowContextValue = createContext(null);

export function FlowContextProvider({ children }) {
  // Global flow variables accessible by all nodes
  const [flowVariables, setFlowVariables] = useState({});
  
  // Node outputs - key is node id, value is output data
  const [nodeOutputs, setNodeOutputs] = useState({});
  
  // Execution context - current running info
  const [executionContext, setExecutionContext] = useState({
    isRunning: false,
    currentNodeId: null,
    executionPath: [],
    errors: [],
    startTime: null
  });

  // Set a flow variable
  const setVariable = useCallback((key, value) => {
    setFlowVariables(prev => ({ ...prev, [key]: value }));
  }, []);

  // Get a flow variable
  const getVariable = useCallback((key) => {
    return flowVariables[key];
  }, [flowVariables]);

  // Set node output
  const setNodeOutput = useCallback((nodeId, output) => {
    setNodeOutputs(prev => ({ ...prev, [nodeId]: output }));
  }, []);

  // Get node output
  const getNodeOutput = useCallback((nodeId) => {
    return nodeOutputs[nodeId];
  }, [nodeOutputs]);

  // Get input for a node (from connected source nodes)
  const getNodeInput = useCallback((nodeId, edges, nodes) => {
    // Find edges where target is this node
    const incomingEdges = edges.filter(e => e.target === nodeId);
    if (incomingEdges.length === 0) return null;
    
    if (incomingEdges.length === 1) {
      // Single input - return that node's output
      return nodeOutputs[incomingEdges[0].source];
    }
    
    // Multiple inputs - return object with all
    const inputs = {};
    incomingEdges.forEach(edge => {
      const sourceNode = nodes.find(n => n.id === edge.source);
      const key = sourceNode?.data?.title || edge.source;
      inputs[key] = nodeOutputs[edge.source];
    });
    return inputs;
  }, [nodeOutputs]);

  // Resolve template variables like {{input}}, {{user.email}}, {{flow.var}}
  const resolveVariables = useCallback((template, input, user) => {
    if (!template || typeof template !== 'string') return template;
    
    let result = template;
    
    // Replace {{input}} with input data
    result = result.replace(/\{\{input\}\}/g, JSON.stringify(input) || '');
    
    // Replace {{input.property}} with nested input data
    result = result.replace(/\{\{input\.(\w+)\}\}/g, (_, prop) => {
      return input?.[prop] !== undefined ? String(input[prop]) : '';
    });
    
    // Replace {{user.property}} with user data
    result = result.replace(/\{\{user\.(\w+)\}\}/g, (_, prop) => {
      return user?.[prop] !== undefined ? String(user[prop]) : '';
    });
    
    // Replace {{flow.variable}} with flow variables
    result = result.replace(/\{\{flow\.(\w+)\}\}/g, (_, prop) => {
      return flowVariables[prop] !== undefined ? String(flowVariables[prop]) : '';
    });
    
    // Replace {{nodeId.output}} with specific node output
    result = result.replace(/\{\{(\w+-\d+)\.(\w+)\}\}/g, (_, nodeId, prop) => {
      const output = nodeOutputs[nodeId];
      return output?.[prop] !== undefined ? String(output[prop]) : '';
    });
    
    return result;
  }, [flowVariables, nodeOutputs]);

  // Reset all context for new execution
  const resetExecution = useCallback(() => {
    setNodeOutputs({});
    setExecutionContext({
      isRunning: false,
      currentNodeId: null,
      executionPath: [],
      errors: [],
      startTime: null
    });
  }, []);

  // Start execution
  const startExecution = useCallback(() => {
    setExecutionContext(prev => ({
      ...prev,
      isRunning: true,
      startTime: Date.now(),
      executionPath: [],
      errors: []
    }));
  }, []);

  // End execution
  const endExecution = useCallback(() => {
    setExecutionContext(prev => ({
      ...prev,
      isRunning: false,
      currentNodeId: null
    }));
  }, []);

  // Set current node
  const setCurrentNode = useCallback((nodeId) => {
    setExecutionContext(prev => ({
      ...prev,
      currentNodeId: nodeId,
      executionPath: [...prev.executionPath, nodeId]
    }));
  }, []);

  // Add error
  const addError = useCallback((nodeId, error) => {
    setExecutionContext(prev => ({
      ...prev,
      errors: [...prev.errors, { nodeId, error, timestamp: Date.now() }]
    }));
  }, []);

  const value = {
    // Variables
    flowVariables,
    setVariable,
    getVariable,
    
    // Node outputs
    nodeOutputs,
    setNodeOutput,
    getNodeOutput,
    getNodeInput,
    
    // Resolution
    resolveVariables,
    
    // Execution
    executionContext,
    resetExecution,
    startExecution,
    endExecution,
    setCurrentNode,
    addError
  };

  return (
    <FlowContextValue.Provider value={value}>
      {children}
    </FlowContextValue.Provider>
  );
}

export function useFlowContext() {
  const context = useContext(FlowContextValue);
  if (!context) {
    throw new Error('useFlowContext must be used within FlowContextProvider');
  }
  return context;
}

// Helper to evaluate conditions
export function evaluateCondition(condition, input, context) {
  if (!condition) return true;
  
  try {
    // Simple condition parsing
    // Format: "{{value}} operator target"
    const resolved = context.resolveVariables(condition, input, null);
    
    // Handle common operators
    const operators = ['==', '!=', '>=', '<=', '>', '<', 'contains', 'exists'];
    
    for (const op of operators) {
      if (resolved.includes(` ${op} `)) {
        const [left, right] = resolved.split(` ${op} `).map(s => s.trim());
        
        switch (op) {
          case '==': return left == right;
          case '!=': return left != right;
          case '>': return parseFloat(left) > parseFloat(right);
          case '<': return parseFloat(left) < parseFloat(right);
          case '>=': return parseFloat(left) >= parseFloat(right);
          case '<=': return parseFloat(left) <= parseFloat(right);
          case 'contains': return left.includes(right.replace(/"/g, ''));
          case 'exists': return left !== '' && left !== 'undefined' && left !== 'null';
        }
      }
    }
    
    // Fallback: try to eval as boolean
    return Boolean(resolved);
  } catch (e) {
    console.warn('Condition evaluation failed:', e);
    return false;
  }
}

export default FlowContextProvider;