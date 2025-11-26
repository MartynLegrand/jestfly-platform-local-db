import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { 
  Download, FileJson, FileSpreadsheet, Loader2, 
  Database, Filter, Calendar
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JCard from "@/components/ui/JCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const EXPORTABLE_ENTITIES = [
  { name: 'Transaction', label: 'Transactions', icon: '💰' },
  { name: 'AuditLog', label: 'Audit Logs', icon: '🔐' },
  { name: 'Profile', label: 'User Profiles', icon: '👤' },
  { name: 'StoreItem', label: 'Store Items', icon: '🛍️' },
  { name: 'JestToken', label: 'NFTs/Tokens', icon: '✨' },
  { name: 'AirdropCampaign', label: 'Airdrops', icon: '🎁' },
  { name: 'Booking', label: 'Bookings', icon: '📅' },
  { name: 'CommunityPost', label: 'Community Posts', icon: '💬' },
  { name: 'MediaFile', label: 'Media Files', icon: '📁' },
  { name: 'Notification', label: 'Notifications', icon: '🔔' },
  { name: 'FlowExecution', label: 'Flow Executions', icon: '⚡' },
  { name: 'PlannerFlow', label: 'Planner Flows', icon: '📊' },
];

const DataExporter = ({ compact = false }) => {
  const [selectedEntity, setSelectedEntity] = useState('Transaction');
  const [format, setFormat] = useState('json');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [limit, setLimit] = useState(500);
  const [isExporting, setIsExporting] = useState(false);

  const exportData = async () => {
    setIsExporting(true);
    try {
      // Fetch data from the selected entity
      const entity = base44.entities[selectedEntity];
      if (!entity) throw new Error('Entity not found');

      let data = await entity.list('-created_date', limit);

      // Apply date filters if set
      if (dateFrom || dateTo) {
        data = data.filter(item => {
          const date = new Date(item.created_date);
          if (dateFrom && date < new Date(dateFrom)) return false;
          if (dateTo && date > new Date(dateTo)) return false;
          return true;
        });
      }

      // Generate file content
      let content, filename, mimeType;
      
      if (format === 'json') {
        content = JSON.stringify(data, null, 2);
        filename = `${selectedEntity.toLowerCase()}_export_${Date.now()}.json`;
        mimeType = 'application/json';
      } else {
        // CSV format
        if (data.length === 0) {
          throw new Error('No data to export');
        }
        const headers = Object.keys(data[0]);
        const csvRows = [
          headers.join(','),
          ...data.map(row => 
            headers.map(h => {
              const val = row[h];
              if (val === null || val === undefined) return '';
              if (typeof val === 'object') return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
              if (typeof val === 'string' && (val.includes(',') || val.includes('"') || val.includes('\n'))) {
                return `"${val.replace(/"/g, '""')}"`;
              }
              return val;
            }).join(',')
          )
        ];
        content = csvRows.join('\n');
        filename = `${selectedEntity.toLowerCase()}_export_${Date.now()}.csv`;
        mimeType = 'text/csv';
      }

      // Download
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${data.length} records`);
    } catch (err) {
      toast.error('Export failed: ' + err.message);
    }
    setIsExporting(false);
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <Select value={selectedEntity} onValueChange={setSelectedEntity}>
          <SelectTrigger className="w-40 bg-surface border-borderSubtle">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXPORTABLE_ENTITIES.map(e => (
              <SelectItem key={e.name} value={e.name}>
                {e.icon} {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <JButton variant="outline" onClick={exportData} disabled={isExporting}>
          {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        </JButton>
      </div>
    );
  }

  return (
    <JCard className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-primary/20">
          <Database className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-textPrimary">Data Export</h3>
          <p className="text-sm text-textSecondary">Export entity data to JSON or CSV</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Entity Selection */}
        <div>
          <label className="text-sm text-textSecondary mb-2 block">Entity</label>
          <Select value={selectedEntity} onValueChange={setSelectedEntity}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EXPORTABLE_ENTITIES.map(e => (
                <SelectItem key={e.name} value={e.name}>
                  <span className="flex items-center gap-2">
                    <span>{e.icon}</span>
                    <span>{e.label}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Format */}
        <div>
          <label className="text-sm text-textSecondary mb-2 block">Format</label>
          <div className="flex gap-2">
            <button
              onClick={() => setFormat('json')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg border transition-colors ${
                format === 'json' 
                  ? 'bg-primary/20 border-primary text-primary' 
                  : 'bg-surface border-borderSubtle text-textSecondary hover:text-textPrimary'
              }`}
            >
              <FileJson className="h-4 w-4" />
              JSON
            </button>
            <button
              onClick={() => setFormat('csv')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg border transition-colors ${
                format === 'csv' 
                  ? 'bg-primary/20 border-primary text-primary' 
                  : 'bg-surface border-borderSubtle text-textSecondary hover:text-textPrimary'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              CSV
            </button>
          </div>
        </div>

        {/* Date Range */}
        <div>
          <label className="text-sm text-textSecondary mb-2 block flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            From Date
          </label>
          <Input 
            type="date" 
            value={dateFrom} 
            onChange={(e) => setDateFrom(e.target.value)}
            className="bg-surface border-borderSubtle"
          />
        </div>
        <div>
          <label className="text-sm text-textSecondary mb-2 block flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            To Date
          </label>
          <Input 
            type="date" 
            value={dateTo} 
            onChange={(e) => setDateTo(e.target.value)}
            className="bg-surface border-borderSubtle"
          />
        </div>

        {/* Limit */}
        <div className="md:col-span-2">
          <label className="text-sm text-textSecondary mb-2 block flex items-center gap-1">
            <Filter className="h-3 w-3" />
            Max Records
          </label>
          <Select value={String(limit)} onValueChange={(v) => setLimit(Number(v))}>
            <SelectTrigger className="bg-surface border-borderSubtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="100">100 records</SelectItem>
              <SelectItem value="500">500 records</SelectItem>
              <SelectItem value="1000">1,000 records</SelectItem>
              <SelectItem value="5000">5,000 records</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <JButton 
        onClick={exportData} 
        disabled={isExporting}
        className="w-full"
        glow
      >
        {isExporting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Exporting...
          </>
        ) : (
          <>
            <Download className="h-4 w-4 mr-2" />
            Export {selectedEntity}
          </>
        )}
      </JButton>
    </JCard>
  );
};

export default DataExporter;