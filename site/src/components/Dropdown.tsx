import { useId } from 'react';
import * as Select from '@radix-ui/react-select';
import { Icon } from './Icon';
export type Option = { value: string; label: string };
// Radix reserves the empty string for "nothing chosen", so an "All" option travels as this value.
const EMPTY = '__all__';
export function Dropdown({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>
    <Select.Root value={value || EMPTY} onValueChange={next => onChange(next === EMPTY ? '' : next)}>
      <Select.Trigger id={id} className="dropdown"><Select.Value>{options.find(o => o.value === value)?.label ?? value}</Select.Value><Select.Icon asChild><span><Icon name="down" /></span></Select.Icon></Select.Trigger>
      {/* An open list keeps the keyboard to itself, so Ctrl/Cmd+K does not open the palette on top of it. */}
      <Select.Portal><Select.Content className="dropdown-list" position="popper" sideOffset={6} collisionPadding={12} onKeyDown={e => e.stopPropagation()}>
        <Select.ScrollUpButton className="dropdown-scroll up"><Icon name="down" /></Select.ScrollUpButton>
        <Select.Viewport>{options.map(o => <Select.Item key={o.value} value={o.value || EMPTY} className="dropdown-item"><Select.ItemText>{o.label}</Select.ItemText><Select.ItemIndicator><Icon name="check" /></Select.ItemIndicator></Select.Item>)}</Select.Viewport>
        <Select.ScrollDownButton className="dropdown-scroll"><Icon name="down" /></Select.ScrollDownButton>
      </Select.Content></Select.Portal>
    </Select.Root></div>;
}
