import type { ProjectIcon } from '@agent-yard/protocol';
import { createLucideIcon, type LucideIcon,
  ArrowLeft, Asterisk, BarChart3, BookOpen, Bookmark, Bot, Box, Braces, Brain,
  BriefcaseBusiness, Cable, Check, ChevronDown, ChevronRight, CircleDollarSign, CircleHelp, Clock3, Dumbbell,
  Earth, File, FileChartColumn, FileImage, FilePenLine, FileSpreadsheet, FileText, FileType, FlaskConical,
  Flower2, Folder, FolderOpen, Folders, Gauge, Globe, GraduationCap, Hand, Heart,
  Images, Info, Lightbulb, Maximize2, MessageCircle, MessageCircleQuestion, Mic, Minimize2,
  Music, Network, Notebook, Paintbrush, Palette,
  Paperclip, PawPrint, PenTool, Pencil, Plane, Plus, Popcorn, Scale, Search,
  Settings, Shapes, Shield, Sprout, Square, SquarePen, Stethoscope, Target, Terminal,
  Undo2, Wifi, Wrench, X
} from 'lucide-react';

// At 16px the panel frames share a 12px by 10px outline. Closed panels
// have an inset indicator, open panels a full-height divider.
function panelIcon(name: string, divider: string) {
  return createLucideIcon(name, [
    ['rect', { x: '3', y: '4', width: '18', height: '16', rx: '3.5', key: 'frame' }],
    ['path', { d: divider, key: 'divider' }],
  ]);
}
const Sidebar = panelIcon('Sidebar', 'M9 4.5v15');
const SidebarClosed = panelIcon('SidebarClosed', 'M7 8v8');
const Dock = panelIcon('Dock', 'M8 16h8');
const Summary = createLucideIcon('Summary', [
  ['circle', { cx: '5', cy: '7', r: '2.75', key: 'first' }],
  ['circle', { cx: '5', cy: '17', r: '2.75', key: 'second' }],
  ['path', { d: 'M12 7h9M12 17h9', key: 'lines' }],
]);
const More = createLucideIcon('More', [
  ['path', { d: 'M5 12h.01M12 12h.01M19 12h.01', strokeWidth: '3.5', key: 'dots' }],
]);
const Command = createLucideIcon('CommandWindow', [
  ['rect', { x: '2.5', y: '3.5', width: '19', height: '17', rx: '3.5', key: 'frame' }],
  ['path', { d: 'm6.5 10 2 2-2 2M12 14h5', key: 'prompt' }],
]);
const ReadFile = createLucideIcon('ReadFile', [
  ['path', { d: 'M12 6Q8 3 2.5 5v14Q8 17 12 20q4-3 9.5-1V5Q16 3 12 6v14', key: 'pages' }],
]);

const Kettlebell = createLucideIcon('Kettlebell', [
  ['path', { d: 'M8 10C4 0 20 0 16 10', key: 'handle' }],
  ['path', { d: 'M6 21a8 8 0 1 1 12 0Z', key: 'weight' }],
]);
const ProgressRing = createLucideIcon('ProgressRing', [
  ['circle', { cx: '12', cy: '12', r: '9', opacity: '.3', key: 'track' }],
  ['path', { d: 'M12 3a9 9 0 0 1 9 9', key: 'arc' }],
]);

