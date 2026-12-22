import { Toaster as Sonner, type ToasterProps } from 'sonner';

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            'group toast bg-card text-foreground border border-border shadow-md rounded-lg font-sans text-sm',
          description: 'text-muted-foreground text-xs',
          actionButton: 'bg-primary text-primary-foreground text-xs font-medium rounded-md px-3 py-1.5',
          cancelButton: 'bg-muted text-foreground text-xs font-medium rounded-md px-3 py-1.5',
          success: 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]',
          error: 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]',
          warning: 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]',
          info: 'border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af]',
        },
      }}
      {...props}
    />
  );
}
