export type StateTransitionRect = {
	left: number;
	top: number;
	width: number;
	height: number;
};

export type StateTransitionPayload = {
	abbr: string;
	rect: StateTransitionRect;
	at: number;
};

export const waitForSettledLayout = async (frames = 3) => {
	for (let index = 0; index < frames; index += 1) {
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => resolve());
		});
	}
};

export const animateOverlayToRect = (
	overlay: HTMLElement,
	fromRect: StateTransitionRect,
	toRect: DOMRect,
	options: {
		duration?: number;
		onSettle?: () => void;
	} = {}
) => {
	const duration = options.duration ?? 820;
	const settleAt = 0.9;
	const scale = Math.min(toRect.width / fromRect.width, toRect.height / fromRect.height);
	const scaledWidth = fromRect.width * scale;
	const scaledHeight = fromRect.height * scale;
	const translateX = toRect.left + (toRect.width - scaledWidth) / 2 - fromRect.left;
	const translateY = toRect.top + (toRect.height - scaledHeight) / 2 - fromRect.top;

	overlay.style.left = `${fromRect.left}px`;
	overlay.style.top = `${fromRect.top}px`;
	overlay.style.width = `${fromRect.width}px`;
	overlay.style.height = `${fromRect.height}px`;
	overlay.style.willChange = 'transform, filter';

	const animation = overlay.animate(
		[
			{
				transform: 'translate3d(0, 0, 0) scale(1, 1)',
				opacity: 1,
				filter: 'drop-shadow(0 12px 24px rgb(0 0 0 / 0.18))'
			},
			{
				transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
				opacity: 1,
				filter: 'drop-shadow(0 3px 8px rgb(0 0 0 / 0.08))',
				offset: settleAt
			},
			{
				transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
				opacity: 1,
				filter: 'drop-shadow(0 0 0 rgb(0 0 0 / 0))'
			}
		],
		{
			duration,
			easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
			fill: 'forwards'
		}
	);

	let settled = false;
	const settle = () => {
		if (settled) {
			return;
		}

		settled = true;
		options.onSettle?.();
	};
	animation.addEventListener(
		'finish',
		async () => {
			settle();
			await new Promise<void>((resolve) => {
				requestAnimationFrame(() => resolve());
			});
			overlay.remove();
		},
		{ once: true }
	);

	return animation;
};