export type WorkspaceIconName =
  | 'back' | 'sidebar' | 'sidebarClosed' | 'dock' | 'summary' | 'search' | 'edit' | 'projectOpen' | 'gear' | 'addContext' | 'more' | 'plus' | 'close' | 'closeSmall'
  | 'tabBrowser' | 'tabChat' | 'tabFile' | 'tabTerminal' | 'tabFiles' | 'fileTree' | 'panelExpand' | 'panelCollapse' | 'toolFind' | 'toolImage' | 'toolStop' | 'toolAgent' | 'toolHand' | 'toolMcp' | 'toolSuccess' | 'toolQuestion' | 'asyncQuestion' | 'pencil' | 'microphone' | 'usageGauge' | 'goalRevert' | 'toolRetry' | 'fileWord' | 'fileExcel' | 'filePowerPoint' | 'filePdf' | 'fileText' | 'mentionSkill' | 'mentionPlugin' | 'mentionResource' | 'commandFiles' | 'commandMcp' | 'commandPermissions' | 'commandPlan' | 'commandStatus' | 'commandGoal' | 'mentionSite' | 'templateCreator' | 'project:folder' | 'project:currency-dollar' | 'project:book' | 'project:graduation-cap' | 'project:edit' | 'project:writing' | 'project:function' | 'project:terminal' | 'project:music' | 'project:popcorn' | 'project:customize' | 'project:palette' | 'project:stethoscope' | 'project:health' | 'project:lotus' | 'project:suitcase' | 'project:bar-chart' | 'project:kettlebell' | 'project:dumbbell' | 'project:logs' | 'project:scale' | 'project:desk-globe' | 'project:plane' | 'project:globe' | 'project:wrench' | 'project:paw' | 'project:flask' | 'project:brain' | 'project:heart' | 'project:plant'
  | 'picker:folder' | 'picker:currency-dollar' | 'picker:book' | 'picker:graduation-cap' | 'picker:edit' | 'picker:writing' | 'picker:function' | 'picker:terminal' | 'picker:music' | 'picker:popcorn' | 'picker:customize' | 'picker:palette' | 'picker:stethoscope' | 'picker:health' | 'picker:lotus' | 'picker:suitcase' | 'picker:bar-chart' | 'picker:kettlebell' | 'picker:dumbbell' | 'picker:logs' | 'picker:scale' | 'picker:desk-globe' | 'picker:plane' | 'picker:globe' | 'picker:wrench' | 'picker:paw' | 'picker:flask' | 'picker:brain' | 'picker:heart' | 'picker:plant'
  | 'runningSpinner' | 'toolCommand' | 'toolRead' | 'toolChevron' | 'toolWaiting' | 'messageImage' | 'messageFile' | 'questionChevron';

const project = {
  folder: Folder, 'currency-dollar': CircleDollarSign, book: BookOpen, 'graduation-cap': GraduationCap,
  edit: Pencil, writing: PenTool, function: Braces, terminal: Terminal, music: Music, popcorn: Popcorn,
  customize: Paintbrush, palette: Palette, stethoscope: Stethoscope, health: Asterisk, lotus: Flower2,
  suitcase: BriefcaseBusiness, 'bar-chart': BarChart3, kettlebell: Kettlebell, dumbbell: Dumbbell,
  logs: Notebook, scale: Scale, 'desk-globe': Earth, plane: Plane, globe: Globe, wrench: Wrench,
  paw: PawPrint, flask: FlaskConical, brain: Brain, heart: Heart, plant: Sprout,
} satisfies Record<ProjectIcon, LucideIcon>;

export const workspaceIcons: Record<WorkspaceIconName, LucideIcon> = {
  back: ArrowLeft, sidebar: Sidebar, sidebarClosed: SidebarClosed, dock: Dock, summary: Summary, search: Search, edit: SquarePen, projectOpen: FolderOpen, gear: Settings, addContext: Plus, more: More, plus: Plus, close: X, closeSmall: X,
  tabBrowser: Globe, tabChat: MessageCircle, tabFile: File, tabTerminal: Terminal, tabFiles: Folders, fileTree: Folders, panelExpand: Maximize2, panelCollapse: Minimize2, toolFind: Search, toolImage: Images, toolStop: Square, toolAgent: Bot, toolHand: Hand, toolMcp: Network, toolSuccess: Check, toolQuestion: CircleHelp, asyncQuestion: MessageCircleQuestion, pencil: Pencil, microphone: Mic, usageGauge: Gauge, goalRevert: Undo2, toolRetry: Wifi, fileWord: FilePenLine, fileExcel: FileSpreadsheet, filePowerPoint: FileChartColumn, filePdf: FileType, fileText: FileText, mentionSkill: Box, mentionPlugin: Bookmark, mentionResource: Paperclip, commandFiles: Paperclip, commandMcp: Cable, commandPermissions: Shield, commandPlan: Lightbulb, commandStatus: Info, commandGoal: Target, mentionSite: Globe, templateCreator: Shapes, runningSpinner: ProgressRing, toolCommand: Command, toolRead: ReadFile, toolChevron: ChevronRight, toolWaiting: Clock3, messageImage: FileImage, messageFile: File, questionChevron: ChevronDown,
  ...Object.fromEntries(Object.entries(project).flatMap(([key, Icon]) => [['project:' + key, Icon], ['picker:' + key, Icon]])),
} as Record<WorkspaceIconName, LucideIcon>;
