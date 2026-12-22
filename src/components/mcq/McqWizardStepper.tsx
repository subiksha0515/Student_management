import { Check } from 'lucide-react';
import { cn } from '@/src/utils/cn';

export interface WizardStep {
  number: number;
  title: string;
  subtitle: string;
}

interface McqWizardStepperProps {
  steps: WizardStep[];
  currentStep: number;
  onStepClick?: (stepNumber: number) => void;
}

export function McqWizardStepper({
  steps,
  currentStep,
  onStepClick,
}: McqWizardStepperProps) {
  return (
    <nav aria-label="Assessment creation progress" className="rounded-lg border border-border bg-card p-3 sm:p-4">
      <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {steps.map((step) => {
          const isCompleted = step.number < currentStep;
          const isCurrent = step.number === currentStep;
          const clickable = Boolean(onStepClick) && step.number <= currentStep;

          return (
            <li key={step.number}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick?.(step.number)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors duration-150',
                  isCurrent && 'bg-[#0F2544]/6',
                  clickable ? 'cursor-pointer hover:bg-muted/70' : 'cursor-default'
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-mono font-semibold transition-colors',
                    isCompleted && 'bg-[#15803d] text-white',
                    isCurrent && 'bg-[#0F2544] text-white',
                    !isCompleted && !isCurrent && 'border border-border bg-muted text-muted-foreground'
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    String(step.number).padStart(2, '0')
                  )}
                </span>
                <span className="min-w-0 leading-tight">
                  <span
                    className={cn(
                      'block text-sm font-medium truncate',
                      isCurrent ? 'text-[#0F2544]' : isCompleted ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="block text-xs text-muted-foreground truncate">
                    {step.subtitle}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
