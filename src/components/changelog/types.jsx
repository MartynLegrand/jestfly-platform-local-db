// Changelog Types and Constants

export const DEV_SCOPES = {
  FRONTEND: 'FRONTEND',
  BACKEND: 'BACKEND',
  DB: 'DB',
};

export const USER_REGIONS = {
  HEADER: 'HEADER',
  SIDEBAR: 'SIDEBAR',
  MAIN: 'MAIN',
  MODAL: 'MODAL',
};

export const ROADMAP_STATUS = {
  DONE: 'done',
  IN_PROGRESS: 'in_progress',
  PLANNED: 'planned',
  BACKLOG: 'backlog',
};

export const VIEW_MODES = {
  DEV: 'DEV',
  USER: 'USER',
  BOTH: 'BOTH',
};

export const TAG_COLORS = {
  Frontend: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  Backend: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  DB: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  Database: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  UX: 'bg-pink-500/10 text-pink-400 border-pink-500/30',
  API: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  Security: 'bg-red-500/10 text-red-400 border-red-500/30',
  Infrastructure: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
};

export const STATUS_CONFIG = {
  done: { 
    label: "Done", 
    color: "text-emerald-400", 
    bg: "bg-emerald-500/10", 
    border: "border-emerald-500/30",
    description: "Features e milestones já entregues."
  },
  in_progress: { 
    label: "In Progress", 
    color: "text-blue-400", 
    bg: "bg-blue-500/10", 
    border: "border-blue-500/30",
    description: "O que estamos construindo neste momento."
  },
  planned: { 
    label: "Planned", 
    color: "text-amber-400", 
    bg: "bg-amber-500/10", 
    border: "border-amber-500/30",
    description: "Ideias e backlog que ainda vamos fazer."
  },
  backlog: { 
    label: "Backlog", 
    color: "text-textSecondary", 
    bg: "bg-surface", 
    border: "border-borderSubtle",
    description: "Items para consideração futura."
  },
};