import { Meter as MeterPrimitive } from '@base-ui/react/meter';
import { cn } from 'cn';

function Meter({ className, ...props }: MeterPrimitive.Root.Props) {
    return <MeterPrimitive.Root data-slot="meter" className={cn('flex flex-wrap items-center gap-x-3 gap-y-1.5', className)} {...props} />;
}

function MeterTrack({ className, ...props }: MeterPrimitive.Track.Props) {
    return <MeterPrimitive.Track data-slot="meter-track" className={cn('relative flex h-2 w-full overflow-hidden rounded-full bg-muted', className)} {...props} />;
}

function MeterIndicator({ className, ...props }: MeterPrimitive.Indicator.Props) {
    return <MeterPrimitive.Indicator data-slot="meter-indicator" className={cn('h-full bg-primary transition-[width] duration-300', className)} {...props} />;
}

function MeterLabel({ className, ...props }: MeterPrimitive.Label.Props) {
    return <MeterPrimitive.Label data-slot="meter-label" className={cn('text-sm font-medium', className)} {...props} />;
}

function MeterValue({ className, ...props }: MeterPrimitive.Value.Props) {
    return <MeterPrimitive.Value data-slot="meter-value" className={cn('ml-auto text-sm text-muted-foreground tabular-nums', className)} {...props} />;
}

export { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue };
