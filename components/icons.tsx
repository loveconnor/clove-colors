import type { ComponentType, SVGProps } from "react";
import {
  AppWindow,
  ArrowRight,
  ChevronDown,
  Globe,
  Grid2x2,
  LayoutDashboard,
  Moon,
  Sun,
  FileCode,
  FileImage,
  ArrowUpRight,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Ellipsis,
  Keyboard,
  Library,
  Lock,
  LockOpen,
  Minus,
  Plus,
  Redo2,
  Bookmark,
  Shuffle,
  SlidersHorizontal,
  Search,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  TriangleAlert,
  Undo2,
  User,
  X,
} from "honestui/icons";

type IconProps = Omit<SVGProps<SVGSVGElement>, "strokeWidth" | "ref"> & { size?: number; strokeWidth?: number };

// HonestUI icons draw at a 1px stroke and are exposed to assistive tech by
// default. Interface symbols here sit beside visible or aria labels, so they
// are hidden and drawn at the weight that matches 13–14px control text.
function interfaceIcon(Icon: ComponentType<IconProps>) {
  function InterfaceIcon(props: IconProps) {
    return <Icon aria-hidden="true" focusable="false" strokeWidth={1.6} {...props} />;
  }
  InterfaceIcon.displayName = `InterfaceIcon(${Icon.displayName ?? "Icon"})`;
  return InterfaceIcon;
}

export const templateIcons = {
  all: interfaceIcon(Grid2x2),
  website: interfaceIcon(Globe),
  dashboard: interfaceIcon(LayoutDashboard),
  app: interfaceIcon(AppWindow),
};
export const SunIcon = interfaceIcon(Sun);
export const MoonIcon = interfaceIcon(Moon);
export const ChevronDownIcon = interfaceIcon(ChevronDown);
export const FileCodeIcon = interfaceIcon(FileCode);
export const FileImageIcon = interfaceIcon(FileImage);
export const AlertIcon = interfaceIcon(TriangleAlert);
export const ArrowLeftIcon = interfaceIcon(ChevronLeft);
export const ArrowRightIcon = interfaceIcon(ChevronRight);
export const ArrowUpRightIcon = interfaceIcon(ArrowUpRight);
export const BellIcon = interfaceIcon(Bell);
export const CheckIcon = interfaceIcon(Check);
export const CopyIcon = interfaceIcon(Copy);
export const DownloadIcon = interfaceIcon(Download);
export const ForwardIcon = interfaceIcon(ArrowRight);
export const KeyboardIcon = interfaceIcon(Keyboard);
export const LibraryIcon = interfaceIcon(Library);
export const LockIcon = interfaceIcon(Lock);
export const MoreIcon = interfaceIcon(Ellipsis);
export const MinusIcon = interfaceIcon(Minus);
export const PlusIcon = interfaceIcon(Plus);
export const RedoIcon = interfaceIcon(Redo2);
export const RemoveIcon = interfaceIcon(X);
export const SaveIcon = interfaceIcon(Bookmark);
export const ShuffleIcon = interfaceIcon(Shuffle);
export const FiltersIcon = interfaceIcon(SlidersHorizontal);
export const SearchIcon = interfaceIcon(Search);
export const SettingsIcon = interfaceIcon(Settings);
export const ShieldIcon = interfaceIcon(Shield);
export const SparkIcon = interfaceIcon(Sparkles);
export const TrashIcon = interfaceIcon(Trash2);
export const UndoIcon = interfaceIcon(Undo2);
export const UnlockIcon = interfaceIcon(LockOpen);
export const UserIcon = interfaceIcon(User);
