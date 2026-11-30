/* Satu titik import design system Collection App. CSS token & global diimport sekali di main.tsx. */

// Layout
export { AppShell, ThemeToggle, type AppShellProps, type NavItem, type OrgInfo } from './components/AppShell/AppShell'
export { Card, type CardProps } from './components/Card/Card'
export { Greeting, PageHeader, type GreetingProps, type PageHeaderProps } from './components/Greeting/Greeting'
export { Breadcrumb, type BreadcrumbItem, type BreadcrumbProps } from './components/Breadcrumb/Breadcrumb'
export { Tabs, type TabItem, type TabsProps } from './components/Tabs/Tabs'

// Aksi
export { Button, IconButton, type ButtonProps, type IconButtonProps } from './components/Button/Button'

// Form & input
export { TextField, FieldFrame, type TextFieldProps } from './components/TextField/TextField'
export { TextArea, type TextAreaProps } from './components/TextArea/TextArea'
export { PasswordField, type PasswordFieldProps } from './components/PasswordField/PasswordField'
export { Select, type SelectOption, type SelectProps } from './components/Select/Select'
export { Combobox, type ComboboxOption, type ComboboxProps } from './components/Combobox/Combobox'
export { Checkbox, type CheckboxProps } from './components/Checkbox/Checkbox'
export { Switch, type SwitchProps } from './components/Switch/Switch'
export { DatePicker, type DatePickerProps } from './components/DatePicker/DatePicker'
export { Calendar, type CalendarProps } from './components/DatePicker/Calendar'

// Filter
export { SearchInput, type SearchInputProps } from './components/SearchInput/SearchInput'
export { FilterChip, type FilterChipProps } from './components/FilterChip/FilterChip'
export {
  FilterPopover,
  summarizeFilter,
  type FilterOption,
  type FilterPopoverProps,
} from './components/FilterPopover/FilterPopover'
export {
  DateRange,
  DEFAULT_PRESETS,
  type DateRangePreset,
  type DateRangeProps,
  type DateRangeValue,
} from './components/DateRange/DateRange'
export {
  SegmentedControl,
  type SegmentedControlProps,
  type SegmentedOption,
} from './components/SegmentedControl/SegmentedControl'

// Tabel
export { DataTable, CellMain, type DataTableColumn, type DataTableProps } from './components/DataTable/DataTable'
export { Pagination, type PaginationProps } from './components/Pagination/Pagination'
export { BulkActionBar, type BulkActionBarProps } from './components/BulkActionBar/BulkActionBar'
export { Menu, type MenuItem, type MenuProps } from './components/Menu/Menu'

// Feedback
export { Alert, type AlertProps, type FeedbackTone } from './components/Alert/Alert'
export { Toast, Toaster, toast, useToast, type ToastProps } from './components/Toast/Toast'
export { EmptyState, type EmptyStateProps } from './components/EmptyState/EmptyState'
export { Skeleton, type SkeletonProps } from './components/Skeleton/Skeleton'
export { Tooltip, type TooltipProps } from './components/Tooltip/Tooltip'

// Overlay
export { Modal, type ModalProps } from './components/Modal/Modal'
export { Drawer, DetailList, type DrawerProps } from './components/Drawer/Drawer'
export { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './components/Popover/Popover'

// Status & data
export {
  StatusBadge,
  STATUS_MAP,
  statusInfo,
  type StatusBadgeProps,
  type StatusCode,
  type Tone,
} from './components/StatusBadge/StatusBadge'
export { KolBadge, KOL_LABELS, type KolBadgeProps } from './components/KolBadge/KolBadge'
export { Money, type MoneyProps } from './components/Money/Money'
export { MaskedValue, type MaskedValueProps } from './components/MaskedValue/MaskedValue'
export { DataFreshness, type DataFreshnessProps } from './components/DataFreshness/DataFreshness'
export { Avatar, AvatarStack, type AvatarStackProps } from './components/AvatarStack/AvatarStack'

// Dashboard
export { KpiTile, KpiRow, type KpiColor, type KpiIcon, type KpiTileProps } from './components/KpiTile/KpiTile'
export { CashPosition, cashSegments, type CashPositionProps } from './components/CashPosition/CashPosition'
export { ProgressBar, type ProgressBarProps } from './components/ProgressBar/ProgressBar'
export { BarTrendChart, type BarTrendChartProps, type ChartSeries } from './components/Chart/BarTrendChart'

// Ikon & util
export { Icon, iconNames, type IconName, type IconProps } from './icons/Icon'
export { cx } from './lib/cx'
export {
  formatDate,
  formatDateLong,
  formatDayMonth,
  formatNumber,
  formatPercent,
  formatRupiah,
  formatRupiahShort,
  formatTime,
  initials,
  maskValue,
  parseIsoDate,
  toIsoDate,
  type MaskKind,
} from './lib/format'
export { nextSort, pageList, selectionState, toggleAll, toggleOne, type RowId, type SortDir, type SortState } from './lib/table'
export { useTheme, type ThemeMode } from './lib/theme'
export { MOBILE_QUERY, useMediaQuery } from './lib/useMediaQuery'
export { useControlled } from './lib/useControlled'
