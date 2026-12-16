import type { ReactNode } from "react";
import { useSearchParams } from "react-router";

/** Changing one selection preserves all other parameters. Both directories
 * already use Clear filters to restore their original, query-free URL. */
export function useDirectoryFilters<Name extends string>() {
  const [params, setParams] = useSearchParams();
  const clear = () => setParams({}, { replace: true });
  const field = (name: Name, id = "filter-" + name) => ({
    id,
    value: params.get(name) ?? "",
    update(value: string) {
      const next = new URLSearchParams(params);
      if (value) next.set(name, value);
      else next.delete(name);
      setParams(next, { replace: true });
    },
  });
  return { params, field, clear };
}

type Props = {
  id: string;
  label: string;
  value: string;
  update: (value: string) => void;
  children: ReactNode;
};

export function DirectorySelect({ id, label, value, update, children }: Props) {
  return (
    <div className="filter">
      <label htmlFor={id}>{label}</label>
      <div>
        <select id={id} value={value} onChange={(event) => update(event.target.value)}>
          {children}
        </select>
      </div>
    </div>
  );
}
