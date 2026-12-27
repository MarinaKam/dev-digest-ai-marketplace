import { useId } from 'react';
import * as Select from '@radix-ui/react-select';
import { Icon } from './Icon';
export type Option = { value: string; label: string };
// Radix reserves the empty string for "nothing chosen", so every value travels with a prefix and "All" can stay ''.
const pack = (value: string) => `=${value}`, unpack = (value: string) => value.slice(1);
export function Dropdown({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>
    <Select.Root value={pack(value)} onValueChange={next => onChange(unpack(next))}>
      <Select.Trigger id={id} className="dropdown"><Select.Value>{options.find(o => o.value === value)?.label ?? value}</Select.Value><Select.Icon asChild><span><Icon name="down" /></span></Select.Icon></Select.Trigger>
      {/* An open list keeps the keyboard to itself, so Ctrl/Cmd+K opens neither the palette nor the browser's own search. */}
      <Select.Portal><Select.Content className="dropdown-list" position="popper" sideOffset={6} collisionPadding={12} onKeyDown={e => { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') e.preventDefault(); }}>
        <Select.ScrollUpButton className="dropdown-scroll up"><Icon name="down" /></Select.ScrollUpButton>
        <Select.Viewport>{options.map(o => <Select.Item key={o.value} value={pack(o.value)} className="dropdown-item"><Select.ItemText>{o.label}</Select.ItemText><Select.ItemIndicator><Icon name="check" /></Select.ItemIndicator></Select.Item>)}</Select.Viewport>
        <Select.ScrollDownButton className="dropdown-scroll"><Icon name="down" /></Select.ScrollDownButton>
      </Select.Content></Select.Portal>
    </Select.Root></div>;
}
