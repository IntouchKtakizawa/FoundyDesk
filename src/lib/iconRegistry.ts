import {
  Activity, AlarmClock, Aperture, Archive, AtSign, Bell, Bike, Blend, Blocks, BookOpen, BookMarked,
  Bookmark, Boxes, Braces, Briefcase, Bug, Calculator, Calendar, CalendarClock, CalendarDays, Camera, Car,
  ChefHat, Cherry, CircuitBoard, Clapperboard, ClipboardCheck, ClipboardList, Clock, Clock3, Cloud, CloudRain,
  CloudSun, Code2, Coffee, Command, Compass, Component, Cookie, Cpu, Crop, Database, Dices, Dog, Download,
  Dribbble, Dumbbell, Feather, Figma, FileCode2, FileText, Film, Flag, Flame, FlaskConical, Flower2, Folder,
  FolderOpen, Framer, Gamepad2, Gauge, Gem, Gift, Github, GitBranch, Gitlab, Globe, GraduationCap,
  Grid3X3, Hammer, HardDrive, Hash, Headphones, Heart, HeartPulse, Home, Hourglass, Image as ImageIcon, Inbox, Instagram,
  Keyboard, Lamp, Languages, Laptop, Layers, Layers3, Leaf, Library, Lightbulb, Link2, Linkedin, ListChecks,
  ListTodo, Mail, Map as MapIcon, MapPin, MessageCircle, MessageSquare, Mic, Microscope, Monitor, Moon, Mountain, MousePointer2, Music,
  Music2, Newspaper, Notebook, NotebookPen, Package, PaintBucket, Paintbrush, Palette, PartyPopper, Pencil, PenLine,
  PenTool, Phone, PiggyBank, Pill, Pipette, Pizza, Plane, Play, Puzzle, Radio, Rocket, Rss, Scissors, School, Search, Send, Server,
  Settings, Shapes, Share2, Shirt, ShoppingCart, Smile, Smartphone, Snowflake, Sparkles, Star, StickyNote, Sun,
  SwatchBook, Tablet, Tag, Target, Terminal, Timer, TreePine, Trophy, Tv, Twitch, Twitter, Type, Umbrella, Upload,
  User, UserRound, Users, Utensils, Video, Wallet, Wand2, Watch, Waves, Wifi, Wind, Workflow, Wrench, Youtube, Zap,
  type LucideIcon,
} from 'lucide-react';

export type IconCategory = 'Essentials' | 'Study & work' | 'Development' | 'Social & media' | 'Creative' | 'Life';

export interface IconDefinition {
  name: string;
  Icon: LucideIcon;
  category: IconCategory;
  keywords: string;
}

function icon(name: string, component: LucideIcon, category: IconCategory, keywords = ''): IconDefinition {
  return { name, Icon: component, category, keywords };
}

export const ICON_CATEGORIES: IconCategory[] = [
  'Essentials',
  'Study & work',
  'Development',
  'Social & media',
  'Creative',
  'Life',
];

