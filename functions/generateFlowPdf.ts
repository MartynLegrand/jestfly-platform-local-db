import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { jsPDF } from 'npm:jspdf@2.5.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get execution ID from payload
    const { executionId } = await req.json();

    if (!executionId) {
      return Response.json({ error: 'executionId required' }, { status: 400 });
    }

    // Fetch execution data
    const executions = await base44.entities.FlowExecution.filter({ id: executionId });
    const execution = executions[0];

    if (!execution) {
      return Response.json({ error: 'Execution not found' }, { status: 404 });
    }

    const { flow_title, started_at, completed_at, status, execution_log = [], executed_nodes, failed_nodes } = execution;

    // Create PDF
    const doc = new jsPDF();
    let y = 20;

    // Title
    doc.setFontSize(20);
    doc.text(flow_title || 'Resultado do Fluxo', 20, y);
    y += 10;

    // Metadata
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Status: ${status}`, 20, y);
    y += 6;
    doc.text(`Executado em: ${new Date(started_at).toLocaleString('pt-BR')}`, 20, y);
    y += 6;
    if (completed_at) {
      doc.text(`Concluído em: ${new Date(completed_at).toLocaleString('pt-BR')}`, 20, y);
      y += 6;
    }
    doc.text(`Nodes executados: ${executed_nodes || 0} | Falhas: ${failed_nodes || 0}`, 20, y);
    y += 10;

    // Line separator
    doc.setDrawColor(200);
    doc.line(20, y, 190, y);
    y += 10;

    // Execution log
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Log de Execução', 20, y);
    y += 8;

    doc.setFontSize(9);
    execution_log.forEach((log, index) => {
      // Check for page break
      if (y > 270) {
        doc.addPage();
        y = 20;
      }

      // Node type
      doc.setTextColor(0);
      doc.setFont(undefined, 'bold');
      doc.text(`${index + 1}. ${log.node_type}`, 20, y);
      y += 5;

      // Status
      doc.setFont(undefined, 'normal');
      if (log.status === 'success') {
        doc.setTextColor(0, 150, 0);
        doc.text('✓ Sucesso', 30, y);
      } else {
        doc.setTextColor(200, 0, 0);
        doc.text('✗ Erro', 30, y);
      }
      y += 5;

      // Duration
      doc.setTextColor(100);
      doc.text(`Tempo: ${log.duration_ms}ms`, 30, y);
      y += 5;

      // Output or error
      if (log.error) {
        doc.setTextColor(200, 0, 0);
        const errorLines = doc.splitTextToSize(`Erro: ${log.error}`, 160);
        errorLines.forEach(line => {
          if (y > 270) { doc.addPage(); y = 20; }
          doc.text(line, 30, y);
          y += 4;
        });
      } else if (log.output) {
        doc.setTextColor(60);
        const outputText = typeof log.output === 'object' 
          ? JSON.stringify(log.output, null, 2) 
          : String(log.output);
        const outputLines = doc.splitTextToSize(`Resultado: ${outputText.substring(0, 200)}`, 160);
        outputLines.forEach(line => {
          if (y > 270) { doc.addPage(); y = 20; }
          doc.text(line, 30, y);
          y += 4;
        });
      }

      y += 8; // Space between entries
    });

    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Página ${i} de ${pageCount}`, 105, 290, { align: 'center' });
      doc.text('Gerado pelo Jestfly Planner', 105, 295, { align: 'center' });
    }

    // Generate PDF
    const pdfBytes = doc.output('arraybuffer');

    return new Response(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="fluxo-${flow_title?.replace(/\s+/g, '-') || 'resultado'}.pdf"`
      }
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});