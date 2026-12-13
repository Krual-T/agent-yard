import type { ProjectIcon } from '@agent-yard/protocol';
import { createLucideIcon, type LucideIcon,
  ArrowLeft, Asterisk, BarChart3, BookOpen, Bookmark, Bot, Box, Braces, Brain,
  BriefcaseBusiness, Cable, Check, ChevronDown, ChevronRight, CircleDollarSign, CircleHelp, Clock3, Dumbbell,
  Earth, File, FileChartColumn, FileImage, FilePenLine, FileSpreadsheet, FileText, FileType, FlaskConical,
  Flower2, Folder, FolderOpen, Folders, Gauge, Globe, GraduationCap, Hand, Heart,
  Images, Info, Lightbulb, ListChecks, Maximize2, MessageCircle, MessageCircleQuestion, Mic, Minimize2,
  MoreHorizontal, Music, Network, Notebook, Paintbrush, Palette, PanelBottom, PanelLeft, PanelLeftDashed,
  Paperclip, PawPrint, PenTool, Pencil, Plane, Plus, Popcorn, Scale, Search,
  Settings, Shapes, Shield, Sprout, Square, SquarePen, Stethoscope, Target, Terminal,
  Undo2, Wifi, Wrench, X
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
  | 'back' | 'sidebar' | 'sidebarClosed' | 'dock' | 'summary' | 'search' | 'edit' | 'projectOpen' | 'gear' | 'addContext' | 'more' | 'plus' | 'close' | 'closeSmall'
  | 'tabBrowser' | 'tabChat' | 'tabFile' | 'tabTerminal' | 'tabFiles' | 'fileTree' | 'panelExpand' | 'panelCollapse' | 'toolFind' | 'toolImage' | 'toolStop' | 'toolAgent' | 'toolHand' | 'toolMcp' | 'toolSuccess' | 'toolQuestion' | 'asyncQuestion' | 'pencil' | 'microphone' | 'usageGauge' | 'goalRevert' | 'toolRetry' | 'fileWord' | 'fileExcel' | 'filePowerPoint' | 'filePdf' | 'fileText' | 'mentionSkill' | 'mentionPlugin' | 'mentionResource' | 'commandFiles' | 'commandMcp' | 'commandPermissions' | 'commandPlan' | 'commandStatus' | 'commandGoal' | 'mentionSite' | 'templateCreator' | 'project:folder' | 'project:currency-dollar' | 'project:book' | 'project:graduation-cap' | 'project:edit' | 'project:writing' | 'project:function' | 'project:terminal' | 'project:music' | 'project:popcorn' | 'project:customize' | 'project:palette' | 'project:stethoscope' | 'project:health' | 'project:lotus' | 'project:suitcase' | 'project:bar-chart' | 'project:kettlebell' | 'project:dumbbell' | 'project:logs' | 'project:scale' | 'project:desk-globe' | 'project:plane' | 'project:globe' | 'project:wrench' | 'project:paw' | 'project:flask' | 'project:brain' | 'project:heart' | 'project:plant'
  | 'picker:folder' | 'picker:currency-dollar' | 'picker:book' | 'picker:graduation-cap' | 'picker:edit' | 'picker:writing' | 'picker:function' | 'picker:terminal' | 'picker:music' | 'picker:popcorn' | 'picker:customize' | 'picker:palette' | 'picker:stethoscope' | 'picker:health' | 'picker:lotus' | 'picker:suitcase' | 'picker:bar-chart' | 'picker:kettlebell' | 'picker:dumbbell' | 'picker:logs' | 'picker:scale' | 'picker:desk-globe' | 'picker:plane' | 'picker:globe' | 'picker:wrench' | 'picker:paw' | 'picker:flask' | 'picker:brain' | 'picker:heart' | 'picker:plant'
  | 'runningSpinner' | 'toolRead' | 'toolChevron' | 'toolWaiting' | 'messageImage' | 'messageFile' | 'questionChevron';

const project = {
  folder: Folder, 'currency-dollar': CircleDollarSign, book: BookOpen, 'graduation-cap': GraduationCap,
  edit: Pencil, writing: PenTool, function: Braces, terminal: Terminal, music: Music, popcorn: Popcorn,
  customize: Paintbrush, palette: Palette, stethoscope: Stethoscope, health: Asterisk, lotus: Flower2,
  suitcase: BriefcaseBusiness, 'bar-chart': BarChart3, kettlebell: Kettlebell, dumbbell: Dumbbell,
  logs: Notebook, scale: Scale, 'desk-globe': Earth, plane: Plane, globe: Globe, wrench: Wrench,
  paw: PawPrint, flask: FlaskConical, brain: Brain, heart: Heart, plant: Sprout,
} satisfies Record<ProjectIcon, LucideIcon>;

export const workspaceIcons: Record<WorkspaceIconName, LucideIcon> = {
  back: ArrowLeft, sidebar: PanelLeft, sidebarClosed: PanelLeftDashed, dock: PanelBottom, summary: ListChecks, search: Search, edit: SquarePen, projectOpen: FolderOpen, gear: Settings, addContext: Plus, more: MoreHorizontal, plus: Plus, close: X, closeSmall: X,
  tabBrowser: Globe, tabChat: MessageCircle, tabFile: File, tabTerminal: Terminal, tabFiles: Folders, fileTree: Folders, panelExpand: Maximize2, panelCollapse: Minimize2, toolFind: Search, toolImage: Images, toolStop: Square, toolAgent: Bot, toolHand: Hand, toolMcp: Network, toolSuccess: Check, toolQuestion: CircleHelp, asyncQuestion: MessageCircleQuestion, pencil: Pencil, microphone: Mic, usageGauge: Gauge, goalRevert: Undo2, toolRetry: Wifi, fileWord: FilePenLine, fileExcel: FileSpreadsheet, filePowerPoint: FileChartColumn, filePdf: FileType, fileText: FileText, mentionSkill: Box, mentionPlugin: Bookmark, mentionResource: Paperclip, commandFiles: Paperclip, commandMcp: Cable, commandPermissions: Shield, commandPlan: Lightbulb, commandStatus: Info, commandGoal: Target, mentionSite: Globe, templateCreator: Shapes, runningSpinner: ProgressRing, toolRead: BookOpen, toolChevron: ChevronRight, toolWaiting: Clock3, messageImage: FileImage, messageFile: File, questionChevron: ChevronDown,
  ...Object.fromEntries(Object.entries(project).flatMap(([key, Icon]) => [['project:' + key, Icon], ['picker:' + key, Icon]])),
} as Record<WorkspaceIconName, LucideIcon>;
