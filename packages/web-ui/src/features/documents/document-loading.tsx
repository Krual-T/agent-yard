import { ChevronDown } from 'lucide-react';
import { FileTypeIcon } from '../../ui/file-type-icon.tsx';

function DocumentMark({ name }: { name: string }) {
  if (!/\.(docx|pdf)$/i.test(name)) return <FileTypeIcon name={name} size={48} />;
  return <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" fill="none"
    stroke="currentColor" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round">
    {/\.docx$/i.test(name) ? <>
      <path d="M9 17V10Q9 5 14 5H34Q39 5 39 10V38Q39 43 34 43H14Q9 43 9 38V31M17 24H39" />
      <rect x="1" y="16" width="16" height="16" rx="2" fill="currentColor" stroke="none" />
      <path d="M4 20L6.5 28L9 21L11.5 28L14 20" stroke="var(--color-surface, white)" strokeWidth="1.9" />
    </> : <>
      <path d="M8 25V10Q8 5 13 5H28L40 17V25M27 6V14Q27 18 31 18H39" />
      <path d="M10 43V33H14C19 33 19 39 14 39H10M22 33V43H25C31 43 31 33 25 33ZM34 43V33H41M34 38H39" strokeWidth="3" />
    </>}
  </svg>;
}

export function DocumentLoading({ name }: { name: string }) {
  return <div className="yard-document-loading" role="status" aria-label="Loading preview">
    <button className="yard-document-tools" disabled>100% <ChevronDown size={12} /></button>
    <DocumentMark name={name} />
  </div>;
}
