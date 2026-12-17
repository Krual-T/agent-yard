import type { ProjectIcon } from '@agent-yard/protocol';
import { createLucideIcon, type LucideIcon,
  Asterisk, BarChart3, BookOpen, Bookmark, Box, Braces, Brain,
  BriefcaseBusiness, Cable, CircleDollarSign, Dumbbell,
  Earth, File, FileChartColumn, FileImage, FilePenLine, FileSpreadsheet, FileText, FileType, FlaskConical,
  Flower2, Folder, Folders, Gauge, Globe, GraduationCap, Heart,
  Info, Lightbulb, Maximize2, MessageCircle, Mic, Minimize2,
  Music, Notebook, Paintbrush, Palette,
  Paperclip, PawPrint, PenTool, Pencil, Plane, Plus, Popcorn, Scale, Search,
  Settings, Shapes, Shield, Sprout, SquarePen, Stethoscope, Target, Terminal,
  Undo2, Wrench, X
} from 'lucide-react';

const Kettlebell = createLucideIcon('Kettlebell', [
  ['path', { d: 'M8 10C4 0 20 0 16 10', key: 'handle' }],
  ['path', { d: 'M6 21a8 8 0 1 1 12 0Z', key: 'weight' }],
]);
const ProgressRing = createLucideIcon('ProgressRing', [
  ['circle', { cx: '12', cy: '12', r: '9', opacity: '.3', key: 'track' }],
  ['path', { d: 'M12 3a9 9 0 0 1 9 9', key: 'arc' }],
]);

export type WorkspaceIconName =
  | 'projectAdd' | 'projectChat' | 'pin' | 'unpin' | 'archive' | 'back' | 'sidebar' | 'sidebarClosed' | 'dock' | 'summary' | 'search' | 'edit' | 'projectOpen' | 'gear' | 'addContext' | 'more' | 'plus' | 'close' | 'closeSmall'
  | 'tabBrowser' | 'tabChat' | 'tabFile' | 'tabTerminal' | 'tabFiles' | 'fileTree' | 'panelExpand' | 'panelCollapse' | 'toolFind' | 'toolImage' | 'toolStop' | 'toolAgent' | 'toolHand' | 'toolMcp' | 'toolSuccess' | 'toolQuestion' | 'asyncQuestion' | 'pencil' | 'microphone' | 'usageGauge' | 'goalRevert' | 'toolRetry' | 'fileWord' | 'fileExcel' | 'filePowerPoint' | 'filePdf' | 'fileText' | 'mentionSkill' | 'mentionPlugin' | 'mentionResource' | 'commandFiles' | 'commandMcp' | 'commandPermissions' | 'commandPlan' | 'commandStatus' | 'commandGoal' | 'mentionSite' | 'templateCreator' | 'project:folder' | 'project:currency-dollar' | 'project:book' | 'project:graduation-cap' | 'project:edit' | 'project:writing' | 'project:function' | 'project:terminal' | 'project:music' | 'project:popcorn' | 'project:customize' | 'project:palette' | 'project:stethoscope' | 'project:health' | 'project:lotus' | 'project:suitcase' | 'project:bar-chart' | 'project:kettlebell' | 'project:dumbbell' | 'project:logs' | 'project:scale' | 'project:desk-globe' | 'project:plane' | 'project:globe' | 'project:wrench' | 'project:paw' | 'project:flask' | 'project:brain' | 'project:heart' | 'project:plant'
  | 'picker:folder' | 'picker:currency-dollar' | 'picker:book' | 'picker:graduation-cap' | 'picker:edit' | 'picker:writing' | 'picker:function' | 'picker:terminal' | 'picker:music' | 'picker:popcorn' | 'picker:customize' | 'picker:palette' | 'picker:stethoscope' | 'picker:health' | 'picker:lotus' | 'picker:suitcase' | 'picker:bar-chart' | 'picker:kettlebell' | 'picker:dumbbell' | 'picker:logs' | 'picker:scale' | 'picker:desk-globe' | 'picker:plane' | 'picker:globe' | 'picker:wrench' | 'picker:paw' | 'picker:flask' | 'picker:brain' | 'picker:heart' | 'picker:plant'
  | 'pinnedChat' | 'runningSpinner' | 'toolCommand' | 'toolRead' | 'toolChevron' | 'toolWaiting' | 'messageImage' | 'messageFile' | 'questionChevron' | 'contextCompaction' | 'toolComputer' | 'toolBrowser';

const project = {
  folder: Folder, 'currency-dollar': CircleDollarSign, book: BookOpen, 'graduation-cap': GraduationCap,
  edit: Pencil, writing: PenTool, function: Braces, terminal: Terminal, music: Music, popcorn: Popcorn,
  customize: Paintbrush, palette: Palette, stethoscope: Stethoscope, health: Asterisk, lotus: Flower2,
  suitcase: BriefcaseBusiness, 'bar-chart': BarChart3, kettlebell: Kettlebell, dumbbell: Dumbbell,
  logs: Notebook, scale: Scale, 'desk-globe': Earth, plane: Plane, globe: Globe, wrench: Wrench,
  paw: PawPrint, flask: FlaskConical, brain: Brain, heart: Heart, plant: Sprout,
} satisfies Record<ProjectIcon, LucideIcon>;

export const workspaceIcons = {
  search: Search, edit: SquarePen, gear: Settings, addContext: Plus, plus: Plus, close: X, closeSmall: X,
  tabChat: MessageCircle, tabFile: File, tabFiles: Folders, fileTree: Folders, panelExpand: Maximize2, panelCollapse: Minimize2, microphone: Mic, usageGauge: Gauge, goalRevert: Undo2, fileWord: FilePenLine, fileExcel: FileSpreadsheet, filePowerPoint: FileChartColumn, filePdf: FileType, fileText: FileText, mentionSkill: Box, mentionPlugin: Bookmark, mentionResource: Paperclip, commandFiles: Paperclip, commandMcp: Cable, commandPermissions: Shield, commandPlan: Lightbulb, commandStatus: Info, commandGoal: Target, mentionSite: Globe, templateCreator: Shapes, runningSpinner: ProgressRing, messageImage: FileImage, messageFile: File,
  ...Object.fromEntries(Object.entries(project).flatMap(([key, Icon]) => [['project:' + key, Icon], ['picker:' + key, Icon]])),
} as Record<Exclude<WorkspaceIconName, keyof typeof import("./activity-icons.tsx").activityIcons>, LucideIcon>;