export const ICON_LIBRARY: IconDefinition[] = [
  // Essentials
  icon('Home', Home, 'Essentials', 'house start'),
  icon('Star', Star, 'Essentials', 'favourite favorite'),
  icon('Heart', Heart, 'Essentials', 'love like'),
  icon('Search', Search, 'Essentials', 'find magnifier'),
  icon('Globe', Globe, 'Essentials', 'web internet website'),
  icon('Link2', Link2, 'Essentials', 'url chain hyperlink'),
  icon('Bookmark', Bookmark, 'Essentials', 'save'),
  icon('Clock', Clock, 'Essentials', 'time'),
  icon('CalendarDays', CalendarDays, 'Essentials', 'date schedule'),
  icon('Mail', Mail, 'Essentials', 'email gmail inbox'),
  icon('Bell', Bell, 'Essentials', 'notification alert'),
  icon('Settings', Settings, 'Essentials', 'gear preferences'),
  icon('User', User, 'Essentials', 'person account profile'),
  icon('Folder', Folder, 'Essentials', 'directory'),
  icon('FileText', FileText, 'Essentials', 'document note'),
  icon('Image', ImageIcon, 'Essentials', 'photo picture'),
  icon('Camera', Camera, 'Essentials', 'photo'),
  icon('Music', Music, 'Essentials', 'song audio'),
  icon('Video', Video, 'Essentials', 'film call'),
  icon('MapPin', MapPin, 'Essentials', 'location place'),
  icon('ShoppingCart', ShoppingCart, 'Essentials', 'shop store'),
  icon('Wallet', Wallet, 'Essentials', 'money pay'),
  icon('Gift', Gift, 'Essentials', 'present'),
  icon('Coffee', Coffee, 'Essentials', 'cafe break'),
  icon('BookOpen', BookOpen, 'Essentials', 'read book'),
  icon('Briefcase', Briefcase, 'Essentials', 'work job'),
  icon('Lightbulb', Lightbulb, 'Essentials', 'idea'),
  icon('Target', Target, 'Essentials', 'goal aim'),
  icon('Rocket', Rocket, 'Essentials', 'launch startup'),
  icon('Sparkles', Sparkles, 'Essentials', 'magic new ai'),
  icon('Zap', Zap, 'Essentials', 'fast bolt'),
  icon('Trophy', Trophy, 'Essentials', 'win award'),
  icon('Flag', Flag, 'Essentials', 'goal report'),
  icon('Tag', Tag, 'Essentials', 'label'),
  icon('Inbox', Inbox, 'Essentials', 'mail tray'),
  icon('Send', Send, 'Essentials', 'message submit'),
  icon('Share2', Share2, 'Essentials', 'share network'),
  icon('Download', Download, 'Essentials', 'save import'),
  icon('Upload', Upload, 'Essentials', 'export cloud'),
  icon('Cloud', Cloud, 'Essentials', 'sync online'),
  icon('Wifi', Wifi, 'Essentials', 'network internet'),
  icon('Gem', Gem, 'Essentials', 'premium diamond'),
  icon('Phone', Phone, 'Essentials', 'call mobile'),

  // Study & work
  icon('GraduationCap', GraduationCap, 'Study & work', 'school academy learn university'),
  icon('School', School, 'Study & work', 'education campus'),
  icon('ClipboardList', ClipboardList, 'Study & work', 'tasks todo checklist'),
  icon('ClipboardCheck', ClipboardCheck, 'Study & work', 'done complete tasks'),
  icon('ListTodo', ListTodo, 'Study & work', 'tasks todo checklist'),
  icon('ListChecks', ListChecks, 'Study & work', 'tasks checklist'),
  icon('NotebookPen', NotebookPen, 'Study & work', 'journal notes write'),
  icon('Notebook', Notebook, 'Study & work', 'journal notes'),
  icon('StickyNote', StickyNote, 'Study & work', 'note memo'),
  icon('Calendar', Calendar, 'Study & work', 'schedule date'),
  icon('CalendarClock', CalendarClock, 'Study & work', 'schedule meeting'),
  icon('Clock3', Clock3, 'Study & work', 'time watch'),
  icon('Timer', Timer, 'Study & work', 'countdown stopwatch'),
  icon('Hourglass', Hourglass, 'Study & work', 'time waiting'),
  icon('AlarmClock', AlarmClock, 'Study & work', 'wake alarm'),
  icon('Library', Library, 'Study & work', 'books research'),
  icon('BookMarked', BookMarked, 'Study & work', 'reading saved'),
  icon('Calculator', Calculator, 'Study & work', 'math'),
  icon('Languages', Languages, 'Study & work', 'translate language'),
  icon('Microscope', Microscope, 'Study & work', 'science biology'),
  icon('FlaskConical', FlaskConical, 'Study & work', 'science chemistry'),
  icon('Compass', Compass, 'Study & work', 'explore navigate'),
  icon('Map', MapIcon, 'Study & work', 'travel atlas'),
  icon('Newspaper', Newspaper, 'Study & work', 'news article'),
  icon('FolderOpen', FolderOpen, 'Study & work', 'files open'),
  icon('Archive', Archive, 'Study & work', 'storage box'),
  icon('PenLine', PenLine, 'Study & work', 'write sign'),
  icon('Feather', Feather, 'Study & work', 'write light'),
  icon('Layers3', Layers3, 'Study & work', 'stack collection'),
  icon('Workflow', Workflow, 'Study & work', 'process flow'),

  // Development
  icon('Github', Github, 'Development', 'code git repository'),
  icon('Gitlab', Gitlab, 'Development', 'code git repository'),
  icon('GitBranch', GitBranch, 'Development', 'git version'),
  icon('Code2', Code2, 'Development', 'developer programming'),
  icon('Terminal', Terminal, 'Development', 'shell command cli'),
  icon('Braces', Braces, 'Development', 'code json'),
  icon('FileCode2', FileCode2, 'Development', 'source code file'),
  icon('Database', Database, 'Development', 'sql data'),
  icon('Server', Server, 'Development', 'host backend'),
  icon('Cpu', Cpu, 'Development', 'chip hardware'),
  icon('HardDrive', HardDrive, 'Development', 'disk storage'),
  icon('CircuitBoard', CircuitBoard, 'Development', 'hardware electronics'),
  icon('Bug', Bug, 'Development', 'debug issue'),
  icon('Wrench', Wrench, 'Development', 'tools fix'),
  icon('Hammer', Hammer, 'Development', 'build tools'),
  icon('Package', Package, 'Development', 'npm dependency'),
  icon('Boxes', Boxes, 'Development', 'packages containers'),
  icon('Blocks', Blocks, 'Development', 'modules building'),
  icon('Component', Component, 'Development', 'ui react'),
  icon('Layers', Layers, 'Development', 'stack levels'),
  icon('Gauge', Gauge, 'Development', 'performance speed'),
  icon('Activity', Activity, 'Development', 'monitor pulse'),
  icon('Monitor', Monitor, 'Development', 'desktop screen'),
  icon('Laptop', Laptop, 'Development', 'computer notebook'),
  icon('Smartphone', Smartphone, 'Development', 'mobile phone'),
  icon('Tablet', Tablet, 'Development', 'device'),
  icon('Keyboard', Keyboard, 'Development', 'shortcut keys'),
  icon('MousePointer2', MousePointer2, 'Development', 'cursor click'),
  icon('Command', Command, 'Development', 'palette shortcut'),
  icon('Grid3X3', Grid3X3, 'Development', 'grid apps'),

  // Social & media
  icon('Instagram', Instagram, 'Social & media', 'social photos'),
  icon('Youtube', Youtube, 'Social & media', 'video watch'),
  icon('Twitter', Twitter, 'Social & media', 'x social'),
  icon('Linkedin', Linkedin, 'Social & media', 'work network'),
  icon('Twitch', Twitch, 'Social & media', 'stream live'),
  icon('MessageCircle', MessageCircle, 'Social & media', 'chat whatsapp'),
  icon('MessageSquare', MessageSquare, 'Social & media', 'chat discord comment'),
  icon('Users', Users, 'Social & media', 'community friends team'),
  icon('UserRound', UserRound, 'Social & media', 'profile person'),
  icon('AtSign', AtSign, 'Social & media', 'mention email'),
  icon('Hash', Hash, 'Social & media', 'channel tag'),
  icon('Rss', Rss, 'Social & media', 'feed subscribe'),
  icon('Mic', Mic, 'Social & media', 'podcast voice'),
  icon('Headphones', Headphones, 'Social & media', 'listen audio'),
  icon('Music2', Music2, 'Social & media', 'spotify songs'),
  icon('Radio', Radio, 'Social & media', 'live stream'),
  icon('Tv', Tv, 'Social & media', 'television watch'),
  icon('Film', Film, 'Social & media', 'movie cinema'),
  icon('Clapperboard', Clapperboard, 'Social & media', 'video studio film'),
  icon('Play', Play, 'Social & media', 'start video'),
  icon('Gamepad2', Gamepad2, 'Social & media', 'games gaming'),
  icon('Dices', Dices, 'Social & media', 'random game'),
  icon('Puzzle', Puzzle, 'Social & media', 'game piece'),

  // Creative
  icon('Palette', Palette, 'Creative', 'design colour art'),
  icon('Paintbrush', Paintbrush, 'Creative', 'art paint'),
  icon('PaintBucket', PaintBucket, 'Creative', 'fill colour'),
  icon('PenTool', PenTool, 'Creative', 'design vector'),
  icon('Pencil', Pencil, 'Creative', 'edit write'),
  icon('Figma', Figma, 'Creative', 'design ui'),
  icon('Dribbble', Dribbble, 'Creative', 'design inspiration'),
  icon('Framer', Framer, 'Creative', 'design prototype'),
  icon('Aperture', Aperture, 'Creative', 'photo lens'),
  icon('Blend', Blend, 'Creative', 'colour mix'),
  icon('Pipette', Pipette, 'Creative', 'colour pick'),
  icon('SwatchBook', SwatchBook, 'Creative', 'colour palette'),
  icon('Shapes', Shapes, 'Creative', 'design geometry'),
  icon('Type', Type, 'Creative', 'font text'),
  icon('Scissors', Scissors, 'Creative', 'cut clip'),
  icon('Crop', Crop, 'Creative', 'image trim'),
  icon('Wand2', Wand2, 'Creative', 'magic effects'),

  // Life
  icon('Sun', Sun, 'Life', 'weather day bright'),
  icon('Moon', Moon, 'Life', 'night dark'),
  icon('CloudSun', CloudSun, 'Life', 'weather partly'),
  icon('CloudRain', CloudRain, 'Life', 'weather rain'),
  icon('Umbrella', Umbrella, 'Life', 'rain protection'),
  icon('Wind', Wind, 'Life', 'weather breeze'),
  icon('Flame', Flame, 'Life', 'fire streak hot'),
  icon('Leaf', Leaf, 'Life', 'nature eco'),
  icon('TreePine', TreePine, 'Life', 'nature forest'),
  icon('Mountain', Mountain, 'Life', 'outdoors hike'),
  icon('Waves', Waves, 'Life', 'sea water'),
  icon('Snowflake', Snowflake, 'Life', 'winter cold'),
  icon('Dumbbell', Dumbbell, 'Life', 'fitness gym'),
  icon('Bike', Bike, 'Life', 'cycling sport'),
  icon('HeartPulse', HeartPulse, 'Life', 'health fitness'),
  icon('Pill', Pill, 'Life', 'medicine health'),
  icon('Smile', Smile, 'Life', 'happy mood'),
  icon('PartyPopper', PartyPopper, 'Life', 'celebrate party'),
  icon('Utensils', Utensils, 'Life', 'food eat restaurant'),
  icon('Pizza', Pizza, 'Life', 'food'),
  icon('Cherry', Cherry, 'Life', 'fruit food'),
  icon('Cookie', Cookie, 'Life', 'snack'),
  icon('ChefHat', ChefHat, 'Life', 'cook recipe'),
  icon('Plane', Plane, 'Life', 'travel flight'),
  icon('Car', Car, 'Life', 'drive travel'),
  icon('Home', Home, 'Life', 'house'),
  icon('Dog', Dog, 'Life', 'pet'),
  icon('Flower2', Flower2, 'Life', 'garden nature'),
  icon('Shirt', Shirt, 'Life', 'fashion clothes'),
  icon('Watch', Watch, 'Life', 'time accessory'),
  icon('Lamp', Lamp, 'Life', 'light desk'),
  icon('PiggyBank', PiggyBank, 'Life', 'savings money'),
].filter((entry, index, list) => list.findIndex((item) => item.name === entry.name) === index);

const ICONS_BY_NAME = new Map(ICON_LIBRARY.map((entry) => [entry.name, entry]));

export function getIconDefinition(name: string): IconDefinition | undefined {
  return ICONS_BY_NAME.get(name);
}

export function humanizeIconName(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d)/g, '$1 $2')
    .replace(/\bPen Tool\b/, 'Pen Tool');
}

export function searchIcons(query: string, category: IconCategory | 'All' = 'All'): IconDefinition[] {
  const q = query.trim().toLowerCase();
  return ICON_LIBRARY.filter((entry) => {
    if (category !== 'All' && entry.category !== category) return false;
    if (!q) return true;
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.keywords.includes(q) ||
      humanizeIconName(entry.name).toLowerCase().includes(q)
    );
  });
}
