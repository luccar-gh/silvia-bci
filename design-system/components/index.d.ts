// Silvia's prototype components, as they are in the codebase (components/prototype/ui.tsx, words.tsx, Export.tsx,
// components/chrome/Nav.tsx). Documentation only: the previews in this system are static renditions styled by bundle.css.
import type * as React from 'react';

export interface WordmarkProps { className?: string }
export declare function Wordmark(props: WordmarkProps): React.ReactElement;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: the one next action · secondary: every other action · ghost: quiet actions */
  variant?: 'primary' | 'secondary' | 'ghost';
  /** md 44px, 16px text · sm 36px, 14px text */
  size?: 'sm' | 'md';
  /** shows a spinner and disables the button */
  loading?: boolean;
}
export declare function Button(props: ButtonProps): React.ReactElement;

export interface HeaderButtonProps {
  icon: React.ReactNode;
  children: React.ReactNode;
  disabled?: boolean;
  /** the tooltip; on a disabled button, why */
  title?: string;
  onClick?: () => void;
  /** set when it opens a menu: whether the menu is open */
  expanded?: boolean;
}
export declare function HeaderButton(props: HeaderButtonProps): React.ReactElement;

export interface UseButtonProps { inUse: boolean; onClick: () => void; label?: string }
export declare function UseButton(props: UseButtonProps): React.ReactElement;

export type Tone = 'muted' | 'blue' | 'warn' | 'bad';
export interface BadgeProps { tone?: Tone; className?: string; children: React.ReactNode }
export declare function Badge(props: BadgeProps): React.ReactElement;

export interface DotProps { tone?: Tone; pulse?: boolean }
export declare function Dot(props: DotProps): React.ReactElement;

export interface ScoreProps { /** 0–1 */ accuracy: number; short?: boolean; className?: string }
export declare function Score(props: ScoreProps): React.ReactElement;

export interface SureProps { /** 0–1 */ conf: number; className?: string }
export declare function Sure(props: SureProps): React.ReactElement;

export interface MinimumProps { /** 0–1 */ threshold: number; children?: React.ReactNode; className?: string }
export declare function Minimum(props: MinimumProps): React.ReactElement;

export interface MinimumSliderProps { id: string; /** 50–100 */ value: number; onChange: (pct: number) => void }
export declare function MinimumSlider(props: MinimumSliderProps): React.ReactElement;

export interface CardProps { className?: string; children: React.ReactNode }
export declare function Card(props: CardProps): React.ReactElement;
export interface CardHeaderProps { title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode }
export declare function CardHeader(props: CardHeaderProps): React.ReactElement;

export interface StepHeaderProps { title: string; lead?: React.ReactNode; right?: React.ReactNode }
export declare function StepHeader(props: StepHeaderProps): React.ReactElement;

export interface StepFooterProps { status: React.ReactNode; children: React.ReactNode }
export declare function StepFooter(props: StepFooterProps): React.ReactElement;

export interface StatProps { label: string; value: React.ReactNode; unit?: string; note?: React.ReactNode; className?: string }
export declare function Stat(props: StatProps): React.ReactElement;

export interface RequiredTagProps { /** true while the field is empty */ empty: boolean; /** "to continue", "to send"… */ what?: string }
export declare function RequiredTag(props: RequiredTagProps): React.ReactElement;
/** the classes of a required field: amber while empty, red once left empty, normal once filled */
export declare function requiredLook(empty: boolean, left: boolean, bg?: string): string;

export interface SwitchProps { on: boolean; label: string; onClick: () => void; size?: 'sm' | 'md' }
export declare function Switch(props: SwitchProps): React.ReactElement;

export interface RoleLineProps { className?: string }
export declare function RoleLine(props: RoleLineProps): React.ReactElement;

export interface HintProps { children: React.ReactNode; className?: string; as?: 'p' | 'span' }
/** shown in Plain mode only */
export declare function Hint(props: HintProps): React.ReactElement | null;

export interface MoreDetailsProps { children: React.ReactNode; label?: string; className?: string }
export declare function MoreDetails(props: MoreDetailsProps): React.ReactElement;

export interface ExportMenuProps {
  data: unknown;
  /** header: beside Technical details · button: a small button in a card */
  look?: 'header' | 'button';
  /** open the menu above the button */
  up?: boolean;
  className?: string;
}
export declare function ExportMenu(props: ExportMenuProps): React.ReactElement;
