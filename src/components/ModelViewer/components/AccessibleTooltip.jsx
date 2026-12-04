import { cloneElement, useId, useState } from 'react';

export default function AccessibleTooltip({ content, children, placement = 'bottom' }) {
    const id = useId();
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const open = (hovered || focused) && !dismissed;
    const trigger = cloneElement(children, {
        'aria-describedby': open ? id : undefined,
        onFocus: (event) => {
            setFocused(true);
            setDismissed(false);
            children.props.onFocus?.(event);
        },
        onBlur: (event) => {
            setFocused(false);
            children.props.onBlur?.(event);
        },
        onKeyDown: (event) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                setDismissed(true);
            }
            children.props.onKeyDown?.(event);
        },
    });

    return (
        <div className={`gmv-tooltip-wrap gmv-tooltip-${placement}`}
            onMouseEnter={() => { setHovered(true); setDismissed(false); }}
            onMouseLeave={() => setHovered(false)}>
            {trigger}
            <span id={id} role="tooltip" className="gmv-tooltip" hidden={!open}
                onMouseEnter={() => setHovered(true)}>
                {content}
            </span>
        </div>
    );
}
